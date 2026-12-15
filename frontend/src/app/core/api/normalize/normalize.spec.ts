import { describe, expect, it } from 'vitest';
import datagovmyFlood from '../../../../../public/fixtures/live/datagovmy-flood.json';
import datagovmyWarning from '../../../../../public/fixtures/live/datagovmy-warning.json';
import eonet from '../../../../../public/fixtures/live/eonet.json';
import gdacs from '../../../../../public/fixtures/live/gdacs.json';
import usgs from '../../../../../public/fixtures/live/usgs.json';
import { normalizeDatagovmyFlood, normalizeDatagovmyWarnings } from './datagovmy';
import { normalizeEonet } from './eonet';
import { normalizeGdacs } from './gdacs';
import { normalizeUsgs } from './usgs';

const ALL = [
  { name: 'gdacs', source: 'gdacs', run: normalizeGdacs, sample: gdacs },
  { name: 'usgs', source: 'usgs', run: normalizeUsgs, sample: usgs },
  { name: 'data.gov.my warnings', source: 'datagovmy', run: normalizeDatagovmyWarnings, sample: datagovmyWarning },
  { name: 'data.gov.my floods', source: 'datagovmy', run: normalizeDatagovmyFlood, sample: datagovmyFlood },
  { name: 'eonet', source: 'eonet', run: normalizeEonet, sample: eonet },
];

describe.each(ALL)('$name', ({ source, run, sample }) => {
  it('turns the saved feed into valid alerts inside the region', () => {
    const alerts = run(sample);
    expect(alerts.length).toBeGreaterThan(0);
    for (const a of alerts) {
      expect(a.id.startsWith(`${source}:`)).toBe(true);
      expect(new Date(a.issuedAt).toISOString()).toBe(a.issuedAt);
      if (a.geometry.kind !== 'point') continue;
      expect(a.geometry.lon).toBeGreaterThanOrEqual(90);
      expect(a.geometry.lon).toBeLessThanOrEqual(150);
      expect(a.geometry.lat).toBeGreaterThanOrEqual(-12);
      expect(a.geometry.lat).toBeLessThanOrEqual(25);
    }
    expect(new Set(alerts.map((a) => a.id)).size).toBe(alerts.length);
  });

  it('never throws on malformed data', () => {
    for (const bad of [null, undefined, 'oops', 7, [], [null, 1, {}], { features: [null, {}], events: [{}] },
      { features: [{ geometry: null, properties: {} }], events: [{ geometry: [], categories: null }] }]) {
      expect(run(bad)).toEqual([]);
    }
  });
});

describe('feed details', () => {
  const quake = (mag: number, lon = 101) => ({
    features: [{ id: 'x', properties: { mag, time: 1797285264490, title: 'Quake' }, geometry: { coordinates: [lon, 3, 10] } }],
  });

  it('USGS: severity follows magnitude, and other regions are dropped', () => {
    expect(normalizeUsgs(quake(6.8))[0].severity).toBe('severe');
    expect(normalizeUsgs(quake(5))[0].severity).toBe('moderate');
    expect(normalizeUsgs(quake(4.9))[0].severity).toBe('minor');
    expect(normalizeUsgs(quake(6.8, 176))).toEqual([]);
  });

  it('GDACS: reads a red cyclone and skips past events', () => {
    const cyclone = (iscurrent: string) => ({
      features: [{
        geometry: { coordinates: [121, 14.6] },
        properties: {
          eventtype: 'TC', eventid: 7, alertlevel: 'Red', name: 'Typhoon X', iscurrent, fromdate: '2026-12-15T00:00:00',
          severitydata: { severity: 180, severitytext: '180 km/h' }, url: { report: 'https://example.org/r' },
        },
      }],
    });
    expect(normalizeGdacs(cyclone('true'))[0]).toMatchObject({
      id: 'gdacs:TC7', hazard: 'cyclone', severity: 'severe', issuedAt: '2026-12-15T00:00:00.000Z',
      geometry: { kind: 'point', lat: 14.6, lon: 121 }, magnitude: { value: 180, unit: 'kmh' }, url: 'https://example.org/r',
    });
    expect(normalizeGdacs(cyclone('false'))).toEqual([]);
  });

  it('data.gov.my: five flood stations, Malaysian time converted to UTC', () => {
    const floods = normalizeDatagovmyFlood(datagovmyFlood);
    expect(floods).toHaveLength(5);
    expect(floods[0]).toMatchObject({ title: 'Sg. Dong di Kg. Peruas, Raub', severity: 'minor', issuedAt: '2024-02-23T06:45:00.000Z' });
  });

  it('data.gov.my: drops "No Advisory" and marks wind warnings as area-wide', () => {
    const warnings = normalizeDatagovmyWarnings(datagovmyWarning);
    expect(warnings).toHaveLength(3);
    expect(warnings[0]).toMatchObject({ hazard: 'wind', severity: 'info', geometry: { kind: 'none' } });
  });

  it('EONET: finds the volcano and drops a storm that has left the region', () => {
    const alerts = normalizeEonet(eonet);
    expect(alerts.find((a) => a.title === 'Karangtang Volcano, Indonesia')?.hazard).toBe('volcano');
    expect(alerts.some((a) => a.title.includes('Bertrand'))).toBe(false);
  });
});
