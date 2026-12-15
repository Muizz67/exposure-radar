/** Money in the design's format: RM 3.47B · RM 750.1M · RM 510K · RM 900. */
export function formatRm(v: number): string {
  if (v >= 1e9) return `RM ${(v / 1e9).toFixed(2)}B`;
  if (v >= 1e6) return `RM ${(v / 1e6).toFixed(1)}M`;
  if (v >= 1e3) return `RM ${Math.round(v / 1e3)}K`;
  return `RM ${v}`;
}

/** Share as a percentage: one decimal under 10%, whole above; 0% when total is 0. */
export function formatPct(part: number, total: number): string {
  if (!total) return '0%';
  const share = part / total;
  return `${(share * 100).toFixed(share < 0.1 ? 1 : 0)}%`;
}
