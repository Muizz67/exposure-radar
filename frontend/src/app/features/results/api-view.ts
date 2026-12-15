import { JsonPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ExposureStore } from '../../core/state/exposure.store';

const ITEMS_SHOWN = 3;

/** Lists can hold thousands of policies, so only the first few are printed. */
function shorten(list: readonly unknown[]): unknown[] {
  const hidden = list.length - ITEMS_SHOWN;
  return hidden > 0 ? [...list.slice(0, ITEMS_SHOWN), `… ${hidden} more`] : [...list];
}

// Owner: Dev B. Shows the exact request and response behind the numbers.
@Component({
  selector: 'app-api-view',
  imports: [JsonPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p class="text-xs text-slate-600 mb-2">The request and response behind these numbers. Long lists are shortened here.</p>
    <p class="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">POST /api/exposure</p>
    <pre id="apiReq" class="text-xs bg-slate-900 text-slate-100 rounded-xl p-3 overflow-x-auto mb-3">{{ store.request() | json }}</pre>
    <p class="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">Latest response</p>
    <pre id="apiRes" class="text-xs bg-slate-900 text-emerald-200 rounded-xl p-3 overflow-x-auto">{{ response() | json }}</pre>
  `,
})
export class ApiView {
  protected readonly store = inject(ExposureStore);

  protected readonly response = computed(() => {
    const r = this.store.result();
    return (
      r && {
        ...r,
        top_policies: shorten(r.top_policies),
        warn_list: shorten(r.warn_list),
        affected: shorten(r.affected),
      }
    );
  });
}
