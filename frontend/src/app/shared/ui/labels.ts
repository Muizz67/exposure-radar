import type { ProductType } from '../../core/api/exposure.types';
import type { FeedId, Severity } from '../../types/disaster';

export const PRODUCT_LABEL: Record<ProductType, string> = { home: 'Home', shop: 'Shop', car: 'Car' };

export const SEVERITY_LABEL: Record<Severity, string> = {
  severe: 'Severe',
  moderate: 'Moderate',
  minor: 'Minor',
  info: 'Info',
};

export const FEED_LABEL: Record<FeedId, string> = {
  gdacs: 'GDACS',
  usgs: 'USGS',
  datagovmy: 'data.gov.my',
  eonet: 'NASA EONET',
  metmalaysia: 'MET Malaysia',
  rainviewer: 'RainViewer',
};

const REGION_NAMES = new Intl.DisplayNames(['en'], { type: 'region' });

/** 'MY' → 'Malaysia'. */
export const countryName = (iso2: string): string => REGION_NAMES.of(iso2) ?? iso2;
