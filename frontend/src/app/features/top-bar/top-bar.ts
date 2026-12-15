import { ChangeDetectionStrategy, Component } from '@angular/core';

// Owner: Dev A. Stub from F1; built in A5.
@Component({
  selector: 'app-top-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<header class="bg-white border-b border-slate-200 px-4 lg:px-6 py-2.5">Exposure Radar</header>`,
})
export class TopBar {}
