import type { DisasterAlert, Hazard } from '../../../types/disaster';
import { geoJsonPoint, isPresent, isoTime, list, record, text } from './raw';

const HAZARD: Record<string, Hazard> = {
  severeStorms: 'cyclone',
  floods: 'flood',
  wildfires: 'wildfire',
  volcanoes: 'volcano',
  earthquakes: 'earthquake',
};

export function normalizeEonet(raw: unknown): DisasterAlert[] {
  return list(record(raw)['events']).map(toAlert).filter(isPresent);
}

function toAlert(event: unknown): DisasterAlert | null {
  const e = record(event);
  const latest = record(list(e['geometry']).at(-1)); // a moving storm lists its whole path
  const point = geoJsonPoint(latest);
  const id = text(e['id']);
  const title = text(e['title']);
  const issuedAt = isoTime(latest['date'], 'Z');
  if (!point || !id || !title || !issuedAt) return null;
  return {
    id: `eonet:${id}`,
    source: 'eonet',
    hazard: HAZARD[text(record(list(e['categories'])[0])['id']) ?? ''] ?? 'other',
    severity: 'moderate', // EONET does not rate severity
    title,
    description: text(e['description']),
    issuedAt,
    geometry: { kind: 'point', ...point },
    url: text(record(list(e['sources'])[0])['url']),
  };
}
