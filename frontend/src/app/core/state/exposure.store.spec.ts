import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DESIGN_META } from '../../../testing/design-meta';
import type { ExposureResponse } from '../api/exposure.types';
import { ExposureStore } from './exposure.store';

const KLANG = DESIGN_META.flood_zones.find((z) => z.id === 'klang')!;

describe('ExposureStore', () => {
  let store: ExposureStore;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    store = TestBed.inject(ExposureStore);
    TestBed.inject(HttpTestingController).expectOne('/api/meta').flush(DESIGN_META);
  });

  it('has no request until meta has loaded', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    expect(TestBed.inject(ExposureStore).request()).toBeNull();
  });

  it('builds the default request: forecast track at T+18h, 100 km, RM 150M limit', () => {
    expect(store.request()).toEqual({
      event: { kind: 'circle', center: { lat: 5.42, lon: 100.3 }, radius_km: 100 },
      filters: { product_types: [], countries: [], min_insured: 0 },
      city_threshold: 150_000_000,
      top_n: 10,
      warn_limit: 50,
    });
  });

  it('clamps the radius to the slider range 10..300', () => {
    store.setRadius(999);
    expect(store.radiusKm()).toBe(300);
    store.setRadius(1);
    expect(store.radiusKm()).toBe(10);
  });

  it('ignores invalid thresholds', () => {
    store.setThreshold(0);
    store.setThreshold(-5);
    store.setThreshold(NaN);
    expect(store.thresholdRm()).toBe(150_000_000);
    store.setThreshold(200_000_000);
    expect(store.thresholdRm()).toBe(200_000_000);
  });

  it('moves the centre along the track when the hour changes', () => {
    store.setCentre({ kind: 'city', name: 'Ipoh' });
    store.setTrackHour(0);
    expect(store.centreSource()).toEqual({ kind: 'track' });
    expect(store.centre()).toEqual({ lat: 6.45, lon: 98.55 });
  });

  it('uses a city centre from meta', () => {
    store.setCentre({ kind: 'city', name: 'Kuala Lumpur' });
    expect(store.centre()).toEqual({ lat: 3.14, lon: 101.69 });
  });

  it('flood mode sends the selected zone polygon (Klang by default)', () => {
    store.setMode('flood');
    expect(store.request()!.event).toEqual({ kind: 'polygon', points: KLANG.points });
  });

  it('maps filters to the contract', () => {
    store.setFilters({ types: ['shop'], country: 'MY', minInsured: 1_000_000 });
    expect(store.request()!.filters).toEqual({ product_types: ['shop'], countries: ['MY'], min_insured: 1_000_000 });
    store.clearFilters();
    expect(store.request()!.filters).toEqual({ product_types: [], countries: [], min_insured: 0 });
  });

  it('useEvent(circle) switches to a custom typhoon centre with that radius', () => {
    store.setMode('flood');
    store.useEvent({ kind: 'circle', center: { lat: 14.6, lon: 121 }, radius_km: 150 }, 'Typhoon X');
    expect(store.mode()).toBe('typhoon');
    expect(store.centre()).toEqual({ lat: 14.6, lon: 121 });
    expect(store.radiusKm()).toBe(150);
  });

  it('useEvent(polygon) switches to flood mode with an ad-hoc zone', () => {
    const points = KLANG.points.slice(0, 3);
    store.useEvent({ kind: 'polygon', points }, 'Flood alert');
    expect(store.mode()).toBe('flood');
    expect(store.floodZone()).toEqual({ id: 'alert', name: 'Flood alert', subtitle: 'From live alert', points });
  });

  it('reset restores the defaults', () => {
    store.setRadius(250);
    store.setMode('flood');
    store.reset();
    expect(store.radiusKm()).toBe(100);
    expect(store.mode()).toBe('typhoon');
    expect(store.trackHour()).toBe(18);
  });
});

describe('ExposureStore request pipeline', () => {
  const DEBOUNCE_MS = 150;
  const response = (affected_count: number) => ({ affected_count }) as ExposureResponse;
  let store: ExposureStore;
  let http: HttpTestingController;

  /** Runs pending signal effects, then moves the clock. */
  const wait = (ms: number) => {
    TestBed.tick();
    vi.advanceTimersByTime(ms);
  };
  const nextCall = () => {
    wait(DEBOUNCE_MS);
    return http.expectOne('/api/exposure');
  };

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    store = TestBed.inject(ExposureStore);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => {
    http.verify();
    vi.useRealTimers();
  });

  const loadFirstResult = () => {
    http.expectOne('/api/meta').flush(DESIGN_META);
    nextCall().flush(response(1104));
  };

  it('loads the first result and reports progress', () => {
    http.expectOne('/api/meta').flush(DESIGN_META);
    const call = nextCall();
    expect(store.status()).toBe('loading');
    call.flush(response(1104));
    expect(store.status()).toBe('ok');
    expect(store.result()!.affected_count).toBe(1104);
  });

  it('cancels the stale request when the radius changes again', () => {
    loadFirstResult();
    store.setRadius(120);
    const first = nextCall();
    store.setRadius(200);
    const second = nextCall();
    expect(first.cancelled).toBe(true);
    second.flush(response(2000));
    expect(store.result()!.affected_count).toBe(2000);
  });

  it('turns a fast drag into one request with the last radius', () => {
    loadFirstResult();
    for (const km of [110, 120, 130, 140, 150]) {
      store.setRadius(km);
      wait(30);
    }
    const call = nextCall();
    expect(call.request.body.event.radius_km).toBe(150);
    call.flush(response(1));
  });

  it('keeps the last good result on 400, shows the message, then recovers', () => {
    loadFirstResult();
    store.setRadius(120);
    nextCall().flush({ error: 'radius_km out of range' }, { status: 400, statusText: 'Bad Request' });
    expect(store.status()).toBe('error');
    expect(store.error()).toBe('radius_km out of range');
    expect(store.result()!.affected_count).toBe(1104);

    store.setRadius(130);
    nextCall().flush(response(1300));
    expect(store.status()).toBe('ok');
    expect(store.error()).toBeNull();
    expect(store.result()!.affected_count).toBe(1300);
  });

  it('retries meta when the backend is down at page load', () => {
    http.expectOne('/api/meta').flush(null, { status: 504, statusText: 'Gateway Timeout' });
    expect(store.status()).toBe('error');
    expect(store.error()).toBe('Could not load scenario data');
    wait(5000);
    loadFirstResult();
    expect(store.status()).toBe('ok');
    expect(store.error()).toBeNull();
  });
});
