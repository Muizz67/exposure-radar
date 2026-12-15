import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { StormFromAlert } from '../../core/state/storm-from-alert';
import { FEED_LABEL } from '../../shared/ui/labels';
import { SeverityBadge } from '../../shared/ui/severity-badge';
import type { DisasterAlert, Magnitude } from '../../types/disaster';
import { SAFETY_CHECKLISTS } from './safety-checklists';

const UNIT: Record<Magnitude['unit'], string> = {
  Mw: 'Mw', kmh: 'km/h', mm: 'mm', category: 'category', m: 'm',
};

const klTime = (iso: string): string =>
  new Date(iso).toLocaleString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
    timeZone: 'Asia/Kuala_Lumpur',
  }) + ' (KL time)';

// Owner: Dev B. Body of the drawer for a live alert.
@Component({
  selector: 'app-incident-drawer',
  imports: [SeverityBadge],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex-1 min-h-0 flex flex-col' },
  template: `
    <div class="p-5 overflow-y-auto flex-1">
      <app-severity-badge [severity]="alert().severity" />
      <dl class="mt-3">
        @for (row of rows(); track row.label) {
          <div class="flex justify-between gap-4 py-2.5 border-b border-slate-100 text-sm">
            <dt class="text-slate-600">{{ row.label }}</dt><dd class="font-medium text-right tabular-nums">{{ row.value }}</dd>
          </div>
        }
      </dl>
      @if (alert().description; as description) {
        <p class="text-sm text-slate-700 mt-4">{{ description }}</p>
      }
      @if (alert().url; as url) {
        <a [href]="url" target="_blank" rel="noopener noreferrer" class="inline-block py-2.5 mt-2 text-sm font-medium text-indigo-700 hover:underline">View source</a>
      }
      <h4 class="text-sm font-semibold mt-4 mb-1">Safety checklist</h4>
      <ul>
        @for (item of checklist(); track item) {
          <li><label class="flex items-center gap-3 min-h-10 py-1.5 text-sm"><input type="checkbox" class="w-5 h-5 accent-emerald-600 shrink-0" />{{ item }}</label></li>
        }
      </ul>
    </div>
    <div class="p-5 border-t border-slate-200">
      <button type="button" id="incidentUse" [disabled]="!usable()" (click)="storm.use(alert())"
        class="w-full h-11 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 disabled:opacity-50">Use as storm</button>
      @if (!usable()) {
        <p class="text-xs text-slate-600 mt-2">This warning has no exact location, so it can't be simulated.</p>
      }
    </div>
  `,
})
export class IncidentDrawer {
  readonly alert = input.required<DisasterAlert>();

  protected readonly storm = inject(StormFromAlert);
  protected readonly usable = computed(() => this.storm.canUse(this.alert()));
  protected readonly checklist = computed(() => SAFETY_CHECKLISTS[this.alert().hazard]);

  protected readonly rows = computed(() => {
    const a = this.alert();
    const rows = [
      { label: 'Source', value: FEED_LABEL[a.source] },
      { label: 'Issued', value: klTime(a.issuedAt) },
    ];
    if (a.expiresAt) rows.push({ label: 'Expires', value: klTime(a.expiresAt) });
    if (a.magnitude) {
      rows.push({
        label: a.hazard === 'flood' ? 'Water level' : 'Magnitude',
        value: `${a.magnitude.value} ${UNIT[a.magnitude.unit]}`,
      });
    }
    return rows;
  });
}
