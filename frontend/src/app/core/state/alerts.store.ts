import { Injectable, computed, signal } from '@angular/core';
import type { DisasterAlert, FeedStatus, Severity } from '../../types/disaster';

// SHARED STORE: public API frozen after Phase 1 (plan Task F3).
// Dev B fills in start() and the feed polling in Task B7; Dev A's map pins read visibleAlerts().

@Injectable({ providedIn: 'root' })
export class AlertsStore {
  readonly alerts = signal<DisasterAlert[]>([]);
  readonly statuses = signal<FeedStatus[]>([]);
  readonly severityFilter = signal<ReadonlySet<Severity>>(new Set());

  /** Empty filter = show everything. */
  readonly visibleAlerts = computed(() => {
    const f = this.severityFilter();
    const all = this.alerts();
    return f.size === 0 ? all : all.filter((a) => f.has(a.severity));
  });

  toggleSeverity(s: Severity): void {
    this.severityFilter.update((prev) => {
      const next = new Set(prev);
      if (!next.delete(s)) next.add(s);
      return next;
    });
  }

  /** Stub until Task B7. Repeat calls must be no-ops. */
  start(): void {}
}
