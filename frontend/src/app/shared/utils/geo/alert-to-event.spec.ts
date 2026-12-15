import { describe, expect, it } from 'vitest';
import type { DisasterAlert } from '../../../types/disaster';
import { alertToEvent } from './alert-to-event';

const base: Omit<DisasterAlert, 'geometry'> = {
  id: 'gdacs:TC-1',
  source: 'gdacs',
  hazard: 'cyclone',
  severity: 'severe',
  title: 'Typhoon',
  issuedAt: '2026-12-15T00:00:00Z',
};

describe('alertToEvent', () => {
  it('turns a point into a circle with the default 150 km radius', () => {
    const e = alertToEvent({ ...base, geometry: { kind: 'point', lat: 14.6, lon: 121 } });
    expect(e).toEqual({ kind: 'circle', center: { lat: 14.6, lon: 121 }, radius_km: 150 });
  });

  it('uses a caller-supplied default radius for points', () => {
    const e = alertToEvent({ ...base, geometry: { kind: 'point', lat: 3.1, lon: 101.7 } }, 40);
    expect(e).toEqual({ kind: 'circle', center: { lat: 3.1, lon: 101.7 }, radius_km: 40 });
  });

  it('keeps a circle radius from the feed', () => {
    const e = alertToEvent({ ...base, geometry: { kind: 'circle', lat: 14.6, lon: 121, radiusKm: 320 } });
    expect(e).toEqual({ kind: 'circle', center: { lat: 14.6, lon: 121 }, radius_km: 320 });
  });

  it('clamps circle radius into the API range 1..2000 km', () => {
    const big = alertToEvent({ ...base, geometry: { kind: 'circle', lat: 0, lon: 120, radiusKm: 5000 } });
    const tiny = alertToEvent({ ...base, geometry: { kind: 'circle', lat: 0, lon: 120, radiusKm: 0.2 } });
    expect(big).toMatchObject({ radius_km: 2000 });
    expect(tiny).toMatchObject({ radius_km: 1 });
  });

  it('turns a polygon into a polygon event', () => {
    const points = [
      { lat: 3.0, lon: 101.5 },
      { lat: 3.3, lon: 101.5 },
      { lat: 3.3, lon: 101.8 },
    ];
    const e = alertToEvent({ ...base, hazard: 'flood', geometry: { kind: 'polygon', points } });
    expect(e).toEqual({ kind: 'polygon', points });
  });

  it('returns null for a polygon the API would reject (<3 or >200 points)', () => {
    const two = [
      { lat: 3, lon: 101 },
      { lat: 3.1, lon: 101 },
    ];
    const many = Array.from({ length: 201 }, (_, i) => ({ lat: 3 + i / 1000, lon: 101 }));
    expect(alertToEvent({ ...base, geometry: { kind: 'polygon', points: two } })).toBeNull();
    expect(alertToEvent({ ...base, geometry: { kind: 'polygon', points: many } })).toBeNull();
  });

  it('returns null when the alert has no mappable geometry', () => {
    expect(alertToEvent({ ...base, geometry: { kind: 'none' } })).toBeNull();
  });

  it('returns null for out-of-range coordinates', () => {
    expect(alertToEvent({ ...base, geometry: { kind: 'point', lat: 95, lon: 121 } })).toBeNull();
    expect(alertToEvent({ ...base, geometry: { kind: 'point', lat: 10, lon: 190 } })).toBeNull();
  });
});
