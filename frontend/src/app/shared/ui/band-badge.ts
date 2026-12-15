import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { Band } from '../../core/api/exposure.types';
import { BAND_LABEL } from '../constants/bands';

const STYLE: Record<Band, string> = {
  severe: 'bg-red-100 text-red-800',
  high: 'bg-orange-100 text-orange-800',
  moderate: 'bg-yellow-100 text-yellow-900',
};

// Owner: Dev B.
@Component({
  selector: 'app-band-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="inline-block rounded px-1.5 text-[11px] font-medium" [class]="style()">{{ label() }}</span>`,
})
export class BandBadge {
  readonly band = input.required<Band>();
  protected readonly label = computed(() => BAND_LABEL[this.band()]);
  protected readonly style = computed(() => STYLE[this.band()]);
}
