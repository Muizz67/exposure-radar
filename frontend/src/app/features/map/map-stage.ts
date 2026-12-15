import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ExposureStore } from '../../core/state/exposure.store';
import { ScenarioPanel } from '../simulator/scenario-panel';
import { ExposureMap } from './exposure-map';
import { ForecastTimeline } from './forecast-timeline';

// Owner: Dev A. Left half of the screen: map, scenario panel, legend, controls, timeline.
@Component({
  selector: 'app-map-stage',
  imports: [ExposureMap, ScenarioPanel, ForecastTimeline],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="relative flex flex-col lg:block flex-1 min-w-0 bg-slate-50 lg:bg-[#0B1220]" aria-label="Exposure map">
      <app-scenario-panel class="block lg:absolute lg:top-4 lg:left-4 z-[1000] lg:w-[320px] bg-white lg:rounded-2xl lg:shadow-2xl lg:ring-1 lg:ring-black/5 p-4 border-b border-slate-200 lg:border-0" />
      <div class="relative h-[58vh] lg:h-auto lg:absolute lg:inset-0 bg-[#0B1220] overflow-hidden">
        <app-exposure-map />
        @if (exposure.mode() === 'typhoon') {
          <app-forecast-timeline class="block absolute left-4 right-[200px] bottom-4 lg:left-[352px] z-[1000] rounded-2xl bg-white shadow-xl ring-1 ring-black/5 px-4 py-3" />
        }
      </div>
    </section>
  `,
})
export class MapStage {
  protected readonly exposure = inject(ExposureStore);
}
