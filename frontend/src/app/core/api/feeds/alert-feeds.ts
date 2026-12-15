import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin, map } from 'rxjs';
import type { DisasterAlert, FeedSource } from '../../../types/disaster';
import { API_CONFIG, feedUrl, type FeedConfig } from '../../config/api-config';
import { poll, type PollEvent } from '../../polling/poll';
import { normalizeDatagovmyFlood, normalizeDatagovmyWarnings } from '../normalize/datagovmy';
import { normalizeEonet } from '../normalize/eonet';
import { normalizeGdacs } from '../normalize/gdacs';
import { normalizeUsgs } from '../normalize/usgs';

type Normaliser = (raw: unknown) => DisasterAlert[];

/** Which function parses which path. Path names match API_CONFIG.feeds. */
const NORMALISERS = {
  gdacs: { events: normalizeGdacs },
  usgs: { quakes: normalizeUsgs },
  datagovmy: { warnings: normalizeDatagovmyWarnings, floodStations: normalizeDatagovmyFlood },
  eonet: { events: normalizeEonet },
} satisfies Partial<Record<FeedSource, Record<string, Normaliser>>>;

export type AlertFeedId = keyof typeof NORMALISERS;
export const ALERT_FEEDS = Object.keys(NORMALISERS) as AlertFeedId[];

// Owner: Dev B. All alert feeds work the same way, so one client serves them from the table above.
@Injectable({ providedIn: 'root' })
export class AlertFeeds {
  private readonly http = inject(HttpClient);

  watch(feed: AlertFeedId): Observable<PollEvent<DisasterAlert[]>> {
    const config: FeedConfig = API_CONFIG.feeds[feed];
    const { fallback } = config;
    return poll(() => this.load(feed, (path) => feedUrl(feed, path)), {
      pollMs: config.pollMs,
      maxBackoffFactor: API_CONFIG.polling.maxBackoffFactor,
      fallback: fallback && (() => this.load(feed, (path) => fallback[path])),
    });
  }

  private load(feed: AlertFeedId, url: (path: string) => string): Observable<DisasterAlert[]> {
    const parts = Object.entries<Normaliser>(NORMALISERS[feed]);
    return forkJoin(
      parts.map(([path, normalise]) => this.http.get<unknown>(url(path)).pipe(map(normalise))),
    ).pipe(map((lists) => lists.flat()));
  }
}
