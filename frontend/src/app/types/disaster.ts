// Unified UI schema for live disaster feeds.
// Every feed client (core/api/feeds) normalises its raw DTOs into DisasterAlert,
// so map layers, alert cards and "Use as storm" never know which feed an alert came from.

export type FeedSource = 'gdacs' | 'usgs' | 'datagovmy' | 'eonet' | 'metmalaysia';

export type Hazard = 'cyclone' | 'flood' | 'earthquake' | 'heavy_rain' | 'wind' | 'volcano' | 'wildfire' | 'other';

/**
 * Severity mapping used by normalisers:
 * - GDACS alertlevel: Green → minor, Orange → moderate, Red → severe
 * - USGS magnitude: < 5 → minor, 5–6.4 → moderate, ≥ 6.5 → severe
 * - data.gov.my flood water_level_indicator: ALERT → minor, WARNING → moderate, DANGER → severe
 * - data.gov.my weather warnings: info, unless the heading says the warning category is severe
 */
export type Severity = 'info' | 'minor' | 'moderate' | 'severe';

export interface GeoPoint {
  lat: number;
  lon: number;
}

export type AlertGeometry =
  | ({ kind: 'point' } & GeoPoint)
  | ({ kind: 'circle'; radiusKm: number } & GeoPoint)
  | { kind: 'polygon'; points: GeoPoint[] }
  /** Area-wide warnings with no usable shape (e.g. "Malaysian waters"). Listed, not mapped. */
  | { kind: 'none' };

export interface Magnitude {
  value: number;
  unit: 'Mw' | 'kmh' | 'mm' | 'category' | 'm';
}

export interface DisasterAlert {
  /** `${source}:${sourceId}`, unique across all feeds. */
  id: string;
  source: FeedSource;
  hazard: Hazard;
  severity: Severity;
  title: string;
  description?: string;
  /** ISO-8601 UTC. */
  issuedAt: string;
  /** ISO-8601 UTC. */
  expiresAt?: string;
  geometry: AlertGeometry;
  magnitude?: Magnitude;
  /** ISO-2 where the feed provides it. */
  country?: string;
  /** Link back to the source: also serves as attribution. */
  url?: string;
}

export type FeedId = FeedSource | 'rainviewer';

/**
 * - loading: first fetch in flight
 * - live: last fetch succeeded within 2× pollMs
 * - stale: last success older than 2× pollMs (showing last good data)
 * - fallback: upstream failed before any success; serving public/fixtures/live
 * - error: upstream failed and no fixture is available
 * - disabled: turned off in config/environment
 */
export type FeedState = 'loading' | 'live' | 'stale' | 'fallback' | 'error' | 'disabled';

export interface FeedStatus {
  source: FeedId;
  state: FeedState;
  /** ISO-8601 UTC. */
  lastSuccessAt?: string;
  message?: string;
}

/** One RainViewer radar frame; tile URL = `${host}${path}/256/{z}/{x}/{y}/2/1_1.png`. */
export interface RadarFrame {
  /** Unix seconds. */
  time: number;
  path: string;
}
