import type { CentreSource, Mode } from '../../core/state/exposure.store';

/** A map click moves the typhoon centre; flood mode ignores clicks. */
export function centreFromClick(mode: Mode, lat: number, lon: number): CentreSource | null {
  if (mode !== 'typhoon') return null;
  const wrapped = ((((lon + 180) % 360) + 360) % 360) - 180;
  return { kind: 'custom', point: { lat, lon: Math.round(wrapped * 1e6) / 1e6 } };
}
