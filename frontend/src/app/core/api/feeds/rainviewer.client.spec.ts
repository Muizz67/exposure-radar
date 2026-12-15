import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { RainViewerClient } from './rainviewer.client';

const LIVE = { host: 'https://tilecache.rainviewer.com', radar: { past: [{ time: 1, path: '/v2/radar/a' }, { time: 2, path: '/v2/radar/b' }] } };

describe('RainViewerClient', () => {
  let client: RainViewerClient;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    client = TestBed.inject(RainViewerClient);
    http = TestBed.inject(HttpTestingController);
  });

  it('does nothing until started', () => {
    http.expectNone('/ext/rainviewer/public/weather-maps.json');
    expect(client.status().state).toBe('disabled');
  });

  it('loads live frames through the same-origin proxy', () => {
    client.start();
    client.start(); // idempotent
    http.expectOne('/ext/rainviewer/public/weather-maps.json').flush(LIVE);
    expect(client.frames()).toEqual({ host: LIVE.host, frames: LIVE.radar.past });
    expect(client.status()).toMatchObject({ source: 'rainviewer', state: 'live' });
  });

  it('falls back to the saved snapshot when the feed is down', () => {
    client.start();
    http.expectOne('/ext/rainviewer/public/weather-maps.json').flush('down', { status: 502, statusText: 'Bad Gateway' });
    http.expectOne('/fixtures/live/rainviewer.json').flush(LIVE);
    expect(client.frames().frames).toHaveLength(2);
    expect(client.status().state).toBe('fallback');
  });

  it('reports an error when both feed and snapshot fail', () => {
    client.start();
    http.expectOne('/ext/rainviewer/public/weather-maps.json').flush('down', { status: 502, statusText: 'Bad Gateway' });
    http.expectOne('/fixtures/live/rainviewer.json').flush('missing', { status: 404, statusText: 'Not Found' });
    expect(client.frames().frames).toEqual([]);
    expect(client.status().state).toBe('error');
  });
});
