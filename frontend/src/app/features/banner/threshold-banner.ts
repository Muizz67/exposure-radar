import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { LucideAngularModule, TriangleAlert } from 'lucide-angular';
import { ExposureStore } from '../../core/state/exposure.store';
import { UiStore } from '../../core/state/ui.store';
import { formatRm } from '../../shared/format/money';

const MAX_CITIES_NAMED = 3;

// Owner: Dev B. Shown only while at least one city's exposure is over the limit.
@Component({
  selector: 'app-threshold-banner',
  imports: [DecimalPipe, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (alerts().length; as count) {
      <div role="status" class="bg-red-700 text-white px-4 lg:px-6 py-2.5 text-sm flex items-center gap-3">
        <lucide-angular [img]="icon" [size]="20" class="shrink-0" aria-hidden="true" />
        <p id="thresholdText" class="flex-1"><strong>Exposure limit passed in {{ count }} {{ count > 1 ? 'cities' : 'city' }}:</strong> {{ cities() }} (limit RM {{ alerts()[0].threshold / 1e6 | number: '1.0-2' }}M per city)</p>
        <button id="bannerView" type="button" (click)="viewCities()"
          class="h-10 px-3 rounded-md bg-white/15 hover:bg-white/25 font-medium shrink-0">View cities</button>
      </div>
    }
  `,
})
export class ThresholdBanner {
  private readonly ui = inject(UiStore);
  private readonly store = inject(ExposureStore);
  protected readonly icon = TriangleAlert;

  protected readonly alerts = computed(() => this.store.result()?.city_alerts ?? []);
  protected readonly cities = computed(() =>
    this.alerts()
      .slice(0, MAX_CITIES_NAMED)
      .map((a) => `${a.city} ${formatRm(a.insured)}`)
      .join(' · '),
  );

  protected viewCities(): void {
    this.ui.setTab('breakdown');
    this.ui.setGroupBy('city');
  }
}
