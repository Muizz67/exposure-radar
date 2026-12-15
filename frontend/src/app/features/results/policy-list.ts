import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, linkedSignal } from '@angular/core';
import { ExposureStore } from '../../core/state/exposure.store';
import { UiStore } from '../../core/state/ui.store';
import { formatRm } from '../../shared/format/money';
import { BandBadge } from '../../shared/ui/band-badge';
import { PRODUCT_LABEL } from '../../shared/ui/labels';
import { PolicyListStore } from './policy-list.store';

const PAGE_SIZE = 50;

// Owner: Dev B. Affected or unaffected policies, 50 at a time so thousands of rows stay fast.
@Component({
  selector: 'app-policy-list',
  imports: [BandBadge, DecimalPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (list.error(); as message) {
      <div role="alert" class="text-sm text-red-800 text-center py-8">
        <p>Could not load the policies. {{ message }}.</p>
        <button type="button" data-retry (click)="list.load()" class="h-10 px-3 mt-2 font-medium text-indigo-700 hover:underline">Try again</button>
      </div>
    } @else if (list.rows(); as rows) {
      <p class="text-xs text-slate-600 mb-2">{{ hint() }}</p>
      @if (rows.length) {
        <ul class="divide-y divide-slate-100 rounded-xl border border-slate-200">
          @for (p of rows.slice(0, limit()); track p.id) {
            <li>
              <button type="button" [attr.data-id]="p.id" (click)="ui.select({ kind: 'policy', id: p.id })"
                class="w-full min-h-11 px-3 py-2 flex items-center gap-3 text-left text-sm hover:bg-indigo-50">
                <span class="font-medium tabular-nums">{{ p.id }}</span>
                <span class="text-slate-600">{{ product[p.product] }}</span>
                <span class="flex-1 text-right">
                  @if (p.band; as band) {
                    <app-band-badge [band]="band" />
                  } @else {
                    <span class="inline-block rounded px-1.5 text-[11px] font-medium bg-slate-100 text-slate-700">Unaffected</span>
                  }
                </span>
                <span class="w-20 text-right font-semibold tabular-nums">{{ rm(p.insured) }}</span>
              </button>
            </li>
          }
        </ul>
        <p id="policyCount" class="text-xs text-slate-600 mt-3 text-center tabular-nums">Showing {{ shown() | number }} of {{ rows.length | number }}</p>
        @if (shown() < rows.length) {
          <button type="button" data-more (click)="limit.set(limit() + pageSize)"
            class="w-full h-10 mt-2 rounded-lg border border-slate-300 text-sm font-medium hover:bg-slate-50">Show more</button>
        }
      } @else {
        <p class="text-sm text-slate-600 text-center py-10">No policies to show</p>
      }
    } @else {
      <p role="status" class="text-sm text-slate-600 text-center py-10">Loading policies…</p>
    }
  `,
})
export class PolicyList {
  protected readonly list = inject(PolicyListStore);
  protected readonly ui = inject(UiStore);
  private readonly exposure = inject(ExposureStore);
  protected readonly rm = formatRm;
  protected readonly product = PRODUCT_LABEL;
  protected readonly pageSize = PAGE_SIZE;

  /** Goes back to the first page when the user switches list. */
  protected readonly limit = linkedSignal({ source: this.list.view, computation: () => PAGE_SIZE });
  protected readonly shown = computed(() => Math.min(this.limit(), this.list.rows()?.length ?? 0));

  protected readonly hint = computed(() => {
    const order = 'Biggest insured values first. Select a policy for details.';
    const f = this.exposure.filters();
    const filtered = f.types.length > 0 || f.country !== null || f.minInsured > 0;
    return filtered && this.list.view() === 'unaffected'
      ? `${order} Policies removed by your filters are counted here too.`
      : order;
  });
}
