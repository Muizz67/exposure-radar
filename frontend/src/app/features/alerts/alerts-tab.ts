import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ALERT_FEEDS } from '../../core/api/feeds/alert-feeds';
import { API_CONFIG } from '../../core/config/api-config';
import { AlertsStore } from '../../core/state/alerts.store';
import { SEVERITY_LABEL } from '../../shared/ui/labels';
import type { Severity } from '../../types/disaster';
import { AlertCard } from './alert-card';
import { FeedBadges } from './feed-badges';

const SEVERITIES: Severity[] = ['severe', 'moderate', 'minor', 'info'];

// Owner: Dev B. The severity filter lives in AlertsStore, so it also filters the map pins.
@Component({
  selector: 'app-alerts-tab',
  imports: [AlertCard, FeedBadges],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-wrap gap-2 mb-3" role="group" aria-label="Severity">
      @for (s of severities; track s) {
        <button type="button" [attr.data-severity]="s" [attr.aria-pressed]="store.severityFilter().has(s)" (click)="store.toggleSeverity(s)"
          class="h-10 px-4 rounded-full text-xs font-medium border"
          [class]="store.severityFilter().has(s) ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-slate-300 text-slate-700 hover:bg-slate-50'">{{ label[s] }}</button>
      }
    </div>
    <app-feed-badges class="block mb-3" />
    @if (store.visibleAlerts().length) {
      <ul class="divide-y divide-slate-100 rounded-xl border border-slate-200">
        @for (a of store.visibleAlerts(); track a.id) {
          <li><app-alert-card [alert]="a" /></li>
        }
      </ul>
    } @else {
      <p class="text-sm text-slate-600 text-center py-10">{{ emptyText() }}</p>
    }
    <p class="text-[11px] text-slate-500 mt-3">Sources: {{ sources }}</p>
  `,
})
export class AlertsTab {
  protected readonly store = inject(AlertsStore);
  protected readonly severities = SEVERITIES;
  protected readonly label = SEVERITY_LABEL;
  protected readonly sources = ALERT_FEEDS.map((f) => API_CONFIG.attributions[f]).join(' · ');

  protected readonly emptyText = computed(() => {
    if (this.store.alerts().length) return 'No alerts match this severity';
    const loading = this.store.statuses().some((s) => s.state === 'loading');
    return loading ? 'Loading live alerts…' : 'No active alerts in region';
  });
}
