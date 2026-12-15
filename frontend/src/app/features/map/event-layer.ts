import * as L from 'leaflet';
import type { ExposureEvent, FloodZone, ForecastTrack, LatLon } from '../../core/api/exposure.types';
import { ringRadiiMeters } from './map-geometry';

const KM_PER_DEG = 111.32;
const toLatLngs = (pts: LatLon[]): L.LatLngExpression[] => pts.map((p) => [p.lat, p.lon]);

/** The simulated event on the map: typhoon rings + centre, or flood-zone polygons. */
export class EventLayer {
  readonly group = L.layerGroup();
  private currentBounds: L.LatLngBounds | null = null;

  /**
   * @param zones all known flood zones (drawn dimmed in flood mode)
   * @param selectedZoneId id of the zone in the event; an id not in `zones` (e.g. 'alert') draws the event polygon itself
   * @param track forecast track, drawn as a dashed line in typhoon mode
   */
  render(event: ExposureEvent, zones: FloodZone[], selectedZoneId: string | null, track?: ForecastTrack): void {
    this.group.clearLayers();
    if (event.kind === 'circle') {
      if (track) this.renderTrack(track);
      this.renderTyphoon(event.center, event.radius_km);
    }
    else this.renderFlood(event.points, zones, selectedZoneId);
  }

  bounds(): L.LatLngBounds | null {
    return this.currentBounds;
  }

  private renderTyphoon(center: LatLon, radiusKm: number): void {
    const [severe, high, outer] = ringRadiiMeters(radiusKm);
    const at: L.LatLngExpression = [center.lat, center.lon];
    this.group.addLayer(
      L.circle(at, { radius: outer, color: '#A5B4FC', weight: 2, fillColor: '#6366F1', fillOpacity: 0.14, interactive: false }),
    );
    this.group.addLayer(
      L.circle(at, { radius: high, color: '#A5B4FC', opacity: 0.55, weight: 1.2, dashArray: '5 5', fill: false, interactive: false }),
    );
    this.group.addLayer(
      L.circle(at, { radius: severe, color: '#FCA5A5', opacity: 0.7, weight: 1.2, dashArray: '5 5', fillColor: '#EF4444', fillOpacity: 0.1, interactive: false }),
    );
    this.group.addLayer(
      L.circleMarker(at, { radius: 10, color: '#FFFFFF', weight: 2.5, fillColor: '#4F46E5', fillOpacity: 1, interactive: false }),
    );
    const dLat = radiusKm / KM_PER_DEG;
    const dLon = dLat / Math.cos((center.lat * Math.PI) / 180);
    this.currentBounds = L.latLngBounds([center.lat - dLat, center.lon - dLon], [center.lat + dLat, center.lon + dLon]);
  }

  private renderTrack(track: ForecastTrack): void {
    this.group.addLayer(
      L.polyline(toLatLngs(track.points), { color: '#475569', opacity: 0.8, weight: 1.6, dashArray: '6 4', interactive: false }),
    );
    track.points.forEach((p, i) => {
      const fix = L.circleMarker([p.lat, p.lon], { radius: 3, color: '#475569', weight: 1.4, fillColor: '#FFFFFF', fillOpacity: 1, interactive: false });
      if (i % 2 === 0) fix.bindTooltip(`+${i * track.step_hours}h`, { permanent: true, direction: 'bottom', className: 'track-label' });
      this.group.addLayer(fix);
    });
  }

  private renderFlood(points: LatLon[], zones: FloodZone[], selectedZoneId: string | null): void {
    const known = zones.some((z) => z.id === selectedZoneId);
    for (const z of zones) this.group.addLayer(this.zonePolygon(z.points, z.id === selectedZoneId, z.name));
    if (!known) this.group.addLayer(this.zonePolygon(points, true, 'Live alert area'));
    this.currentBounds = L.latLngBounds(toLatLngs(points) as L.LatLngTuple[]);
  }

  private zonePolygon(points: LatLon[], selected: boolean, name: string): L.Polygon {
    return L.polygon(toLatLngs(points), {
      color: selected ? '#7DD3FC' : '#64748B',
      weight: selected ? 2 : 1,
      dashArray: selected ? undefined : '4 4',
      fillColor: selected ? '#38BDF8' : '#64748B',
      fillOpacity: selected ? 0.28 : 0.12,
      interactive: false,
    }).bindTooltip(name, { permanent: selected, direction: 'center', className: 'zone-label' });
  }
}
