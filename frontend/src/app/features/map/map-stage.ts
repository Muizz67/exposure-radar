import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, afterNextRender, computed, inject, signal, viewChild } from '@angular/core';
import { ExposureStore } from '../../core/state/exposure.store';
import { ScenarioPanel } from '../simulator/scenario-panel';
import { ExposureMap } from './exposure-map';
import { ForecastTimeline } from './forecast-timeline';
import { observeResize } from './map-resize';

/** Below this map height the 5-button control column would collide with the legend/timeline. */
export const SHORT_MAP_PX = 560;

// Owner: Dev A. Left half of the screen: map, scenario panel, legend, controls, timeline.
// Layout by width:
//   < lg  : page scrolls; panel stacked above a map of 58svh (never under 360 px).
//   lg–xl : fixed-height shell; panel still stacked, map fills the rest (the map column is
//           too narrow at 1024–1279 for a floating 320 px panel next to Dev B's results).
//   ≥ xl  : panel floats over the map's top-left and scrolls if taller than the map.
// The legend and timeline share one bottom-anchored column, so they can never overlap.
// The map's own height (not the window's) decides the compact mode: on a short map the
// controls go horizontal and the legend is hidden, whatever the breakpoint.
@Component({
  selector: 'app-map-stage',
  imports: [ExposureMap, ScenarioPanel, ForecastTimeline],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="relative flex flex-col xl:block flex-1 min-w-0 min-h-0 bg-slate-50 xl:bg-[#0B1220]" aria-label="Exposure map">
      <app-scenario-panel
        class="block shrink-0 xl:absolute xl:top-4 xl:left-4 z-[1001] xl:w-[320px] xl:max-h-[calc(100%-2rem)] xl:overflow-y-auto xl:overscroll-contain bg-white xl:rounded-2xl xl:shadow-2xl xl:ring-1 xl:ring-black/5 p-4 border-b border-slate-200 xl:border-0" />
      <div #mapBox class="relative h-[58svh] min-h-[360px] lg:h-auto lg:flex-1 lg:min-h-[280px] xl:absolute xl:inset-0 bg-[#0B1220] overflow-hidden">
        <app-exposure-map [compactControls]="short()" />
        <div id="mapBottomStack" class="absolute left-4 right-4 bottom-9 xl:left-[352px] z-[1000] flex flex-col items-end gap-2 pointer-events-none">
          @if (!short()) {
          <div id="mapLegend"
            class="hidden sm:block pointer-events-auto rounded-xl bg-slate-900/90 text-slate-100 ring-1 ring-white/10 px-3 py-2.5 text-xs space-y-1.5">
            <p class="font-semibold text-[11px] uppercase tracking-wide text-slate-300">Severity</p>
            <p class="flex items-center gap-2"><span class="w-3 h-3 rounded-full bg-[#EF4444]"></span>Severe · inner 35%</p>
            <p class="flex items-center gap-2"><span class="w-3 h-3 rounded-full bg-[#FB923C]"></span>High · 35–70%</p>
            <p class="flex items-center gap-2"><span class="w-3 h-3 rounded-full bg-[#FACC15]"></span>Moderate · outer ring</p>
            <p class="flex items-center gap-2"><span class="w-3 h-3 rounded-full bg-slate-500"></span>Not affected / filtered</p>
            <p class="text-slate-400 pt-0.5">Dot size = insured value</p>
          </div>
          }
          @if (exposure.mode() === 'typhoon') {
            <app-forecast-timeline class="block self-stretch xl:max-w-3xl xl:self-start xl:w-full pointer-events-auto rounded-2xl bg-white shadow-xl ring-1 ring-black/5 px-4 py-3" />
          }
        </div>
      </div>
    </section>
  `,
})
export class MapStage {
  protected readonly exposure = inject(ExposureStore);
  private readonly mapBox = viewChild.required<ElementRef<HTMLElement>>('mapBox');
  private readonly mapHeight = signal(Number.POSITIVE_INFINITY);
  protected readonly short = computed(() => this.mapHeight() < SHORT_MAP_PX);

  constructor() {
    let stop = () => {};
    afterNextRender(() => {
      stop = observeResize(this.mapBox().nativeElement, ({ height }) => this.mapHeight.set(height));
    });
    inject(DestroyRef).onDestroy(() => stop());
  }
}
