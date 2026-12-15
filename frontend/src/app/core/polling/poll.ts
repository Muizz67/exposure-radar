import { Observable, Subscription, take } from 'rxjs';

// Owner: Dev A (shared utility; Dev B's feed clients use it in Task B7).

export type PollEvent<T> =
  | { data: T; state: 'live' | 'fallback'; at: string }
  | { data: null; state: 'error'; at: string; message: string };

export interface PollOptions<T> {
  pollMs: number;
  /** Offline snapshot, served once if the very first fetch fails. */
  fallback?: () => Observable<T>;
  /** Retry delay = pollMs × 2^failures, capped at this multiple. Default 4. */
  maxBackoffFactor?: number;
  /** Ticks are skipped while this returns true. Default: document.hidden. */
  isHidden?: () => boolean;
}

/**
 * Poll a feed: fetch now, then every pollMs. Never errors: failures back off,
 * the first failure serves the fallback (or emits an 'error' event), and later
 * failures keep the last good data on screen (the consumer marks it stale by `at`).
 */
export function poll<T>(fetch: () => Observable<T>, opts: PollOptions<T>): Observable<PollEvent<T>> {
  const { pollMs, fallback, maxBackoffFactor = 4 } = opts;
  const isHidden = opts.isHidden ?? (() => typeof document !== 'undefined' && document.hidden);

  return new Observable<PollEvent<T>>((sub) => {
    let failures = 0;
    let served = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const inner = new Subscription();
    const now = () => new Date().toISOString();
    const schedule = (ms: number) => (timer = setTimeout(tick, ms));

    const onFirstFailure = (message: string) => {
      if (!fallback) return sub.next({ data: null, state: 'error', at: now(), message });
      inner.add(
        fallback()
          .pipe(take(1))
          .subscribe({
            next: (data) => {
              served = true;
              sub.next({ data, state: 'fallback', at: now() });
            },
            error: () => sub.next({ data: null, state: 'error', at: now(), message }),
          }),
      );
    };

    function tick(): void {
      if (isHidden()) {
        schedule(pollMs);
        return;
      }
      inner.add(
        fetch()
          .pipe(take(1))
          .subscribe({
            next: (data) => {
              failures = 0;
              served = true;
              sub.next({ data, state: 'live', at: now() });
              schedule(pollMs);
            },
            error: (err: unknown) => {
              failures++;
              if (!served && failures === 1) onFirstFailure(err instanceof Error ? err.message : String(err));
              schedule(pollMs * Math.min(2 ** failures, maxBackoffFactor));
            },
          }),
      );
    }

    tick();
    return () => {
      if (timer) clearTimeout(timer);
      inner.unsubscribe();
    };
  });
}
