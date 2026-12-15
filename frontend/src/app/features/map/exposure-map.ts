import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  afterNextRender,
  effect,
  inject,
  untracked,
  viewChild,
} from '@angular/core';
import * as L from 'leaflet';
import { API_CONFIG } from '../../core/config/api-config';
import { RainViewerClient } from '../../core/api/feeds/rainviewer.client';
import { frameTimeLabel, radarTileUrl } from '../../core/api/feeds/rainviewer.parse';
import { AlertsStore } from '../../core/state/alerts.store';
import { ExposureStore } from '../../core/state/exposure.store';
import { MapStore } from '../../core/state/map.store';
import { UiStore } from '../../core/state/ui.store';
import { AlertLayer } from './alert-layer';
import { EventLayer } from './event-layer';
import { centreFromClick } from './map-click';
import { bandIndex } from './map-geometry';
import { PolicyDotsLayer } from './policy-dots-layer';

/** Leaflet map: base tiles, policy dots coloured by band, and the simulated event. */
@Component({
  selector: 'app-exposure-map',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'absolute inset-0 block' },
  template: `
    <div #mapEl class="absolute inset-0" [class.cursor-crosshair]="exposure.mode() === 'typhoon'"></div>

    <div class="absolute top-4 right-4 z-[1000] flex flex-col rounded-xl overflow-hidden bg-white shadow-lg ring-1 ring-black/5">
      <button type="button" class="w-11 h-11 grid place-items-center hover:bg-slate-100 text-lg" aria-label="Zoom in" (click)="zoomIn()">+</button>
      <button type="button" class="w-11 h-11 grid place-items-center hover:bg-slate-100 border-t border-slate-200 text-lg" aria-label="Zoom out" (click)="zoomOut()">−</button>
      <button type="button" class="w-11 h-11 grid place-items-center hover:bg-slate-100 border-t border-slate-200" aria-label="Centre on event" (click)="fitEvent()">⌖</button>
      <button type="button" class="w-11 h-11 grid place-items-center hover:bg-slate-100 border-t border-slate-200 disabled:opacity-40"
        aria-label="Show my location" [disabled]="!canLocate" [title]="canLocate ? 'Show my location' : 'Location is not available in this browser'"
        (click)="locateMe()">◉</button>
      <button type="button" class="w-11 h-11 grid place-items-center border-t border-slate-200 text-xs font-semibold"
        [class]="mapStore.radarOn() ? 'bg-sky-600 text-white' : 'hover:bg-slate-100'"
        [attr.aria-pressed]="mapStore.radarOn()" aria-label="Rain radar" title="Live rain radar (RainViewer)" (click)="toggleRadar()">Rain</button>
    </div>

    @if (mapStore.radarOn()) {
      <div class="absolute top-4 right-20 z-[1000] w-56 rounded-xl bg-white shadow-lg ring-1 ring-black/5 px-3 py-2 text-xs">
        @if (radar.frames().frames.length) {
          <div class="flex items-center justify-between mb-1">
            <label for="radarFrame" class="font-medium text-slate-700">Rain radar</label>
            <span class="tabular-nums font-semibold">{{ frameLabel() }}</span>
          </div>
          <input id="radarFrame" type="range" min="0" [max]="radar.frames().frames.length - 1" step="1" class="w-full accent-sky-600"
            [value]="frameIndex()" (input)="mapStore.setRadarFrame(+$any($event.target).value)" />
        } @else {
          <p class="text-slate-600">{{ radar.status().state === 'error' ? 'Radar unavailable right now' : 'Loading radar…' }}</p>
        }
        @if (radar.status().state === 'fallback') {
          <p class="mt-1 text-amber-700">Offline snapshot: live radar unreachable</p>
        }
      </div>
    }

    <div class="hidden sm:block absolute right-4 bottom-[112px] z-[1000] rounded-xl bg-slate-900/90 text-slate-100 ring-1 ring-white/10 px-3 py-2.5 text-xs space-y-1.5">
      <p class="font-semibold text-[11px] uppercase tracking-wide text-slate-300">Severity</p>
      <p class="flex items-center gap-2"><span class="w-3 h-3 rounded-full bg-[#EF4444]"></span>Severe · inner 35%</p>
      <p class="flex items-center gap-2"><span class="w-3 h-3 rounded-full bg-[#FB923C]"></span>High · 35–70%</p>
      <p class="flex items-center gap-2"><span class="w-3 h-3 rounded-full bg-[#FACC15]"></span>Moderate · outer ring</p>
      <p class="flex items-center gap-2"><span class="w-3 h-3 rounded-full bg-slate-500"></span>Not affected / filtered</p>
      <p class="text-slate-400 pt-0.5">Dot size = insured value</p>
    </div>
  `,
})
export class ExposureMap {
  protected readonly exposure = inject(ExposureStore);
  protected readonly mapStore = inject(MapStore);
  protected readonly radar = inject(RainViewerClient);
  private radarLayer: L.TileLayer | null = null;

  protected readonly frameIndex = computed(() => {
    const n = this.radar.frames().frames.length;
    const i = this.mapStore.radarFrame();
    return i < 0 || i >= n ? n - 1 : i;
  });
  protected readonly frameLabel = computed(() => {
    const f = this.radar.frames().frames[this.frameIndex()];
    return f ? frameTimeLabel(f.time) : '';
  });
  private readonly ui = inject(UiStore);
  private readonly mapEl = viewChild.required<ElementRef<HTMLDivElement>>('mapEl');

  private map: L.Map | null = null;
  private readonly dots = new PolicyDotsLayer((id) => this.ui.select({ kind: 'policy', id }));
  private readonly eventLayer = new EventLayer();
  private readonly alerts = inject(AlertsStore);
  private readonly alertLayer = new AlertLayer((id) => this.ui.select({ kind: 'alert', id }));
  private centredOnce = false;

  constructor() {
    this.mapStore.loadPoints();

    afterNextRender(() => this.initMap());
    inject(DestroyRef).onDestroy(() => this.map?.remove());

    effect(() => this.dots.setPoints(this.mapStore.points()));

    effect(() => this.alertLayer.render(this.alerts.visibleAlerts()));

    effect(() => {
      const res = this.exposure.result();
      this.mapStore.points(); // re-apply after points arrive
      this.dots.applyBands(bandIndex(res?.affected ?? []));
    });

    effect(() => {
      const event = this.exposure.event();
      const zones = this.exposure.meta()?.flood_zones ?? [];
      const zoneId = this.exposure.floodZone()?.id ?? null;
      if (!event) return;
      this.eventLayer.render(event, zones, zoneId, this.exposure.meta()?.forecast_track);
      untracked(() => this.centreOnFirstEvent());
    });

    effect(() => {
      const on = this.mapStore.radarOn();
      const { host, frames } = this.radar.frames();
      const frame = frames[this.frameIndex()];
      untracked(() => this.showRadar(on && host && frame ? radarTileUrl(host, frame) : null));
    });

    effect(() => {
      const f = this.ui.focus();
      if (f) untracked(() => this.map?.flyTo([f.point.lat, f.point.lon], f.zoom, { animate: !reducedMotion() }));
    });
  }

  /** Map click: in typhoon mode, move the storm centre there. Flood mode ignores clicks. */
  handleMapClick(lat: number, lon: number): void {
    const centre = centreFromClick(this.exposure.mode(), lat, lon);
    if (centre) this.exposure.setCentre(centre);
  }

  protected readonly canLocate = typeof navigator !== 'undefined' && 'geolocation' in navigator;
  private locationMarker: L.CircleMarker | null = null;

  locateMe(): void {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (!this.map) return;
        const at: L.LatLngTuple = [pos.coords.latitude, pos.coords.longitude];
        this.locationMarker?.remove();
        this.locationMarker = L.circleMarker(at, { radius: 7, color: '#fff', weight: 2, fillColor: '#2563EB', fillOpacity: 1 })
          .bindTooltip('You are here')
          .addTo(this.map);
        this.map.flyTo(at, 11, { animate: !reducedMotion() });
      },
      () => {
        /* permission denied or unavailable: nothing to show */
      },
      { timeout: 8000 },
    );
  }

  toggleRadar(): void {
    this.mapStore.toggleRadar();
    if (this.mapStore.radarOn()) this.radar.start();
  }

  private showRadar(url: string | null): void {
    if (!this.map) return;
    if (!url) {
      this.radarLayer?.remove();
      this.radarLayer = null;
      return;
    }
    const { attribution, maxNativeZoom, opacity } = API_CONFIG.map.radar;
    if (this.radarLayer) this.radarLayer.setUrl(url);
    else this.radarLayer = L.tileLayer(url, { attribution, maxNativeZoom, opacity, zIndex: 300 }).addTo(this.map);
  }

  zoomIn(): void {
    this.map?.zoomIn();
  }

  zoomOut(): void {
    this.map?.zoomOut();
  }

  fitEvent(): void {
    const b = this.eventLayer.bounds();
    if (b) this.map?.fitBounds(b, { padding: [40, 40], animate: !reducedMotion() });
  }

  /** Expose the Leaflet map to sibling layers (radar, alert pins) owned by the map stage. */
  leaflet(): L.Map | null {
    return this.map;
  }

  private initMap(): void {
    const { url, attribution, maxZoom } = API_CONFIG.map.baseTiles;
    this.map = L.map(this.mapEl().nativeElement, { preferCanvas: true, zoomControl: false, attributionControl: true })
      .setView([4.6, 101.2], 7);
    L.tileLayer(url, { attribution, maxZoom }).addTo(this.map);
    this.eventLayer.group.addTo(this.map);
    this.dots.group.addTo(this.map);
    this.alertLayer.group.addTo(this.map);
    this.map.on('click', (e: L.LeafletMouseEvent) => this.handleMapClick(e.latlng.lat, e.latlng.lng));
    this.centreOnFirstEvent();
    // The container may size after first paint (flex layout); let Leaflet re-measure.
    setTimeout(() => this.map?.invalidateSize(), 0);
  }

  private centreOnFirstEvent(): void {
    if (this.centredOnce || !this.map) return;
    const b = this.eventLayer.bounds();
    if (!b) return;
    this.centredOnce = true;
    this.map.fitBounds(b, { padding: [40, 40], animate: false });
  }
}

function reducedMotion(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}
