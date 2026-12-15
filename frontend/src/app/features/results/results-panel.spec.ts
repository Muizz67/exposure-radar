import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DESIGN_META } from '../../../testing/design-meta';
import { EMPTY_RESULT, GEORGE_TOWN } from '../../../testing/exposure-fixture';
import { AlertsStore } from '../../core/state/alerts.store';
import { ExposureStore } from '../../core/state/exposure.store';
import { UiStore } from '../../core/state/ui.store';
import { ThresholdBanner } from '../banner/threshold-banner';
import { ResultsPanel } from './results-panel';

describe('Results panel and banner', () => {
  let store: ExposureStore;
  let ui: UiStore;
  let panel: ComponentFixture<ResultsPanel>;
  let banner: ComponentFixture<ThresholdBanner>;

  const render = () => {
    panel.detectChanges();
    banner.detectChanges();
  };
  /** Visible text with whitespace collapsed. */
  const textOf = (f: ComponentFixture<unknown>) =>
    (f.nativeElement as HTMLElement).textContent!.replace(/\s+/g, ' ').trim();
  const find = <T extends HTMLElement>(selector: string) =>
    (panel.nativeElement as HTMLElement).querySelector<T>(selector)!;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    vi.spyOn(TestBed.inject(AlertsStore), 'start').mockImplementation(() => undefined);
    store = TestBed.inject(ExposureStore);
    ui = TestBed.inject(UiStore);
    TestBed.inject(HttpTestingController).expectOne('/api/meta').flush(DESIGN_META);
    store.result.set(GEORGE_TOWN);
    // TestBed keeps only the last component in the page, and checkboxes need that to fire events.
    banner = TestBed.createComponent(ThresholdBanner);
    panel = TestBed.createComponent(ResultsPanel);
    render();
  });

  it('shows the headline figures from the design', () => {
    const text = textOf(panel);
    for (const expected of [
      'Portfolio: 5,000 policies · RM 3.47B insured', '1,104', '22% of policies', 'RM 750.1M',
      '22% of insured value', 'RM 510.9M', '724 policies in the inner zone', 'of 5 cities hit · limit RM 150M',
    ]) {
      expect(text).toContain(expected);
    }
    expect(find('#kpiCities').textContent).toBe('1');
  });

  it('shows the limit banner, and its button opens the city breakdown', () => {
    expect((banner.nativeElement as HTMLElement).querySelector('#thresholdText')!.textContent).toBe(
      'Exposure limit passed in 1 city: George Town RM 293.9M (limit RM 150M per city)',
    );
    ui.setTab('top');
    ui.setGroupBy('type');
    (banner.nativeElement as HTMLElement).querySelector<HTMLElement>('#bannerView')!.click();
    expect(ui.tab()).toBe('breakdown');
    expect(ui.groupBy()).toBe('city');
  });

  it('handles an event that hits nothing', () => {
    store.result.set(EMPTY_RESULT);
    render();
    expect(find('#kpiCount').textContent).toBe('0');
    expect(textOf(panel)).not.toContain('NaN');
    expect(find('#emptyState')).not.toBeNull();
    expect(textOf(banner)).toBe('');
    ui.setTab('api');
    render();
    expect(find('#emptyState')).toBeNull();
  });

  it('keeps the numbers on screen and shows the error when the backend fails', () => {
    store.error.set('Exposure service unavailable');
    render();
    expect(find('#exposureError').textContent).toBe('Exposure service unavailable. Showing the last good numbers.');
    expect(find('#kpiCount').textContent).toBe('1,104');
  });

  it('filters by product, country and value, then clears', () => {
    const choose = (selector: string, value: string) => {
      const select = find<HTMLSelectElement>(selector);
      select.value = value;
      select.dispatchEvent(new Event('change'));
    };
    expect(find('#clearFilters')).toBeNull();
    find('[data-type=shop]').click();
    find('[data-type=car]').click();
    find('[data-type=car]').click();
    choose('#countryFilter', 'MY');
    choose('#minValue', '1000000');
    expect(store.filters()).toEqual({ types: ['shop'], country: 'MY', minInsured: 1_000_000 });
    render();
    expect(find('[data-type=shop]').getAttribute('aria-pressed')).toBe('true');

    find('#clearFilters').click();
    render();
    expect(store.filters()).toEqual({ types: [], country: null, minInsured: 0 });
    expect(find<HTMLSelectElement>('#countryFilter').value).toBe('');
    expect(find<HTMLSelectElement>('#minValue').value).toBe('0');
  });

  it('draws one bar per city, and the limit line only for cities', () => {
    expect(panel.nativeElement.querySelectorAll('app-breakdown-bars li')).toHaveLength(5);
    expect(textOf(panel)).toContain('Over limit · George Town');
    ui.setGroupBy('country');
    render();
    expect(textOf(panel)).toContain('Malaysia');
    expect(find('[data-limit]')).toBeNull();
  });

  it('lists the Top 10 and opens a policy by click or Enter', () => {
    ui.setTab('top');
    render();
    const rows = panel.nativeElement.querySelectorAll('tbody tr') as NodeListOf<HTMLElement>;
    expect(rows).toHaveLength(10);
    expect(rows[1].textContent).toContain('Severe');
    rows[0].click();
    expect(ui.selection()).toEqual({ kind: 'policy', id: GEORGE_TOWN.top_policies[0].id });
    rows[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(ui.selection()).toEqual({ kind: 'policy', id: GEORGE_TOWN.top_policies[1].id });
  });

  it('shows 40 customers to warn and counts the ones marked', () => {
    ui.setTab('warn');
    render();
    expect(panel.nativeElement.querySelectorAll('app-warn-list li')).toHaveLength(40);
    expect(textOf(panel)).toContain('Showing the first 40. Export CSV for all 1,104.');
    find<HTMLInputElement>('app-warn-list input').click();
    ui.toggleWarned('POL-NOT-AFFECTED');
    render();
    expect(find('#warnedText').textContent).toBe('1 of 1,104 marked as warned');
  });
});
