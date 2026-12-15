import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { MapStore } from './map.store';

describe('MapStore', () => {
  let store: MapStore;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    store = TestBed.inject(MapStore);
    http = TestBed.inject(HttpTestingController);
  });

  it('loads all policy points once', () => {
    store.loadPoints();
    store.loadPoints();
    http.expectOne('/api/policies/points').flush([['P1', 5.4, 100.3, 1000, 'home']]);
    expect(store.points()).toEqual([['P1', 5.4, 100.3, 1000, 'home']]);
  });

  it('keeps an empty map when points fail to load', () => {
    store.loadPoints();
    http.expectOne('/api/policies/points').flush({ error: 'down' }, { status: 500, statusText: 'err' });
    expect(store.points()).toEqual([]);
    expect(store.pointsError()).toBe('Could not load policy locations');
  });

  it('toggles radar and remembers the frame', () => {
    expect(store.radarOn()).toBe(false);
    store.toggleRadar();
    expect(store.radarOn()).toBe(true);
    store.setRadarFrame(3);
    expect(store.radarFrame()).toBe(3);
  });
});
