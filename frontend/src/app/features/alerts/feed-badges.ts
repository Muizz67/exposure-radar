import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AlertsStore } from '../../core/state/alerts.store';
import { FEED_LABEL } from '../../shared/ui/labels';
import type { FeedState } from '../../types/disaster';

const STATE: Record<FeedState, { label: string; style: string }> = {
  loading: { label: 'loading', style: 'bg-slate-100 text-slate-700' },
  live: { label: 'live', style: 'bg-emerald-50 text-emerald-800' },
  stale: { label: 'delayed', style: 'bg-amber-100 text-amber-900' },
  fallback: { label: 'saved copy', style: 'bg-slate-200 text-slate-800' },
  error: { label: 'unavailable', style: 'bg-red-100 text-red-800' },
  disabled: { label: 'off', style: 'bg-slate-100 text-slate-600' },
};

// Owner: Dev B. Shows where the alerts come from and whether each feed is really live.
@Component({
  selector: 'app-feed-badges',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ul class="flex flex-wrap gap-1.5" aria-label="Feed status">
      @for (s of store.statuses(); track s.source) {
        <li [attr.data-feed]="s.source" class="rounded-full px-2 py-0.5 text-[11px] font-medium" [class]="state[s.state].style">{{ feed[s.source] }} · {{ state[s.state].label }}</li>
      }
    </ul>
  `,
})
export class FeedBadges {
  protected readonly store = inject(AlertsStore);
  protected readonly state = STATE;
  protected readonly feed = FEED_LABEL;
}
