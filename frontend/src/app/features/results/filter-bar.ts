import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import type { ProductType } from '../../core/api/exposure.types';
import { ExposureStore } from '../../core/state/exposure.store';
import { PRODUCT_LABEL, countryName } from '../../shared/ui/labels';

const PRODUCTS: ProductType[] = ['home', 'shop', 'car'];
const MIN_VALUES = [
  { value: 500_000, label: '≥ RM 500K' },
  { value: 1_000_000, label: '≥ RM 1M' },
  { value: 2_000_000, label: '≥ RM 2M' },
];

// Owner: Dev B. Each change goes to ExposureStore, which asks the backend for new numbers.
@Component({
  selector: 'app-filter-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-wrap items-center gap-2', role: 'group', 'aria-label': 'Filters' },
  template: `
    <span class="text-xs font-medium text-slate-700">Filter</span>
    @for (type of products; track type) {
      <button type="button" [attr.data-type]="type" [attr.aria-pressed]="isOn(type)" (click)="toggle(type)"
        class="h-10 px-4 rounded-full text-xs font-medium border"
        [class]="isOn(type) ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-slate-300 text-slate-700 hover:bg-slate-50'">{{ label[type] }}</button>
    }
    <select id="countryFilter" aria-label="Country" (change)="setCountry($any($event.target).value)"
      class="h-10 rounded-full border border-slate-300 px-3 text-xs font-medium bg-white">
      <option value="" [selected]="!filters().country">All countries</option>
      @for (code of store.meta()?.countries ?? []; track code) {
        <option [value]="code" [selected]="filters().country === code">{{ countryName(code) }}</option>
      }
    </select>
    <select id="minValue" aria-label="Minimum insured value" (change)="setMin($any($event.target).value)"
      class="h-10 rounded-full border border-slate-300 px-3 text-xs font-medium bg-white">
      <option value="0" [selected]="!filters().minInsured">Any value</option>
      @for (m of minValues; track m.value) {
        <option [value]="m.value" [selected]="filters().minInsured === m.value">{{ m.label }}</option>
      }
    </select>
    @if (active()) {
      <button id="clearFilters" type="button" (click)="store.clearFilters()"
        class="h-10 px-2 text-xs font-medium text-indigo-700 hover:underline">Clear</button>
    }
  `,
})
export class FilterBar {
  protected readonly store = inject(ExposureStore);
  protected readonly filters = this.store.filters;
  protected readonly products = PRODUCTS;
  protected readonly label = PRODUCT_LABEL;
  protected readonly minValues = MIN_VALUES;
  protected readonly countryName = countryName;

  protected readonly active = computed(() => {
    const f = this.filters();
    return f.types.length > 0 || f.country !== null || f.minInsured > 0;
  });

  protected isOn(type: ProductType): boolean {
    return this.filters().types.includes(type);
  }

  protected toggle(type: ProductType): void {
    const types = this.filters().types;
    this.store.setFilters({ types: this.isOn(type) ? types.filter((t) => t !== type) : [...types, type] });
  }

  protected setCountry(code: string): void {
    this.store.setFilters({ country: code || null });
  }

  protected setMin(value: string): void {
    this.store.setFilters({ minInsured: Number(value) });
  }
}
