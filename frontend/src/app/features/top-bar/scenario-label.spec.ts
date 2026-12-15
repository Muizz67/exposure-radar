import { describe, expect, it } from 'vitest';
import { scenarioLabel, timingLabel } from './scenario-label';

const base = { trackHour: 18, radiusKm: 100, floodZoneName: null };

describe('scenarioLabel', () => {
  it('describes the forecast-track typhoon like the design', () =>
    expect(scenarioLabel({ ...base, mode: 'typhoon', centreSource: { kind: 'track' } })).toBe(
      'Typhoon · T+18h on forecast track · 100 km radius',
    ));

  it('names the city centre', () =>
    expect(scenarioLabel({ ...base, mode: 'typhoon', centreSource: { kind: 'city', name: 'Ipoh' }, radiusKm: 50 })).toBe(
      'Typhoon · Ipoh · 50 km radius',
    ));

  it('calls a clicked point a custom centre', () =>
    expect(
      scenarioLabel({ ...base, mode: 'typhoon', centreSource: { kind: 'custom', point: { lat: 1, lon: 2 } } }),
    ).toBe('Typhoon · custom centre · 100 km radius'));

  it('describes a flood by its basin', () =>
    expect(
      scenarioLabel({ ...base, mode: 'flood', centreSource: { kind: 'track' }, floodZoneName: 'Klang Valley basin' }),
    ).toBe('Flood · Klang Valley basin'));
});

describe('timingLabel', () => {
  it('shows calculation time and policies scanned', () => expect(timingLabel(5.4, 5000)).toBe('5.4 ms · 5,000 scanned'));
  it('shows two decimals under 1 ms', () => expect(timingLabel(0.456, 5000)).toBe('0.46 ms · 5,000 scanned'));
});
