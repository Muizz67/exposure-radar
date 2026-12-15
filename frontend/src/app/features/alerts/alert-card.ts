import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import {
  Activity, CloudRain, Flame, LucideAngularModule, Mountain, Tornado, TriangleAlert, Waves, Wind,
  type LucideIconData,
} from 'lucide-angular';
import { StormFromAlert } from '../../core/state/storm-from-alert';
import { UiStore } from '../../core/state/ui.store';
import { FEED_LABEL } from '../../shared/ui/labels';
import { SeverityBadge } from '../../shared/ui/severity-badge';
import type { DisasterAlert, Hazard } from '../../types/disaster';
import { timeAgo } from './time-ago';

const ICON: Record<Hazard, LucideIconData> = {
  cyclone: Tornado,
  flood: Waves,
  earthquake: Activity,
  heavy_rain: CloudRain,
  wind: Wind,
  volcano: Mountain,
  wildfire: Flame,
  other: TriangleAlert,
};

// Owner: Dev B.
@Component({
  selector: 'app-alert-card',
  imports: [LucideAngularModule, SeverityBadge],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex items-center gap-3 px-3 py-2.5' },
  template: `
    <lucide-angular [img]="icon()" [size]="20" class="text-slate-600 shrink-0" aria-hidden="true" />
    <button type="button" data-open class="flex-1 min-w-0 min-h-10 text-left" (click)="ui.select({ kind: 'alert', id: alert().id })">
      <p class="text-sm font-medium">{{ alert().title }}</p>
      <p class="text-xs text-slate-600 mt-0.5"><app-severity-badge [severity]="alert().severity" /> {{ source() }} · {{ age() }}</p>
    </button>
    <button type="button" data-use [disabled]="!usable()" (click)="storm.use(alert())"
      [title]="usable() ? '' : 'This warning has no exact location'"
      class="h-10 px-3 shrink-0 rounded-lg border border-slate-300 text-xs font-medium hover:bg-slate-50 disabled:opacity-50">Use as storm</button>
  `,
})
export class AlertCard {
  readonly alert = input.required<DisasterAlert>();

  protected readonly ui = inject(UiStore);
  protected readonly storm = inject(StormFromAlert);
  protected readonly icon = computed(() => ICON[this.alert().hazard]);
  protected readonly source = computed(() => FEED_LABEL[this.alert().source]);
  protected readonly age = computed(() => timeAgo(this.alert().issuedAt));
  protected readonly usable = computed(() => this.storm.canUse(this.alert()));
}
