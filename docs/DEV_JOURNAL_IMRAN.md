# Dev Journal: Imran (Developer A, Interactive Radar Map & Geospatial Layers)

Append-only log. New entries go at the bottom. Earlier entries are never edited.

- Foundation steps (F0–F3) were built on `feat/imranFrontend` and fast-forwarded into `Frontend`.
- Map steps (A1–A7, P1) are on `feat/map-radar-engine`. That branch is pushed but not yet merged into `Frontend`.
- Steps 1–11 were already committed before this journal existed. Each entry names the commit it landed in, and its suggested commit shows how that message reads in Conventional Commit form.
- Tests use TDD throughout: write the spec, watch it fail, then implement. Commands:
  - Run the tests: `cd frontend && npx ng test --watch=false`
  - Check the types: `npx tsc --noEmit -p tsconfig.app.json`

---

## [2026-12-15 10:43] — Step 1: Angular scaffold, design reference, API contract amendment
- **Status:** ✅ Completed (commit `d712491`)
- **Branch / Files Touched:** `feat/imranFrontend` — `frontend/` scaffold (Angular 21 LTS, Tailwind v4, Leaflet, lucide-angular, CDK), `frontend/proxy.conf.mjs`, `frontend/.env.example`, `frontend/public/fixtures/live/*.json`, `frontend/src/app/core/config/api-config.ts`, `frontend/src/app/types/disaster.ts`, `frontend/src/app/shared/utils/geo/alert-to-event.ts` (+spec), `docs/architecture.md` (§3.1 amendment), `docs/design/exposure-radar.html`
- **Suggested Commit:**
  ```bash
  git commit -m "feat(scaffold): add Angular 21 frontend, feed proxy and contract amendment" -m "- Pin Angular 21 LTS because this machine's Node 24.12 is too old for Angular 22" -m "- Route the API and all public feeds through the dev proxy so the browser makes no cross-origin calls and MET_TOKEN stays out of the bundle" -m "- Amend the API contract (§3.1): RM currency, severity bands, forecast track and flood zones, to match the design HTML" -m "- Add alertToEvent (8 tests) so a live alert can become the simulator's storm"
  ```

## [2026-12-15 10:46] — Step 2: Shared contract types, RM formatters, band constants, layout shell
- **Status:** ✅ Completed (commit `79147aa`)
- **Branch / Files Touched:** `feat/imranFrontend` — `core/api/exposure.types.ts`, `core/config/api-config.ts` (EONET feed), `types/disaster.ts`, `shared/format/money.ts` (+spec), `shared/constants/bands.ts`, `app.html`, `app.ts`, `app.spec.ts`, stubs `features/{banner,results,drawer,top-bar,map}/*`, `public/fixtures/live/eonet.json`
- **Suggested Commit:**
  ```bash
  git commit -m "feat(shared): add contract types, RM formatters, band constants and layout shell" -m "- Mirror contract §3.1 in TypeScript so Dev A and Dev B code against the same types" -m "- Add formatRm/formatPct with tests, because money shows in many components" -m "- Freeze the five-region layout shell and give Dev B stub components, so neither dev edits app.html again" -m "- Add NASA EONET as a fifth live feed (endpoint checked live)"
  ```

## [2026-12-15 10:49] — Step 3: Shared stores and forecast track helpers
- **Status:** ✅ Completed (commit `a5f6cfb`, pushed to `origin/Frontend`)
- **Branch / Files Touched:** `feat/imranFrontend` — `core/state/exposure.store.ts` (+spec), `core/state/ui.store.ts`, `core/state/alerts.store.ts`, `core/state/ui-alerts.store.spec.ts`, `shared/utils/geo/track.ts` (+spec), `src/testing/design-meta.ts`, `environments/environment.development.ts`
- **Suggested Commit:**
  ```bash
  git commit -m "feat(state): add exposure, ui and alerts signal stores with track helpers" -m "- The stores are the only channel between Dev A and Dev B features, which keeps their files apart" -m "- Clamp the radius to 10–300 km and ignore invalid thresholds, so bad input never reaches the API" -m "- trackAt interpolates the 48 h forecast track; hourLabel shows times in Asia/Kuala_Lumpur"
  ```

## [2026-12-15 10:55] — Step 4: Leaflet map with banded policy dots and event shapes (A2)
- **Status:** ✅ Completed (commit `ab9bc4d`)
- **Branch / Files Touched:** `feat/map-radar-engine` — `core/state/map.store.ts` (+spec), `features/map/map-geometry.ts` (+spec), `features/map/policy-dots-layer.ts` (+spec), `features/map/event-layer.ts` (+spec), `features/map/exposure-map.ts`, `features/map/map-stage.ts`, `.gitignore`
- **Suggested Commit:**
  ```bash
  git commit -m "feat(map): render banded policy dots and storm/flood shapes on Leaflet" -m "- Create the 5,000 markers once and only restyle them when bands change, so slider drags stay smooth" -m "- Draw the typhoon as 35/70/100% rings and the flood as basin polygons, matching the design" -m "- Load policy points once in map.store and keep them out of the shared stores"
  ```

## [2026-12-15 10:56] — Step 5: Scenario panel (A3)
- **Status:** ✅ Completed (commit `3ff3c2b`)
- **Branch / Files Touched:** `feat/map-radar-engine` — `features/simulator/scenario-panel.ts` (+spec), `features/map/map-stage.ts`
- **Suggested Commit:**
  ```bash
  git commit -m "feat(simulator): add scenario panel for mode, centre, radius, basin and city limit" -m "- Typhoon/flood toggle with aria-pressed for accessibility" -m "- Centre picker offers the forecast track, 7 cities or a custom point, and shows the coordinates" -m "- Enter the city threshold in RM millions, as in the design"
  ```

## [2026-12-15 10:59] — Step 6: Top bar, map controls, legend, locate me, click-to-place (A5)
- **Status:** ✅ Completed (commit `1d266c8`)
- **Branch / Files Touched:** `feat/map-radar-engine` — `features/top-bar/top-bar.ts` (+spec), `features/top-bar/scenario-label.ts` (+spec), `features/map/map-click.ts` (+spec), `features/map/exposure-map.ts`
- **Suggested Commit:**
  ```bash
  git commit -m "feat(map): add top bar, zoom/locate controls, legend and click-to-place centre" -m "- Top bar shows the scenario label and API timing (e.g. '5.4 ms · 5,000 scanned') as speed proof for judges" -m "- Ignore map clicks in flood mode and wrap longitude, so a click never sends an invalid centre" -m "- Disable 'locate me' when geolocation is unavailable"
  ```

## [2026-12-15 11:04] — Step 7: Forecast track line and timeline scrubber with play (A4)
- **Status:** ✅ Completed (commit `584ffa7`)
- **Branch / Files Touched:** `feat/map-radar-engine` — `features/map/forecast-timeline.ts` (+spec), `features/map/event-layer.ts` (+spec), `features/map/exposure-map.ts`, `features/map/map-stage.ts`
- **Suggested Commit:**
  ```bash
  git commit -m "feat(map): add forecast track line and 48 h timeline with play" -m "- Dashed track polyline with +0h/+12h/... labels, so viewers see where the storm is heading" -m "- Play advances every 220 ms, stops at 48 h, and restarts from 0 when pressed at the end" -m "- Moving the centre by hand stops playback and shows a 'snap back' hint"
  ```

## [2026-12-15 11:05] — Step 8: poll() operator for live feeds (A1)
- **Status:** ✅ Completed (commit `0843c85`)
- **Branch / Files Touched:** `feat/map-radar-engine` — `core/polling/poll.ts` (+spec)
- **Suggested Commit:**
  ```bash
  git commit -m "feat(polling): add poll() with backoff, hidden-tab pause and fixture fallback" -m "- Emit live/fallback/error events and never error out, so one bad feed cannot break the page" -m "- On failure, back off 2× then 4× the interval (capped), and reset after a success" -m "- Skip ticks while the tab is hidden to save public API quota"
  ```

## [2026-12-15 11:08] — Step 9: RainViewer radar overlay with frame scrubber (A6)
- **Status:** ✅ Completed (commit `5c07f0d`)
- **Branch / Files Touched:** `feat/map-radar-engine` — `core/api/feeds/rainviewer.parse.ts` (+spec), `core/api/feeds/rainviewer.client.ts` (+spec), `core/state/map.store.ts`, `features/map/exposure-map.ts`
- **Suggested Commit:**
  ```bash
  git commit -m "feat(radar): add RainViewer overlay with frame slider and fallback" -m "- Drop malformed frames and reject non-https tile hosts, because feed data is untrusted" -m "- Move the parser to core/api/feeds so core never imports from features" -m "- Show 'Radar © RainViewer' attribution, as the terms require"
  ```

## [2026-12-15 11:10] — Step 10: Live alert pins and map/drawer sync (A7)
- **Status:** ✅ Completed (commit `302c2bf`)
- **Branch / Files Touched:** `feat/map-radar-engine` — `features/map/alert-layer.ts` (+spec), `features/map/exposure-map.ts`
- **Suggested Commit:**
  ```bash
  git commit -m "feat(map): show live alert pins and sync map clicks with the drawer" -m "- Hazard icon and severity colour per pin; HTML-escape tooltips because alert titles come from public feeds" -m "- Pin and dot clicks call UiStore.select, so Dev B's drawer opens without touching map code" -m "- ui.focus flies the map to a selection, with reduced-motion respected"
  ```

## [2026-12-15 11:12] — Step 11: Responsive map stage (P1)
- **Status:** ✅ Completed (commit `ee1a118`, pushed to `origin/feat/map-radar-engine`)
- **Branch / Files Touched:** `feat/map-radar-engine` — `features/map/map-stage.ts`, `features/map/exposure-map.ts`
- **Suggested Commit:**
  ```bash
  git commit -m "fix(map): make the timeline full width and hide the legend on phones" -m "- At 390 px the timeline was squeezed to about 150 px and the legend covered it" -m "- Timeline now spans left-4 to right-4 below lg; legend is hidden below sm and sits above the timeline" -m "- Checked in the browser at 390×844 and 1440×900; 19 files / 105 tests pass, tsc clean"
  ```

## [2026-12-15 11:14] — Step 12: Start the Dev A work journal
- **Status:** ✅ Completed
- **Branch / Files Touched:** `feat/map-radar-engine` — `docs/DEV_JOURNAL_IMRAN.md`
- **Suggested Commit:**
  ```bash
  git commit -m "docs(journal): add Dev A work journal with steps 1–11" -m "- Hand-in requires an AI working journal; a per-person file avoids merge conflicts with Dev B" -m "- Backfill each finished step with its commit hash and a Conventional Commit summary"
  ```

## [2026-12-15 11:17] — Step 13: Merge Dev A map work into Frontend
- **Status:** ✅ Completed (`origin/Frontend` fast-forwarded `a5f6cfb..ee1a118`)
- **Branch / Files Touched:** `feat/map-radar-engine` → `Frontend` — no file changes; the 8 commits from steps 4–11 now sit on `Frontend`. This journal and the Book 1/Book 2 PDFs were deliberately left out.
- **Suggested Commit:**
  ```bash
  # No new commit: Frontend only moved forward to ee1a118, so no merge commit was needed.
  ```

## [2026-12-15 11:38] — Step 14: Responsive fixes from the code review (any screen size)
- **Status:** ✅ Completed (verified, not committed yet)
- **Branch / Files Touched:** `feat/map-radar-engine` — `frontend/src/app/features/map/map-resize.ts` (+`map-resize.spec.ts`, new), `frontend/src/app/features/map/map-stage.ts` (+`map-stage.spec.ts`, new), `frontend/src/app/features/map/exposure-map.ts`, `frontend/src/app/features/top-bar/top-bar.ts`
- **Suggested Commit:**
  ```bash
  git commit -m "fix(map): make the map stage responsive at every screen size" -m "- Re-measure Leaflet with a ResizeObserver: it only tracked window resizes, so a container resize (banner, results panel) left a stale map size and misplaced clicks" -m "- Put the legend and timeline in one bottom stack so they can never overlap (removes the fixed bottom-[112px])" -m "- Float the scenario panel only from xl; stack it at lg so the timeline is not squeezed to 196 px at 1024" -m "- On a short map (< 560 px tall) switch to horizontal controls and hide the legend, fixing landscape phones and 1024x768" -m "- Map height 58svh with a 360 px floor; panel scrolls when taller than the map; label wraps on phones; timeline clears the attribution" -m "- 21 files / 112 tests pass, tsc clean; Playwright overlap check clean at 18 size/mode combinations from 320 to 2560 px"
  ```

## [2026-12-15 11:49] — Step 15: Integration test with Dev B (B1–B8) and the responsive fixes
- **Status:** 🚧 In Progress (verified; one layout issue open at 1024×768)
- **Branch / Files Touched:** `feat/map-radar-engine` — fast-forwarded to `origin/Frontend` `9becbc9` (Dev B's B1–B8 and mock API); no new files. Step 14 fixes still uncommitted on top.
- **Suggested Commit:**
  ```bash
  # No commit for this step: test-only. Results:
  # - 30 files / 185 Angular tests pass, tsc clean; 14/14 mock-API tests pass
  # - Mock API matches the design: 1,104 affected, RM 750.1M, 724 severe, 1 city alert
  # - Dot click opens Dev B's policy drawer; alert pin opens the incident drawer; Escape closes
  # - Radius 200 km -> 1,602 affected; flood -> 1,264; Reset -> 1,104
  # - Overlap check clean at 18 size/mode combinations with the real results panel and banner
  # - Open: at 1024x768, stacked panel + banner leave the map at its 280 px floor (page scrolls 39 px)
  # - data.gov.my returned 429 after ~20 test reloads; app fell back to the saved copy as designed
  ```
