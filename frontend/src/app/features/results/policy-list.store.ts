import { Injectable, computed, inject, signal } from '@angular/core';
import { ExposureApi, apiErrorMessage } from '../../core/api/exposure.api';
import type { Band, PolicyPoint, ProductType } from '../../core/api/exposure.types';
import { ExposureStore } from '../../core/state/exposure.store';

export type PolicyView = 'top' | 'affected' | 'unaffected';

export interface PolicyRow {
  id: string;
  product: ProductType;
  insured: number;
  /** null = not affected by the current event. */
  band: Band | null;
}

// Owner: Dev B. Splits the whole portfolio into affected and unaffected policies.
// The API returns only the affected ids, so "unaffected" is every other policy in the portfolio.
@Injectable({ providedIn: 'root' })
export class PolicyListStore {
  private readonly api = inject(ExposureApi);
  private readonly exposure = inject(ExposureStore);
  private readonly points = signal<PolicyPoint[] | null>(null);
  private loading = false;

  readonly view = signal<PolicyView>('top');
  readonly error = signal<string | null>(null);

  /** Biggest first. Sorted once, because the portfolio doesn't change while the storm moves. */
  private readonly portfolio = computed(() => {
    const points = this.points();
    return points && [...points].sort((a, b) => b[3] - a[3] || a[0].localeCompare(b[0]));
  });

  /** null until the portfolio has loaded. */
  readonly rows = computed<PolicyRow[] | null>(() => {
    const portfolio = this.portfolio();
    const result = this.exposure.result();
    if (!portfolio || !result) return null;
    const bands = new Map(result.affected);
    const wantAffected = this.view() === 'affected';
    return portfolio
      .filter(([id]) => bands.has(id) === wantAffected)
      .map(([id, , , insured, product]) => ({ id, product, insured, band: bands.get(id) ?? null }));
  });

  show(view: PolicyView): void {
    this.view.set(view);
    if (view !== 'top') this.load();
  }

  /** Loaded on first use. After a failure, calling it again retries. */
  load(): void {
    if (this.points() || this.loading) return;
    this.loading = true;
    this.error.set(null);
    this.api.points().subscribe({
      next: (points) => {
        this.points.set(points);
        this.loading = false;
      },
      error: (err: unknown) => {
        this.error.set(apiErrorMessage(err));
        this.loading = false;
      },
    });
  }
}
