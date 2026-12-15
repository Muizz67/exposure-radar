import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  effect,
  inject,
  untracked,
  viewChild,
} from '@angular/core';
import * as L from 'leaflet';
import { API_CONFIG } from '../../core/config/api-config';
import { ExposureStore } from '../../core/state/exposure.store';
import { MapStore } from '../../core/state/map.store';
import { UiStore } from '../../core/state/ui.store';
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
    </div>

    <div class="absolute right-4 bottom-8 z-[1000] rounded-xl bg-slate-900/90 text-slate-100 ring-1 ring-white/10 px-3 py-2.5 text-xs space-y-1.5">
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
  private readonly mapStore = inject(MapStore);
  private readonly ui = inject(UiStore);
  private readonly mapEl = viewChild.required<ElementRef<HTMLDivElement>>('mapEl');

  private map: L.Map | null = null;
  private readonly dots = new PolicyDotsLayer((id) => this.ui.select({ kind: 'policy', id }));
  private readonly eventLayer = new EventLayer();
  private centredOnce = false;

  constructor() {
    this.mapStore.loadPoints();

    afterNextRender(() => this.initMap());
    inject(DestroyRef).onDestroy(() => this.map?.remove());

    effect(() => this.dots.setPoints(this.mapStore.points()));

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
