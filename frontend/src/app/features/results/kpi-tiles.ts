import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import type { ExposureResponse } from '../../core/api/exposure.types';
import { UiStore } from '../../core/state/ui.store';
import { BAND_COLOR } from '../../shared/constants/bands';
import { formatPct, formatRm } from '../../shared/format/money';
import { PolicyListStore } from './policy-list.store';

// Owner: Dev B. The four headline figures. Every number comes from the API result.
// The first tile is also a shortcut to the list of affected policies.
@Component({
  selector: 'app-kpi-tiles',
  imports: [DecimalPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid grid-cols-2 gap-3 tabular-nums' },
  template: `
    <button id="viewPolicies" type="button" (click)="viewPolicies()"
      class="rounded-xl border border-slate-200 p-3 text-left hover:border-indigo-400 hover:bg-indigo-50/40">
      <span class="block text-xs font-medium text-slate-600">Policies affected</span>
      <span id="kpiCount" class="block text-2xl font-bold mt-1">{{ result().affected_count | number }}</span>
      <span class="flex justify-between gap-2 text-xs text-slate-600">{{ pct(result().affected_count, result().portfolio_count) }} of policies<span class="font-medium text-indigo-700">View list</span></span>
    </button>
    <div class="rounded-xl border-2 border-indigo-600 bg-indigo-50/40 p-3">
      <p class="text-xs font-medium text-indigo-900">Money at risk</p>
      <p id="kpiValue" class="text-2xl font-bold mt-1 text-indigo-950">{{ rm(result().total_insured) }}</p>
      <p class="text-xs text-indigo-900">{{ pct(result().total_insured, result().portfolio_insured) }} of insured value</p>
    </div>
    <div class="rounded-xl border border-slate-200 p-3">
      <p class="text-xs font-medium text-slate-600 flex items-center gap-1.5">
        <span class="w-2.5 h-2.5 rounded-full" [style.background]="severeColor"></span>Severe band
      </p>
      <p id="kpiSevere" class="text-2xl font-bold mt-1">{{ rm(result().severe_insured) }}</p>
      <p class="text-xs text-slate-600">{{ result().severe_count | number }} policies in the inner zone</p>
    </div>
    <div id="kpiCitiesCard" class="rounded-xl p-3"
      [class]="result().city_alerts.length ? 'border-2 border-red-600 bg-red-50' : 'border border-slate-200'">
      <p class="text-xs font-medium text-slate-600">Cities over limit</p>
      <p id="kpiCities" class="text-2xl font-bold mt-1" [class.text-red-700]="result().city_alerts.length">{{ result().city_alerts.length }}</p>
      <p class="text-xs text-slate-600">of {{ result().by_city.length }} cities hit · limit RM {{ limitRm() / 1e6 | number: '1.0-2' }}M</p>
    </div>
  `,
})
export class KpiTiles {
  readonly result = input.required<ExposureResponse>();
  readonly limitRm = input.required<number>();

  private readonly ui = inject(UiStore);
  private readonly policies = inject(PolicyListStore);
  protected readonly rm = formatRm;
  protected readonly pct = formatPct;
  protected readonly severeColor = BAND_COLOR.severe;

  protected viewPolicies(): void {
    this.policies.show('affected');
    this.ui.setTab('top');
  }
}
