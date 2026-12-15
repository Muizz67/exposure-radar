import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import type { ExposureResponse, ProductType } from '../../core/api/exposure.types';
import { UiStore, type GroupBy } from '../../core/state/ui.store';
import { formatRm } from '../../shared/format/money';
import { PRODUCT_LABEL, countryName } from '../../shared/ui/labels';
import { barRows } from './bars';

const GROUPS: { id: GroupBy; label: string }[] = [
  { id: 'city', label: 'City' },
  { id: 'country', label: 'Country' },
  { id: 'type', label: 'Product' },
];

// Owner: Dev B. The exposure chart: plain CSS bars, as in the design.
@Component({
  selector: 'app-breakdown-bars',
  imports: [DecimalPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex items-center justify-between mb-4">
      <div class="inline-flex p-1 bg-slate-100 rounded-lg" role="group" aria-label="Group by">
        @for (g of groups; track g.id) {
          <button type="button" [attr.data-group]="g.id" [attr.aria-pressed]="ui.groupBy() === g.id" (click)="ui.setGroupBy(g.id)"
            class="h-10 px-3 rounded-md text-xs font-medium"
            [class]="ui.groupBy() === g.id ? 'bg-white shadow text-indigo-800' : 'text-slate-700'">{{ g.label }}</button>
        }
      </div>
      <p class="text-xs text-slate-600">{{ byCity() ? 'Red line = city limit' : 'Bar = money at risk' }}</p>
    </div>
    <ol class="space-y-3">
      @for (row of rows(); track row.key) {
        <li>
          <div class="flex items-baseline justify-between gap-3 text-sm mb-1">
            <span class="font-medium" [class.text-red-700]="row.overLimit">{{ row.overLimit ? 'Over limit · ' : '' }}{{ name(row.key) }}</span>
            <span class="tabular-nums text-slate-700 whitespace-nowrap"><span class="font-semibold text-slate-900">{{ rm(row.insured) }}</span> · {{ row.sharePct }} · {{ row.count | number }} pol.</span>
          </div>
          <div class="relative h-3 rounded-full bg-slate-100" aria-hidden="true">
            <div class="h-full rounded-full" [class]="row.overLimit ? 'bg-red-600' : 'bg-indigo-600'" [style.width.%]="row.widthPct"></div>
            @if (row.limitPct !== null) {
              <div data-limit class="absolute -top-1 -bottom-1 w-0.5 bg-red-700" [style.left.%]="row.limitPct"></div>
            }
          </div>
        </li>
      }
    </ol>
  `,
})
export class BreakdownBars {
  readonly result = input.required<ExposureResponse>();
  readonly limitRm = input.required<number>();

  protected readonly ui = inject(UiStore);
  protected readonly groups = GROUPS;
  protected readonly rm = formatRm;
  protected readonly byCity = computed(() => this.ui.groupBy() === 'city');

  protected readonly rows = computed(() => {
    const r = this.result();
    const lists = { city: r.by_city, country: r.by_country, type: r.by_type };
    return barRows(lists[this.ui.groupBy()], r.total_insured, this.byCity() ? this.limitRm() : null);
  });

  protected name(key: string): string {
    switch (this.ui.groupBy()) {
      case 'country':
        return countryName(key);
      case 'type':
        return PRODUCT_LABEL[key as ProductType];
      default:
        return key;
    }
  }
}
