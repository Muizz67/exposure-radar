import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TopBar } from './features/top-bar/top-bar';
import { ThresholdBanner } from './features/banner/threshold-banner';
import { MapStage } from './features/map/map-stage';
import { ResultsPanel } from './features/results/results-panel';
import { DrawerHost } from './features/drawer/drawer-host';

// SHARED FILE (layout shell, docs/superpowers/plans §Ownership Map). Frozen after Phase 1.
@Component({
  selector: 'app-root',
  imports: [TopBar, ThresholdBanner, MapStage, ResultsPanel, DrawerHost],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app.html',
})
export class App {}
