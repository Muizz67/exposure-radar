import { describe, expect, it } from 'vitest';
import { bandIndex, dotRadiusPx, ringRadiiMeters } from './map-geometry';

describe('dotRadiusPx', () => {
  it('scales affected dots with insured value (design: 1.6 + sqrt(v/3.5M) * 3.6)', () =>
    expect(dotRadiusPx(3_500_000, true)).toBeCloseTo(5.2, 5));
  it('keeps unaffected dots small', () => expect(dotRadiusPx(1, false)).toBe(1.1));
  it('never goes below the base size for tiny affected values', () => expect(dotRadiusPx(0, true)).toBeCloseTo(1.6, 5));
});

describe('ringRadiiMeters', () => {
  it('draws the severe, high and outer rings at 35%, 70% and 100%', () =>
    expect(ringRadiiMeters(100)).toEqual([35_000, 70_000, 100_000]));
});

describe('bandIndex', () => {
  it('looks up the band of an affected policy', () => {
    const idx = bandIndex([
      ['P1', 'high'],
      ['P2', 'severe'],
    ]);
    expect(idx.get('P1')).toBe('high');
    expect(idx.get('P2')).toBe('severe');
    expect(idx.get('P3')).toBeUndefined();
  });
  it('handles an empty result', () => expect(bandIndex([]).size).toBe(0));
});
