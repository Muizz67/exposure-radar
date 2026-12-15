import type { Hazard } from '../../types/disaster';

const GENERAL = ['Review exposure with Use as storm', 'Warn customers closest to the event'];

export const SAFETY_CHECKLISTS: Record<Hazard, string[]> = {
  cyclone: [
    'Warn customers in the severe band first',
    'Confirm loss-adjuster availability in affected cities',
    'Pre-approve emergency accommodation claims',
    'Check reinsurance notification thresholds',
  ],
  flood: [
    'Warn customers in the basin',
    'Advise moving vehicles to higher ground',
    'Prepare flood-claim fast track',
    'Check reinsurance notification thresholds',
  ],
  earthquake: [
    'Identify shop and home policies within 100 km',
    'Request structural inspections for high-value policies',
    'Check reinsurance notification thresholds',
  ],
  heavy_rain: GENERAL,
  wind: GENERAL,
  volcano: GENERAL,
  wildfire: GENERAL,
  other: GENERAL,
};
