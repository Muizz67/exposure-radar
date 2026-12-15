import { afterEach, describe, expect, it, vi } from 'vitest';
import { observeResize } from './map-resize';

class FakeResizeObserver {
  static last: FakeResizeObserver | null = null;
  observed: Element[] = [];
  disconnected = false;
  constructor(readonly cb: (entries: { contentRect: { width: number; height: number } }[]) => void) {
    FakeResizeObserver.last = this;
  }
  observe(el: Element) {
    this.observed.push(el);
  }
  disconnect() {
    this.disconnected = true;
  }
}

describe('observeResize', () => {
  const original = globalThis.ResizeObserver;
  afterEach(() => {
    globalThis.ResizeObserver = original;
    FakeResizeObserver.last = null;
  });

  it('calls back with the new size when the observed element changes size', () => {
    globalThis.ResizeObserver = FakeResizeObserver as unknown as typeof ResizeObserver;
    const el = document.createElement('div');
    const onResize = vi.fn();

    observeResize(el, onResize);
    expect(FakeResizeObserver.last!.observed).toEqual([el]);

    FakeResizeObserver.last!.cb([{ contentRect: { width: 300, height: 200 } }]);
    expect(onResize).toHaveBeenCalledWith({ width: 300, height: 200 });
  });

  it('returns a stop function that disconnects the observer', () => {
    globalThis.ResizeObserver = FakeResizeObserver as unknown as typeof ResizeObserver;
    const stop = observeResize(document.createElement('div'), () => {});

    stop();
    expect(FakeResizeObserver.last!.disconnected).toBe(true);
  });

  it('is a safe no-op where ResizeObserver does not exist', () => {
    // @ts-expect-error simulate an old browser / test env without the API
    delete globalThis.ResizeObserver;
    const stop = observeResize(document.createElement('div'), () => {});
    expect(() => stop()).not.toThrow();
  });
});
