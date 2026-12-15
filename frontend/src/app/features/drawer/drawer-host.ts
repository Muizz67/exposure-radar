import { A11yModule } from '@angular/cdk/a11y';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { LucideAngularModule, X } from 'lucide-angular';
import { AlertsStore } from '../../core/state/alerts.store';
import { UiStore } from '../../core/state/ui.store';
import { IncidentDrawer } from './incident-drawer';
import { PolicyDrawer } from './policy-drawer';

// Owner: Dev B. Opens when UiStore.selection is set, whether by a table row or by a map dot.
// cdkTrapFocusAutoCapture moves focus to the close button, and back to the opener on close.
@Component({
  selector: 'app-drawer-host',
  imports: [A11yModule, IncidentDrawer, LucideAngularModule, PolicyDrawer],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'ui.clearSelection()' },
  styles: `
    .scrim { animation: fade 0.2s ease; }
    .drawer { animation: slide 0.22s ease; }
    @keyframes fade { from { opacity: 0; } }
    @keyframes slide { from { transform: translateX(100%); } }
    @media (prefers-reduced-motion: reduce) { .scrim, .drawer { animation: none; } }
  `,
  template: `
    @if (ui.selection(); as selection) {
      <div class="fixed inset-0 z-[2000]">
        <div id="drawerScrim" class="scrim absolute inset-0 bg-slate-900/40" (click)="ui.clearSelection()"></div>
        <aside class="drawer absolute top-0 right-0 h-full w-full sm:w-[400px] bg-white shadow-2xl flex flex-col"
          role="dialog" aria-modal="true" aria-labelledby="drawerTitle" cdkTrapFocus cdkTrapFocusAutoCapture>
          <div class="flex items-center justify-between gap-3 p-5 border-b border-slate-200">
            <div>
              <p class="text-xs text-slate-600">{{ selection.kind === 'policy' ? 'Policy' : 'Live alert' }}</p>
              <h3 id="drawerTitle" class="text-lg font-semibold tabular-nums">{{ selection.kind === 'policy' ? selection.id : (alert()?.title ?? 'Alert ended') }}</h3>
            </div>
            <button type="button" id="drawerClose" aria-label="Close details" (click)="ui.clearSelection()"
              class="w-11 h-11 shrink-0 grid place-items-center rounded-lg hover:bg-slate-100"><lucide-angular [img]="closeIcon" [size]="20" aria-hidden="true" /></button>
          </div>
          @if (selection.kind === 'policy') {
            <app-policy-drawer [policyId]="selection.id" />
          } @else if (alert(); as a) {
            <app-incident-drawer [alert]="a" />
          } @else {
            <p class="p-5 text-sm text-slate-600">This alert is no longer active.</p>
          }
        </aside>
      </div>
    }
  `,
})
export class DrawerHost {
  protected readonly ui = inject(UiStore);
  private readonly alerts = inject(AlertsStore);
  protected readonly closeIcon = X;

  protected readonly alert = computed(() => {
    const s = this.ui.selection();
    return s?.kind === 'alert' ? this.alerts.alerts().find((a) => a.id === s.id) : undefined;
  });
}
