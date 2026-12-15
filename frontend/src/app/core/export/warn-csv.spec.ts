import { describe, expect, it } from 'vitest';
import type { WarnListEntry } from '../api/exposure.types';
import { warnListCsv } from './warn-csv';

const row = (o: Partial<WarnListEntry> = {}): WarnListEntry => ({
  id: 'POL-1', customer_name: 'Mei Tan', city: 'Ipoh', country: 'MY', product_type: 'home',
  insured: 500_000, band: 'severe', distance_km: 12.345, ...o,
});

describe('warnListCsv', () => {
  it('writes the agreed header, one decimal for distance, and the warned flag', () => {
    const lines = warnListCsv([row(), row({ id: 'POL-2' })], new Set(['POL-2'])).split('\n');
    expect(lines).toEqual([
      'priority,policy_id,customer,city,country,product,insured_value_rm,band,distance_km,warned',
      '1,POL-1,Mei Tan,Ipoh,MY,home,500000,severe,12.3,no',
      '2,POL-2,Mei Tan,Ipoh,MY,home,500000,severe,12.3,yes',
    ]);
  });

  it('escapes commas and quotes in names', () => {
    expect(warnListCsv([row({ customer_name: 'Tan, "Jimmy"' })], new Set())).toContain('"Tan, ""Jimmy"""');
  });
});
