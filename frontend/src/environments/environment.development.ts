import type { AppEnvironment } from './environment.model';

export const environment: AppEnvironment = {
  production: false,
  // true until the Rust backend serves /api/exposure (architecture.md §7, 1:20 integration gate)
  useFixtures: true,
  liveFeedsEnabled: true,
  metMalaysiaEnabled: false,
};
