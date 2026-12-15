import type { Band } from '../../core/api/exposure.types';

/** Severity band colours from the design legend. 'none' = not affected or filtered out. */
export const BAND_COLOR: Record<Band | 'none', string> = {
  severe: '#EF4444',
  high: '#FB923C',
  moderate: '#FACC15',
  none: '#64748B',
};

export const BAND_LABEL: Record<Band, string> = {
  severe: 'Severe',
  high: 'High',
  moderate: 'Moderate',
};

export const BAND_ORDER: Band[] = ['severe', 'high', 'moderate'];

/** k = distance ÷ reach. k ≤ 0.35 severe, ≤ 0.70 high, else moderate (contract §3.1). */
export const BAND_LIMITS = { severe: 0.35, high: 0.7 } as const;
