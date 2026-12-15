import * as L from 'leaflet';
import type { Band, PolicyPoint } from '../../core/api/exposure.types';
import { BAND_COLOR } from '../../shared/constants/bands';
import { dotRadiusPx } from './map-geometry';

/**
 * All policy dots as canvas circle markers. Markers are created once (setPoints);
 * each new exposure result only restyles them (applyBands), so dragging the slider
 * never rebuilds 5,000 markers.
 */
export class PolicyDotsLayer {
  readonly group = L.layerGroup();
  private readonly markers = new Map<string, { marker: L.CircleMarker; insured: number }>();

  constructor(private readonly onSelect: (id: string) => void) {}

  get size(): number {
    return this.markers.size;
  }

  markerFor(id: string): L.CircleMarker | undefined {
    return this.markers.get(id)?.marker;
  }

  setPoints(points: PolicyPoint[]): void {
    this.group.clearLayers();
    this.markers.clear();
    for (const [id, lat, lon, insured] of points) {
      const marker = L.circleMarker([lat, lon], {
        radius: dotRadiusPx(insured, false),
        stroke: false,
        fillColor: BAND_COLOR.none,
        fillOpacity: 0.55,
        bubblingMouseEvents: false,
      });
      marker.on('click', () => this.onSelect(id));
      this.markers.set(id, { marker, insured });
      this.group.addLayer(marker);
    }
  }

  applyBands(bands: Map<string, Band>): void {
    for (const [id, { marker, insured }] of this.markers) {
      const band = bands.get(id);
      marker.setStyle({ fillColor: BAND_COLOR[band ?? 'none'], fillOpacity: band ? 0.9 : 0.55 });
      marker.setRadius(dotRadiusPx(insured, band !== undefined));
      if (band === 'severe') marker.bringToFront();
    }
  }
}
