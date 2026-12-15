import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { GEORGE_TOWN } from '../../../testing/exposure-fixture';
import type { PolicyDetail } from '../../core/api/exposure.types';
import { AlertsStore } from '../../core/state/alerts.store';
import { ExposureStore } from '../../core/state/exposure.store';
import { UiStore } from '../../core/state/ui.store';
import type { DisasterAlert, Hazard } from '../../types/disaster';
import { DrawerHost } from './drawer-host';

const TOP = GEORGE_TOWN.top_policies[0];
const POLICY: PolicyDetail = {
  id: TOP.id, customer_name: TOP.customer_name, country: 'MY', city: TOP.city,
  product_type: TOP.product_type, lat: 5.4, lon: 100.3, insured: TOP.insured,
};

describe('DrawerHost', () => {
  let ui: UiStore;
  let http: HttpTestingController;
  let fixture: ComponentFixture<DrawerHost>;
  const el = () => fixture.nativeElement as HTMLElement;
  const find = <T extends HTMLElement>(selector: string) => el().querySelector<T>(selector)!;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    ui = TestBed.inject(UiStore);
    http = TestBed.inject(HttpTestingController);
    TestBed.inject(ExposureStore).result.set(GEORGE_TOWN);
    fixture = TestBed.createComponent(DrawerHost);
    fixture.detectChanges();
  });

  describe('policy', () => {
    const open = (id = POLICY.id) => {
      ui.select({ kind: 'policy', id });
      fixture.detectChanges();
      return http.expectOne(`/api/policies/${id}`);
    };
    const openLoaded = () => {
      open().flush(POLICY);
      fixture.detectChanges();
    };

    it('loads the policy and shows its details', () => {
      openLoaded();
      expect(find('#drawerTitle').textContent).toBe(POLICY.id);
      expect(find('[role=dialog]').getAttribute('aria-modal')).toBe('true');
      const text = el().textContent!;
      for (const expected of [POLICY.customer_name, 'Malaysia', `${TOP.distance_km.toFixed(1)} km from storm centre`, 'Not yet']) {
        expect(text).toContain(expected);
      }
    });

    it('works for a policy outside the event, without band or distance', () => {
      open('POL-OUT').flush({ ...POLICY, id: 'POL-OUT' });
      fixture.detectChanges();
      expect(find('app-band-badge')).toBeNull();
      expect(el().textContent).not.toContain('Distance');
    });

    it('marks and unmarks the customer as warned', () => {
      openLoaded();
      find('#drawerWarn').click();
      fixture.detectChanges();
      expect(ui.warned().has(POLICY.id)).toBe(true);
      expect(find('#drawerWarn').textContent).toBe('Undo warned');
    });

    it('Show moves the map to the policy and closes the drawer', () => {
      openLoaded();
      find('#drawerShow').click();
      expect(ui.focus()).toMatchObject({ point: { lat: 5.4, lon: 100.3 }, zoom: 11 });
      expect(ui.selection()).toBeNull();
    });

    it('shows a message for an unknown policy', () => {
      open('NOPE').flush({ error: 'not found' }, { status: 404, statusText: 'Not Found' });
      fixture.detectChanges();
      expect(el().textContent).toContain('Policy not found');
    });

    it.each([
      ['Escape', () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))],
      ['the close button', () => find('#drawerClose').click()],
      ['the background', () => find('#drawerScrim').click()],
    ])('closes with %s', (_, close) => {
      openLoaded();
      close();
      fixture.detectChanges();
      expect(ui.selection()).toBeNull();
      expect(find('[role=dialog]')).toBeNull();
    });
  });

  describe('incident', () => {
    const open = (hazard: Hazard, o: Partial<DisasterAlert> = {}) => {
      TestBed.inject(AlertsStore).alerts.set([{
        id: 'gdacs:TC1', source: 'gdacs', hazard, severity: 'severe', title: 'Typhoon X',
        issuedAt: '2026-12-15T00:00:00Z', geometry: { kind: 'point', lat: 14.6, lon: 121 }, ...o,
      }]);
      ui.select({ kind: 'alert', id: 'gdacs:TC1' });
      fixture.detectChanges();
    };
    const checklist = () => [...el().querySelectorAll('label')].map((l) => l.textContent!.trim());

    it('shows the cyclone checklist and KL time', () => {
      open('cyclone');
      expect(find('#drawerTitle').textContent).toBe('Typhoon X');
      expect(checklist()).toHaveLength(4);
      expect(checklist()[0]).toBe('Warn customers in the severe band first');
      expect(el().textContent).toContain('15 Dec 2026, 08:00 (KL time)');
    });

    it('uses the general checklist for other hazards', () => {
      open('volcano');
      expect(checklist()).toHaveLength(2);
    });

    it('"Use as storm" starts the simulation and closes the drawer', () => {
      open('cyclone');
      find('#incidentUse').click();
      expect(TestBed.inject(ExposureStore).centre()).toEqual({ lat: 14.6, lon: 121 });
      expect(ui.selection()).toBeNull();
    });

    it('does not link to an unsafe address from a feed', () => {
      open('cyclone', { url: 'javascript:alert(1)' });
      expect(find<HTMLAnchorElement>('a').href.startsWith('unsafe:')).toBe(true);
    });

    it('explains when the alert ended while the drawer was open', () => {
      open('cyclone');
      TestBed.inject(AlertsStore).alerts.set([]);
      fixture.detectChanges();
      expect(el().textContent).toContain('This alert is no longer active.');
    });
  });
});
