import type { DisasterAlert, Hazard, Severity } from '../../../types/disaster';
import { isPresent, isoTime, list, num, record, regionPoint, text } from './raw';

const FLOOD_SEVERITY: Record<string, Severity> = {
  ALERT: 'minor',
  WARNING: 'moderate',
  DANGER: 'severe',
};

const hazardFor = (title: string): Hazard =>
  /wind/i.test(title) ? 'wind' : /rain/i.test(title) ? 'heavy_rain' : 'other';

/** Area-wide weather warnings. They have no coordinates, so they are listed but not mapped. */
export function normalizeDatagovmyWarnings(raw: unknown): DisasterAlert[] {
  return list(raw).map(toWarning).filter(isPresent);
}

/** River stations. Only those at alert level or above become alerts. */
export function normalizeDatagovmyFlood(raw: unknown): DisasterAlert[] {
  return list(raw).map(toFloodAlert).filter(isPresent);
}

function toWarning(item: unknown): DisasterAlert | null {
  const w = record(item);
  const issue = record(w['warning_issue']);
  const title = text(issue['title_en']);
  const issuedAt = isoTime(issue['issued'], '+08:00');
  // The feed sends a "No Advisory" entry when there is nothing to report.
  if (!title || !issuedAt || /^no advisory/i.test(title)) return null;
  return {
    // The feed has no id, and one issue can contain several warnings with the same title.
    id: `datagovmy:warning:${issuedAt}:${title}:${text(w['valid_from']) ?? ''}`,
    source: 'datagovmy',
    hazard: hazardFor(title),
    severity: /severe/i.test(text(w['heading_en']) ?? '') ? 'severe' : 'info',
    title,
    description: text(w['text_en']),
    issuedAt,
    expiresAt: isoTime(w['valid_to'], '+08:00'),
    geometry: { kind: 'none' },
    country: 'MY',
  };
}

function toFloodAlert(item: unknown): DisasterAlert | null {
  const s = record(item);
  const level = text(s['water_level_indicator']) ?? '';
  const severity = FLOOD_SEVERITY[level];
  const point = regionPoint(s['latitude'], s['longitude']);
  const id = text(s['station_id']);
  const station = text(s['station_name']);
  const issuedAt = isoTime(s['water_level_update_datetime'], '+08:00');
  if (!severity || !point || !id || !station || !issuedAt) return null;

  const metres = num(s['water_level_current']);
  const trend = text(s['water_level_trend'])?.toLowerCase().replace('_', ' ');
  return {
    id: `datagovmy:flood:${id}`,
    source: 'datagovmy',
    hazard: 'flood',
    severity,
    title: [station, text(s['district'])].filter(isPresent).join(', '),
    description: `River level: ${level.toLowerCase()}${trend ? `, ${trend}` : ''}`,
    issuedAt,
    geometry: { kind: 'point', ...point },
    magnitude: metres === undefined ? undefined : { value: metres, unit: 'm' },
    country: 'MY',
  };
}
