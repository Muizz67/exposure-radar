# Exposure Radar Frontend: Two-Developer Split Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Two frontend devs build the Exposure Radar UI from the design reference in parallel, on separate branches, with no merge conflicts, and finish before the 2:30 feature freeze.

**Architecture:** Angular 21 standalone and signals, with the scaffold already in `frontend/`. The shared contracts and signal stores are committed to `Frontend` first. After that, **Dev A owns the left map stage and Dev B owns the right results panel, the drawers and the live feeds.** They communicate only through the shared stores. Exposure numbers always come from an HTTP API: first from a Node mock server (Dev B, Phase 1) that implements the same contract as the Rust backend, then from Rust itself once it's ready.

**Tech Stack:** Angular 21 LTS, TypeScript 5.9, Leaflet 1.9, Tailwind v4, lucide-angular, RxJS 7.8, Vitest (`ng test`), Node 24 (`node:test` for the mock).

**Spec:**
- `docs/Book 2 - Problem Statements.pdf` (Problem C)
- `docs/design/exposure-radar.html`, the design reference, copied in during Task F0
- `docs/architecture.md` §3 (API contract, amended by Task F0) and §7 (timeline)
- `docs/frontend-architecture.md` (proxy, feeds, polling, fallback rules)

## Global Constraints

- Framework stays **Angular 21** (team decision). No React, no Zustand. State lives in `@Injectable({providedIn:'root'})` services holding `signal()`/`computed()`.
- Currency is **RM (MYR)**. The UI format is `formatRm()` (Task F1): `RM 750.1M`, `RM 3.47B`, `RM 510K`, `RM 900`.
- Region and data follow the design HTML: 18 cities in MY/SG/TH/ID, mulberry32 seed `20261215`, the 9-point forecast track starting `2026-12-15T12:00:00+08:00` in 6 h steps, and 4 flood basins (`klang`, `muda`, `kelantan`, `johor`).
- Severity bands use k = distance ÷ reach: **severe if k ≤ 0.35, high if k ≤ 0.70, otherwise moderate**. For a circle, reach = radius. For a polygon, reach = the largest centroid-to-vertex distance, where the centroid is the mean of the vertices.
- Band colours: severe `#EF4444`, high `#FB923C`, moderate `#FACC15`, unaffected `#64748B`.
- Defaults: mode `typhoon`, centre `track`, hour `18`, radius `100` km (slider 10–300, step 5), flood zone `klang`, city limit `RM 150,000,000`.
- The browser only calls same-origin `/api/*` and `/ext/*` (proxy). Only map tile images go cross-origin.
- Map attribution must show OpenStreetMap, plus RainViewer whenever radar is on.
- **File ownership is law.** Files in the "Shared" list change only by a separate small PR into `Frontend` that the other dev approves.
- Test command form: `cd frontend && npx ng test --watch=false --include='<spec path>'`

## Review Focus

1. **Slider dragged fast:** responses can arrive out of order. The numbers must match the *last* radius, never an older one. Test in Task B1.
2. **Event that hits zero policies:** KPIs show `0` and `0%` (not `NaN%`), the breakdown, table and warn tabs show the empty state, and the banner is hidden. Tests in Tasks F1 (`formatPct(0, 0)`) and B2.
3. **Backend down or 400 mid-demo:** the last good result stays on screen with an inline error, and the slider keeps working once the backend returns. Test in Task B1.
4. **Malformed or out-of-region feed items** (missing coordinates, GDACS events in Alaska): the normaliser drops the item and never throws, so one bad item can't blank the alert list. Tests in Task B6.
5. **Forecast-track edges** (hour 0, hour 48, play pressed at hour 48): the centre interpolation must not index past the last point, and play restarts from 0. Tests in Tasks F3 (`trackAt`) and A4.

---

## Ownership Map (zero-conflict boundaries)

| Path under `frontend/` | Owner |
|---|---|
| `src/app/app.*`, `src/app/core/api/exposure.types.ts`, `src/app/types/disaster.ts`, `src/app/core/config/api-config.ts`, `src/app/core/state/{exposure,ui,alerts}.store.ts` (public API), `src/app/shared/format/**`, `src/app/shared/utils/geo/**`, `src/app/shared/constants/**`, `proxy.conf.mjs`, `src/environments/**` | **Shared**, frozen after Phase 1 |
| `mock-api/**`, `public/fixtures/*.json` (non-live) | **Dev B** |
| `src/app/core/polling/**`, `src/app/core/state/map.store.ts`, `src/app/core/api/feeds/rainviewer.client.ts`, `src/app/features/map/**`, `src/app/features/simulator/**`, `src/app/features/top-bar/**` | **Dev A** (`feat/map-radar-engine`) |
| `src/app/core/api/exposure.api.ts`, the internals of `exposure.store.ts` and `alerts.store.ts` after F3, `src/app/core/api/feeds/{gdacs,usgs,datagovmy,eonet}.client.ts`, `src/app/core/api/normalize/**`, `src/app/features/results/**`, `src/app/features/alerts/**`, `src/app/features/drawer/**`, `src/app/features/banner/**` | **Dev B** (`feat/alerts-exposure-ui`) |

The layout from the design, which `app.html` fixes in Task F1:

```
<app-top-bar/>                              (A)
<app-threshold-banner/>                     (B)
<main class="flex flex-col lg:flex-row">
  <app-map-stage/>                          (A)  scenario panel · map · legend · timeline · radar
  <app-results-panel/>                      (B)  KPIs · filters · tabs: Breakdown | Top 10 | Warn first | Live alerts | API
</main>
<app-drawer-host/>                          (B)  policy drawer · incident drawer
```

Cross-ownership calls go only through these store methods. Map clicks call `UiStore.select(...)`. The drawer's "Show" button calls `UiStore.focusOn(...)`. "Use as storm" calls `ExposureStore.useEvent(...)`. Map pins read `AlertsStore.visibleAlerts()`.

## Timeline

| Clock | Phase | Gate |
|---|---|---|
| 0:00–0:30 | **1: Shared foundation** (F0, F1, F3 by Dev A; F2 by Dev B) | `Frontend` has contracts, stores, shell and mock API. `npm run mock` + `npm start` show the empty layout with real numbers in the console. |
| 0:30–1:20 | **2: Parallel core** (A1–A5, B1–B5) | Must-haves work against the mock: chart, table, filters, KPIs, map, slider. |
| 1:20–2:10 | **3: Live wiring** (A6–A7, B6–B8, I1) | Rust backend swapped in. Live feeds, radar, map↔drawer sync. |
| 2:10–2:45 | **4: Polish and demo** (P1, P2, P3) | Responsive check, demo rehearsed twice, tag `v2-demo`. |

Merge to `Frontend` at the end of every task (PR, other dev approves in under 2 minutes). Rebase your branch on `Frontend` after each merge.

---

## Phase 1: Shared Foundation

### Task F0: Commit the scaffold and amend the API contract (Dev A, with backend sign-off)

**Files:**
- Create: `docs/design/exposure-radar.html` (copy of the design reference the user supplied)
- Modify: `docs/architecture.md` §3 (contract delta below)
- Modify: `frontend/package.json`, `frontend/src/app/app.config.ts` (remove `echarts` and `ngx-echarts`: the design's CSS bars are the chart)
- Commit: everything already in `docs/` and `frontend/`

**Contract delta**: replace the matching parts of §3 with these. Field names are final.

- Money fields drop the `_usd` suffix and add a top-level `"currency": "MYR"`. That gives `total_insured`, `portfolio_insured`, `insured` (in breakdowns, top policies and the warn list), and `threshold` (in city alerts).
- Request changes:
  - `city_threshold` (default 150000000)
  - `filters.min_insured` (default 0)
  - `warn_limit` (1..10000, default 50)
  - `filters.countries` uses ISO-2 `MY|SG|TH|ID`
- Response additions:
  - `severe_count`, `severe_insured`
  - `top_policies[].band` and `warn_list[].band`, each `"severe"|"high"|"moderate"`
  - `warn_list[]` also gains `country` and `product_type`
  - `distance_km` is now always a number; for polygons it is the distance to the centroid
  - `affected_ids` is replaced by `affected: [id, band][]`
- Warn list order: band (severe first), then `distance_km` asc, then `insured` desc, then `id` asc. The list is truncated to `warn_limit`, and `affected_count` stays the full total.
- `GET /api/meta` changes:
  - `countries` becomes `["ID","MY","SG","TH"]`, and `cities` lists the 18 design cities
  - adds `forecast_track: { start: "2026-12-15T12:00:00+08:00", step_hours: 6, points: LatLon[9] }`
  - adds `flood_zones: { id, name, subtitle, points: LatLon[] }[]`
  - `default_city_threshold` becomes 150000000, and `default_city_threshold_usd` is removed
- `GET /api/policies/points` rows become `[id, lat, lon, insured, product_type]`.
- New: `GET /api/policies/{id}` returns `{ id, customer_name, country, city, product_type, lat, lon, insured }`, or 404 `{ "error": "not found" }`.
- Portfolio: the mock dumps `data/portfolio.csv` (Task F2). **The Rust server loads that file instead of generating its own**, so mock and Rust return identical numbers.

- [ ] **Step 1:** Copy the design HTML to `docs/design/exposure-radar.html`. Edit `docs/architecture.md` §3 with the delta above, and add one line under §3: "Amended 2026-12-15 to follow the design reference; backend sign-off: ___".
- [ ] **Step 2:** Show the delta to both backend devs. Fill in the sign-off line. **Do not continue past F1 without it.**
- [ ] **Step 3:** Run `cd frontend && npm uninstall echarts ngx-echarts`. Delete the `provideEchartsCore` line and its import from `app.config.ts`.
- [ ] **Step 4:** Run `npx ng test --watch=false && npm run build`. Expected: 10 tests pass and the build completes.
- [ ] **Step 5:** Commit, push and merge.

```bash
git add docs frontend
git commit -m "scaffold angular frontend, design reference, contract delta"
git push -u origin feat/imranFrontend
gh pr create --base Frontend --title "Foundation: scaffold + contract delta" --body "Angular scaffold, docs, design reference, API contract delta (backend signed off)."
```
Merge the PR. Both devs then run `git checkout Frontend && git pull`.

### Task F1: Shared types, formatters and layout shell (Dev A)

**Files:**
- Modify: `frontend/src/app/core/api/exposure.types.ts` (apply the F0 delta)
- Modify: `frontend/src/app/types/disaster.ts`: add `'eonet'` to `FeedSource` and `'wildfire'` to `Hazard`
- Modify: `frontend/src/app/core/config/api-config.ts`: add `eonet` feed `{ baseUrl: '/ext/eonet', paths: { events: '/api/v3/events?status=open&days=30&bbox=90,25,150,-12' }, pollMs: 10*MIN, fallback: { events: '/fixtures/live/eonet.json' } }` and the attribution `'NASA EONET'`
- Modify: `frontend/proxy.conf.mjs`: add `'/ext/eonet' → https://eonet.gsfc.nasa.gov`
- Create: `frontend/public/fixtures/live/eonet.json` (curl the URL above)
- Create: `frontend/src/app/shared/format/money.ts`, `money.spec.ts`
- Create: `frontend/src/app/shared/constants/bands.ts`
- Modify: `frontend/src/app/app.html`, `app.ts`, `app.spec.ts`
- Create stubs (one-line template, selector as named): `features/top-bar/top-bar.ts` (`app-top-bar`), `features/map/map-stage.ts` (`app-map-stage`), `features/banner/threshold-banner.ts` (`app-threshold-banner`), `features/results/results-panel.ts` (`app-results-panel`), `features/drawer/drawer-host.ts` (`app-drawer-host`)

**Interfaces (Produces):**
- `type Band = 'severe' | 'high' | 'moderate'` (in `exposure.types.ts`)
- `interface ForecastTrack { start: string; step_hours: number; points: LatLon[] }`
- `interface FloodZone { id: string; name: string; subtitle: string; points: LatLon[] }`
- `type PolicyPoint = [id: string, lat: number, lon: number, insured: number, type: ProductType]`
- `interface PolicyDetail { id; customer_name; country; city; product_type; lat; lon; insured }`
- `formatRm(v: number): string` and `formatPct(part: number, total: number): string`, in `shared/format/money.ts`
- `BAND_COLOR: Record<Band | 'none', string>`, `BAND_LABEL: Record<Band, string>` (`'Severe' | 'High' | 'Moderate'`), `BAND_ORDER: Band[] = ['severe','high','moderate']`, all in `shared/constants/bands.ts`

- [ ] **Step 1: Write the failing test** `shared/format/money.spec.ts`

```ts
it('formats RM like the design', () => {
  expect(formatRm(750_100_000)).toBe('RM 750.1M');
  expect(formatRm(3_470_000_000)).toBe('RM 3.47B');
  expect(formatRm(510_000)).toBe('RM 510K');
  expect(formatRm(900)).toBe('RM 900');
});
it('formats percentages and never shows NaN', () => {
  expect(formatPct(1104, 5000)).toBe('22%');
  expect(formatPct(5, 1000)).toBe('0.5%');   // under 10% → one decimal
  expect(formatPct(0, 0)).toBe('0%');
});
```
- [ ] **Step 2:** Run `npx ng test --watch=false --include='src/app/shared/format/money.spec.ts'`. Expected: FAIL, cannot resolve `./money`.
- [ ] **Step 3:** Implement `formatRm` and `formatPct` with the design's rules: B with 2 dp, M with 1 dp, K rounded. For percentages, one decimal under 10%, otherwise none, and `total === 0` returns `'0%'`.
- [ ] **Step 4:** Re-run. Expected: PASS.
- [ ] **Step 5:** Apply the type, config and proxy edits. Write `app.html` exactly as in the Ownership Map, using the design's classes: `min-h-screen lg:h-screen flex flex-col` on the root, and `flex-1 flex flex-col lg:flex-row min-h-0` on `main`. Import the 5 stubs in `app.ts`. Change `app.spec.ts` to assert that `app-map-stage` and `app-results-panel` exist.
- [ ] **Step 6:** Run `npx ng test --watch=false && npx tsc --noEmit -p tsconfig.app.json`. Expected: all pass, no type errors.
- [ ] **Step 7:** Commit `"shared types, formatters, layout shell"` and push straight to `Frontend` (pre-agreed exception during Phase 1).

### Task F2: Mock API with the design's portfolio (Dev B, in parallel with F1)

**Files:**
- Create: `frontend/mock-api/engine.mjs` (pure: seed, policies, exposure)
- Create: `frontend/mock-api/server.mjs` (`node:http`, port 8080, no dependencies)
- Create: `frontend/mock-api/engine.test.mjs` (`node:test`)
- Create (generated): `frontend/public/fixtures/{meta,points,exposure-georgetown}.json`, `frontend/mock-api/georgetown.json` (the test request body), and `data/portfolio.csv` at the repo root
- Modify: `frontend/package.json` scripts: `"mock": "node mock-api/server.mjs"`, `"mock:dump": "node mock-api/server.mjs --dump"`, `"test:mock": "node --test mock-api/"`

**Interfaces (Produces):** HTTP exactly as in the amended §3, plus these exports:
- `buildPortfolio(): Policy[]`
- `computeExposure(policies, request, meta): ExposureResponse`
- `META`

Port **verbatim** from `docs/design/exposure-radar.html`: `mulberry32`, `gauss`, `CITIES`, `FIRST`, `LAST`, the generation loop (it must make the same `rnd()` calls in the same order), `TRACK`, `ZONES`, `hav`, `inPoly`, the bbox prefilter and the band rule. Then map to the contract: `'Home'` → `'home'`, `'Malaysia'` → `'MY'` (`Singapore` → `SG`, `Thailand` → `TH`, `Indonesia` → `ID`), `value` → `insured`, `lng` → `lon`. `customer_name` comes from `customer`.

- [ ] **Step 1: Write the failing test** `mock-api/engine.test.mjs`. The expected values come from the design screenshot.

```js
const req = { event: { kind: 'circle', center: { lat: 5.42, lon: 100.30 }, radius_km: 100 }, city_threshold: 150_000_000 };
test('George Town T+18h 100 km matches the design', () => {
  const r = computeExposure(buildPortfolio(), req, META);
  assert.equal(r.portfolio_count, 5000);
  assert.equal(r.affected_count, 1104);
  assert.equal(Math.round(r.total_insured / 1e5) / 10, 750.1);    // RM 750.1M
  assert.equal(r.severe_count, 724);
  assert.equal(r.by_city[0].key, 'George Town');
  assert.equal(r.by_city[0].count, 425);
  assert.equal(r.by_city.length, 5);
  assert.deepEqual(r.city_alerts.map(c => c.city), ['George Town']);
  assert.equal(r.currency, 'MYR');
  assert.equal(r.warn_list.length, 50);
  assert.equal(r.warn_list[0].band, 'severe');
  assert.equal(r.affected.length, 1104);
});
test('empty event returns zeros, not errors', () => {
  const r = computeExposure(buildPortfolio(), { event: { kind: 'circle', center: { lat: -30, lon: 140 }, radius_km: 10 } }, META);
  assert.equal(r.affected_count, 0);
  assert.deepEqual(r.top_policies, []);
  assert.deepEqual(r.city_alerts, []);
});
test('filters: shop only, min RM 1M', () => {
  const r = computeExposure(buildPortfolio(), { ...req, filters: { product_types: ['shop'], min_insured: 1_000_000 } }, META);
  assert.ok(r.top_policies.every(p => p.product_type === 'shop' && p.insured >= 1_000_000));
});
```
- [ ] **Step 2:** Run `cd frontend && npm run test:mock`. Expected: FAIL, cannot find `engine.mjs`.
- [ ] **Step 3:** Implement `engine.mjs`. If the 1104 assertion fails, the port is not verbatim: diff the generation loop against the HTML.
- [ ] **Step 4:** Re-run. Expected: 3 pass.
- [ ] **Step 5:** Implement `server.mjs` with these routes:
  - `GET /api/health`, `/api/meta`, `/api/policies/points`, `/api/policies/:id`, and `POST /api/exposure`
  - 400 `{error}` using the §3 validation rules, with `elapsed_ms` measured
  - `--dump` writes the three fixtures (the exposure fixture uses the test's `req`), `mock-api/georgetown.json` (that `req`), plus `../data/portfolio.csv` with columns `id,customer_name,country,city,product_type,lat,lon,insured`, then exits
- [ ] **Step 6:** Verify:

```bash
npm run mock:dump && npm run mock &
curl -s localhost:8080/api/health          # {"status":"ok","policies":5000}
curl -s -XPOST localhost:8080/api/exposure -H 'content-type: application/json' -d '{"event":{"kind":"circle","center":{"lat":5.42,"lon":100.3},"radius_km":0}}'   # 400 {"error":...}
```
- [ ] **Step 7:** Commit `"mock api with design portfolio + fixtures"` and push to `Frontend`. Send `data/portfolio.csv` to the backend devs.

### Task F3: Shared stores, track interpolation and request builder (Dev A, after F1)

**Files:**
- Create: `frontend/src/app/shared/utils/geo/track.ts`, `track.spec.ts`
- Create: `frontend/src/app/core/state/exposure.store.ts`, `exposure.store.spec.ts`
- Create: `frontend/src/app/core/state/ui.store.ts`
- Create: `frontend/src/app/core/state/alerts.store.ts` (API with stub data; Dev B fills it in Task B7)

**Interfaces (Produces):**

```ts
// track.ts
trackAt(track: ForecastTrack, hour: number): LatLon         // linear between 6 h points, hour clamped 0..48
hourLabel(track: ForecastTrack, hour: number): string       // 'T+18h · Wed 16 Dec, 06:00' (Asia/Kuala_Lumpur)

// exposure.store.ts
type Mode = 'typhoon' | 'flood';
type CentreSource = { kind: 'track' } | { kind: 'city'; name: string } | { kind: 'custom'; point: LatLon };
interface UiFilters { types: ProductType[]; country: string | null; minInsured: number }
class ExposureStore {
  meta: Signal<MetaResponse | null>;  mode: Signal<Mode>;  trackHour: Signal<number>;
  centreSource: Signal<CentreSource>; centre: Signal<LatLon | null>;  radiusKm: Signal<number>;
  floodZone: Signal<FloodZone | null>; filters: Signal<UiFilters>;  thresholdRm: Signal<number>;
  request: Signal<ExposureRequest | null>;   // computed; null until meta loaded
  result: Signal<ExposureResponse | null>;  status: Signal<'idle'|'loading'|'ok'|'error'>;  error: Signal<string | null>;
  setMode(m: Mode): void;  setTrackHour(h: number): void;      // also sets centreSource to track
  setCentre(s: CentreSource): void;  setRadius(km: number): void;  // clamp 10..300
  setFloodZone(z: FloodZone): void;  setFilters(p: Partial<UiFilters>): void;  clearFilters(): void;
  setThreshold(rm: number): void;    // ignores NaN and ≤ 0
  useEvent(e: ExposureEvent, label: string): void;  // circle → typhoon + custom centre + radius; polygon → flood + zone {id:'alert', name: label}
  reset(): void;
}

// ui.store.ts
type Selection = { kind: 'policy'; id: string } | { kind: 'alert'; id: string };
type ResultsTab = 'breakdown' | 'top' | 'warn' | 'alerts' | 'api';
class UiStore {
  selection: Signal<Selection | null>; select(s: Selection): void; clearSelection(): void;
  tab: Signal<ResultsTab>; setTab(t: ResultsTab): void;
  groupBy: Signal<'city' | 'country' | 'type'>; setGroupBy(g): void;
  warned: Signal<ReadonlySet<string>>; toggleWarned(id: string): void;
  focus: Signal<{ point: LatLon; zoom: number; seq: number } | null>; focusOn(point: LatLon, zoom?: number): void;  // seq increments so the same point re-fires
}

// alerts.store.ts
class AlertsStore {
  alerts: Signal<DisasterAlert[]>; statuses: Signal<FeedStatus[]>;
  severityFilter: Signal<ReadonlySet<Severity>>; toggleSeverity(s: Severity): void;
  visibleAlerts: Signal<DisasterAlert[]>;   // computed: alerts filtered by severityFilter (empty set = all)
  start(): void;                            // stub: no-op until Task B7
}
```

In F3, `ExposureStore` loads meta via `GET /api/meta` in its constructor. It sets `result` by fetching once whenever `request` changes, with no debounce yet. Dev B replaces that pipeline in Task B1 without changing the public API.

- [ ] **Step 1: Write the failing tests**

```ts
// track.spec.ts  (TRACK = the 9 design points)
it('returns exact points at 6 h steps', () => expect(trackAt(T, 18)).toEqual({ lat: 5.42, lon: 100.30 }));
it('interpolates between points', () => expect(trackAt(T, 3).lat).toBeCloseTo((6.45 + 6.05) / 2, 5));
it('handles both ends without overflow', () => {
  expect(trackAt(T, 0)).toEqual({ lat: 6.45, lon: 98.55 });
  expect(trackAt(T, 48)).toEqual({ lat: 3.50, lon: 102.92 });
  expect(trackAt(T, 99)).toEqual({ lat: 3.50, lon: 102.92 });
});
it('labels hours in KL time', () => expect(hourLabel(T, 18)).toBe('T+18h · Wed 16 Dec, 06:00'));

// exposure.store.spec.ts  (provideHttpClient(), provideHttpClientTesting(); flush /api/meta with the F2 fixture)
it('builds the default request', () => expect(store.request()).toEqual({
  event: { kind: 'circle', center: { lat: 5.42, lon: 100.30 }, radius_km: 100 },
  filters: { product_types: [], countries: [], min_insured: 0 },
  city_threshold: 150_000_000, top_n: 10, warn_limit: 50 }));
it('clamps radius', () => { store.setRadius(999); expect(store.radiusKm()).toBe(300); store.setRadius(1); expect(store.radiusKm()).toBe(10); });
it('ignores invalid thresholds', () => { store.setThreshold(0); store.setThreshold(NaN); expect(store.thresholdRm()).toBe(150_000_000); });
it('flood mode sends the zone polygon', () => { store.setMode('flood'); expect(store.request()!.event).toEqual({ kind: 'polygon', points: KLANG_POINTS }); });
it('useEvent(circle) switches to a custom typhoon centre', () => {
  store.useEvent({ kind: 'circle', center: { lat: 14.6, lon: 121 }, radius_km: 150 }, 'Typhoon X');
  expect(store.mode()).toBe('typhoon'); expect(store.centre()).toEqual({ lat: 14.6, lon: 121 }); expect(store.radiusKm()).toBe(150);
});
```
- [ ] **Step 2:** Run both specs. Expected: FAIL, modules missing.
- [ ] **Step 3:** Implement `track.ts`, then the three stores per the Interfaces block. `trackAt` returns the last point *object* (not an interpolated copy) for hour ≥ 48, so the `toEqual` check is exact. For `hourLabel`, use `toLocaleString('en-GB', { weekday:'short', day:'numeric', month:'short', hour:'2-digit', minute:'2-digit', timeZone:'Asia/Kuala_Lumpur' })` and match the output format exactly.
- [ ] **Step 4:** Re-run. Expected: PASS.
- [ ] **Step 5:** Commit `"shared stores + track"` and push to `Frontend`. **Phase 1 gate:** with `npm run mock` and `npm start`, the console logs `store.result()` showing `affected_count: 1104`. From here on, `Frontend` accepts PRs only.

Set `useFixtures: false` in `environment.development.ts` in this task: the mock replaces fixtures for day-to-day work.

---

## Phase 2: Parallel Core

Dev A works on `git checkout -b feat/map-radar-engine Frontend`, and Dev B on `git checkout -b feat/alerts-exposure-ui Frontend`.

### Dev A: Map and Geospatial

#### Task A1: Polling operator (needed by Dev B in Phase 3)

**Files:** Create `frontend/src/app/core/polling/poll.ts` and `poll.spec.ts`

**Interfaces (Produces):**
`poll<T>(fetch: () => Observable<T>, opts: { pollMs: number; fallback?: () => Observable<T>; maxBackoffFactor?: number /*4*/; isHidden?: () => boolean }): Observable<PollEvent<T>>`
where `type PollEvent<T> = { data: T; state: 'live' | 'fallback'; at: string } | { data: null; state: 'error'; at: string; message: string }`.

- [ ] **Step 1: Write the failing tests** (`vi.useFakeTimers()`)

```ts
it('emits live immediately, then every pollMs', ...)            // fetch called at t=0 and t=pollMs
it('on failure retries after pollMs*2, then *4, capped at *4', ...) // fetch call times: 0, 2p, 6p, 10p
it('uses fallback when the first fetch fails', ...)             // first emission state === 'fallback'
it('emits error when fetch and fallback both fail', ...)        // state === 'error', message set
it('skips ticks while hidden', ...)                             // isHidden → true: no fetch at t=pollMs
```
- [ ] **Step 2:** Run `--include='src/app/core/polling/poll.spec.ts'`. Expected: FAIL.
- [ ] **Step 3:** Implement with `timer`, `switchMap`, `catchError` and a backoff counter that resets on success. In production, `isHidden` defaults to `() => document.hidden`.
- [ ] **Step 4:** Expected: 5 PASS.
- [ ] **Step 5:** Commit `"poll operator"`, open a PR, merge into `Frontend` straight away (Dev B depends on it).

#### Task A2: Leaflet map, policy dots and event shapes

**Files:**
- Create: `features/map/exposure-map.ts` (`app-exposure-map`), `features/map/map-geometry.ts`, `features/map/map-geometry.spec.ts`
- Create: `core/state/map.store.ts`
- Modify: `features/map/map-stage.ts` (A owns it)

**Interfaces:**
- Consumes: `ExposureStore.result/centre/radiusKm/floodZone/mode/meta`, plus `GET /api/policies/points`, fetched once in `MapStore` with `HttpClient` and `API_CONFIG.backend` paths (not through `ExposureApi`, which Dev B is writing at the same time)
- Produces:
  - `dotRadiusPx(insured: number, affected: boolean): number`, where affected = `1.6 + Math.sqrt(insured / 3.5e6) * 3.6` and base = `1.1`
  - `ringRadiiMeters(radiusKm: number): [number, number, number]` → `[r*0.35, r*0.7, r]` in metres
  - `bandIndex(affected: [string, Band][]): Map<string, Band>`
  - `MapStore { points: Signal<PolicyPoint[]>; radarOn: Signal<boolean>; toggleRadar(): void; radarFrame: Signal<number>; setRadarFrame(i: number): void }`

- [ ] **Step 1: Write the failing tests:** `dotRadiusPx(3.5e6, true)` is close to `5.2` (`toBeCloseTo`), `dotRadiusPx(1, false)` is `1.1`, `ringRadiiMeters(100)` is `[35000, 70000, 100000]`, and `bandIndex([['P1','high']]).get('P1')` is `'high'`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement the geometry helpers and `MapStore`. Build the map with these properties:
  - `L.map(el, { preferCanvas: true, zoomControl: false })`, with OSM tiles from `API_CONFIG.map.baseTiles` and their attribution
  - all 5k points as `L.circleMarker`s created **once**; on each `result` change, update only their `setStyle({ fillColor: BAND_COLOR[band ?? 'none'] })` and `setRadius`, inside one `effect()`
  - typhoon mode: 3 circles (outer solid indigo, dashed 70% ring, dashed red 35% ring) plus a centre marker; flood mode: every zone polygon, with the selected one highlighted (sky `#38BDF8`, fill opacity 0.28)
  - initial view centred on `store.centre()` at zoom 8
- [ ] **Step 4:** Expected: PASS. Then run `npm run mock & npm start` and **check by eye** that the dots around George Town show red, orange and yellow as in the screenshot.
- [ ] **Step 5:** Commit `"leaflet map, dots, event shapes"`.

#### Task A3: Scenario panel (simulator)

**Files:** Create `features/simulator/scenario-panel.ts` (`app-scenario-panel`) and `scenario-panel.spec.ts`. Mount it inside `map-stage`, floating at `lg:absolute lg:top-4 lg:left-4 lg:w-[320px]`.

**Interfaces:** Consumes the `ExposureStore` setters and `meta().cities`, `meta().flood_zones`.

The controls follow the design HTML (`#typhoonControls`, `#floodControls`, `#threshold`):
- Typhoon / Flood zone toggle
- centre `<select>`: "Follow forecast track", the 7 design cities, "Custom point (click map)"
- coordinates readout formatted as `5.42°N, 100.30°E`
- radius slider 10–300 step 5 with an `<output>` showing `100 km`
- flood zone radio list showing name and subtitle
- threshold input in RM **million** (store value = input × 1e6)
- Reset button

- [ ] **Step 1: Write the failing tests:**
  - setting the slider to 150 and firing `input` makes `store.radiusKm()` 150 and the output read `150 km`
  - typing `0` in the threshold leaves `store.thresholdRm()` at 150000000
  - typing `200` sets it to 200000000
  - choosing "Kuala Lumpur" calls `setCentre({kind:'city', name:'Kuala Lumpur'})`
  - clicking Flood zone hides the radius slider
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement using signal-bound inputs (no forms module).
- [ ] **Step 4:** Expected: PASS.
- [ ] **Step 5:** Commit `"scenario panel"`.

#### Task A4: Forecast track line and timeline scrubber

**Files:** Create `features/map/forecast-timeline.ts` (`app-forecast-timeline`) and its spec. Modify `exposure-map.ts` to add the dashed track polyline, the point markers and the `+0h`/`+12h`/… labels on every other point.

The scrubber is a range input 0–48 step 1 with a play/pause button (lucide `play`/`pause`). Play advances 1 h every **220 ms** and stops at 48. Pressing play at 48 restarts from 0. Any manual centre change stops play. The readout uses `hourLabel()`. The timeline is hidden in flood mode. When the centre is not on the track, it shows "Centre set by hand. Move the slider to snap back to the track."

- [ ] **Step 1: Write the failing tests** (fake timers):
  - play from 18, advance 220 ms × 3 → `trackHour()` is 21
  - play at 48 → hour 0 on the first tick
  - reaching 48 → the play button's `aria-label` is `'Play forecast track'`
  - `setCentre({kind:'city',...})` while playing → playing stops
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Expected: PASS.
- [ ] **Step 5:** Commit `"forecast timeline"`.

#### Task A5: Top bar, legend, map controls and click-to-place centre

**Files:**
- Create: `features/top-bar/scenario-label.ts`, `scenario-label.spec.ts`
- Modify: `features/top-bar/top-bar.ts`
- Create: `features/map/map-legend.ts`, `features/map/map-controls.ts`

**Interfaces (Produces):** `scenarioLabel(s: { mode: Mode; centreSource: CentreSource; trackHour: number; radiusKm: number; floodZoneName: string | null }): string`

- [ ] **Step 1: Write the failing test:**

```ts
expect(scenarioLabel({ mode:'typhoon', centreSource:{kind:'track'}, trackHour:18, radiusKm:100, floodZoneName:null }))
  .toBe('Typhoon · T+18h on forecast track · 100 km radius');
expect(scenarioLabel({ mode:'typhoon', centreSource:{kind:'city',name:'Ipoh'}, trackHour:18, radiusKm:50, floodZoneName:null }))
  .toBe('Typhoon · Ipoh · 50 km radius');
expect(scenarioLabel({ mode:'flood', centreSource:{kind:'track'}, trackHour:0, radiusKm:100, floodZoneName:'Klang Valley basin' }))
  .toBe('Flood · Klang Valley basin');
```
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement the pieces:
  - the label
  - the top bar: logo, "Exposure Radar", "Catastrophe exposure simulator", the scenario chip with label, and a timing chip `${elapsed_ms} ms · ${portfolio_count} scanned`
  - the legend, copied from the design
  - the zoom +/−/fit buttons, where fit uses `fitBounds` of the circle or polygon
  - a "Locate me" button (lucide `locate`): `navigator.geolocation.getCurrentPosition` → `map.flyTo(pos, 11)` plus a blue dot; when permission is denied or unavailable, the button is disabled with a `title` explaining why
  - map click in typhoon mode → `store.setCentre({kind:'custom', point})`; flood mode ignores clicks
- [ ] **Step 4:** Expected: PASS. Check by eye that clicking the map moves the circle and the numbers change.
- [ ] **Step 5:** Commit `"top bar, legend, controls, click centre"`, then open a PR into `Frontend` (Phase 2 for Dev A).

### Dev B: Exposure Analytics, Results and Drawer

#### Task B1: Exposure API client and resilient fetch pipeline

**Files:**
- Create: `core/api/exposure.api.ts`, `exposure.api.spec.ts`
- Modify: the internals of `core/state/exposure.store.ts` (public API unchanged)
- Modify: `exposure.store.spec.ts` (add the cases below)

**Interfaces (Produces):**
`ExposureApi { meta(): Observable<MetaResponse>; points(): Observable<PolicyPoint[]>; policy(id: string): Observable<PolicyDetail>; exposure(req: ExposureRequest): Observable<ExposureResponse> }`
When `useFixtures` is on, it serves `public/fixtures/*.json`.

Pipeline: `toObservable(request)` → filter nulls → `debounceTime(API_CONFIG.backend.debounceMs)` → `switchMap(api.exposure)`. On error, keep `result` and set `status = 'error'` and `error = body.error ?? 'Exposure service unavailable'`.

- [ ] **Step 1: Write the failing tests** (`HttpTestingController`, fake timers):

```ts
it('cancels the stale request when the radius changes again', () => {
  store.setRadius(120); vi.advanceTimersByTime(150); const r1 = http.expectOne('/api/exposure');
  store.setRadius(200); vi.advanceTimersByTime(150); const r2 = http.expectOne('/api/exposure');
  expect(r1.cancelled).toBe(true);
  r2.flush({ ...FIXTURE, affected_count: 2000 });
  expect(store.result()!.affected_count).toBe(2000);
});
it('debounces a burst into one request', ...)   // 5 setRadius calls 30 ms apart → exactly one request
it('keeps the last good result on 400 and exposes the message', ...)  // flush ok, then 400 {error:'radius_km out of range'}
                                                // result unchanged, status 'error', error 'radius_km out of range'
it('recovers after an error', ...)               // next ok response → status 'ok', error null
```
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Expected: PASS, and F3's store tests still pass.
- [ ] **Step 5:** Commit `"exposure api + resilient pipeline"`.

#### Task B2: KPI tiles, filter bar and threshold banner

**Files:**
- Create: `features/results/kpi-tiles.ts`, `features/results/filter-bar.ts`, `features/results/results-panel.spec.ts`
- Modify: `features/results/results-panel.ts`, `features/banner/threshold-banner.ts`

The copy and layout come from the design `<aside>` header and `#thresholdBanner`:
- 4 tiles: Policies affected, Money at risk (highlighted), Severe band, Cities over limit (turns red when it's over 0)
- the "Portfolio: 5,000 policies · RM 3.47B insured" line
- filter chips Home, Shop, Car (multi-select), a country select (All countries, Malaysia, Singapore, Thailand, Indonesia → ISO-2), a minimum-value select (Any value, ≥ RM 500K, ≥ RM 1M, ≥ RM 2M), and Clear

Banner text: `Exposure limit passed in {n} {city|cities}: {first 3 as "Name RM x"} joined by " · " (limit RM {m}M per city)`. Its "View cities" button sets tab `breakdown` and group `city`.

- [ ] **Step 1: Write the failing tests** (set `store.result` from the F2 fixture):
  - the tiles show `1,104`, `22% of policies`, `RM 750.1M`, `724 policies in the inner zone`, `1`, `of 5 cities hit · limit RM 150M`
  - the banner text equals `Exposure limit passed in 1 city: George Town RM 293.9M (limit RM 150M per city)`
  - with a zero-affected result, the tiles show `0` and `0%` and the banner isn't rendered
  - clicking the Shop chip makes `filters().types` equal `['shop']`
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Expected: PASS.
- [ ] **Step 5:** Commit `"kpis, filters, banner"`.

#### Task B3: Breakdown chart, Top 10 table and API tab

**Files:** Create `features/results/results-tabs.ts`, `breakdown-bars.ts`, `top-table.ts`, `api-view.ts`, `bars.ts` and `bars.spec.ts`.

**Interfaces (Produces):** `barRows(list: Breakdown[], total: number, limit: number | null): { key: string; insured: number; count: number; widthPct: number; sharePct: string; overLimit: boolean; limitPct: number | null }[]`. Here max = max(largest insured, limit ?? 0, 1).

The tabs are Breakdown, Top 10, Warn first (with a count badge), Live alerts, and API (`UiStore.tab`).
- **Breakdown** has a City / Country / Product toggle. City mode draws the red limit line, and over-limit rows are red with the prefix `Over limit · `.
- **Top 10** shows the columns `#`, Policy (+ band badge), City (+ country), Type, Insured. Clicking a row or pressing Enter calls `ui.select({kind:'policy', id})`.
- **API** prints the request and response JSON as pretty text.
- With an empty result, every tab except API shows the design's empty state: "No policies in this event / Move the centre, widen the radius or clear filters."

- [ ] **Step 1: Write the failing tests:**
  - `barRows([{key:'George Town',insured:293.9e6,count:425}], 750.1e6, 150e6)[0]` has `widthPct === 100`, `overLimit === true`, `sharePct === '39%'`, and `limitPct` close to 51.04
  - `barRows([], 0, null)` returns `[]`
  - the Top 10 renders 10 rows, and the first row's band badge reads `Severe`
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Expected: PASS.
- [ ] **Step 5:** Commit `"breakdown, top 10, api tab"`.

#### Task B4: Warn list with CSV export

**Files:** Create `features/results/warn-list.ts`, `features/results/warn-csv.ts` and `warn-csv.spec.ts`.

**Interfaces (Produces):** `warnListCsv(rows: WarnListEntry[], warned: ReadonlySet<string>): string`. The header is exactly `priority,policy_id,customer,city,country,product,insured_value_rm,band,distance_km,warned`.

The list shows the first 40 of `result.warn_list`, each with a "mark as warned" checkbox (`UiStore.toggleWarned`), a progress bar, the text `{n} of {total} marked as warned`, and `Showing the first 40. Export CSV for all {affected_count}.` The CSV button calls `api.exposure({...request(), warn_limit: 10000})` once and downloads `exposure-warn-list.csv`.

- [ ] **Step 1: Write the failing tests:**
  - the header line is exact
  - a customer named `Tan, "Jimmy"` is written as `"Tan, ""Jimmy"""`
  - a warned id has `yes` in the last column
  - distance has 1 decimal place
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Expected: PASS.
- [ ] **Step 5:** Commit `"warn list + csv"`.

#### Task B5: Drawer host with the policy drawer

**Files:** Create `features/drawer/policy-drawer.ts` and `drawer-host.spec.ts`. Modify `features/drawer/drawer-host.ts`.

When `UiStore.selection` is `{kind:'policy'}`, the drawer host renders the design's right-side drawer:
- data comes from `api.policy(id)`, plus band and distance when the id is in `result.affected` / `warn_list`
- rows: Customer, Product, Insured value, City, Country, Location, Distance, Share of event exposure, Warned
- buttons: Mark as warned / Undo warned, and Show (`ui.focusOn({lat, lon}, 11)` then close)

Behaviour: Escape closes it, clicking the scrim closes it, focus moves to the close button on open and back to the opener on close, and `aria-modal="true"`. Use CDK `cdkTrapFocus`.

- [ ] **Step 1: Write the failing tests:**
  - `select({kind:'policy',id:'POL-00001'})` → GET `/api/policies/POL-00001`, and the title shows `POL-00001`
  - Escape → `selection()` is null
  - Show → `ui.focus()` point equals the policy's lat/lon
  - a 404 → the drawer shows `Policy not found` instead of crashing
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Expected: PASS.
- [ ] **Step 5:** Commit `"policy drawer"`, then open a PR into `Frontend` (Phase 2 for Dev B).

---

## Phase 3: Live Wiring and Sync

### Task A6: RainViewer radar overlay and frame scrubber (Dev A)

**Files:**
- Create: `core/api/feeds/rainviewer.client.ts`
- Create: `features/map/radar-layer.ts`, `radar-url.ts`, `radar-url.spec.ts`

**Interfaces:**
- Consumes: `poll()` (A1), `API_CONFIG.feeds.rainviewer`, `MapStore.radarOn/radarFrame`
- Produces: `radarTileUrl(host: string, frame: RadarFrame): string` and `RainViewerClient.frames$: Observable<PollEvent<{ host: string; frames: RadarFrame[] }>>` (from `radar.past`)

The radar toggle lives in the map controls (lucide `cloud-rain`). It uses an `L.tileLayer` with `maxNativeZoom: 7`, opacity 0.6 and the RainViewer attribution. The frame slider goes under the map controls and shows the frame time as `HH:mm` in KL time. Defaults: latest frame, radar off.

- [ ] **Step 1: Write the failing test:** `radarTileUrl('https://tilecache.rainviewer.com', {time:1, path:'/v2/radar/abc'})` returns `'https://tilecache.rainviewer.com/v2/radar/abc/256/{z}/{x}/{y}/2/1_1.png'`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. The fallback is `/fixtures/live/rainviewer.json`.
- [ ] **Step 4:** Expected: PASS. Check by eye that with radar on, tiles appear and the attribution shows "RainViewer".
- [ ] **Step 5:** Commit `"rainviewer radar"`.

### Task A7: Alert pins and map↔drawer sync (Dev A)

**Files:** Create `features/map/alert-layer.ts` and `alert-icon.spec.ts`. Modify `exposure-map.ts`.

**Interfaces:**
- Consumes: `AlertsStore.visibleAlerts`, `UiStore.select/focus`
- Produces: `alertIconSpec(a: DisasterAlert): { lucide: string; color: string }`
  - icons: cyclone `tornado`, flood `waves`, earthquake `activity`, heavy_rain `cloud-rain`, wind `wind`, volcano `mountain`, wildfire `flame`, other `triangle-alert`
  - colours: severe `#B91C1C`, moderate `#EA580C`, minor `#CA8A04`, info `#2563EB`

Pins: `point` and `circle` geometries become `L.marker` with a `divIcon`; `polygon` becomes `L.polygon`; `none` is skipped. Clicking a pin calls `ui.select({kind:'alert', id})`, and clicking a policy dot calls `ui.select({kind:'policy', id})`. An `effect` on `ui.focus()` calls `map.flyTo(point, zoom)`.

- [ ] **Step 1: Write the failing test:** `alertIconSpec` for a severe cyclone returns `{lucide:'tornado', color:'#B91C1C'}`, and for an unknown hazard `'other'` returns `'triangle-alert'`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Expected: PASS. Check by eye: clicking a dot opens the policy drawer, and the drawer's Show button flies the map there.
- [ ] **Step 5:** Commit `"alert pins + map/drawer sync"`, then open a PR.

### Task B6: Feed normalisers (Dev B; start at the end of Phase 2 if ahead)

**Files:** Create `core/api/normalize/{gdacs,usgs,datagovmy,eonet}.ts` and a `.spec.ts` for each, driven by `public/fixtures/live/*.json`.

**Interfaces (Produces):**
- `normalizeGdacs(raw: unknown): DisasterAlert[]`
- `normalizeUsgs(raw: unknown): DisasterAlert[]`
- `normalizeDatagovmyWarnings(raw: unknown): DisasterAlert[]`
- `normalizeDatagovmyFlood(raw: unknown): DisasterAlert[]`
- `normalizeEonet(raw: unknown): DisasterAlert[]`

Each returns only items inside the APAC box **lon 90..150, lat −12..25** (warnings with `geometry.kind === 'none'` are always kept). Each drops malformed items and never throws.

Mappings (severity rules as in `types/disaster.ts`):

| Feed | Field mapping |
|---|---|
| GDACS | `eventtype` TC→cyclone, FL→flood, EQ→earthquake; `alertlevel` → severity; `coordinates` `[lon, lat]`; `url.report` |
| USGS | `properties.mag` → severity and `magnitude {unit:'Mw'}`; `coordinates` `[lon, lat, depth]`; `properties.url` |
| data.gov.my warnings | `title_en` → title; `valid_to` → expiresAt; geometry `none`; hazard `wind` if the title has "Wind", `heavy_rain` if it has "Rain", otherwise `other` |
| data.gov.my flood | only `ALERT`/`WARNING`/`DANGER`; geometry `point`; title `'{station_name}, {district}'` |
| EONET | `categories[0].id` severeStorms→cyclone, floods→flood, wildfires→wildfire, volcanoes→volcano, earthquakes→earthquake; last `geometry` entry; severity `moderate`; `sources[0].url` |

- [ ] **Step 1: Write the failing tests** per feed:
  - the saved fixture yields ≥ 0 alerts, every one inside the box, and every `id` starts with `'<source>:'`
  - `normalizeGdacs({features:[{geometry:null,properties:{}}]})` returns `[]`
  - a feature at lon 176 is excluded
  - `normalizeUsgs` of an M6.8 returns severity `severe`
  - `normalizeDatagovmyFlood` of the fixture returns 5 alerts
  - `normalizeEonet` of the fixture returns the volcano `Karangtang Volcano, Indonesia` with hazard `volcano`
  - every function given `null` returns `[]`
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Expected: PASS.
- [ ] **Step 5:** Commit `"feed normalisers"`.

### Task B7: Alerts store and Live Alerts tab (Dev B)

**Files:**
- Create: `core/api/feeds/{gdacs,usgs,datagovmy,eonet}.client.ts`
- Modify: the internals of `core/state/alerts.store.ts`
- Create: `features/alerts/alerts-tab.ts`, `alert-card.ts`, `feed-badges.ts` and `alerts-store.spec.ts`

`start()` (called once from `results-panel`'s constructor when `environment.liveFeedsEnabled`, never from the frozen `app.ts`; repeat calls are no-ops) runs `poll()` per feed and merges the alerts sorted by severity, then `issuedAt` desc. Status per feed comes from the `PollEvent` state, and becomes `stale` once the last success is older than 2 × `pollMs`.

The tab shows:
- a severity filter bar: chips Severe, Moderate, Minor, Info, toggled through `toggleSeverity`
- feed badges: source name and state, coloured live green, stale amber, fallback slate, error red
- alert cards: icon, title, source, relative time, and "Use as storm" (disabled when `alertToEvent()` returns null)
- the empty state "No active alerts in region"

Attribution text comes from `API_CONFIG.attributions` and goes at the bottom of the tab.

- [ ] **Step 1: Write the failing tests:**
  - with USGS failing and its fallback serving the fixture, `statuses()` has `{source:'usgs', state:'fallback'}` and `alerts()` still has USGS items
  - `toggleSeverity('severe')` leaves `visibleAlerts()` containing only severe alerts
  - "Use as storm" on a point alert calls `exposureStore.useEvent` with a `circle` of radius 150, and sets the tab to `breakdown`
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Expected: PASS.
- [ ] **Step 5:** Commit `"alerts store + live alerts tab"`.

### Task B8: Incident drawer with a safety checklist (Dev B)

**Files:** Create `features/drawer/incident-drawer.ts`, `features/drawer/safety-checklists.ts` and `incident-drawer.spec.ts`. Modify `drawer-host.ts`.

When `selection.kind === 'alert'`, show:
- the title, source, severity badge, issued and expiry times (KL time), the magnitude if present, and the description
- a "View source" link to `alert.url`
- "Use as storm" (same behaviour as in B7)
- the checklist for `alert.hazard`, with checkbox state kept in the component only

Checklist copy (`SAFETY_CHECKLISTS: Record<Hazard, string[]>`):
- **cyclone:** "Warn customers in the severe band first", "Confirm loss-adjuster availability in affected cities", "Pre-approve emergency accommodation claims", "Check reinsurance notification thresholds"
- **flood:** "Warn customers in the basin", "Advise moving vehicles to higher ground", "Prepare flood-claim fast track", "Check reinsurance notification thresholds"
- **earthquake:** "Identify shop and home policies within 100 km", "Request structural inspections for high-value policies", "Check reinsurance notification thresholds"
- **every other hazard:** "Review exposure with Use as storm", "Warn customers closest to the event"

- [ ] **Step 1: Write the failing tests:**
  - selecting a cyclone alert renders 4 checklist items, the first being `Warn customers in the severe band first`
  - a `volcano` alert gets the 2-item default list
  - Escape closes it
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Expected: PASS.
- [ ] **Step 5:** Commit `"incident drawer + checklists"`, then open a PR.

### Task I1: Swap the mock for the Rust backend (both devs, 1:20 gate, 10 minutes)

- [ ] **Step 1:** The backend devs run the Rust server on :8080 with `data/portfolio.csv`. Stop `npm run mock`.
- [ ] **Step 2:** Send the George Town request from the F2 test to both servers and diff them:

```bash
curl -s -XPOST localhost:8080/api/exposure -H 'content-type: application/json' -d @mock-api/georgetown.json | node -e "const r=JSON.parse(require('fs').readFileSync(0));console.log(r.affected_count,r.severe_count,r.by_city[0])"
```
Expected: `1104 724 { key: 'George Town', count: 425, ... }`. Any mismatch goes back to the backend with the field name. The mock stays available as a fallback.
- [ ] **Step 3:** Click through: slider, flood zone, filters, drawer. If the backend isn't ready by 1:40, **demo on the mock**. It implements the same contract, so say so honestly in the pitch.

---

## Phase 4: Polish and Demo

### Task P1: Responsive and accessibility pass (Dev A on the map stage, Dev B on the results panel and drawers)

- [ ] Below `lg`, the map stage stacks (scenario panel, then a map at `h-[58vh]`, then the timeline), and the results panel goes below it, as in the design. Check at 390 px, 768 px and 1440 px in DevTools.
- [ ] Every interactive control is ≥ 40 px tall, has a visible `:focus-visible` ring, an `aria-pressed` or `aria-selected` state where it toggles, and a label.
- [ ] `prefers-reduced-motion`: no drawer slide and no `flyTo` animation (`animate: false`).
- [ ] Run `npm run build`. Expected: no budget errors and an initial bundle under 500 kB.

### Task P2: Failure drills (Dev B)

- [ ] Stop the backend mid-demo: an inline error appears, the numbers stay, and they recover after a restart.
- [ ] Turn Wi-Fi off and reload: the feeds show `fallback` badges, the radar shows the fixture frames or hides cleanly, and the app works against the local backend.
- [ ] Set radius to 10 km over open sea: the empty state shows everywhere and the banner is hidden.

### Task P3: Demo script (both; rehearse twice, then tag)

1. Default scenario: George Town, T+18h, 100 km. Read out RM 750.1M at risk, the George Town limit banner, and the 5.4 ms timing chip.
2. Drag the radius from 50 to 300 km: the numbers update live.
3. Play the forecast track: the storm moves along the coast and the numbers follow.
4. Filter to Shop, ≥ RM 1M. Then open the Top 10, open a policy, and press Show.
5. Flood zone: Klang Valley basin.
6. Warn first: mark 2 customers, then export the CSV.
7. Live alerts: turn radar on, filter Severe, open an incident to show the checklist, then Use as storm.

- [ ] Rehearse twice. Run `git tag v2-demo && git push --tags`.
