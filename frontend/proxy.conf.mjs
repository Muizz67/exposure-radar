// Dev-server proxy: the browser only ever talks to its own origin (localhost:4200).
// - Removes CORS from the picture for every upstream feed.
// - Keeps secrets (MET_TOKEN) server-side: they are injected here, never bundled.
// For a deployed build, move these routes into the Rust backend.
import { existsSync } from 'node:fs';

if (existsSync('.env')) process.loadEnvFile('.env');

const env = (key, fallback) => process.env[key] || fallback;

const upstream = (target, prefix, headers = {}) => ({
  target,
  changeOrigin: true,
  secure: true,
  pathRewrite: { [`^${prefix}`]: '' },
  headers,
});

const metToken = env('MET_TOKEN', '');

export default {
  '/api': { target: env('BACKEND_URL', 'http://localhost:8080'), changeOrigin: true },
  '/ext/gdacs': upstream(env('GDACS_BASE_URL', 'https://www.gdacs.org'), '/ext/gdacs'),
  '/ext/usgs': upstream(env('USGS_BASE_URL', 'https://earthquake.usgs.gov'), '/ext/usgs'),
  '/ext/datagovmy': upstream(env('DATAGOVMY_BASE_URL', 'https://api.data.gov.my'), '/ext/datagovmy'),
  '/ext/eonet': upstream(env('EONET_BASE_URL', 'https://eonet.gsfc.nasa.gov'), '/ext/eonet'),
  '/ext/rainviewer': upstream(env('RAINVIEWER_BASE_URL', 'https://api.rainviewer.com'), '/ext/rainviewer'),
  '/ext/met': upstream(
    env('MET_BASE_URL', 'https://api.met.gov.my/v2.1'),
    '/ext/met',
    metToken ? { Authorization: `METToken ${metToken}` } : {},
  ),
};
