import type { ForecastTrack, LatLon } from '../../../core/api/exposure.types';

/** Storm centre at `hour` along the forecast track: linear between fixes, clamped to the track's ends. */
export function trackAt(track: ForecastTrack, hour: number): LatLon {
  const pts = track.points;
  const last = pts.length - 1;
  const pos = Math.max(0, hour) / track.step_hours;
  if (pos >= last) return pts[last];
  const i = Math.floor(pos);
  const f = pos - i;
  if (f === 0) return pts[i];
  const a = pts[i];
  const b = pts[i + 1];
  return { lat: a.lat + (b.lat - a.lat) * f, lon: a.lon + (b.lon - a.lon) * f };
}

/** 'T+18h · Wed 16 Dec, 06:00' in Asia/Kuala_Lumpur. */
export function hourLabel(track: ForecastTrack, hour: number): string {
  const at = new Date(new Date(track.start).getTime() + hour * 3_600_000);
  const when = at.toLocaleString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Kuala_Lumpur',
  });
  return `T+${hour}h · ${when}`;
}
