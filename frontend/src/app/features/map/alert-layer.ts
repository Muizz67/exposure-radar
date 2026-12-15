import * as L from 'leaflet';
import type { DisasterAlert, Hazard, Severity } from '../../types/disaster';

const HAZARD_ICON: Record<Hazard, string> = {
  cyclone: 'tornado',
  flood: 'waves',
  earthquake: 'activity',
  heavy_rain: 'cloud-rain',
  wind: 'wind',
  volcano: 'mountain',
  wildfire: 'flame',
  other: 'triangle-alert',
};

/** Short glyph drawn inside the map pin (the lucide name is for alert cards). */
const HAZARD_GLYPH: Record<Hazard, string> = {
  cyclone: '🌀',
  flood: '≈',
  earthquake: '⌇',
  heavy_rain: '☂',
  wind: '≋',
  volcano: '▲',
  wildfire: '🔥',
  other: '!',
};

const SEVERITY_COLOR: Record<Severity, string> = {
  severe: '#B91C1C',
  moderate: '#EA580C',
  minor: '#CA8A04',
  info: '#2563EB',
};

export function alertIconSpec(a: DisasterAlert): { lucide: string; color: string } {
  return { lucide: HAZARD_ICON[a.hazard] ?? HAZARD_ICON.other, color: SEVERITY_COLOR[a.severity] ?? SEVERITY_COLOR.info };
}

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Live disaster alerts on the map. Clicking a pin reports its id (opens the incident drawer). */
export class AlertLayer {
  readonly group = L.layerGroup();

  constructor(private readonly onSelect: (id: string) => void) {}

  render(alerts: DisasterAlert[]): void {
    this.group.clearLayers();
    for (const a of alerts) {
      const layer = this.layerFor(a);
      if (!layer) continue;
      layer.bindTooltip(escapeHtml(a.title), { direction: 'top' });
      layer.on('click', () => this.onSelect(a.id));
      this.group.addLayer(layer);
    }
  }

  private layerFor(a: DisasterAlert): L.Layer | null {
    const g = a.geometry;
    const { color } = alertIconSpec(a);
    if (g.kind === 'point' || g.kind === 'circle') {
      const glyph = HAZARD_GLYPH[a.hazard] ?? HAZARD_GLYPH.other;
      const icon = L.divIcon({
        className: '',
        iconSize: [26, 26],
        iconAnchor: [13, 13],
        html: `<span style="display:grid;place-items:center;width:26px;height:26px;border-radius:9999px;background:${color};color:#fff;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.4);font-size:13px;font-weight:700">${glyph}</span>`,
      });
      return L.marker([g.lat, g.lon], { icon, keyboard: true, title: a.title, alt: a.title, zIndexOffset: 1000 });
    }
    if (g.kind === 'polygon') {
      return L.polygon(
        g.points.map((p) => [p.lat, p.lon] as L.LatLngTuple),
        { color, weight: 2, fillColor: color, fillOpacity: 0.15 },
      );
    }
    return null;
  }
}
