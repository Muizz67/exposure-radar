import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { Severity } from '../../types/disaster';
import { SEVERITY_LABEL } from './labels';

const STYLE: Record<Severity, string> = {
  severe: 'bg-red-100 text-red-800',
  moderate: 'bg-orange-100 text-orange-800',
  minor: 'bg-yellow-100 text-yellow-900',
  info: 'bg-blue-100 text-blue-800',
};

// Owner: Dev B. Severity of a live alert. Policies use app-band-badge instead.
@Component({
  selector: 'app-severity-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="inline-block rounded px-1.5 text-[11px] font-medium" [class]="style()">{{ label() }}</span>`,
})
export class SeverityBadge {
  readonly severity = input.required<Severity>();
  protected readonly label = computed(() => SEVERITY_LABEL[this.severity()]);
  protected readonly style = computed(() => STYLE[this.severity()]);
}
