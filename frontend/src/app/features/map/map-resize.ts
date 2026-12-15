export interface BoxSize {
  width: number;
  height: number;
}

/**
 * Calls onResize with the element's new content size whenever its box changes size,
 * including changes that do not resize the window (banner appearing, results panel
 * width, header wrap). Leaflet only re-measures on window resize, so the map needs this.
 * Returns a stop function; a no-op where ResizeObserver is unavailable.
 */
export function observeResize(el: Element, onResize: (size: BoxSize) => void): () => void {
  if (typeof ResizeObserver === 'undefined') return () => {};
  const ro = new ResizeObserver((entries) => {
    const r = entries[entries.length - 1]?.contentRect;
    if (r) onResize({ width: r.width, height: r.height });
  });
  ro.observe(el);
  return () => ro.disconnect();
}
