import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AlertsStore } from '../../core/state/alerts.store';
import { ExposureStore } from '../../core/state/exposure.store';
import { formatRm } from '../../shared/format/money';
import { FilterBar } from './filter-bar';
import { KpiTiles } from './kpi-tiles';
import { ResultsTabs } from './results-tabs';

// Owner: Dev B. The right side of the dashboard: headline figures, filters and tabs.
@Component({
  selector: 'app-results-panel',
  imports: [DecimalPipe, FilterBar, KpiTiles, ResultsTabs],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <aside class="w-full lg:w-[460px] xl:w-[520px] shrink-0 bg-white border-l border-slate-200 flex flex-col min-h-0 lg:overflow-y-auto"
      aria-label="Results" [attr.aria-busy]="store.status() === 'loading'">
      <div class="p-4 lg:p-5 border-b border-slate-200 shrink-0">
        <div class="flex flex-wrap items-baseline justify-between gap-x-3 mb-3">
          <h2 class="text-base font-semibold">Exposure if it hits</h2>
          @if (store.result(); as r) {
            <p class="text-xs text-slate-600 tabular-nums">Portfolio: {{ r.portfolio_count | number }} policies · {{ rm(r.portfolio_insured) }} insured</p>
          }
        </div>
        @if (store.error(); as message) {
          <p id="exposureError" role="alert" class="mb-3 rounded-lg border border-red-200 bg-red-50 text-red-800 text-sm px-3 py-2">{{ message }}.{{ store.result() ? ' Showing the last good numbers.' : '' }}</p>
        }
        @if (store.result(); as r) {
          <app-kpi-tiles [result]="r" [limitRm]="store.thresholdRm()" />
        } @else if (!store.error()) {
          <p class="text-sm text-slate-600 py-16 text-center">Calculating exposure…</p>
        }
        <app-filter-bar class="mt-4" />
      </div>
      <app-results-tabs />
    </aside>
  `,
})
export class ResultsPanel {
  protected readonly store = inject(ExposureStore);
  protected readonly rm = formatRm;

  constructor() {
    inject(AlertsStore).start();
  }
}
