import { describe, expect, it } from 'vitest';
import { formatPct, formatRm } from './money';

describe('formatRm', () => {
  it('formats billions with 2 decimals', () => expect(formatRm(3_470_000_000)).toBe('RM 3.47B'));
  it('formats millions with 1 decimal', () => expect(formatRm(750_100_000)).toBe('RM 750.1M'));
  it('formats thousands rounded', () => expect(formatRm(510_000)).toBe('RM 510K'));
  it('formats small values as-is', () => expect(formatRm(900)).toBe('RM 900'));
});

describe('formatPct', () => {
  it('rounds to whole percent at 10% and above', () => expect(formatPct(1104, 5000)).toBe('22%'));
  it('keeps one decimal under 10%', () => expect(formatPct(5, 1000)).toBe('0.5%'));
  it('never shows NaN when the total is zero', () => expect(formatPct(0, 0)).toBe('0%'));
});
