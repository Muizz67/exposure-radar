// node mock-api/server.mjs          serve http://localhost:8080
// node mock-api/server.mjs --dump   write the shared fixtures and data/portfolio.csv, then exit
import { mkdirSync, writeFileSync } from 'node:fs';
import { buildPortfolio, computeExposure, META } from './engine.mjs';
import { createApp, toPoints } from './app.mjs';

const PORT = Number(process.env.PORT ?? 8080);
const CSV_COLUMNS = ['id', 'customer_name', 'country', 'city', 'product_type', 'lat', 'lon', 'insured'];
const GEORGE_TOWN_REQUEST = {
  event: { kind: 'circle', center: { lat: 5.42, lon: 100.3 }, radius_km: 100 },
  city_threshold: 150_000_000,
};

function write(path, text) {
  const url = new URL(path, import.meta.url); // relative to this file, not the current folder
  mkdirSync(new URL('.', url), { recursive: true });
  writeFileSync(url, text);
  console.log('wrote', path);
}

function dump() {
  const policies = buildPortfolio();
  // elapsed_ms is fixed at 0 so repeated dumps are identical
  const exposure = { ...computeExposure(policies, GEORGE_TOWN_REQUEST, META), elapsed_ms: 0 };
  write('../public/fixtures/meta.json', JSON.stringify(META));
  write('../public/fixtures/points.json', JSON.stringify(toPoints(policies)));
  write('../public/fixtures/exposure-georgetown.json', JSON.stringify(exposure));
  write('georgetown.json', JSON.stringify(GEORGE_TOWN_REQUEST));
  // No value contains a comma or quote. Coordinates keep full precision so Rust gets identical totals.
  const lines = policies.map((p) => CSV_COLUMNS.map((c) => p[c]).join(','));
  write('../../data/portfolio.csv', [CSV_COLUMNS.join(','), ...lines, ''].join('\n'));
}

if (process.argv.includes('--dump')) {
  dump();
} else {
  createApp()
    .on('error', (err) => {
      console.error(err.code === 'EADDRINUSE' ? `Port ${PORT} is busy. Is the Rust backend already running?` : err);
      process.exit(1);
    })
    .listen(PORT, 'localhost', () => console.log(`Mock API on http://localhost:${PORT}`));
}
