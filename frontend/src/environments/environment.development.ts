import type { AppEnvironment } from './environment.model';

export const environment: AppEnvironment = {
  production: false,
  // Day-to-day work runs against the mock API (npm run mock) or the Rust backend on :8080.
  // Flip to true only for a fully offline demo.
  useFixtures: false,
  liveFeedsEnabled: true,
  metMalaysiaEnabled: false,
};
