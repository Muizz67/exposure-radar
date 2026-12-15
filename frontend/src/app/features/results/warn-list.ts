import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Download, LucideAngularModule } from 'lucide-angular';
import type { ExposureResponse } from '../../core/api/exposure.types';
import { WarnListExporter } from '../../core/export/warn-list-exporter';
import { ExposureStore } from '../../core/state/exposure.store';
import { UiStore } from '../../core/state/ui.store';
import { formatRm } from '../../shared/format/money';
import { BandBadge } from '../../shared/ui/band-badge';

const ROWS_SHOWN = 40;

// Owner: Dev B. Customers to warn first; the backend sorts by severity, then distance.
@Component({
  selector: 'app-warn-list',
  imports: [BandBadge, DecimalPipe, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex items-center justify-between gap-2 mb-3">
      <p class="text-xs text-slate-600"><span class="font-semibold text-slate-900">{{ total() | number }}</span> customers, ordered by severity, then distance to centre.</p>
      <button id="btnExport" type="button" [disabled]="exporter.busy()" (click)="exporter.export()"
        class="inline-flex items-center gap-1.5 h-10 px-3 rounded-lg bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-700 disabled:opacity-60">
        <lucide-angular [img]="downloadIcon" [size]="14" aria-hidden="true" />{{ exporter.busy() ? 'Exporting…' : 'CSV' }}
      </button>
    </div>
    @if (exporter.error(); as message) {
      <p role="alert" class="text-xs text-red-700 mb-3">{{ message }}</p>
    }
    <div class="mb-3 h-2 rounded-full bg-slate-100 overflow-hidden" aria-hidden="true">
      <div class="h-full bg-emerald-600" [style.width.%]="(warnedHere() / total()) * 100"></div>
    </div>
    <p id="warnedText" class="text-xs text-slate-600 mb-3 tabular-nums">{{ warnedHere() | number }} of {{ total() | number }} marked as warned</p>
    <ul class="divide-y divide-slate-100 rounded-xl border border-slate-200">
      @for (c of shown(); track c.id) {
        @let done = ui.warned().has(c.id);
        <li class="flex items-center gap-3 px-3 py-2.5" [class]="done ? 'bg-emerald-50/60' : ''">
          <input type="checkbox" class="w-5 h-5 accent-emerald-600 shrink-0" [checked]="done" (change)="ui.toggleWarned(c.id)"
            [attr.aria-label]="'Mark ' + c.customer_name + ' as warned'" />
          <button type="button" class="flex-1 min-w-0 min-h-10 text-left" (click)="ui.select({ kind: 'policy', id: c.id })">
            <p class="text-sm font-medium truncate" [class]="done ? 'line-through text-slate-500' : ''">{{ c.customer_name }}</p>
            <p class="text-xs text-slate-600 tabular-nums truncate">{{ c.id }} · {{ c.city }} · {{ c.distance_km | number: '1.0-0' }} km from {{ centreName() }}</p>
          </button>
          <div class="text-right shrink-0"><app-band-badge [band]="c.band" /><p class="text-xs font-semibold tabular-nums mt-0.5">{{ rm(c.insured) }}</p></div>
        </li>
      }
    </ul>
    @if (total() > shown().length) {
      <p class="text-xs text-slate-600 mt-2">Showing the first {{ shown().length }}. Export CSV for all {{ total() | number }}.</p>
    }
  `,
})
export class WarnList {
  readonly result = input.required<ExposureResponse>();

  protected readonly ui = inject(UiStore);
  protected readonly exporter = inject(WarnListExporter);
  private readonly store = inject(ExposureStore);
  protected readonly downloadIcon = Download;
  protected readonly rm = formatRm;

  protected readonly total = computed(() => this.result().affected_count);
  protected readonly shown = computed(() => this.result().warn_list.slice(0, ROWS_SHOWN));
  /** Counted over every affected policy, not just the rows on screen. */
  protected readonly warnedHere = computed(() => {
    const warned = this.ui.warned();
    return this.result().affected.filter(([id]) => warned.has(id)).length;
  });
  protected readonly centreName = computed(() =>
    this.store.mode() === 'typhoon' ? 'centre' : 'zone centre',
  );
}
