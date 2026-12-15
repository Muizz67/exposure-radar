import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ExposureStore, RADIUS_MAX_KM, RADIUS_MIN_KM, type Mode } from '../../core/state/exposure.store';

// Owner: Dev A. Scenario controls from the design (#typhoonControls, #floodControls, #threshold).
const CENTRE_CITIES = ['George Town', 'Alor Setar', 'Ipoh', 'Kuala Lumpur', 'Kota Bharu', 'Johor Bahru', 'Singapore'];

@Component({
  selector: 'app-scenario-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex items-center justify-between mb-3">
      <h2 class="text-sm font-semibold">Scenario</h2>
      <button id="btnReset" type="button" (click)="store.reset()"
        class="text-xs font-medium text-indigo-700 hover:text-indigo-900 h-8 px-2 rounded-md hover:bg-indigo-50">Reset</button>
    </div>

    <div class="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl mb-4" role="group" aria-label="Catastrophe type">
      @for (m of modes; track m.id) {
        <button type="button" [attr.data-mode]="m.id" [attr.aria-pressed]="store.mode() === m.id" (click)="store.setMode(m.id)"
          class="h-10 rounded-lg text-sm font-medium"
          [class]="store.mode() === m.id ? 'bg-white shadow text-indigo-800' : 'text-slate-700 hover:text-slate-900'">{{ m.label }}</button>
      }
    </div>

    @if (store.mode() === 'typhoon') {
      <div class="space-y-4">
        <div>
          <label for="centreSelect" class="block text-xs font-medium text-slate-700 mb-1.5">Storm centre</label>
          <select id="centreSelect" class="w-full h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm"
            [value]="centreValue()" (change)="onCentre($any($event.target).value)">
            <option value="track">Follow forecast track</option>
            @for (c of cities; track c) { <option [value]="c">{{ c }}</option> }
            <option value="custom">Custom point (click map)</option>
          </select>
          <p id="centreCoords" class="mt-1.5 text-xs text-slate-600 tabular-nums">{{ coords() }} · click the map to move it</p>
        </div>
        <div>
          <div class="flex items-center justify-between mb-1.5">
            <label for="radius" class="text-xs font-medium text-slate-700">Affected radius</label>
            <output id="radiusOut" for="radius" class="text-sm font-semibold tabular-nums bg-indigo-50 text-indigo-800 rounded-md px-2 py-0.5">{{ store.radiusKm() }} km</output>
          </div>
          <input id="radius" type="range" [min]="minKm" [max]="maxKm" step="5" class="w-full h-2 accent-indigo-600"
            [value]="store.radiusKm()" (input)="store.setRadius(+$any($event.target).value)" />
          <div class="flex justify-between text-[11px] text-slate-600 mt-1">
            <span>{{ minKm }} km</span><span>Numbers update as you drag</span><span>{{ maxKm }} km</span>
          </div>
        </div>
      </div>
    } @else {
      <p class="text-xs font-medium text-slate-700 mb-1.5">Flood zone</p>
      <div class="space-y-1.5" role="radiogroup" aria-label="Flood zone">
        @for (z of store.meta()?.flood_zones ?? []; track z.id) {
          <button type="button" role="radio" [attr.data-zone]="z.id" [attr.aria-checked]="store.floodZone()?.id === z.id"
            (click)="store.setFloodZone(z)" class="w-full text-left rounded-lg border px-3 py-2"
            [class]="store.floodZone()?.id === z.id ? 'border-sky-600 bg-sky-50' : 'border-slate-200 hover:bg-slate-50'">
            <p class="text-sm font-medium">{{ z.name }}</p>
            <p class="text-xs text-slate-600">{{ z.subtitle }}</p>
          </button>
        }
      </div>
    }

    <div class="mt-4 pt-4 border-t border-slate-200">
      <label for="threshold" class="block text-xs font-medium text-slate-700 mb-1.5">Warn me when one city's exposure passes</label>
      <div class="flex items-center gap-2">
        <span class="text-sm text-slate-600">RM</span>
        <input id="threshold" type="number" min="10" step="10" class="w-24 h-10 rounded-lg border border-slate-300 px-3 text-sm tabular-nums"
          [value]="store.thresholdRm() / 1e6" (input)="store.setThreshold(+$any($event.target).value * 1e6)" />
        <span class="text-sm text-slate-600">million</span>
      </div>
    </div>
  `,
})
export class ScenarioPanel {
  protected readonly store = inject(ExposureStore);
  protected readonly minKm = RADIUS_MIN_KM;
  protected readonly maxKm = RADIUS_MAX_KM;
  protected readonly cities = CENTRE_CITIES;
  protected readonly modes: { id: Mode; label: string }[] = [
    { id: 'typhoon', label: 'Typhoon' },
    { id: 'flood', label: 'Flood zone' },
  ];

  protected readonly centreValue = computed(() => {
    const s = this.store.centreSource();
    return s.kind === 'city' ? s.name : s.kind;
  });

  protected readonly coords = computed(() => {
    const c = this.store.centre();
    if (!c) return '–';
    const ns = c.lat >= 0 ? 'N' : 'S';
    const ew = c.lon >= 0 ? 'E' : 'W';
    return `${Math.abs(c.lat).toFixed(2)}°${ns}, ${Math.abs(c.lon).toFixed(2)}°${ew}`;
  });

  protected onCentre(value: string): void {
    if (value === 'track') this.store.setTrackHour(this.store.trackHour());
    else if (value === 'custom') {
      const c = this.store.centre();
      if (c) this.store.setCentre({ kind: 'custom', point: c });
    } else this.store.setCentre({ kind: 'city', name: value });
  }
}
