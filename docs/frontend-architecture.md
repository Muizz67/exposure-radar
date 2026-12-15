# Exposure Radar: Frontend Architecture

Companion to [architecture.md](architecture.md). This doc covers the Angular app in `frontend/`, including the **live-feed add-on layer** (GDACS, USGS, data.gov.my, RainViewer, optional MetMalaysia).

**The rule that shapes everything:** the seeded portfolio plus the storm simulator is the product. Live feeds are an add-on. They add a radar overlay, a real-alert panel and a "Use as storm" button that turns a real typhoon into the simulator's event. If every feed is down, the demo still works.

---

## 1. Stack

| Need | Pick | Why |
|---|---|---|
| Framework | **Angular 21 LTS**, standalone components, signals | Team decision. Angular 22 needs Node ≥ 24.15; 21 LTS runs on any Node ≥ 20.19, so nobody has to upgrade on the day. |
| HTTP | `provideHttpClient(withFetch())` | |
| Map | **Leaflet** (no wrapper) | Raster radar tiles, circles and polygons are Leaflet's core. `preferCanvas: true` draws 5k policy dots smoothly. Wrappers lag Angular releases. |
| Polling (instead of TanStack Query) | RxJS `timer` + `switchMap` + `retry({ delay })` + `shareReplay` | Built in. One `poll()` operator in `core/polling`. |
| State (instead of Zustand) | Injectable services holding `signal()` / `computed()` | Built in. One store per concern. |
| Styling | **Tailwind CSS v4** + Angular CDK | No Angular Material: it fights Tailwind. |
| Icons | `lucide-angular` | |
| Charts | `echarts` + `ngx-echarts@21` | Lazy-loaded (`provideEchartsCore({ echarts: () => import('echarts') })`), so it's not in the initial bundle. |
| Tests | `ng test` (Vitest, Angular 21 default) | |

### Setup from scratch (already done in this repo)

```bash
npx @angular/cli@21 new frontend --style=css --routing --ssr=false --skip-git --defaults
cd frontend
npm i leaflet echarts ngx-echarts@21 lucide-angular @angular/cdk@21
npm i -D @types/leaflet tailwindcss @tailwindcss/postcss postcss
npx ng g environments
```

The `@21` pins matter: `ngx-echarts@22` requires Angular 22.

Plus: `.postcssrc.json` (Tailwind plugin), `@import "tailwindcss";` in `src/styles.css`, `node_modules/leaflet/dist/leaflet.css` in `angular.json` styles, and `serve.options.proxyConfig: "proxy.conf.mjs"`.

### Daily commands

```bash
cd frontend
cp .env.example .env        # once
npm start                   # http://localhost:4200, proxy active
npx ng test --watch=false
npm run build
```

---

## 2. Folder structure

```
frontend/
  proxy.conf.mjs              same-origin proxy for /api and /ext/* (see §3)
  .env.example                upstream URLs + optional MET_TOKEN (read by the proxy only)
  public/fixtures/
    live/                     snapshots of every feed, captured 2026-12-15 (offline fallback)
    (exposure-manila.json, meta.json, points.json: Person 4 adds these from architecture.md §3)
  src/environments/           useFixtures, liveFeedsEnabled, metMalaysiaEnabled
  src/app/
    core/
      config/api-config.ts    every URL, path, poll interval, attribution (single source)
      api/
        exposure.types.ts     TS mirror of the Rust contract (snake_case, matches JSON)
        exposure.api.ts       HttpClient calls to /api, or fixtures when useFixtures
        feeds/                one client per feed → Observable<DisasterAlert[]>
        normalize/            pure raw-DTO → DisasterAlert mappers (unit-test these)
      polling/poll.ts         poll<T>(fetch, pollMs): backoff, pause when tab hidden, fallback
      state/                  exposure.store, alerts.store, map.store (signals)
      interceptors/           error interceptor → ApiError shape
    features/
      simulator/              storm controls, radius slider, filters, presets
      dashboard/              KPI tiles, breakdown chart, top-10 table, city alerts
      map/                    Leaflet map, policy dots, storm circle/polygon, radar + alert layers
      alerts/                 live alert panel, feed status badges, "Use as storm"
    shared/
      ui/                     stat-tile, empty-state, error-state, badges
      utils/geo/              alert-to-event.ts (done, tested), haversine, bbox
      constants/              hazard colours/icons, default map view
    types/disaster.ts         unified DisasterAlert schema (done)
```

**Mapping from the brief's React layout:** `api/` → `core/api` · `components/map`, `components/alerts` → `features/map`, `features/alerts` · `hooks/` → `core/polling` (Angular uses operators and services rather than hooks) · `store/` → `core/state` · `utils/geo` → `shared/utils/geo` · `constants/` → `shared/constants`.

**Dependency direction:** `features → core, shared, types`; `core → shared, types`; `shared → types`. Features never import each other; they talk through `core/state` stores.

---

## 3. Network, CORS and secrets

**The browser only calls its own origin.** `proxy.conf.mjs` forwards:

| Browser path | Upstream | Notes |
|---|---|---|
| `/api/*` | `http://localhost:8080` | Rust backend |
| `/ext/gdacs/*` | `https://www.gdacs.org` | |
| `/ext/usgs/*` | `https://earthquake.usgs.gov` | |
| `/ext/datagovmy/*` | `https://api.data.gov.my` | |
| `/ext/rainviewer/*` | `https://api.rainviewer.com` | frame index JSON only |
| `/ext/met/*` | `https://api.met.gov.my/v2.1` | `Authorization: METToken …` injected from `.env` |

This means:
- No CORS problems for any feed.
- The MetMalaysia key never reaches the bundle. Verified: `grep -r METToken dist/` finds nothing.

Map **tile images** (OSM, RainViewer) load directly from their CDNs; images need no CORS.

**Production note:** the dev proxy only exists under `ng serve`. For a deployed build, move the `/ext/*` routes into the Rust server (same paths, so no frontend change).

### Verified upstream endpoints (curl, 2026-12-15)

| Feed | Path | Shape | Gotcha |
|---|---|---|---|
| GDACS | `/gdacsapi/api/events/geteventlist/SEARCH?eventlist=TC;FL;EQ&alertlevel=Green;Orange;Red` | GeoJSON, 100 features | Global: filter to the APAC bbox in the normaliser. `alertlevel` drives severity. |
| USGS | `/earthquakes/feed/v1.0/summary/4.5_day.geojson` | GeoJSON | `coordinates` are `[lon, lat, depth]` |
| data.gov.my warnings | `/weather/warning/` | array, area-wide text | **Trailing slash required** (otherwise 301). No geometry: maps to `{kind:'none'}`. |
| data.gov.my floods | `/flood-warning/` | array of ~1,300 stations | Trailing slash. Only `ALERT`/`WARNING`/`DANGER` become alerts. **Station timestamps on the day were from 2024; treat the data as possibly stale and show `issuedAt`.** |
| RainViewer | `/public/weather-maps.json` | `{host, radar.past[]}` | Tile URL = `host + path + /256/{z}/{x}/{y}/2/1_1.png` |
| MetMalaysia | `/data?datasetid=WARNING` | n/a | **Unverified**: needs a token (401 without). Disabled by default. |

---

## 4. Unified alert schema

Every feed normalises into `DisasterAlert` (`src/app/types/disaster.ts`), so map layers, cards and "Use as storm" never branch on the source.

- `geometry` is `point | circle | polygon | none`. `none` is for area-wide warnings: they're listed, not drawn.
- Severity mapping (implement in `core/api/normalize`):
  - GDACS: Green → minor, Orange → moderate, Red → severe
  - USGS: under M5 → minor, M5 to M6.4 → moderate, M6.5 and above → severe
  - data.gov.my flood stations: ALERT → minor, WARNING → moderate, DANGER → severe
- `id` = `${source}:${sourceId}`, unique across feeds.

**Bridge to the simulator:** `alertToEvent(alert, defaultRadiusKm = 150)` in `shared/utils/geo/alert-to-event.ts` (implemented, 8 tests):
- A point becomes a 150 km circle.
- A circle keeps its radius, clamped to 1–2000 km.
- A polygon passes through if it has 3–200 points.
- Anything else, or out-of-range coordinates, returns `null`, which means the button is disabled.

The limits mirror the backend's 400 rules.

---

## 5. Polling and failure behaviour

| Feed | Interval | Config key |
|---|---|---|
| USGS | 2 min | `API_CONFIG.feeds.usgs.pollMs` |
| GDACS | 5 min | `…gdacs.pollMs` |
| data.gov.my | 5 min | `…datagovmy.pollMs` |
| RainViewer frames | 10 min | `…rainviewer.pollMs` |
| MetMalaysia | 10 min (disabled) | `…metmalaysia.pollMs` |
| Exposure API | **never polled**: on demand, 150 ms debounce, `switchMap` cancels stale calls | `API_CONFIG.backend.debounceMs` |

`poll()` must:
1. Pause while `document.hidden`.
2. On failure, retry after `pollMs × 2^attempt`, capped at 4 × `pollMs`.
3. If the upstream fails before any success, load the `fallback` fixture from `API_CONFIG.feeds.*.fallback`.

Each feed exposes a `FeedStatus`:

| State | Meaning |
|---|---|
| `loading` | First fetch in flight |
| `live` | Last success within 2 × `pollMs` |
| `stale` | Older than that; showing the last good data |
| `fallback` | Serving a fixture |
| `error` | No data at all |
| `disabled` | Turned off in config or environment |

---

## 6. Pre-coding checklist

**CORS / network**
- [x] Every upstream curled; responses saved to `public/fixtures/live/`.
- [x] All `/ext/*` routes return 200 through `ng serve` (verified 2026-12-15).
- [x] No MET token in `dist/`.
- [ ] In the browser DevTools Network tab: no cross-origin XHR/fetch; only OSM and RainViewer tile images.
- [ ] Re-curl the feeds on the morning of the demo, and refresh the fixtures if the venue Wi-Fi is good.

**Attribution (visible on the map or in the footer)**
- [ ] Map: "© OpenStreetMap contributors" (`API_CONFIG.map.baseTiles.attribution`). Respect the OSM tile usage policy; hackathon volume is fine.
- [ ] Radar: "Radar © RainViewer" with a link. Check the current free-tier terms and max zoom (we assume `maxNativeZoom: 7`).
- [ ] Feed credits from `API_CONFIG.attributions`: GDACS (EC JRC), USGS, data.gov.my (MET Malaysia, JPS). Alert cards link to `alert.url`.

**Polling**
- [ ] Intervals come from `API_CONFIG` only; no magic numbers in components.
- [ ] Polling pauses on hidden tabs; backoff capped at 4×.

**Error / fallback / empty states**
- [ ] A feed failure never blanks the map or dashboard. Show last good data with a `stale` badge.
- [ ] "No active alerts in region" and "No policies in the storm's path" empty states.
- [ ] Exposure API down: inline error, keep the last good result. `useFixtures: true` (the dev default) runs the whole UI offline.
- [ ] A 400 from `/api/exposure` shows the backend's `error` message next to the control that caused it.

---

## 7. Ownership

| Area | Owner |
|---|---|
| `core/api/exposure.*`, `core/state/exposure.store`, `features/simulator`, `features/dashboard` | Frontend 1 |
| `features/map`, `features/alerts`, `core/api/feeds`, `core/api/normalize`, `core/polling`, fixtures | Person 4 |
| `core/config`, `types/`, `shared/` | Shared: change by PR, tell the other FE |
