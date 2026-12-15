import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { describe, expect, it } from 'vitest';
import { DESIGN_META } from '../../../testing/design-meta';
import type { ExposureResponse } from '../../core/api/exposure.types';
import { ExposureStore } from '../../core/state/exposure.store';
import { TopBar } from './top-bar';

describe('TopBar', () => {
  it('shows the scenario and, once a result arrives, the calculation time', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const store = TestBed.inject(ExposureStore);
    TestBed.inject(HttpTestingController).expectOne('/api/meta').flush(DESIGN_META);
    const fixture = TestBed.createComponent(TopBar);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('#scenarioLabel')!.textContent!.trim()).toBe('Typhoon · T+18h on forecast track · 100 km radius');
    expect(el.querySelector('#apiStatus')).toBeNull();

    store.result.set({ elapsed_ms: 5.4, portfolio_count: 5000 } as ExposureResponse);
    fixture.detectChanges();
    expect(el.querySelector('#apiStatus')!.textContent!.trim()).toBe('5.4 ms · 5,000 scanned');
  });
});
