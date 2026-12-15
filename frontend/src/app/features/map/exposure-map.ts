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
import { bandIndex } from './map-geometry';
import { PolicyDotsLayer } from './policy-dots-layer';

/** Leaflet map: base tiles, policy dots coloured by band, and the simulated event. */
@Component({
  selector: 'app-exposure-map',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'absolute inset-0 block' },
  template: `<div #mapEl class="absolute inset-0" [class.cursor-crosshair]="exposure.mode() === 'typhoon'"></div>`,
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
      this.eventLayer.render(event, zones, zoneId);
      untracked(() => this.centreOnFirstEvent());
    });

    effect(() => {
      const f = this.ui.focus();
      if (f) untracked(() => this.map?.flyTo([f.point.lat, f.point.lon], f.zoom, { animate: !reducedMotion() }));
    });
  }

  /** Map click: in typhoon mode, move the storm centre there. Flood mode ignores clicks. */
  handleMapClick(lat: number, lon: number): void {
    if (this.exposure.mode() !== 'typhoon') return;
    this.exposure.setCentre({ kind: 'custom', point: { lat, lon } });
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
