import { describe, expect, it } from 'vitest';
import { barRows } from './bars';

describe('barRows', () => {
  it('marks a city over the limit and places the limit line', () => {
    const [row] = barRows([{ key: 'George Town', insured: 293.9e6, count: 425 }], 750.1e6, 150e6);
    expect(row).toMatchObject({ widthPct: 100, overLimit: true, sharePct: '39%' });
    expect(row.limitPct).toBeCloseTo(51.04, 2);
  });

  it('scales to the limit when every value is below it', () => {
    const [row] = barRows([{ key: 'Taiping', insured: 75e6, count: 95 }], 75e6, 150e6);
    expect(row).toMatchObject({ widthPct: 50, limitPct: 100, overLimit: false });
  });

  it('does not count a value exactly at the limit as over', () => {
    expect(barRows([{ key: 'X', insured: 150e6, count: 1 }], 150e6, 150e6)[0].overLimit).toBe(false);
  });

  it('has no limit line outside city mode, and no rows for an empty event', () => {
    expect(barRows([{ key: 'MY', insured: 5, count: 1 }], 5, null)[0].limitPct).toBeNull();
    expect(barRows([], 0, null)).toEqual([]);
  });
});
