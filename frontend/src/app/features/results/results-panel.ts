import { ChangeDetectionStrategy, Component } from '@angular/core';

// Owner: Dev B. Stub from F1; built in B2-B4.
@Component({
  selector: 'app-results-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<aside class="w-full lg:w-[460px] xl:w-[520px] shrink-0 bg-white border-l border-slate-200" aria-label="Results"></aside>`,
})
export class ResultsPanel {}
