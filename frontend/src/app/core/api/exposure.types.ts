// TypeScript mirror of the API contract: docs/architecture.md §3 as amended by §3.1.
// Field names are snake_case on purpose: they must match the JSON byte-for-byte.
// SHARED FILE: change only by a small PR both frontend devs approve.

export type ProductType = 'home' | 'shop' | 'car';
export type Band = 'severe' | 'high' | 'moderate';
export type CountryCode = 'MY' | 'SG' | 'TH' | 'ID';

export interface LatLon {
  lat: number;
  lon: number;
}

export type ExposureEvent =
  | { kind: 'circle'; center: LatLon; radius_km: number }
  | { kind: 'polygon'; points: LatLon[] };

export interface ExposureFilters {
  countries?: string[];
  product_types?: ProductType[];
  cities?: string[];
  min_insured?: number;
}

export interface ExposureRequest {
  event: ExposureEvent;
  filters?: ExposureFilters;
  city_threshold?: number;
  top_n?: number;
  warn_limit?: number;
}

export interface Breakdown {
  key: string;
  count: number;
  insured: number;
}

export interface CityBreakdown extends Breakdown {
  country: string;
}

export interface TopPolicy {
  id: string;
  customer_name: string;
  city: string;
  country: string;
  product_type: ProductType;
  insured: number;
  distance_km: number;
  band: Band;
}

export interface WarnListEntry {
  id: string;
  customer_name: string;
  city: string;
  country: string;
  product_type: ProductType;
  distance_km: number;
  insured: number;
  band: Band;
}

export interface CityAlert {
  city: string;
  country: string;
  insured: number;
  threshold: number;
}

export interface ExposureResponse {
  currency: 'MYR';
  affected_count: number;
  total_insured: number;
  severe_count: number;
  severe_insured: number;
  portfolio_count: number;
  portfolio_insured: number;
  by_country: Breakdown[];
  by_type: Breakdown[];
  by_city: CityBreakdown[];
  top_policies: TopPolicy[];
  /** Sorted band → distance → insured desc → id; truncated to warn_limit. */
  warn_list: WarnListEntry[];
  city_alerts: CityAlert[];
  affected: [id: string, band: Band][];
  elapsed_ms: number;
}

export interface CityMeta extends LatLon {
  name: string;
  country: string;
}

export interface ForecastTrack {
  /** ISO-8601 with offset, e.g. 2026-12-15T12:00:00+08:00 */
  start: string;
  step_hours: number;
  points: LatLon[];
}

export interface FloodZone {
  id: string;
  name: string;
  subtitle: string;
  points: LatLon[];
}

export interface EventPreset {
  name: string;
  event: ExposureEvent;
}

export interface MetaResponse {
  countries: string[];
  cities: CityMeta[];
  product_types: ProductType[];
  presets: EventPreset[];
  default_city_threshold: number;
  forecast_track: ForecastTrack;
  flood_zones: FloodZone[];
}

/** GET /api/policies/points row. */
export type PolicyPoint = [id: string, lat: number, lon: number, insured: number, type: ProductType];

/** GET /api/policies/{id} */
export interface PolicyDetail {
  id: string;
  customer_name: string;
  country: string;
  city: string;
  product_type: ProductType;
  lat: number;
  lon: number;
  insured: number;
}

export interface HealthResponse {
  status: 'ok';
  policies: number;
}

/** Every 4xx from the backend. */
export interface ApiError {
  error: string;
}
