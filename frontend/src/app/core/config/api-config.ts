// Single source of truth for every URL and poll interval the frontend uses.
// All baseUrls are same-origin paths; proxy.conf.mjs forwards them upstream (no CORS, no secrets in the bundle).
// Upstream paths verified with curl on 2026-12-15. data.gov.my needs the trailing slash (otherwise it 301s).
import { environment } from '../../../environments/environment';
import type { FeedId } from '../../types/disaster';

const MIN = 60_000;

export interface FeedConfig {
  readonly baseUrl: string;
  readonly paths: Readonly<Record<string, string>>;
  readonly pollMs: number;
  readonly enabled: boolean;
  /** Offline snapshot under public/, served when the upstream fails before any success. */
  readonly fallback?: Readonly<Record<string, string>>;
}

export const API_CONFIG = {
  backend: {
    baseUrl: '/api',
    paths: {
      health: '/health',
      meta: '/meta',
      points: '/policies/points',
      exposure: '/exposure',
    },
    useFixtures: environment.useFixtures,
    fixtures: {
      meta: '/fixtures/meta.json',
      points: '/fixtures/points.json',
      exposure: '/fixtures/exposure-manila.json',
    },
    /** Slider/filter changes are debounced; the exposure API is never polled. */
    debounceMs: 150,
  },

  feeds: {
    gdacs: {
      baseUrl: '/ext/gdacs',
      paths: {
        events: '/gdacsapi/api/events/geteventlist/SEARCH?eventlist=TC;FL;EQ&alertlevel=Green;Orange;Red',
      },
      pollMs: 5 * MIN,
      enabled: environment.liveFeedsEnabled,
      fallback: { events: '/fixtures/live/gdacs.json' },
    },
    usgs: {
      baseUrl: '/ext/usgs',
      paths: { quakes: '/earthquakes/feed/v1.0/summary/4.5_day.geojson' },
      pollMs: 2 * MIN,
      enabled: environment.liveFeedsEnabled,
      fallback: { quakes: '/fixtures/live/usgs.json' },
    },
    datagovmy: {
      baseUrl: '/ext/datagovmy',
      paths: {
        warnings: '/weather/warning/',
        floodStations: '/flood-warning/',
      },
      pollMs: 5 * MIN,
      enabled: environment.liveFeedsEnabled,
      fallback: {
        warnings: '/fixtures/live/datagovmy-warning.json',
        floodStations: '/fixtures/live/datagovmy-flood.json',
      },
    },
    rainviewer: {
      baseUrl: '/ext/rainviewer',
      paths: { frames: '/public/weather-maps.json' },
      pollMs: 10 * MIN,
      enabled: environment.liveFeedsEnabled,
      fallback: { frames: '/fixtures/live/rainviewer.json' },
    },
    eonet: {
      baseUrl: '/ext/eonet',
      // bbox = minLon,maxLat,maxLon,minLat (APAC box)
      paths: { events: '/api/v3/events?status=open&days=30&bbox=90,25,150,-12' },
      pollMs: 10 * MIN,
      enabled: environment.liveFeedsEnabled,
      fallback: { events: '/fixtures/live/eonet.json' },
    },
    metmalaysia: {
      baseUrl: '/ext/met',
      // UNVERIFIED: needs a token to test. Confirm against the MET API docs before enabling.
      paths: { warnings: '/data?datasetid=WARNING' },
      pollMs: 10 * MIN,
      enabled: environment.liveFeedsEnabled && environment.metMalaysiaEnabled,
    },
  } satisfies Record<FeedId, FeedConfig>,

  polling: {
    /** Retry delay = pollMs × 2^attempt, capped at this multiple of pollMs. */
    maxBackoffFactor: 4,
    /** A feed is 'stale' once its last success is older than this multiple of pollMs. */
    staleAfterFactor: 2,
    pauseWhenHidden: true,
  },

  map: {
    /** Tiles load directly (images need no CORS). Attribution text is mandatory. */
    baseTiles: {
      url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    },
    radar: {
      /** `${host}${frame.path}` comes from the frames response; this is the suffix. */
      tileSuffix: '/256/{z}/{x}/{y}/2/1_1.png',
      attribution: 'Radar &copy; <a href="https://www.rainviewer.com/api.html">RainViewer</a>',
      /** Free-tier limit at the time of writing; re-check on the day. */
      maxNativeZoom: 7,
      opacity: 0.6,
    },
  },

  attributions: {
    gdacs: 'GDACS, European Commission JRC',
    usgs: 'U.S. Geological Survey',
    datagovmy: 'data.gov.my (MET Malaysia, JPS)',
    eonet: 'NASA EONET',
    metmalaysia: 'MET Malaysia',
    rainviewer: 'RainViewer',
  } satisfies Record<FeedId, string>,
} as const;

export const feedUrl = (feed: FeedId, path: string): string => {
  const f: FeedConfig = API_CONFIG.feeds[feed];
  return `${f.baseUrl}${f.paths[path]}`;
};
