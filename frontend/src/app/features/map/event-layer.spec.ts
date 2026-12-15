import * as L from 'leaflet';
import { describe, expect, it } from 'vitest';
import { DESIGN_META } from '../../../testing/design-meta';
import { EventLayer } from './event-layer';

const ZONES = DESIGN_META.flood_zones;
const circles = (layer: EventLayer) => layer.group.getLayers().filter((l): l is L.Circle => l instanceof L.Circle);
const polygons = (layer: EventLayer) => layer.group.getLayers().filter((l): l is L.Polygon => l instanceof L.Polygon);

describe('EventLayer', () => {
  it('draws the typhoon as three rings (35%, 70%, 100%) around the centre', () => {
    const layer = new EventLayer();
    layer.render({ kind: 'circle', center: { lat: 5.42, lon: 100.3 }, radius_km: 100 }, ZONES, null);
    const radii = circles(layer).map((c) => c.getRadius()).sort((a, b) => a - b);
    expect(radii).toEqual([35_000, 70_000, 100_000]);
    expect(circles(layer)[0].getLatLng()).toEqual(L.latLng(5.42, 100.3));
    expect(polygons(layer)).toHaveLength(0);
  });

  it('draws every flood zone and highlights the selected one', () => {
    const layer = new EventLayer();
    const klang = ZONES[0];
    layer.render({ kind: 'polygon', points: klang.points }, ZONES, klang.id);
    const polys = polygons(layer);
    expect(polys).toHaveLength(ZONES.length);
    const highlighted = polys.filter((p) => p.options.fillOpacity === 0.28);
    expect(highlighted).toHaveLength(1);
    expect(circles(layer)).toHaveLength(0);
  });

  it('draws an ad-hoc polygon (from a live alert) even when it is not a known zone', () => {
    const layer = new EventLayer();
    const points = ZONES[1].points.slice(0, 3);
    layer.render({ kind: 'polygon', points }, ZONES, 'alert');
    expect(polygons(layer).filter((p) => p.options.fillOpacity === 0.28)).toHaveLength(1);
    expect(polygons(layer)).toHaveLength(ZONES.length + 1);
  });

  it('clears the previous event on re-render', () => {
    const layer = new EventLayer();
    layer.render({ kind: 'circle', center: { lat: 5, lon: 100 }, radius_km: 50 }, ZONES, null);
    layer.render({ kind: 'circle', center: { lat: 5, lon: 100 }, radius_km: 80 }, ZONES, null);
    expect(circles(layer).map((c) => c.getRadius()).sort((a, b) => a - b)).toEqual([28_000, 56_000, 80_000]);
  });

  it('draws the dashed forecast track through every fix in typhoon mode', () => {
    const layer = new EventLayer();
    layer.render({ kind: 'circle', center: { lat: 5.42, lon: 100.3 }, radius_km: 100 }, ZONES, null, DESIGN_META.forecast_track);
    const lines = layer.group.getLayers().filter((l): l is L.Polyline => l instanceof L.Polyline && !(l instanceof L.Polygon));
    expect(lines).toHaveLength(1);
    expect(lines[0].getLatLngs()).toHaveLength(9);
    expect(lines[0].options.dashArray).toBe('6 4');
  });

  it('does not draw the forecast track in flood mode', () => {
    const layer = new EventLayer();
    layer.render({ kind: 'polygon', points: ZONES[0].points }, ZONES, ZONES[0].id, DESIGN_META.forecast_track);
    const lines = layer.group.getLayers().filter((l) => l instanceof L.Polyline && !(l instanceof L.Polygon));
    expect(lines).toHaveLength(0);
  });

  it('returns bounds that cover the event, for "fit"', () => {
    const layer = new EventLayer();
    layer.render({ kind: 'circle', center: { lat: 5.42, lon: 100.3 }, radius_km: 100 }, ZONES, null);
    expect(layer.bounds()!.contains(L.latLng(5.42, 100.3))).toBe(true);
  });
});
