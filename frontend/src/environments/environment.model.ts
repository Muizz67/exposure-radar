export interface AppEnvironment {
  production: boolean;
  /** Serve the exposure API from public/fixtures instead of the Rust backend. */
  useFixtures: boolean;
  /** Poll live public feeds (GDACS, USGS, data.gov.my, RainViewer). */
  liveFeedsEnabled: boolean;
  /** Proxy has MET_TOKEN configured; flip on only when it does. */
  metMalaysiaEnabled: boolean;
}
