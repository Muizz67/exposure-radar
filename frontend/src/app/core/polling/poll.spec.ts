import { Observable, of, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { poll, type PollEvent } from './poll';

const P = 1000;

/** fetch stub: records call times; `results[i]` true = succeed with i, false = fail. */
function stub(results: boolean[]) {
  const calls: number[] = [];
  let i = 0;
  const fetch = (): Observable<number> => {
    calls.push(Date.now());
    const ok = results[Math.min(i, results.length - 1)];
    const n = i++;
    return ok ? of(n) : throwError(() => new Error(`fail ${n}`));
  };
  return { fetch, calls };
}

describe('poll', () => {
  let t0: number;
  beforeEach(() => {
    vi.useFakeTimers();
    t0 = Date.now();
  });
  afterEach(() => vi.useRealTimers());

  it('fetches immediately, then every pollMs, emitting live data', () => {
    const { fetch, calls } = stub([true]);
    const events: PollEvent<number>[] = [];
    const sub = poll(fetch, { pollMs: P, isHidden: () => false }).subscribe((e) => events.push(e));
    vi.advanceTimersByTime(0);
    vi.advanceTimersByTime(2 * P);
    sub.unsubscribe();
    expect(calls.map((c) => c - t0)).toEqual([0, P, 2 * P]);
    expect(events.map((e) => e.state)).toEqual(['live', 'live', 'live']);
    expect(events[2].data).toBe(2);
  });

  it('backs off after failures: 2x, then 4x, capped at 4x', () => {
    const { fetch, calls } = stub([false]);
    const sub = poll(fetch, { pollMs: P, isHidden: () => false }).subscribe();
    vi.advanceTimersByTime(10 * P);
    sub.unsubscribe();
    expect(calls.map((c) => c - t0)).toEqual([0, 2 * P, 6 * P, 10 * P]);
  });

  it('resets the backoff after a success', () => {
    const { fetch, calls } = stub([false, true, true]);
    const sub = poll(fetch, { pollMs: P, isHidden: () => false }).subscribe();
    vi.advanceTimersByTime(3 * P);
    sub.unsubscribe();
    expect(calls.map((c) => c - t0)).toEqual([0, 2 * P, 3 * P]);
  });

  it('serves the fallback when the first fetch fails', () => {
    const { fetch } = stub([false]);
    const events: PollEvent<number>[] = [];
    const sub = poll(fetch, { pollMs: P, fallback: () => of(99), isHidden: () => false }).subscribe((e) => events.push(e));
    vi.advanceTimersByTime(0);
    sub.unsubscribe();
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ state: 'fallback', data: 99 });
  });

  it('emits an error when fetch and fallback both fail, and never throws', () => {
    const { fetch } = stub([false]);
    const events: PollEvent<number>[] = [];
    const onError = vi.fn();
    const sub = poll(fetch, { pollMs: P, fallback: () => throwError(() => new Error('no fixture')), isHidden: () => false })
      .subscribe({ next: (e) => events.push(e), error: onError });
    vi.advanceTimersByTime(0);
    sub.unsubscribe();
    expect(onError).not.toHaveBeenCalled();
    expect(events[0]).toMatchObject({ state: 'error', data: null, message: 'fail 0' });
  });

  it('keeps showing live data (no error event) when a later poll fails', () => {
    const { fetch } = stub([true, false]);
    const events: PollEvent<number>[] = [];
    const sub = poll(fetch, { pollMs: P, isHidden: () => false }).subscribe((e) => events.push(e));
    vi.advanceTimersByTime(P);
    sub.unsubscribe();
    expect(events.map((e) => e.state)).toEqual(['live']);
  });

  it('skips fetches while the tab is hidden', () => {
    const { fetch, calls } = stub([true]);
    let hidden = false;
    const sub = poll(fetch, { pollMs: P, isHidden: () => hidden }).subscribe();
    vi.advanceTimersByTime(0);
    hidden = true;
    vi.advanceTimersByTime(3 * P);
    hidden = false;
    vi.advanceTimersByTime(P);
    sub.unsubscribe();
    expect(calls.map((c) => c - t0)).toEqual([0, 4 * P]);
  });

  it('stops polling on unsubscribe', () => {
    const { fetch, calls } = stub([true]);
    poll(fetch, { pollMs: P, isHidden: () => false }).subscribe().unsubscribe();
    vi.advanceTimersByTime(5 * P);
    expect(calls.length).toBeLessThanOrEqual(1);
  });
});
