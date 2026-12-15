import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import eonet from '../../../../public/fixtures/live/eonet.json';
import usgs from '../../../../public/fixtures/live/usgs.json';
import { feedUrl } from '../../core/config/api-config';
import { AlertsStore } from '../../core/state/alerts.store';
import { ExposureStore } from '../../core/state/exposure.store';
import { UiStore } from '../../core/state/ui.store';
import type { DisasterAlert } from '../../types/disaster';
import { AlertsTab } from './alerts-tab';
import { timeAgo } from './time-ago';

const NOW = new Date('2026-12-15T04:00:00Z');
const alert = (o: Partial<DisasterAlert>): DisasterAlert => ({
  id: 'usgs:1', source: 'usgs', hazard: 'earthquake', severity: 'severe', title: 'Quake',
  issuedAt: '2026-12-15T01:00:00.000Z', geometry: { kind: 'point', lat: 14.6, lon: 121 }, ...o,
});

describe('Live alerts', () => {
  let store: AlertsStore;
  let http: HttpTestingController;
  const state = (source: string) => store.statuses().find((s) => s.source === source)?.state;

  beforeEach(() => {
    vi.useFakeTimers({ now: NOW });
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    store = TestBed.inject(AlertsStore);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  it('polls each feed once, even if started twice', () => {
    store.start();
    store.start();
    expect(store.statuses().map((s) => s.state)).toEqual(['loading', 'loading', 'loading', 'loading']);
    http.expectOne(feedUrl('usgs', 'quakes'));
  });

  it('serves the saved copy when a feed is down, and says so', () => {
    store.start();
    http.expectOne(feedUrl('usgs', 'quakes')).flush(null, { status: 502, statusText: 'Bad Gateway' });
    http.expectOne('/fixtures/live/usgs.json').flush(usgs);
    expect(state('usgs')).toBe('fallback');
    expect(store.alerts().some((a) => a.source === 'usgs')).toBe(true);
  });

  it('reports an error when the saved copy is missing too, without affecting other feeds', () => {
    store.start();
    http.expectOne(feedUrl('usgs', 'quakes')).flush(null, { status: 502, statusText: 'Bad Gateway' });
    http.expectOne('/fixtures/live/usgs.json').flush(null, { status: 404, statusText: 'Not Found' });
    http.expectOne(feedUrl('eonet', 'events')).flush(eonet);
    expect(state('usgs')).toBe('error');
    expect(state('eonet')).toBe('live');
    expect(store.alerts().length).toBeGreaterThan(0);
  });

  it('marks a live feed as stale when it stops updating, and keeps its alerts', () => {
    store.start();
    http.expectOne(feedUrl('eonet', 'events')).flush(eonet);
    const before = store.alerts().length;
    vi.advanceTimersByTime(21 * 60_000); // EONET polls every 10 min; its second call never answers
    expect(state('eonet')).toBe('stale');
    expect(store.alerts()).toHaveLength(before);
  });

  it('sorts by severity, then newest, and drops expired alerts', () => {
    store.start();
    const at = (id: string, mag: number, time: string) => ({
      id, properties: { mag, time: Date.parse(time), title: id }, geometry: { coordinates: [101, 3] },
    });
    http.expectOne(feedUrl('usgs', 'quakes')).flush({
      features: [at('old', 5, '2026-12-13'), at('new', 5, '2026-12-14'), at('big', 7, '2026-12-12')],
    });
    const warning = (valid_to: string, title_en: string) => ({
      warning_issue: { title_en, issued: '2026-12-14T09:00:00' }, valid_to,
    });
    http.expectOne(feedUrl('datagovmy', 'warnings')).flush([
      warning('2026-12-14T10:00:00', 'Expired'), warning('2026-12-19T00:00:00', 'Rain'),
    ]);
    http.expectOne(feedUrl('datagovmy', 'floodStations')).flush([]);
    expect(store.alerts().map((a) => a.title)).toEqual(['big', 'new', 'old', 'Rain']);
  });

  describe('tab', () => {
    const render = (...alerts: DisasterAlert[]) => {
      store.alerts.set(alerts);
      const fixture = TestBed.createComponent(AlertsTab);
      fixture.detectChanges();
      return { fixture, el: fixture.nativeElement as HTMLElement };
    };

    it('filters by severity', () => {
      const { fixture, el } = render(alert({}), alert({ id: 'usgs:2', severity: 'minor', title: 'Small' }));
      el.querySelector<HTMLElement>('[data-severity=severe]')!.click();
      fixture.detectChanges();
      expect(store.visibleAlerts().map((a) => a.severity)).toEqual(['severe']);
      expect(el.textContent).not.toContain('Small');
    });

    it('"Use as storm" runs the simulator on the alert and opens the breakdown', () => {
      const useEvent = vi.spyOn(TestBed.inject(ExposureStore), 'useEvent');
      const ui = TestBed.inject(UiStore);
      ui.setTab('alerts');
      render(alert({})).el.querySelector<HTMLElement>('[data-use]')!.click();
      expect(useEvent).toHaveBeenCalledWith({ kind: 'circle', center: { lat: 14.6, lon: 121 }, radius_km: 150 }, 'Quake');
      expect(ui.tab()).toBe('breakdown');
    });

    it('disables "Use as storm" for a warning without a location', () => {
      const { el } = render(alert({ geometry: { kind: 'none' } }));
      expect(el.querySelector<HTMLButtonElement>('[data-use]')!.disabled).toBe(true);
    });

    it('shows an empty state', () => {
      expect(render().el.textContent).toContain('No active alerts in region');
    });
  });

  it('timeAgo makes old data look old', () => {
    expect(timeAgo('2026-12-15T01:00:00Z')).toBe('3 hours ago');
    expect(timeAgo('2024-02-23T06:45:00Z')).toBe('2 years ago');
    expect(timeAgo('2026-12-15T03:59:40Z')).toBe('just now');
  });
});
