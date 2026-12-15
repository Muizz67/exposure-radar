import type { DisasterAlert, Hazard, Magnitude, Severity } from '../../../types/disaster';
import { geoJsonPoint, isPresent, isoTime, list, num, record, text } from './raw';

const HAZARD: Record<string, Hazard> = { TC: 'cyclone', FL: 'flood', EQ: 'earthquake' };
const SEVERITY: Record<string, Severity> = { Green: 'minor', Orange: 'moderate', Red: 'severe' };
const UNIT: Record<string, Magnitude['unit']> = { EQ: 'Mw', TC: 'kmh' };

export function normalizeGdacs(raw: unknown): DisasterAlert[] {
  return list(record(raw)['features']).map(toAlert).filter(isPresent);
}

function toAlert(feature: unknown): DisasterAlert | null {
  const f = record(feature);
  const p = record(f['properties']);
  const point = geoJsonPoint(f['geometry']);
  const type = text(p['eventtype']) ?? '';
  const severity = SEVERITY[text(p['alertlevel']) ?? ''];
  const title = text(p['name']);
  const issuedAt = isoTime(p['fromdate'], 'Z');
  const id = p['eventid'];
  // GDACS also returns past events; these are not live alerts.
  if (p['iscurrent'] === 'false') return null;
  if (!point || !severity || !title || !issuedAt || id == null) return null;

  const detail = record(p['severitydata']);
  const value = num(detail['severity']);
  const unit = UNIT[type];
  return {
    id: `gdacs:${type}${id}`,
    source: 'gdacs',
    hazard: HAZARD[type] ?? 'other',
    severity,
    title,
    description: text(detail['severitytext']),
    issuedAt,
    geometry: { kind: 'point', ...point },
    magnitude: value && unit ? { value, unit } : undefined,
    url: text(record(p['url'])['report']),
  };
}
