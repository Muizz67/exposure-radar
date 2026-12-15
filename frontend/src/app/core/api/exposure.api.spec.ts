import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { API_CONFIG } from '../config/api-config';
import { ExposureApi, apiErrorMessage } from './exposure.api';
import type { ExposureRequest } from './exposure.types';

const REQUEST: ExposureRequest = {
  event: { kind: 'circle', center: { lat: 5.42, lon: 100.3 }, radius_km: 100 },
};

describe('ExposureApi', () => {
  let api: ExposureApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(ExposureApi);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('reads meta and points', () => {
    api.meta().subscribe();
    api.points().subscribe();
    expect(http.expectOne('/api/meta').request.method).toBe('GET');
    expect(http.expectOne('/api/policies/points').request.method).toBe('GET');
  });

  it('posts the exposure request as the body', () => {
    api.exposure(REQUEST).subscribe();
    const call = http.expectOne('/api/exposure');
    expect(call.request.method).toBe('POST');
    expect(call.request.body).toEqual(REQUEST);
  });

  it('reads one policy and escapes the id', () => {
    api.policy('POL-00001').subscribe();
    http.expectOne('/api/policies/POL-00001');
    api.policy('a/b').subscribe();
    http.expectOne('/api/policies/a%2Fb');
  });

  it('serves static files in offline mode', () => {
    const backend = API_CONFIG.backend as { useFixtures: boolean };
    backend.useFixtures = true;
    try {
      api.meta().subscribe();
      api.exposure(REQUEST).subscribe();
      http.expectOne(API_CONFIG.backend.fixtures.meta);
      expect(http.expectOne(API_CONFIG.backend.fixtures.exposure).request.method).toBe('GET');
    } finally {
      backend.useFixtures = false;
    }
  });
});

describe('apiErrorMessage', () => {
  const FALLBACK = 'Exposure service unavailable';

  it('uses the backend message', () => {
    const err = new HttpErrorResponse({ status: 400, error: { error: 'radius_km out of range' } });
    expect(apiErrorMessage(err)).toBe('radius_km out of range');
  });

  it('falls back when there is no usable message', () => {
    expect(apiErrorMessage(new HttpErrorResponse({ status: 504, error: 'Gateway Timeout' }))).toBe(
      FALLBACK,
    );
    expect(apiErrorMessage(new HttpErrorResponse({ status: 0, error: null }))).toBe(FALLBACK);
    // Angular reports invalid JSON as { error: SyntaxError, text }
    expect(
      apiErrorMessage(new HttpErrorResponse({ error: { error: new SyntaxError('x'), text: '<' } })),
    ).toBe(FALLBACK);
  });
});
