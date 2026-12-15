import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { timer } from 'rxjs';
import type { DisasterAlert, FeedId, FeedStatus, Severity } from '../../types/disaster';
import { ALERT_FEEDS, AlertFeeds, type AlertFeedId } from '../api/feeds/alert-feeds';
import { API_CONFIG } from '../config/api-config';
import type { PollEvent } from '../polling/poll';

// SHARED STORE: public API frozen after Phase 1 (plan Task F3).
// Dev B owns start() and the feed polling; Dev A's map pins read visibleAlerts().

const SEVERITY_RANK: Record<Severity, number> = { severe: 0, moderate: 1, minor: 2, info: 3 };
const HOUSEKEEPING_MS = 30_000;

@Injectable({ providedIn: 'root' })
export class AlertsStore {
  private readonly feeds = inject(AlertFeeds);
  private readonly destroyRef = inject(DestroyRef);
  private readonly byFeed = new Map<AlertFeedId, DisasterAlert[]>();
  private started = false;

  readonly alerts = signal<DisasterAlert[]>([]);
  readonly statuses = signal<FeedStatus[]>([]);
  readonly severityFilter = signal<ReadonlySet<Severity>>(new Set());

  /** Empty filter = show everything. */
  readonly visibleAlerts = computed(() => {
    const f = this.severityFilter();
    const all = this.alerts();
    return f.size === 0 ? all : all.filter((a) => f.has(a.severity));
  });

  toggleSeverity(s: Severity): void {
    this.severityFilter.update((prev) => {
      const next = new Set(prev);
      if (!next.delete(s)) next.add(s);
      return next;
    });
  }

  /** Starts polling every enabled feed. Repeat calls are no-ops. */
  start(): void {
    if (this.started) return;
    this.started = true;
    const isEnabled = (feed: AlertFeedId) => API_CONFIG.feeds[feed].enabled;
    this.statuses.set(
      ALERT_FEEDS.map((source) => ({ source, state: isEnabled(source) ? 'loading' : 'disabled' })),
    );
    for (const feed of ALERT_FEEDS.filter(isEnabled)) {
      this.feeds
        .watch(feed)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe((event) => this.onPoll(feed, event));
    }
    timer(HOUSEKEEPING_MS, HOUSEKEEPING_MS)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.markStale();
        this.publish();
      });
  }

  private onPoll(feed: AlertFeedId, event: PollEvent<DisasterAlert[]>): void {
    if (event.state === 'error') {
      this.setStatus({ source: feed, state: 'error', message: event.message });
      return;
    }
    this.byFeed.set(feed, event.data);
    this.setStatus({
      source: feed,
      state: event.state,
      lastSuccessAt: event.state === 'live' ? event.at : undefined,
    });
    this.publish();
  }

  /** Merges all feeds without duplicates or expired items: most severe first, then newest. */
  private publish(): void {
    const now = Date.now();
    const unique = new Map([...this.byFeed.values()].flat().map((a) => [a.id, a]));
    this.alerts.set(
      [...unique.values()]
        .filter((a) => !a.expiresAt || Date.parse(a.expiresAt) > now)
        .sort(
          (a, b) =>
            SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity] ||
            b.issuedAt.localeCompare(a.issuedAt),
        ),
    );
  }

  private setStatus(status: FeedStatus): void {
    this.statuses.update((all) => all.map((s) => (s.source === status.source ? status : s)));
  }

  /** poll() stays silent after later failures, so age is the only sign that a feed stopped. */
  private markStale(): void {
    const isOld = (source: FeedId, at: string) =>
      Date.now() - Date.parse(at) >
      API_CONFIG.feeds[source].pollMs * API_CONFIG.polling.staleAfterFactor;
    this.statuses.update((all) =>
      all.map((s) =>
        s.state === 'live' && s.lastSuccessAt && isOld(s.source, s.lastSuccessAt)
          ? { ...s, state: 'stale' }
          : s,
      ),
    );
  }
}
