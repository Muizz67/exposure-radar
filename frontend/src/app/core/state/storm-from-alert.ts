import { Injectable, inject } from '@angular/core';
import type { DisasterAlert } from '../../types/disaster';
import { alertToEvent } from '../../shared/utils/geo/alert-to-event';
import { ExposureStore } from './exposure.store';
import { UiStore } from './ui.store';

// Owner: Dev B. "Use as storm", shared by the alert cards and the incident drawer.
@Injectable({ providedIn: 'root' })
export class StormFromAlert {
  private readonly exposure = inject(ExposureStore);
  private readonly ui = inject(UiStore);

  /** Area-wide warnings have no location, so they can't be simulated. */
  canUse(alert: DisasterAlert): boolean {
    return alertToEvent(alert) !== null;
  }

  /** Runs the simulator on the alert and shows the resulting numbers. */
  use(alert: DisasterAlert): void {
    const event = alertToEvent(alert);
    if (!event) return;
    this.exposure.useEvent(event, alert.title);
    this.ui.setTab('breakdown');
    this.ui.clearSelection();
  }
}
