import { ChangeDetectionStrategy, Component } from '@angular/core';

// Owner: Dev A. Stub from F1; built in A2-A7.
@Component({
  selector: 'app-map-stage',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<section class="relative flex-1 min-w-0 bg-[#0B1220] min-h-[58vh]" aria-label="Exposure map"></section>`,
})
export class MapStage {}
