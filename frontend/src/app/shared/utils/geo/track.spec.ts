import { describe, expect, it } from 'vitest';
import { DESIGN_META } from '../../../../testing/design-meta';
import { hourLabel, trackAt } from './track';

const T = DESIGN_META.forecast_track;

describe('trackAt', () => {
  it('returns exact points at 6 h steps', () => expect(trackAt(T, 18)).toEqual({ lat: 5.42, lon: 100.3 }));

  it('interpolates between points', () => {
    const p = trackAt(T, 3);
    expect(p.lat).toBeCloseTo((6.45 + 6.05) / 2, 5);
    expect(p.lon).toBeCloseTo((98.55 + 99.15) / 2, 5);
  });

  it('handles both ends without overflowing the track', () => {
    expect(trackAt(T, 0)).toEqual({ lat: 6.45, lon: 98.55 });
    expect(trackAt(T, 48)).toEqual({ lat: 3.5, lon: 102.92 });
    expect(trackAt(T, 99)).toEqual({ lat: 3.5, lon: 102.92 });
    expect(trackAt(T, -5)).toEqual({ lat: 6.45, lon: 98.55 });
  });
});

describe('hourLabel', () => {
  it('labels hours in Kuala Lumpur time', () => expect(hourLabel(T, 18)).toBe('T+18h · Wed 16 Dec, 06:00'));
  it('labels the start', () => expect(hourLabel(T, 0)).toBe('T+0h · Tue 15 Dec, 12:00'));
});
