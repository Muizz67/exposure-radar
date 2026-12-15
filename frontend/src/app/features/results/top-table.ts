import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import type { TopPolicy } from '../../core/api/exposure.types';
import { UiStore } from '../../core/state/ui.store';
import { formatRm } from '../../shared/format/money';
import { BandBadge } from '../../shared/ui/band-badge';
import { PRODUCT_LABEL, countryName } from '../../shared/ui/labels';

// Owner: Dev B. The backend already sorts by insured value, so rows are shown as received.
@Component({
  selector: 'app-top-table',
  imports: [BandBadge],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p class="text-xs text-slate-600 mb-2">Biggest insured values inside the event. Select a row for details.</p>
    <div class="overflow-x-auto rounded-xl border border-slate-200">
      <table class="w-full text-sm">
        <thead class="bg-slate-50 text-xs text-slate-600 text-left">
          <tr>
            <th scope="col" class="font-medium px-3 py-2 w-8">#</th>
            <th scope="col" class="font-medium px-3 py-2">Policy</th>
            <th scope="col" class="font-medium px-3 py-2">City</th>
            <th scope="col" class="font-medium px-3 py-2">Type</th>
            <th scope="col" class="font-medium px-3 py-2 text-right">Insured</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          @for (p of policies(); track p.id) {
            <tr tabindex="0" [attr.data-id]="p.id" (click)="open(p.id)" (keydown.enter)="open(p.id)"
              class="cursor-pointer hover:bg-indigo-50 focus:bg-indigo-50">
              <td class="px-3 py-2.5 text-slate-600 tabular-nums">{{ $index + 1 }}</td>
              <td class="px-3 py-2.5"><p class="font-medium tabular-nums">{{ p.id }}</p><app-band-badge [band]="p.band" /></td>
              <td class="px-3 py-2.5">{{ p.city }}<p class="text-xs text-slate-600">{{ countryName(p.country) }}</p></td>
              <td class="px-3 py-2.5">{{ product[p.product_type] }}</td>
              <td class="px-3 py-2.5 text-right font-semibold tabular-nums whitespace-nowrap">{{ rm(p.insured) }}</td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class TopTable {
  readonly policies = input.required<TopPolicy[]>();

  private readonly ui = inject(UiStore);
  protected readonly rm = formatRm;
  protected readonly product = PRODUCT_LABEL;
  protected readonly countryName = countryName;

  protected open(id: string): void {
    this.ui.select({ kind: 'policy', id });
  }
}
