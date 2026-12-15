import { formatNumber } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import type { ExposureResponse } from '../../core/api/exposure.types';
import { PolicyList } from './policy-list';
import { PolicyListStore, type PolicyView } from './policy-list.store';
import { TopTable } from './top-table';

// Owner: Dev B. Switches between the Top 10 and the full affected / unaffected lists.
@Component({
  selector: 'app-policies-tab',
  imports: [PolicyList, TopTable],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="inline-flex p-1 mb-3 bg-slate-100 rounded-lg" role="group" aria-label="Policies to show">
      @for (v of views(); track v.id) {
        <button type="button" [attr.data-view]="v.id" [attr.aria-pressed]="list.view() === v.id" (click)="list.show(v.id)"
          class="h-10 px-3 rounded-md text-xs font-medium tabular-nums"
          [class]="list.view() === v.id ? 'bg-white shadow text-indigo-800' : 'text-slate-700'">{{ v.label }}</button>
      }
    </div>
    @if (list.view() !== 'top') {
      <app-policy-list />
    } @else if (result().top_policies.length) {
      <app-top-table [policies]="result().top_policies" />
    } @else {
      <p class="text-sm text-slate-600 text-center py-10">No policies in this event</p>
    }
  `,
})
export class PoliciesTab {
  readonly result = input.required<ExposureResponse>();
  protected readonly list = inject(PolicyListStore);

  protected readonly views = computed<{ id: PolicyView; label: string }[]>(() => {
    const { affected_count, portfolio_count } = this.result();
    const count = (n: number) => formatNumber(n, 'en-US');
    return [
      { id: 'top', label: 'Top 10' },
      { id: 'affected', label: `Affected (${count(affected_count)})` },
      { id: 'unaffected', label: `Unaffected (${count(portfolio_count - affected_count)})` },
    ];
  });
}
