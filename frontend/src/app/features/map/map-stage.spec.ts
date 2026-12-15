import { Component, input } from '@angular/core';
import { By } from '@angular/platform-browser';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DESIGN_META } from '../../../testing/design-meta';
import { ExposureStore } from '../../core/state/exposure.store';
import { ExposureMap } from './exposure-map';
import { MapStage, SHORT_MAP_PX } from './map-stage';

// Leaflet is not under test here; only the stage's layout structure is.
@Component({ selector: 'app-exposure-map', template: '' })
class StubMap {
  readonly compactControls = input(false);
}

type Entries = { contentRect: { width: number; height: number } }[];
class FakeResizeObserver {
  static last: FakeResizeObserver | null = null;
  constructor(readonly cb: (entries: Entries) => void) {
    FakeResizeObserver.last = this;
  }
  observe() {}
  disconnect() {}
}

describe('MapStage layout', () => {
  const originalRO = globalThis.ResizeObserver;
  let fixture: ComponentFixture<MapStage>;
  let store: ExposureStore;
  let el: HTMLElement;
  const stack = () => el.querySelector('#mapBottomStack') as HTMLElement | null;
  const stackChildren = () => Array.from(stack()!.children).map((c) => c.id || c.tagName.toLowerCase());
  const stubMap = () => fixture.debugElement.query(By.directive(StubMap)).componentInstance as StubMap;
  const reportMapHeight = async (height: number) => {
    FakeResizeObserver.last!.cb([{ contentRect: { width: 600, height } }]);
    fixture.detectChanges();
    await fixture.whenStable();
  };

  beforeEach(async () => {
    globalThis.ResizeObserver = FakeResizeObserver as unknown as typeof ResizeObserver;
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    TestBed.overrideComponent(MapStage, { remove: { imports: [ExposureMap] }, add: { imports: [StubMap] } });
    store = TestBed.inject(ExposureStore);
    TestBed.inject(HttpTestingController).expectOne('/api/meta').flush(DESIGN_META);
    fixture = TestBed.createComponent(MapStage);
    el = fixture.nativeElement;
    fixture.detectChanges();
    await fixture.whenStable();
  });
  afterEach(() => {
    globalThis.ResizeObserver = originalRO;
    FakeResizeObserver.last = null;
  });

  it('stacks the legend directly above the timeline so they can never overlap', () => {
    expect(stackChildren()).toEqual(['mapLegend', 'app-forecast-timeline']);
  });

  it('keeps the legend in the stack without a timeline in flood mode', () => {
    store.setMode('flood');
    fixture.detectChanges();
    expect(stackChildren()).toEqual(['mapLegend']);
  });

  it('on a short map, hides the legend and asks the map for compact controls', async () => {
    await reportMapHeight(SHORT_MAP_PX - 1);
    expect(stackChildren()).toEqual(['app-forecast-timeline']);
    expect(stubMap().compactControls()).toBe(true);
  });

  it('on a tall map, keeps the legend and the vertical controls', async () => {
    await reportMapHeight(SHORT_MAP_PX);
    expect(stackChildren()).toEqual(['mapLegend', 'app-forecast-timeline']);
    expect(stubMap().compactControls()).toBe(false);
  });
});
