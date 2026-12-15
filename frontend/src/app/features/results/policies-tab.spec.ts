import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import points from '../../../../public/fixtures/points.json';
import { EMPTY_RESULT, GEORGE_TOWN } from '../../../testing/exposure-fixture';
import { ExposureStore } from '../../core/state/exposure.store';
import { UiStore } from '../../core/state/ui.store';
import { KpiTiles } from './kpi-tiles';
import { PoliciesTab } from './policies-tab';
import { PolicyListStore } from './policy-list.store';

const POINTS_URL = '/api/policies/points';
const AFFECTED = new Set(GEORGE_TOWN.affected.map(([id]) => id));

describe('Policies tab', () => {
  let store: ExposureStore;
  let http: HttpTestingController;
  let fixture: ComponentFixture<PoliciesTab>;
  const el = () => fixture.nativeElement as HTMLElement;
  const click = (selector: string) => {
    el().querySelector<HTMLElement>(selector)!.click();
    fixture.detectChanges();
  };
  const ids = () => [...el().querySelectorAll<HTMLElement>('li [data-id]')].map((b) => b.dataset['id']!);
  const setResult = (r: typeof GEORGE_TOWN) => {
    store.result.set(r);
    fixture.componentRef.setInput('result', r);
    fixture.detectChanges();
  };
  const flushPoints = () => {
    http.expectOne(POINTS_URL).flush(points);
    fixture.detectChanges();
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    store = TestBed.inject(ExposureStore);
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(PoliciesTab);
    setResult(GEORGE_TOWN);
  });

  it('starts on the Top 10 and loads the portfolio only when needed', () => {
    expect(el().querySelectorAll('tbody tr')).toHaveLength(10);
    http.expectNone(POINTS_URL);
  });

  it('lists affected and unaffected policies, which add up to the portfolio', () => {
    expect(el().textContent).toContain('Affected (1,104)');
    expect(el().textContent).toContain('Unaffected (3,896)');

    click('[data-view=affected]');
    flushPoints();
    expect(ids()).toHaveLength(50);
    expect(ids()[0]).toBe(GEORGE_TOWN.top_policies[0].id);
    expect(ids().every((id) => AFFECTED.has(id))).toBe(true);
    expect(el().querySelector('#policyCount')!.textContent).toBe('Showing 50 of 1,104');

    click('[data-view=unaffected]');
    http.expectNone(POINTS_URL);
    expect(ids().some((id) => AFFECTED.has(id))).toBe(false);
    expect(el().querySelector('#policyCount')!.textContent).toBe('Showing 50 of 3,896');
  });

  it('shows more on request, and starts over when the list changes', () => {
    click('[data-view=affected]');
    flushPoints();
    click('[data-more]');
    expect(ids()).toHaveLength(100);
    click('[data-view=unaffected]');
    expect(ids()).toHaveLength(50);
  });

  it('follows the storm: every policy is unaffected when nothing is hit', () => {
    click('[data-view=unaffected]');
    flushPoints();
    setResult(EMPTY_RESULT);
    expect(el().querySelector('#policyCount')!.textContent).toBe('Showing 50 of 5,000');
    click('[data-view=affected]');
    expect(el().textContent).toContain('No policies to show');
    click('[data-view=top]');
    expect(el().textContent).toContain('No policies in this event');
  });

  it('opens the policy drawer', () => {
    click('[data-view=unaffected]');
    flushPoints();
    const [id] = ids();
    click('li [data-id]');
    expect(TestBed.inject(UiStore).selection()).toEqual({ kind: 'policy', id });
  });

  it('explains that filtered-out policies count as unaffected', () => {
    click('[data-view=unaffected]');
    flushPoints();
    expect(el().textContent).not.toContain('removed by your filters');
    store.setFilters({ types: ['shop'] });
    fixture.detectChanges();
    expect(el().textContent).toContain('removed by your filters');
  });

  it('can retry after a failed load', () => {
    click('[data-view=affected]');
    http.expectOne(POINTS_URL).flush(null, { status: 500, statusText: 'err' });
    fixture.detectChanges();
    expect(el().querySelector('[role=alert]')).not.toBeNull();
    click('[data-retry]');
    flushPoints();
    expect(ids()).toHaveLength(50);
  });

  it('the "Policies affected" tile opens the affected list', () => {
    const tiles = TestBed.createComponent(KpiTiles);
    tiles.componentRef.setInput('result', GEORGE_TOWN);
    tiles.componentRef.setInput('limitRm', 150e6);
    tiles.detectChanges();
    (tiles.nativeElement as HTMLElement).querySelector<HTMLElement>('#viewPolicies')!.click();
    expect(TestBed.inject(UiStore).tab()).toBe('top');
    expect(TestBed.inject(PolicyListStore).view()).toBe('affected');
  });
});
