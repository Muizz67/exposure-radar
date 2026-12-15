# Testing guide: Exposure Radar frontend

How to run the tests, what they cover, and how to check the app by hand before a demo.

## Run the tests

From `frontend/`:

| What | Command | Expected |
|---|---|---|
| All Angular unit tests | `npx ng test --watch=false` | 30 files, 185 tests, all pass |
| One spec file | `npx ng test --watch=false --include='src/app/features/map/map-stage.spec.ts'` | That file only |
| Type check | `npx tsc --noEmit -p tsconfig.app.json` | No output |
| Mock API tests | `npm run test:mock` | 14 pass, 0 fail |
| Production build | `npm run build` | Build completes |

The tests run on Vitest through `ng test`. They need no backend, no network and no browser: HTTP calls go through Angular's `HttpTestingController`, and timers use fake timers.

## What the tests cover

### Dev A: map, simulator, polling and radar

| Area | Spec | Tests | What it proves |
|---|---|---|---|
| Exposure store | `core/state/exposure.store.spec.ts` | 16 | Radius clamped to 10–300 km, invalid thresholds ignored, track snapping, flood zone choice, request built to contract §3.1 |
| Map store | `core/state/map.store.spec.ts` | 3 | Policy points load once; radar toggle and frame |
| Polling | `core/polling/poll.spec.ts` | 8 | Backoff 2× then 4× (capped), reset on success, fixture fallback, pause while tab hidden, never throws |
| RainViewer | `core/api/feeds/rainviewer.*.spec.ts` | 9 | Bad frames dropped, non-https hosts rejected, tile URL, KL time label, fallback |
| Map geometry | `features/map/map-geometry.spec.ts` | 6 | Dot size from insured value, band rings at 35/70/100% |
| Policy dots | `features/map/policy-dots-layer.spec.ts` | 4 | Markers created once, only restyled on band change |
| Event layer | `features/map/event-layer.spec.ts` | 7 | Typhoon rings, forecast track line and labels, flood polygons |
| Alert pins | `features/map/alert-layer.spec.ts` | 7 | Icon and colour per hazard/severity, HTML-escaped tooltips |
| Map click | `features/map/map-click.spec.ts` | 3 | Click moves the centre in typhoon mode only; longitude wraps |
| Map resize | `features/map/map-resize.spec.ts` | 3 | Re-measures when only the container resizes; disconnects; safe without ResizeObserver |
| Map stage layout | `features/map/map-stage.spec.ts` | 4 | Legend sits above the timeline; short map hides the legend and uses compact controls |
| Forecast timeline | `features/map/forecast-timeline.spec.ts` | 7 | Play steps every 220 ms, stops at T+48h, restarts, stops on manual centre |
| Scenario panel | `features/simulator/scenario-panel.spec.ts` | 7 | Mode toggle, centre picker, radius, flood zones, threshold in RM millions |
| Top bar | `features/top-bar/*.spec.ts` | 7 | Scenario label and API timing chip |
| Track helpers | `shared/utils/geo/track.spec.ts` | 5 | Interpolation along the 48 h track, clamped ends |
| Alert to storm | `shared/utils/geo/alert-to-event.spec.ts` | 8 | Live alert becomes a valid simulator event within API limits |
| Money format | `shared/format/money.spec.ts` | 7 | RM B/M/K formatting and percentages |

### Dev B: results, drawers, alerts and export

| Area | Spec | Tests |
|---|---|---|
| Exposure API client | `core/api/exposure.api.spec.ts` | 6 |
| Feed normalisers (GDACS, USGS, EONET, data.gov.my) | `core/api/normalize/normalize.spec.ts` | 7 |
| Warn-list CSV export | `core/export/*.spec.ts` | 4 |
| Alerts store | `features/alerts/alerts-store.spec.ts`, `core/state/ui-alerts.store.spec.ts` | 14 |
| Drawers | `features/drawer/drawer-host.spec.ts` | 10 |
| Results panel, bars, policies tab | `features/results/*.spec.ts` | 20 |
| App shell | `app.spec.ts` | 2 |

## Manual check before the demo (about 5 minutes)

Start the mock API and the app in two terminals from `frontend/`:

```bash
npm run mock     # mock API on http://localhost:8080
npm start        # app on http://localhost:4200
```

Then check:

1. **Numbers match the design.** On load: 1,104 policies affected, RM 750.1M at risk, 724 in the severe band, and a red banner for George Town.
2. **Radius.** Drag the radius to 200 km. Policies affected rises to about 1,602 and the map rings grow.
3. **Forecast track.** Press play. The storm moves along the dashed track and stops at T+48h.
4. **Click to place.** Click anywhere on the map in typhoon mode. The storm centre moves there.
5. **Flood mode.** Switch to Flood zone and pick a basin. The timeline disappears and the numbers change.
6. **Drawers.** Click a coloured dot: the policy drawer opens. Click an alert pin: the incident drawer opens. Escape closes both.
7. **Live feeds.** Open the Live alerts tab. Each feed shows "live" or "saved copy". Press "Use as storm" on an alert.
8. **Radar.** Press Rain on the map. A radar layer and time slider appear, with "Radar © RainViewer" in the credits.
9. **Reset.** Press Reset. The numbers return to 1,104.
10. **Screen sizes.** In browser dev tools, try 390×844 (phone), 844×390 (landscape phone), 1024×768 and 1440×900. Nothing should overlap.

## Known limits

- **data.gov.my rate limit.** Reloading the page many times in a few minutes gets HTTP 429 from data.gov.my. The app then shows its saved copy ("saved copy" badge). Avoid repeated reloads during the demo.
- **Old flood readings.** data.gov.my flood stations currently report readings from 2024, so their alerts show "2 years ago".
- **1024×768.** The scenario panel and banner leave the map short at this size (280 px). Everything works, but the map is cramped.
- **MetMalaysia** is off by default; it needs a token in `frontend/.env`.
