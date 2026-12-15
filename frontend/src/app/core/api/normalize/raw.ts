import type { GeoPoint } from '../../../types/disaster';

// Safe readers for feed data we don't control. Each returns undefined/null instead of throwing,
// so one malformed item can be dropped without losing the rest of the feed.

type Raw = Record<string, unknown>;

/** The region the dashboard covers. */
const REGION = { minLon: 90, maxLon: 150, minLat: -12, maxLat: 25 };

export const record = (v: unknown): Raw => (typeof v === 'object' && v !== null ? (v as Raw) : {});
export const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
export const text = (v: unknown): string | undefined =>
  typeof v === 'string' && v.trim() ? v.trim() : undefined;
export const num = (v: unknown): number | undefined =>
  typeof v === 'number' && Number.isFinite(v) ? v : undefined;

/** Feeds that omit the time zone: GDACS uses UTC, data.gov.my uses Malaysian time. */
export function isoTime(v: unknown, offset: 'Z' | '+08:00'): string | undefined {
  const raw = text(v);
  if (!raw) return undefined;
  const hasZone = /(Z|[+-]\d\d:\d\d)$/.test(raw);
  const date = new Date(raw.replace(' ', 'T') + (hasZone ? '' : offset));
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

/** A point inside the region, or null when it is missing, invalid or elsewhere. */
export function regionPoint(lat: unknown, lon: unknown): GeoPoint | null {
  const la = num(lat);
  const lo = num(lon);
  if (la === undefined || lo === undefined) return null;
  const inside =
    lo >= REGION.minLon && lo <= REGION.maxLon && la >= REGION.minLat && la <= REGION.maxLat;
  return inside ? { lat: la, lon: lo } : null;
}

/** GeoJSON order is [lon, lat], the reverse of everything else in the app. */
export function geoJsonPoint(geometry: unknown): GeoPoint | null {
  const [lon, lat] = list(record(geometry)['coordinates']);
  return regionPoint(lat, lon);
}

export const isPresent = <T>(v: T | null | undefined): v is T => v != null;
