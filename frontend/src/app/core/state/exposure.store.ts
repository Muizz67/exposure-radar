import { Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { EMPTY, catchError, debounceTime, filter, retry, switchMap, timer } from 'rxjs';
import { API_CONFIG } from '../config/api-config';
import { ExposureApi, apiErrorMessage } from '../api/exposure.api';
import type {
  ExposureEvent,
  ExposureRequest,
  ExposureResponse,
  FloodZone,
  LatLon,
  MetaResponse,
  ProductType,
} from '../api/exposure.types';
import { trackAt } from '../../shared/utils/geo/track';

// SHARED STORE: the public API below is frozen after Phase 1 (plan Task F3).
// Dev B owns the fetch pipeline internals from Task B1 (debounce, error handling, fixtures).

export type Mode = 'typhoon' | 'flood';
export type CentreSource = { kind: 'track' } | { kind: 'city'; name: string } | { kind: 'custom'; point: LatLon };
export interface UiFilters {
  types: ProductType[];
  country: string | null;
  minInsured: number;
}
export type LoadStatus = 'idle' | 'loading' | 'ok' | 'error';

const DEFAULTS = {
  mode: 'typhoon' as Mode,
  trackHour: 18,
  centreSource: { kind: 'track' } as CentreSource,
  radiusKm: 100,
  floodZoneId: 'klang',
  filters: { types: [], country: null, minInsured: 0 } as UiFilters,
  thresholdRm: 150_000_000,
};
export const RADIUS_MIN_KM = 10;
export const RADIUS_MAX_KM = 300;
export const TRACK_MAX_HOUR = 48;
const META_RETRY_MS = 5000;

@Injectable({ providedIn: 'root' })
export class ExposureStore {
  private readonly api = inject(ExposureApi);

  readonly meta = signal<MetaResponse | null>(null);
  private readonly _mode = signal<Mode>(DEFAULTS.mode);
  private readonly _trackHour = signal(DEFAULTS.trackHour);
  private readonly _centreSource = signal<CentreSource>(DEFAULTS.centreSource);
  private readonly _radiusKm = signal(DEFAULTS.radiusKm);
  /** null = the default zone from meta. */
  private readonly _floodZone = signal<FloodZone | null>(null);
  private readonly _filters = signal<UiFilters>(DEFAULTS.filters);
  private readonly _thresholdRm = signal(DEFAULTS.thresholdRm);

  readonly mode = this._mode.asReadonly();
  readonly trackHour = this._trackHour.asReadonly();
  readonly centreSource = this._centreSource.asReadonly();
  readonly radiusKm = this._radiusKm.asReadonly();
  readonly filters = this._filters.asReadonly();
  readonly thresholdRm = this._thresholdRm.asReadonly();

  readonly floodZone = computed<FloodZone | null>(
    () => this._floodZone() ?? this.meta()?.flood_zones.find((z) => z.id === DEFAULTS.floodZoneId) ?? null,
  );

  readonly centre = computed<LatLon | null>(() => {
    const meta = this.meta();
    const src = this._centreSource();
    if (src.kind === 'custom') return src.point;
    if (!meta) return null;
    if (src.kind === 'track') return trackAt(meta.forecast_track, this._trackHour());
    const city = meta.cities.find((c) => c.name === src.name);
    return city ? { lat: city.lat, lon: city.lon } : null;
  });

  readonly event = computed<ExposureEvent | null>(() => {
    if (this._mode() === 'flood') {
      const zone = this.floodZone();
      return zone ? { kind: 'polygon', points: zone.points } : null;
    }
    const center = this.centre();
    return center ? { kind: 'circle', center, radius_km: this._radiusKm() } : null;
  });

  readonly request = computed<ExposureRequest | null>(() => {
    const event = this.event();
    if (!event || !this.meta()) return null;
    const f = this._filters();
    return {
      event,
      filters: { product_types: f.types, countries: f.country ? [f.country] : [], min_insured: f.minInsured },
      city_threshold: this._thresholdRm(),
      top_n: 10,
      warn_limit: 50,
    };
  });

  readonly result = signal<ExposureResponse | null>(null);
  readonly status = signal<LoadStatus>('idle');
  readonly error = signal<string | null>(null);

  constructor() {
    this.loadMeta();
    this.recalculateOnChange();
  }

  /** Nothing can be calculated without meta, so keep trying until the backend answers. */
  private loadMeta(): void {
    this.api
      .meta()
      .pipe(
        retry({
          delay: () => {
            this.fail('Could not load scenario data');
            return timer(META_RETRY_MS);
          },
        }),
        takeUntilDestroyed(),
      )
      .subscribe((meta) => this.meta.set(meta));
  }

  /**
   * Debounce groups a fast drag into one call; switchMap cancels a call that a newer one replaces.
   * catchError sits inside switchMap so a failed call doesn't stop later ones. `result` is left
   * alone on failure: the last good numbers stay on screen.
   */
  private recalculateOnChange(): void {
    toObservable(this.request)
      .pipe(
        filter((request) => request !== null),
        debounceTime(API_CONFIG.backend.debounceMs),
        switchMap((request) => {
          this.status.set('loading');
          return this.api.exposure(request).pipe(
            catchError((err: unknown) => {
              this.fail(apiErrorMessage(err));
              return EMPTY;
            }),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe((result) => {
        this.result.set(result);
        this.status.set('ok');
        this.error.set(null);
      });
  }

  private fail(message: string): void {
    this.status.set('error');
    this.error.set(message);
  }

  setMode(m: Mode): void {
    this._mode.set(m);
  }

  /** Moving the timeline snaps the centre back onto the forecast track. */
  setTrackHour(h: number): void {
    this._trackHour.set(Math.min(TRACK_MAX_HOUR, Math.max(0, Math.round(h))));
    this._centreSource.set({ kind: 'track' });
  }

  setCentre(s: CentreSource): void {
    this._centreSource.set(s);
  }

  setRadius(km: number): void {
    if (!Number.isFinite(km)) return;
    this._radiusKm.set(Math.min(RADIUS_MAX_KM, Math.max(RADIUS_MIN_KM, km)));
  }

  setFloodZone(z: FloodZone): void {
    this._floodZone.set(z);
  }

  setFilters(patch: Partial<UiFilters>): void {
    this._filters.update((f) => ({ ...f, ...patch }));
  }

  clearFilters(): void {
    this._filters.set(DEFAULTS.filters);
  }

  /** Ignores NaN and non-positive values so a half-typed input never breaks the request. */
  setThreshold(rm: number): void {
    if (Number.isFinite(rm) && rm > 0) this._thresholdRm.set(rm);
  }

  /** "Use as storm": run the simulator on an event from a live alert. */
  useEvent(e: ExposureEvent, label: string): void {
    if (e.kind === 'circle') {
      this._mode.set('typhoon');
      this._centreSource.set({ kind: 'custom', point: e.center });
      this.setRadius(e.radius_km);
    } else {
      this._mode.set('flood');
      this._floodZone.set({ id: 'alert', name: label, subtitle: 'From live alert', points: e.points });
    }
  }

  reset(): void {
    this._mode.set(DEFAULTS.mode);
    this._trackHour.set(DEFAULTS.trackHour);
    this._centreSource.set(DEFAULTS.centreSource);
    this._radiusKm.set(DEFAULTS.radiusKm);
    this._floodZone.set(null);
    this._filters.set(DEFAULTS.filters);
    this._thresholdRm.set(DEFAULTS.thresholdRm);
  }
}
