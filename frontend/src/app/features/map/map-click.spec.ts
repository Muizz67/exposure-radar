import { describe, expect, it } from 'vitest';
import { centreFromClick } from './map-click';

describe('centreFromClick', () => {
  it('moves the typhoon centre to the clicked point', () =>
    expect(centreFromClick('typhoon', 3.1, 101.7)).toEqual({ kind: 'custom', point: { lat: 3.1, lon: 101.7 } }));

  it('ignores clicks in flood mode', () => expect(centreFromClick('flood', 3.1, 101.7)).toBeNull());

  it('wraps longitudes from a panned world copy back into -180..180', () =>
    expect(centreFromClick('typhoon', 3, 461.7)).toEqual({ kind: 'custom', point: { lat: 3, lon: 101.7 } }));
});
