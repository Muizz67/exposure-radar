import type { ExposureEvent, LatLon } from '../../../core/api/exposure.types';
import type { DisasterAlert } from '../../../types/disaster';

// Limits mirror the backend's 400 validation (docs/architecture.md §3),
// so "Use as storm" never produces a request the API would reject.
const RADIUS_MIN_KM = 1;
const RADIUS_MAX_KM = 2000;
const POLYGON_MIN_POINTS = 3;
const POLYGON_MAX_POINTS = 200;

const isValidLatLon = ({ lat, lon }: LatLon): boolean =>
  Number.isFinite(lat) && Number.isFinite(lon) && lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180;

const clamp = (v: number, min: number, max: number): number => Math.min(max, Math.max(min, v));

/**
 * Bridge from a live alert to the simulator's event ("Use as storm").
 * Point → circle with defaultRadiusKm; circle → circle (radius clamped to API range);
 * polygon → polygon; anything unmappable or out of range → null.
 */
export function alertToEvent(alert: DisasterAlert, defaultRadiusKm = 150): ExposureEvent | null {
  const g = alert.geometry;
  switch (g.kind) {
    case 'point':
    case 'circle': {
      const center = { lat: g.lat, lon: g.lon };
      if (!isValidLatLon(center)) return null;
      const radius = g.kind === 'circle' ? g.radiusKm : defaultRadiusKm;
      return { kind: 'circle', center, radius_km: clamp(radius, RADIUS_MIN_KM, RADIUS_MAX_KM) };
    }
    case 'polygon': {
      const n = g.points.length;
      if (n < POLYGON_MIN_POINTS || n > POLYGON_MAX_POINTS || !g.points.every(isValidLatLon)) return null;
      return { kind: 'polygon', points: g.points.map(({ lat, lon }) => ({ lat, lon })) };
    }
    default:
      return null;
  }
}
