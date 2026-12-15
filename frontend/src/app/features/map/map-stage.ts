import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ScenarioPanel } from '../simulator/scenario-panel';
import { ExposureMap } from './exposure-map';

// Owner: Dev A. Left half of the screen: map, scenario panel, legend, controls, timeline.
@Component({
  selector: 'app-map-stage',
  imports: [ExposureMap, ScenarioPanel],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="relative flex flex-col lg:block flex-1 min-w-0 bg-slate-50 lg:bg-[#0B1220]" aria-label="Exposure map">
      <app-scenario-panel class="block lg:absolute lg:top-4 lg:left-4 z-[1000] lg:w-[320px] bg-white lg:rounded-2xl lg:shadow-2xl lg:ring-1 lg:ring-black/5 p-4 border-b border-slate-200 lg:border-0" />
      <div class="relative h-[58vh] lg:h-auto lg:absolute lg:inset-0 bg-[#0B1220] overflow-hidden">
        <app-exposure-map />
      </div>
    </section>
  `,
})
export class MapStage {}
