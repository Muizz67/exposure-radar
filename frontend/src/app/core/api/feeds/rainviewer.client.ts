import { HttpClient } from '@angular/common/http';
import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { map } from 'rxjs';
import { API_CONFIG, feedUrl } from '../../config/api-config';
import { poll } from '../../polling/poll';
import type { FeedStatus } from '../../../types/disaster';
import { parseRainViewer, type RadarFrames } from './rainviewer.parse';

// Owner: Dev A. RainViewer radar frame index, polled through the same-origin proxy.

@Injectable({ providedIn: 'root' })
export class RainViewerClient {
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);
  private started = false;

  readonly frames = signal<RadarFrames>({ host: '', frames: [] });
  readonly status = signal<FeedStatus>({ source: 'rainviewer', state: 'disabled' });

  /** Starts polling on first call (when the user turns radar on); later calls are no-ops. */
  start(): void {
    const cfg = API_CONFIG.feeds.rainviewer;
    if (this.started || !cfg.enabled) return;
    this.started = true;
    this.status.set({ source: 'rainviewer', state: 'loading' });
    const get = (url: string) => this.http.get<unknown>(url).pipe(map(parseRainViewer));

    const sub = poll(() => get(feedUrl('rainviewer', 'frames')), {
      pollMs: cfg.pollMs,
      fallback: () => get(cfg.fallback.frames),
    }).subscribe((e) => {
      if (e.state === 'error') {
        this.status.set({ source: 'rainviewer', state: 'error', message: e.message });
        return;
      }
      this.frames.set(e.data);
      this.status.set({ source: 'rainviewer', state: e.state, lastSuccessAt: e.at });
    });
    this.destroyRef.onDestroy(() => sub.unsubscribe());
  }
}
