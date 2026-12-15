// TypeScript mirror of the Rust API contract: docs/architecture.md §3.
// Field names are snake_case on purpose: they must match the JSON byte-for-byte.
// Changing anything here is a 4-person conversation (architecture.md §8).

export type ProductType = 'home' | 'shop' | 'car';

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
}

export interface ExposureRequest {
  event: ExposureEvent;
  filters?: ExposureFilters;
  city_threshold_usd?: number;
  top_n?: number;
}

export interface Breakdown {
  key: string;
  count: number;
  insured_usd: number;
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
  insured_usd: number;
  distance_km: number | null;
}

export interface WarnListEntry {
  id: string;
  customer_name: string;
  city: string;
  distance_km: number | null;
  insured_usd: number;
}

export interface CityAlert {
  city: string;
  country: string;
  insured_usd: number;
  threshold_usd: number;
}

export interface ExposureResponse {
  affected_count: number;
  total_insured_usd: number;
  portfolio_count: number;
  portfolio_insured_usd: number;
  by_country: Breakdown[];
  by_type: Breakdown[];
  by_city: CityBreakdown[];
  top_policies: TopPolicy[];
  warn_list: WarnListEntry[];
  city_alerts: CityAlert[];
  affected_ids: string[];
  elapsed_ms: number;
}

export interface CityMeta extends LatLon {
  name: string;
  country: string;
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
  default_city_threshold_usd: number;
}

/** GET /api/policies/points row: [id, lat, lon, insured_usd, product_type] */
export type PolicyPoint = [id: string, lat: number, lon: number, insured_usd: number, type: ProductType];

export interface HealthResponse {
  status: 'ok';
  policies: number;
}

/** Every 400 from the backend. */
export interface ApiError {
  error: string;
}
