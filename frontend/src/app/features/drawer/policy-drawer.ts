import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { formatNumber } from '@angular/common';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { catchError, map, of, startWith, switchMap } from 'rxjs';
import { ExposureApi, apiErrorMessage } from '../../core/api/exposure.api';
import type { PolicyDetail } from '../../core/api/exposure.types';
import { ExposureStore } from '../../core/state/exposure.store';
import { UiStore } from '../../core/state/ui.store';
import { formatPct, formatRm } from '../../shared/format/money';
import { BandBadge } from '../../shared/ui/band-badge';
import { PRODUCT_LABEL, countryName } from '../../shared/ui/labels';

interface LoadState {
  policy: PolicyDetail | null;
  message: string;
}

const errorText = (err: unknown): string =>
  err instanceof HttpErrorResponse && err.status === 404 ? 'Policy not found' : apiErrorMessage(err);

// Owner: Dev B. Body of the drawer for one policy.
@Component({
  selector: 'app-policy-drawer',
  imports: [BandBadge],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex-1 min-h-0 flex flex-col' },
  template: `
    @if (state().policy; as p) {
      <div class="p-5 overflow-y-auto flex-1">
        @if (band(); as b) {
          <app-band-badge [band]="b" />
        }
        <dl class="mt-3">
          @for (row of rows(); track row.label) {
            <div class="flex justify-between gap-4 py-2.5 border-b border-slate-100 text-sm">
              <dt class="text-slate-600">{{ row.label }}</dt><dd class="font-medium text-right tabular-nums">{{ row.value }}</dd>
            </div>
          }
        </dl>
      </div>
      <div class="p-5 border-t border-slate-200 flex gap-2">
        <button type="button" id="drawerWarn" (click)="ui.toggleWarned(p.id)"
          class="flex-1 h-11 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700">{{ warned() ? 'Undo warned' : 'Mark as warned' }}</button>
        <button type="button" id="drawerShow" (click)="show(p)"
          class="h-11 px-4 rounded-lg border border-slate-300 text-sm font-medium hover:bg-slate-50">Show</button>
      </div>
    } @else {
      <p role="status" class="p-5 text-sm text-slate-600">{{ state().message }}</p>
    }
  `,
})
export class PolicyDrawer {
  readonly policyId = input.required<string>();

  protected readonly ui = inject(UiStore);
  private readonly store = inject(ExposureStore);
  private readonly api = inject(ExposureApi);

  protected readonly state = toSignal(
    toObservable(this.policyId).pipe(
      switchMap((id) =>
        this.api.policy(id).pipe(
          map((policy): LoadState => ({ policy, message: '' })),
          catchError((err: unknown) => of<LoadState>({ policy: null, message: errorText(err) })),
          startWith<LoadState>({ policy: null, message: 'Loading policy…' }),
        ),
      ),
    ),
    { initialValue: { policy: null, message: 'Loading policy…' } as LoadState },
  );

  protected readonly warned = computed(() => this.ui.warned().has(this.policyId()));

  /** Undefined when the policy is outside the current event. */
  protected readonly band = computed(
    () => this.store.result()?.affected.find(([id]) => id === this.policyId())?.[1],
  );

  protected readonly rows = computed(() => {
    const p = this.state().policy;
    const result = this.store.result();
    if (!p) return [];
    const rows = [
      { label: 'Customer', value: p.customer_name },
      { label: 'Product', value: PRODUCT_LABEL[p.product_type] },
      { label: 'Insured value', value: `${formatRm(p.insured)} (${formatNumber(p.insured, 'en-US')})` },
      { label: 'City', value: p.city },
      { label: 'Country', value: countryName(p.country) },
      { label: 'Location', value: `${p.lat.toFixed(4)}, ${p.lon.toFixed(4)}` },
    ];
    // The API sends distances only for the listed policies, so this row can be missing.
    const listed = [...(result?.warn_list ?? []), ...(result?.top_policies ?? [])].find((r) => r.id === p.id);
    if (listed) {
      const from = this.store.mode() === 'typhoon' ? 'storm centre' : 'zone centre';
      rows.push({ label: 'Distance', value: `${listed.distance_km.toFixed(1)} km from ${from}` });
    }
    rows.push(
      { label: 'Share of event exposure', value: this.band() && result ? formatPct(p.insured, result.total_insured) : '–' },
      { label: 'Warned', value: this.warned() ? 'Yes' : 'Not yet' },
    );
    return rows;
  });

  protected show(p: PolicyDetail): void {
    this.ui.focusOn({ lat: p.lat, lon: p.lon }, 11);
    this.ui.clearSelection();
  }
}
