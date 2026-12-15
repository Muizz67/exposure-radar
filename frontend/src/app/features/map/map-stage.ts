import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ExposureMap } from './exposure-map';

// Owner: Dev A. Left half of the screen: map, scenario panel, legend, controls, timeline.
@Component({
  selector: 'app-map-stage',
  imports: [ExposureMap],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="relative flex flex-col lg:block flex-1 min-w-0 bg-slate-50 lg:bg-[#0B1220]" aria-label="Exposure map">
      <div class="relative h-[58vh] lg:h-auto lg:absolute lg:inset-0 bg-[#0B1220] overflow-hidden">
        <app-exposure-map />
      </div>
    </section>
  `,
})
export class MapStage {}
