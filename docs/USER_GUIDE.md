# Exposure Radar: user guide

Exposure Radar shows which insurance policies sit in the path of a storm or flood, and how much money is at risk. You set up a disaster scenario on the map and the numbers update as you change it.

All policies in the app are fake, generated for this demo. No real personal data is used.

## Start the app

You need Node.js 24. From the `frontend/` folder, run these in two terminals:

```bash
npm install      # first time only
npm run mock     # starts the data service on http://localhost:8080
npm start        # starts the app on http://localhost:4200
```

Open http://localhost:4200 in a browser.

## The screen

- **Top bar:** the current scenario, for example "Typhoon · T+18h on forecast track · 100 km radius", and how long the last calculation took.
- **Red banner:** appears when one city's exposure passes your limit. Press **View cities** to see which.
- **Scenario panel:** where you set up the disaster.
- **Map:** your policies as dots, the storm or flood area, and live alerts.
- **Results panel:** the totals, charts and lists.

On a phone the panels stack: scenario first, then the map, then the results. Scroll down to see them all.

## Set up a scenario

### Typhoon

1. Press **Typhoon** in the scenario panel.
2. Choose the **storm centre**:
   - **Follow forecast track** (default): the storm follows a 48-hour forecast path.
   - A **city** from the list.
   - **Custom point**: click anywhere on the map.
3. Drag **Affected radius** (10 to 300 km). The numbers update as you drag.

**Move along the forecast:** at the bottom of the map, drag the **Forecast track** slider or press **play** to watch the storm move from T+0 to T+48h. If you moved the centre by hand, moving the slider snaps it back to the track.

### Flood zone

1. Press **Flood zone**.
2. Pick a river basin, such as Klang, Muda, Kelantan or Johor. The basin is outlined on the map.

### City limit

Under **Warn me when one city's exposure passes**, enter an amount in RM millions. Any city above it is flagged in red and triggers the banner.

Press **Reset** to return to the default scenario.

## Read the map

Policy dots are coloured by how close they are to the storm centre:

| Colour | Band | Meaning |
|---|---|---|
| Red | Severe | Inner 35% of the radius |
| Orange | High | 35% to 70% |
| Yellow | Moderate | Outer ring |
| Grey | Not affected | Outside the area, or hidden by a filter |

Bigger dots mean higher insured value.

**Map buttons** (top right):

| Button | What it does |
|---|---|
| + and − | Zoom in and out |
| ⌖ | Fit the map to the storm or flood |
| ◉ | Show your location (if your browser allows it) |
| Rain | Show live rain radar, with a time slider |

On short screens these buttons sit in one row, and the colour key is hidden to keep the map clear.

**Click a dot** to open that policy's details. **Click an alert pin** to open the alert's details and safety checklist. Press **Escape** or the close button to close.

## Read the results

The four tiles at the top:

- **Policies affected:** how many policies are inside the area, and what share of the portfolio. Press **View list** to see them.
- **Money at risk:** total insured value inside the area.
- **Severe band:** value and count in the inner zone.
- **Cities over limit:** how many cities pass your RM limit.

**Filters** under the tiles narrow everything to home, shop or car policies, one country, or a minimum insured value.

The tabs:

| Tab | What it shows |
|---|---|
| Breakdown | Money at risk by city, country or product. The red line marks your city limit. |
| Policies | Every affected policy. |
| Warn first | Policies to contact first, closest to the storm centre first. You can download the list as a CSV file. |
| Live alerts | Real alerts from public feeds (see below). |
| API | The request and response behind the current numbers, for technical users. |

## Live alerts

The **Live alerts** tab collects real warnings from public sources:

- GDACS (global disasters)
- USGS (earthquakes)
- NASA EONET (natural events)
- data.gov.my (Malaysian weather and flood warnings)

Each source shows a badge:
- **live:** fresh data.
- **saved copy:** the source couldn't be reached, so the app shows the last saved data.

Filter alerts by severity with the buttons at the top.

Press **Use as storm** on an alert to turn that real event into your scenario. The map and numbers then show your exposure to it.

## Tips and limits

- The app works offline: if a live source is down, it shows a saved copy and the simulator keeps working.
- Avoid reloading the page many times in a row. data.gov.my limits repeated requests, and the app will fall back to its saved copy.
- Some data.gov.my flood readings are old (from 2024); each alert shows its age.
- Map data © OpenStreetMap contributors. Radar © RainViewer.
