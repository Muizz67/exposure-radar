import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DESIGN_META } from '../../../testing/design-meta';
import { ExposureStore } from '../../core/state/exposure.store';
import { ForecastTimeline, PLAY_STEP_MS } from './forecast-timeline';

describe('ForecastTimeline', () => {
  let fixture: ComponentFixture<ForecastTimeline>;
  let store: ExposureStore;
  let el: HTMLElement;
  const playBtn = () => el.querySelector('#btnPlay') as HTMLButtonElement;

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    store = TestBed.inject(ExposureStore);
    TestBed.inject(HttpTestingController).expectOne('/api/meta').flush(DESIGN_META);
    fixture = TestBed.createComponent(ForecastTimeline);
    el = fixture.nativeElement;
    fixture.detectChanges();
  });
  afterEach(() => vi.useRealTimers());

  it('steps one hour every 220 ms while playing', () => {
    expect(PLAY_STEP_MS).toBe(220);
    playBtn().click();
    vi.advanceTimersByTime(220 * 3);
    expect(store.trackHour()).toBe(21);
  });

  it('stops at T+48h and shows the play icon again', () => {
    store.setTrackHour(46);
    playBtn().click();
    vi.advanceTimersByTime(220 * 5);
    fixture.detectChanges();
    expect(store.trackHour()).toBe(48);
    expect(playBtn().getAttribute('aria-label')).toBe('Play forecast track');
  });

  it('restarts from T+0 when play is pressed at the end', () => {
    store.setTrackHour(48);
    playBtn().click();
    vi.advanceTimersByTime(220);
    expect(store.trackHour()).toBe(1);
  });

  it('pauses on a second press', () => {
    playBtn().click();
    fixture.detectChanges();
    expect(playBtn().getAttribute('aria-label')).toBe('Pause');
    playBtn().click();
    vi.advanceTimersByTime(220 * 3);
    expect(store.trackHour()).toBe(18);
  });

  it('stops playing when the centre is moved by hand', () => {
    playBtn().click();
    store.setCentre({ kind: 'city', name: 'Ipoh' });
    fixture.detectChanges();
    TestBed.tick();
    vi.advanceTimersByTime(220 * 3);
    expect(store.centreSource()).toEqual({ kind: 'city', name: 'Ipoh' });
    expect(store.trackHour()).toBe(18);
  });

  it('scrubbing sets the hour, snaps back to the track, and shows the KL time', () => {
    store.setCentre({ kind: 'city', name: 'Ipoh' });
    const range = el.querySelector('#trackHour') as HTMLInputElement;
    range.value = '0';
    range.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(store.trackHour()).toBe(0);
    expect(store.centreSource()).toEqual({ kind: 'track' });
    expect(el.querySelector('#trackReadout')!.textContent!.trim()).toBe('T+0h · Tue 15 Dec, 12:00');
  });

  it('tells the user when the centre is off the track', () => {
    store.setCentre({ kind: 'city', name: 'Ipoh' });
    fixture.detectChanges();
    expect(el.querySelector('#trackDetached')!.textContent).toContain('Centre set by hand');
  });
});
