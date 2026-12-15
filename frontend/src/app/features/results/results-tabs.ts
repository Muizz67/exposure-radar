import { formatNumber } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { LucideAngularModule, ShieldCheck } from 'lucide-angular';
import { ExposureStore } from '../../core/state/exposure.store';
import { UiStore, type ResultsTab } from '../../core/state/ui.store';
import { AlertsTab } from '../alerts/alerts-tab';
import { ApiView } from './api-view';
import { BreakdownBars } from './breakdown-bars';
import { PoliciesTab } from './policies-tab';
import { WarnList } from './warn-list';

// Owner: Dev B. The open tab lives in UiStore so the banner and alerts can switch it.
@Component({
  selector: 'app-results-tabs',
  imports: [AlertsTab, ApiView, BreakdownBars, LucideAngularModule, PoliciesTab, WarnList],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex-1' },
  template: `
    <div class="px-4 lg:px-5 border-b border-slate-200 flex gap-1 overflow-x-auto bg-white lg:sticky lg:top-0 lg:z-10" role="tablist" aria-label="Results">
      @for (t of tabs(); track t.id) {
        <button type="button" role="tab" [id]="'tab-' + t.id" aria-controls="tabPanel" [attr.aria-selected]="ui.tab() === t.id" (click)="ui.setTab(t.id)"
          class="h-11 px-2.5 text-sm font-medium border-b-2 whitespace-nowrap"
          [class]="ui.tab() === t.id ? 'border-indigo-600 text-indigo-800' : 'border-transparent text-slate-600 hover:text-slate-900'">{{ t.label }}</button>
      }
    </div>
    <div id="tabPanel" role="tabpanel" [attr.aria-labelledby]="'tab-' + ui.tab()" class="p-4 lg:p-5">
      @if (ui.tab() === 'alerts') {
        <app-alerts-tab />
      } @else if (ui.tab() === 'api') {
        <app-api-view />
      } @else if (store.result(); as result) {
        @if (ui.tab() === 'top') {
          <app-policies-tab [result]="result" />
        } @else if (result.affected_count === 0) {
          <div id="emptyState" class="text-center py-10">
            <span class="inline-grid place-items-center w-12 h-12 rounded-full bg-emerald-50 text-emerald-700 mb-3"><lucide-angular [img]="emptyIcon" aria-hidden="true" /></span>
            <p class="font-semibold">No policies in this event</p>
            <p class="text-sm text-slate-600 mt-1">Move the centre, widen the radius or clear filters.</p>
          </div>
        } @else {
          @switch (ui.tab()) {
            @case ('breakdown') {
              <app-breakdown-bars [result]="result" [limitRm]="store.thresholdRm()" />
            }
            @case ('warn') {
              <app-warn-list [result]="result" />
            }
          }
        }
      }
    </div>
  `,
})
export class ResultsTabs {
  protected readonly store = inject(ExposureStore);
  protected readonly ui = inject(UiStore);
  protected readonly emptyIcon = ShieldCheck;

  protected readonly tabs = computed<{ id: ResultsTab; label: string }[]>(() => [
    { id: 'breakdown', label: 'Breakdown' },
    { id: 'top', label: 'Policies' },
    {
      id: 'warn',
      label: `Warn first (${formatNumber(this.store.result()?.affected_count ?? 0, 'en-US')})`,
    },
    { id: 'alerts', label: 'Live alerts' },
    { id: 'api', label: 'API' },
  ]);
}
