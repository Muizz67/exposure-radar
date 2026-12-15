import type { Breakdown } from '../../core/api/exposure.types';
import { formatPct } from '../../shared/format/money';

export interface BarRow {
  key: string;
  insured: number;
  count: number;
  widthPct: number;
  sharePct: string;
  overLimit: boolean;
  /** Where the red limit line sits; null when there is no limit to draw. */
  limitPct: number | null;
}

/** Scales bars to the longest value, or to the limit if that is larger, so the line always fits. */
export function barRows(list: Breakdown[], total: number, limit: number | null): BarRow[] {
  const max = Math.max(1, limit ?? 0, ...list.map((b) => b.insured));
  return list.map(({ key, insured, count }) => ({
    key,
    insured,
    count,
    widthPct: (insured / max) * 100,
    sharePct: formatPct(insured, total),
    overLimit: limit !== null && insured > limit,
    limitPct: limit === null ? null : (limit / max) * 100,
  }));
}
