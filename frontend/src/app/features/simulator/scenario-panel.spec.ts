import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { DESIGN_META } from '../../../testing/design-meta';
import { ExposureStore } from '../../core/state/exposure.store';
import { ScenarioPanel } from './scenario-panel';

describe('ScenarioPanel', () => {
  let fixture: ComponentFixture<ScenarioPanel>;
  let store: ExposureStore;
  let el: HTMLElement;
  const q = <T extends Element>(sel: string) => el.querySelector(sel) as T;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    store = TestBed.inject(ExposureStore);
    TestBed.inject(HttpTestingController).expectOne('/api/meta').flush(DESIGN_META);
    fixture = TestBed.createComponent(ScenarioPanel);
    el = fixture.nativeElement;
    fixture.detectChanges();
  });

  const setInput = (sel: string, value: string, event = 'input') => {
    const input = q<HTMLInputElement | HTMLSelectElement>(sel);
    input.value = value;
    input.dispatchEvent(new Event(event));
    fixture.detectChanges();
  };

  it('drives the radius from the slider and shows it', () => {
    setInput('#radius', '150');
    expect(store.radiusKm()).toBe(150);
    expect(q('#radiusOut').textContent!.trim()).toBe('150 km');
  });

  it('reads the threshold in RM millions and ignores 0', () => {
    setInput('#threshold', '0');
    expect(store.thresholdRm()).toBe(150_000_000);
    setInput('#threshold', '200');
    expect(store.thresholdRm()).toBe(200_000_000);
  });

  it('moves the centre to a chosen city', () => {
    setInput('#centreSelect', 'Kuala Lumpur', 'change');
    expect(store.centreSource()).toEqual({ kind: 'city', name: 'Kuala Lumpur' });
    expect(q('#centreCoords').textContent).toContain('3.14°N, 101.69°E');
  });

  it('shows the current centre coordinates on the track by default', () =>
    expect(q('#centreCoords').textContent).toContain('5.42°N, 100.30°E'));

  it('switches to flood mode: hides the radius, lists the four basins', () => {
    q<HTMLButtonElement>('[data-mode="flood"]').click();
    fixture.detectChanges();
    expect(store.mode()).toBe('flood');
    expect(q('#radius')).toBeNull();
    expect(el.querySelectorAll('[data-zone]')).toHaveLength(4);
    expect(q('[data-mode="flood"]').getAttribute('aria-pressed')).toBe('true');
  });

  it('selects a flood basin', () => {
    q<HTMLButtonElement>('[data-mode="flood"]').click();
    fixture.detectChanges();
    q<HTMLButtonElement>('[data-zone="muda"]').click();
    fixture.detectChanges();
    expect(store.floodZone()!.id).toBe('muda');
    expect(q('[data-zone="muda"]').getAttribute('aria-checked')).toBe('true');
  });

  it('resets the scenario', () => {
    setInput('#radius', '250');
    q<HTMLButtonElement>('#btnReset').click();
    fixture.detectChanges();
    expect(store.radiusKm()).toBe(100);
    expect(q<HTMLInputElement>('#radius').value).toBe('100');
  });
});
