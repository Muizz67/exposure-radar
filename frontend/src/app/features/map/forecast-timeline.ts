import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, signal, untracked } from '@angular/core';
import { ExposureStore, TRACK_MAX_HOUR } from '../../core/state/exposure.store';
import { hourLabel } from '../../shared/utils/geo/track';

export const PLAY_STEP_MS = 220;

// Owner: Dev A. Forecast-track scrubber with play/pause (design #timeline).
@Component({
  selector: 'app-forecast-timeline',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex items-center gap-3">
      <button id="btnPlay" type="button" (click)="toggle()" [attr.aria-label]="playing() ? 'Pause' : 'Play forecast track'"
        class="w-11 h-11 shrink-0 grid place-items-center rounded-full bg-indigo-600 text-white hover:bg-indigo-700 text-lg">
        {{ playing() ? '❚❚' : '▶' }}
      </button>
      <div class="flex-1 min-w-0">
        <div class="flex items-center justify-between gap-2 mb-1">
          <label for="trackHour" class="text-xs font-medium text-slate-700">Forecast track</label>
          <p id="trackReadout" class="text-xs font-semibold tabular-nums text-slate-900 truncate">{{ readout() }}</p>
        </div>
        <input id="trackHour" type="range" min="0" [max]="maxHour" step="1" class="w-full h-2 accent-indigo-600"
          aria-describedby="trackReadout" [value]="store.trackHour()" (input)="scrub(+$any($event.target).value)" />
        <div class="flex justify-between text-[11px] text-slate-600 tabular-nums">
          <span>T+0</span><span>+12h</span><span>+24h</span><span>+36h</span><span>+48h</span>
        </div>
      </div>
    </div>
    @if (store.centreSource().kind !== 'track') {
      <p id="trackDetached" class="mt-1.5 text-xs text-amber-800">Centre set by hand. Move the slider to snap back to the track.</p>
    }
  `,
})
export class ForecastTimeline {
  protected readonly store = inject(ExposureStore);
  protected readonly maxHour = TRACK_MAX_HOUR;
  protected readonly playing = signal(false);
  private timer: ReturnType<typeof setInterval> | null = null;

  protected readonly readout = computed(() => {
    const track = this.store.meta()?.forecast_track;
    return track ? hourLabel(track, this.store.trackHour()) : '';
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stop());
    // A hand-placed centre (city or map click) takes over from the track: stop playing.
    effect(() => {
      if (this.store.centreSource().kind !== 'track') untracked(() => this.stop());
    });
  }

  toggle(): void {
    if (this.playing()) return this.stop();
    if (this.store.trackHour() >= TRACK_MAX_HOUR) this.store.setTrackHour(0);
    else this.store.setTrackHour(this.store.trackHour());
    this.playing.set(true);
    this.timer = setInterval(() => {
      if (this.store.centreSource().kind !== 'track') return this.stop();
      const next = this.store.trackHour() + 1;
      this.store.setTrackHour(next);
      if (next >= TRACK_MAX_HOUR) this.stop();
    }, PLAY_STEP_MS);
  }

  protected scrub(hour: number): void {
    this.store.setTrackHour(hour);
  }

  private stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.playing.set(false);
  }
}
