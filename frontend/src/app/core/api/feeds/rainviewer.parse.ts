import { API_CONFIG } from '../../config/api-config';
import type { RadarFrame } from '../../../types/disaster';

export interface RadarFrames {
  host: string;
  frames: RadarFrame[];
}

export function radarTileUrl(host: string, frame: RadarFrame): string {
  return `${host}${frame.path}${API_CONFIG.map.radar.tileSuffix}`;
}

/** Defensive parse of RainViewer weather-maps.json: bad frames dropped, non-https host rejected. */
export function parseRainViewer(raw: unknown): RadarFrames {
  const r = raw as { host?: unknown; radar?: { past?: unknown } } | null;
  const host = typeof r?.host === 'string' && r.host.startsWith('https://') ? r.host : '';
  const past = Array.isArray(r?.radar?.past) ? r.radar.past : [];
  const frames = past.filter(
    (f): f is RadarFrame =>
      !!f && typeof (f as RadarFrame).time === 'number' && typeof (f as RadarFrame).path === 'string' && (f as RadarFrame).path.startsWith('/'),
  );
  return host ? { host, frames: frames.map(({ time, path }) => ({ time, path })) } : { host: '', frames: [] };
}

/** Frame time as HH:mm in Kuala Lumpur. */
export function frameTimeLabel(unixSeconds: number): string {
  return new Date(unixSeconds * 1000).toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Kuala_Lumpur',
  });
}
