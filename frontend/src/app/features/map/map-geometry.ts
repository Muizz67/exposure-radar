import type { Band } from '../../core/api/exposure.types';
import { BAND_LIMITS } from '../../shared/constants/bands';

/** Dot size = insured value (design legend). Unaffected dots stay small so the event stands out. */
export function dotRadiusPx(insured: number, affected: boolean): number {
  if (!affected) return 1.1;
  return 1.6 + Math.sqrt(Math.max(0, insured) / 3.5e6) * 3.6;
}

/** Severe, high and outer ring radii in metres (Leaflet L.circle units). */
export function ringRadiiMeters(radiusKm: number): [number, number, number] {
  const r = radiusKm * 1000;
  return [r * BAND_LIMITS.severe, r * BAND_LIMITS.high, r];
}

export function bandIndex(affected: [string, Band][]): Map<string, Band> {
  return new Map(affected);
}
