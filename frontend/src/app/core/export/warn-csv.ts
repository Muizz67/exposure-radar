import type { WarnListEntry } from '../api/exposure.types';

const HEADER = 'priority,policy_id,customer,city,country,product,insured_value_rm,band,distance_km,warned';

/** Quotes a value only when it contains a comma, quote or line break. */
const cell = (v: string | number): string => {
  const s = String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function warnListCsv(rows: WarnListEntry[], warned: ReadonlySet<string>): string {
  const lines = rows.map((r, i) =>
    [
      i + 1,
      r.id,
      r.customer_name,
      r.city,
      r.country,
      r.product_type,
      r.insured,
      r.band,
      r.distance_km.toFixed(1),
      warned.has(r.id) ? 'yes' : 'no',
    ]
      .map(cell)
      .join(','),
  );
  return [HEADER, ...lines].join('\n');
}
