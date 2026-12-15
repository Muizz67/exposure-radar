import * as L from 'leaflet';
import { describe, expect, it, vi } from 'vitest';
import type { DisasterAlert } from '../../types/disaster';
import { AlertLayer, alertIconSpec } from './alert-layer';

const alert = (over: Partial<DisasterAlert>): DisasterAlert => ({
  id: 'gdacs:1', source: 'gdacs', hazard: 'cyclone', severity: 'severe', title: 'Typhoon',
  issuedAt: '2026-12-15T00:00:00Z', geometry: { kind: 'point', lat: 14.6, lon: 121 }, ...over,
});

describe('alertIconSpec', () => {
  it('maps a severe cyclone to a red tornado', () =>
    expect(alertIconSpec(alert({}))).toEqual({ lucide: 'tornado', color: '#B91C1C' }));
  it('maps each hazard to its icon', () => {
    expect(alertIconSpec(alert({ hazard: 'flood', severity: 'moderate' }))).toEqual({ lucide: 'waves', color: '#EA580C' });
    expect(alertIconSpec(alert({ hazard: 'earthquake', severity: 'minor' }))).toEqual({ lucide: 'activity', color: '#CA8A04' });
    expect(alertIconSpec(alert({ hazard: 'wildfire', severity: 'info' }))).toEqual({ lucide: 'flame', color: '#2563EB' });
  });
  it('falls back for unknown hazards', () => expect(alertIconSpec(alert({ hazard: 'other' })).lucide).toBe('triangle-alert'));
});

describe('AlertLayer', () => {
  const markers = (l: AlertLayer) => l.group.getLayers().filter((x): x is L.Marker => x instanceof L.Marker);
  const polygons = (l: AlertLayer) => l.group.getLayers().filter((x): x is L.Polygon => x instanceof L.Polygon);

  it('pins points and circles, outlines polygons, skips area-wide warnings', () => {
    const layer = new AlertLayer(() => {});
    layer.render([
      alert({ id: 'a' }),
      alert({ id: 'b', geometry: { kind: 'circle', lat: 3, lon: 101, radiusKm: 50 } }),
      alert({ id: 'c', geometry: { kind: 'polygon', points: [{ lat: 3, lon: 101 }, { lat: 3.2, lon: 101 }, { lat: 3.2, lon: 101.2 }] } }),
      alert({ id: 'd', geometry: { kind: 'none' } }),
    ]);
    expect(markers(layer)).toHaveLength(2);
    expect(polygons(layer)).toHaveLength(1);
  });

  it('reports the alert id on click', () => {
    const onSelect = vi.fn();
    const layer = new AlertLayer(onSelect);
    layer.render([alert({ id: 'usgs:42' })]);
    markers(layer)[0].fire('click');
    expect(onSelect).toHaveBeenCalledWith('usgs:42');
  });

  it('escapes alert titles in the tooltip (feeds are untrusted)', () => {
    const layer = new AlertLayer(() => {});
    layer.render([alert({ title: '<img src=x onerror=alert(1)>' })]);
    const content = String(markers(layer)[0].getTooltip()!.getContent());
    expect(content).not.toContain('<img');
    expect(content).toContain('&lt;img');
  });

  it('replaces pins on re-render', () => {
    const layer = new AlertLayer(() => {});
    layer.render([alert({ id: 'a' }), alert({ id: 'b' })]);
    layer.render([alert({ id: 'a' })]);
    expect(markers(layer)).toHaveLength(1);
  });
});
