import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ExposureStore } from '../../core/state/exposure.store';
import { scenarioLabel, timingLabel } from './scenario-label';

// Owner: Dev A. Header from the design: brand, current scenario, calculation-time chip.
@Component({
  selector: 'app-top-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="bg-white border-b border-slate-200 px-4 lg:px-6 py-2.5 flex flex-wrap items-center gap-x-4 gap-y-2">
      <div class="flex items-center gap-2.5 mr-2">
        <span class="grid place-items-center w-9 h-9 rounded-xl bg-indigo-600 text-white font-bold" aria-hidden="true">◎</span>
        <div class="leading-tight">
          <p class="font-semibold text-[15px]">Exposure Radar</p>
          <p class="text-xs text-slate-600">Catastrophe exposure simulator</p>
        </div>
      </div>
      <!-- Below sm the label gets its own full-width row (last) so it wraps instead of truncating to "Typh…". -->
      <div class="flex items-center gap-2 min-w-0 basis-full order-last sm:basis-auto sm:order-none sm:flex-1">
        <span class="hidden sm:inline-flex items-center rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">Scenario</span>
        <p id="scenarioLabel" class="text-sm font-medium sm:truncate">{{ label() }}</p>
      </div>
      @if (timing(); as t) {
        <span id="apiStatus" title="Time the exposure calculation took"
          class="inline-flex items-center rounded-full bg-emerald-50 text-emerald-800 px-2.5 py-1 text-xs font-medium tabular-nums">{{ t }}</span>
      }
    </header>
  `,
})
export class TopBar {
  private readonly store = inject(ExposureStore);

  protected readonly label = computed(() =>
    scenarioLabel({
      mode: this.store.mode(),
      centreSource: this.store.centreSource(),
      trackHour: this.store.trackHour(),
      radiusKm: this.store.radiusKm(),
      floodZoneName: this.store.floodZone()?.name ?? null,
    }),
  );

  protected readonly timing = computed(() => {
    const r = this.store.result();
    return r ? timingLabel(r.elapsed_ms, r.portfolio_count) : null;
  });
}
