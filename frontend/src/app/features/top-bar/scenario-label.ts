import type { CentreSource, Mode } from '../../core/state/exposure.store';

export interface ScenarioLabelInput {
  mode: Mode;
  centreSource: CentreSource;
  trackHour: number;
  radiusKm: number;
  floodZoneName: string | null;
}

/** Header text, e.g. 'Typhoon · T+18h on forecast track · 100 km radius'. */
export function scenarioLabel(s: ScenarioLabelInput): string {
  if (s.mode === 'flood') return `Flood · ${s.floodZoneName ?? 'no zone selected'}`;
  const where =
    s.centreSource.kind === 'track'
      ? `T+${s.trackHour}h on forecast track`
      : s.centreSource.kind === 'city'
        ? s.centreSource.name
        : 'custom centre';
  return `Typhoon · ${where} · ${s.radiusKm} km radius`;
}

/** Timing chip, e.g. '5.4 ms · 5,000 scanned'. */
export function timingLabel(elapsedMs: number, scanned: number): string {
  const ms = elapsedMs < 1 ? elapsedMs.toFixed(2) : elapsedMs.toFixed(1);
  return `${ms} ms · ${scanned.toLocaleString('en-MY')} scanned`;
}
