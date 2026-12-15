import type { DisasterAlert, Severity } from '../../../types/disaster';
import { geoJsonPoint, isPresent, list, num, record, text } from './raw';

const severityFor = (mag: number): Severity =>
  mag >= 6.5 ? 'severe' : mag >= 5 ? 'moderate' : 'minor';

export function normalizeUsgs(raw: unknown): DisasterAlert[] {
  return list(record(raw)['features']).map(toAlert).filter(isPresent);
}

function toAlert(feature: unknown): DisasterAlert | null {
  const f = record(feature);
  const p = record(f['properties']);
  const point = geoJsonPoint(f['geometry']);
  const id = text(f['id']);
  const mag = num(p['mag']);
  const time = num(p['time']); // milliseconds since 1970
  if (!point || !id || mag === undefined || time === undefined) return null;
  return {
    id: `usgs:${id}`,
    source: 'usgs',
    hazard: 'earthquake',
    severity: severityFor(mag),
    title: text(p['title']) ?? `M ${mag} earthquake`,
    issuedAt: new Date(time).toISOString(),
    geometry: { kind: 'point', ...point },
    magnitude: { value: mag, unit: 'Mw' },
    url: text(p['url']),
  };
}
