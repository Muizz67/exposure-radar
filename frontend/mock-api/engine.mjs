// Pure exposure engine for the mock API: no HTTP, no files.
// The portfolio is ported from docs/design/exposure-radar-dashboard-example.html.

const PORTFOLIO_SIZE = 5000;
const PORTFOLIO_SEED = 20261215;
const EARTH_RADIUS_KM = 6371;
const SEVERE_MAX = 0.35;
const HIGH_MAX = 0.7;
const PRODUCT_TYPES = ['home', 'shop', 'car'];
const DEFAULT_TOP_N = 10;
const DEFAULT_WARN_LIMIT = 50;

// [name, country, lat, lon, weight, spread in degrees]
const CITIES = [
  ['George Town', 'MY', 5.41, 100.31, 9, 0.04], ['Butterworth', 'MY', 5.40, 100.42, 4, 0.04],
  ['Alor Setar', 'MY', 6.12, 100.37, 4, 0.06], ['Sungai Petani', 'MY', 5.65, 100.49, 4, 0.05],
  ['Taiping', 'MY', 4.85, 100.74, 2, 0.04], ['Ipoh', 'MY', 4.60, 101.08, 6, 0.06],
  ['Kuala Lumpur', 'MY', 3.14, 101.69, 18, 0.08], ['Shah Alam', 'MY', 3.07, 101.52, 6, 0.05],
  ['Klang', 'MY', 3.04, 101.45, 5, 0.04], ['Seremban', 'MY', 2.73, 101.94, 4, 0.05],
  ['Melaka', 'MY', 2.21, 102.25, 4, 0.05], ['Johor Bahru', 'MY', 1.52, 103.74, 7, 0.06],
  ['Kuantan', 'MY', 3.82, 103.30, 3, 0.05], ['Kuala Terengganu', 'MY', 5.31, 103.11, 2, 0.04],
  ['Kota Bharu', 'MY', 6.11, 102.24, 3, 0.05], ['Singapore', 'SG', 1.35, 103.82, 10, 0.045],
  ['Hat Yai', 'TH', 7.01, 100.47, 4, 0.05], ['Medan', 'ID', 3.59, 98.67, 5, 0.06],
];
const FIRST = ['Aisyah', 'Ahmad', 'Mei Ling', 'Rajesh', 'Nurul', 'Wei Jie', 'Siti', 'Kumar', 'Farah', 'Jason', 'Priya', 'Hafiz', 'Li Na', 'Daniel', 'Zainab', 'Arjun', 'Hui Min', 'Iskandar', 'Chloe', 'Somchai', 'Putri', 'Budi', 'Amir', 'Kavitha'];
const LAST = ['Rahman', 'Tan', 'Lim', 'Nair', 'Ismail', 'Wong', 'Abdullah', 'Raj', 'Lee', 'Yusof', 'Chong', 'Krishnan', 'Hassan', 'Ng', 'Siregar', 'Saelim', 'Ong', 'Mohamad'];

const toPoints = (pairs) => pairs.map(([lat, lon]) => ({ lat, lon }));

/** Body of GET /api/meta. */
export const META = {
  countries: ['ID', 'MY', 'SG', 'TH'],
  cities: CITIES.map(([name, country, lat, lon]) => ({ name, country, lat, lon })),
  product_types: PRODUCT_TYPES,
  presets: [],
  forecast_track: {
    start: '2026-12-15T12:00:00+08:00',
    step_hours: 6,
    points: toPoints([[6.45, 98.55], [6.05, 99.15], [5.72, 99.78], [5.42, 100.30], [5.08, 100.82], [4.70, 101.33], [4.30, 101.85], [3.90, 102.38], [3.50, 102.92]]),
  },
  flood_zones: [
    { id: 'klang', name: 'Klang Valley basin', subtitle: 'Kuala Lumpur · Shah Alam · Klang', points: toPoints([[3.32, 101.38], [3.30, 101.62], [3.24, 101.82], [3.06, 101.80], [2.96, 101.62], [2.97, 101.36]]) },
    { id: 'muda', name: 'Sungai Muda basin', subtitle: 'Sungai Petani · Butterworth', points: toPoints([[5.82, 100.34], [5.80, 100.62], [5.66, 100.78], [5.42, 100.66], [5.36, 100.40], [5.55, 100.33]]) },
    { id: 'kelantan', name: 'Kelantan river basin', subtitle: 'Kota Bharu', points: toPoints([[6.26, 102.06], [6.24, 102.36], [6.02, 102.42], [5.78, 102.28], [5.80, 102.08], [6.05, 102.02]]) },
    { id: 'johor', name: 'Johor–Singapore lowlands', subtitle: 'Johor Bahru · north Singapore', points: toPoints([[1.62, 103.58], [1.64, 103.90], [1.46, 103.98], [1.36, 103.86], [1.38, 103.62]]) },
  ],
  default_city_threshold: 150_000_000,
};

/** Seeded random generator: the same seed always gives the same sequence. */
function mulberry32(a) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * The 5,000 fake policies. Every rnd() call consumes one number from the
 * sequence, so reordering calls changes the whole portfolio.
 */
export function buildPortfolio() {
  const rnd = mulberry32(PORTFOLIO_SEED);
  const gauss = () => {
    let u = 0, v = 0;
    while (!u) u = rnd();
    while (!v) v = rnd();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };
  const pick = (list) => list[Math.floor(rnd() * list.length)];
  const totalWeight = CITIES.reduce((s, c) => s + c[4], 0);

  return Array.from({ length: PORTFOLIO_SIZE }, (_, i) => {
    let r = rnd() * totalWeight;
    let city = CITIES[0];
    for (const c of CITIES) {
      r -= c[4];
      if (r <= 0) { city = c; break; }
    }
    const t = rnd();
    const product_type = t < 0.55 ? 'home' : t < 0.8 ? 'shop' : 'car';
    const k = rnd() * rnd(); // skews towards small values
    const raw = product_type === 'home' ? 150000 + k * 2400000
      : product_type === 'shop' ? 250000 + k * 3200000
      : 35000 + k * 365000;
    const lat = city[2] + gauss() * city[5];
    const lon = city[3] + gauss() * city[5];
    const customer_name = `${pick(FIRST)} ${pick(LAST)}`;
    return {
      id: `POL-${String(i + 1).padStart(5, '0')}`,
      customer_name, country: city[1], city: city[0], product_type, lat, lon,
      insured: Math.round(raw / 1000) * 1000,
    };
  });
}

/** Great-circle (haversine) distance between two {lat, lon} points. */
function distanceKm(a, b) {
  const rad = Math.PI / 180;
  const x = Math.sin(((b.lat - a.lat) * rad) / 2) ** 2
    + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(x));
}

/** Ray casting: a point is inside if a ray from it crosses an odd number of edges. */
function inPolygon(p, points) {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const a = points[i], b = points[j];
    if (a.lat > p.lat !== b.lat > p.lat
      && p.lon < ((b.lon - a.lon) * (p.lat - a.lat)) / (b.lat - a.lat) + a.lon) inside = !inside;
  }
  return inside;
}

/** Turns either event kind into a centre, a reach and an "is it inside?" test. */
function eventShape(event) {
  if (event.kind === 'circle') {
    return { center: event.center, reach: event.radius_km, contains: (_, d) => d <= event.radius_km };
  }
  const { points } = event;
  const mean = (key) => points.reduce((s, p) => s + p[key], 0) / points.length;
  const center = { lat: mean('lat'), lon: mean('lon') };
  return {
    center,
    reach: Math.max(...points.map((p) => distanceKm(center, p))),
    contains: (p) => inPolygon(p, points),
  };
}

function bandFor(distance, reach) {
  const k = distance / reach;
  return k <= SEVERE_MAX ? 'severe' : k <= HIGH_MAX ? 'high' : 'moderate';
}

const BAND_RANK = { severe: 0, high: 1, moderate: 2 };
const sumInsured = (rows) => rows.reduce((s, r) => s + r.insured, 0);
const byId = (a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

function breakdown(rows, field, extra = () => ({})) {
  const groups = new Map();
  for (const row of rows) {
    const key = row[field];
    if (!groups.has(key)) groups.set(key, { key, ...extra(row), count: 0, insured: 0 });
    const g = groups.get(key);
    g.count++;
    g.insured += row.insured;
  }
  return [...groups.values()].sort((a, b) => b.insured - a.insured);
}

/** Body of POST /api/exposure, without elapsed_ms (the server measures that). */
export function computeExposure(policies, request, meta) {
  const { event } = request;
  const filters = request.filters ?? {};
  const threshold = request.city_threshold ?? meta.default_city_threshold;
  const shape = eventShape(event);
  const allows = (list, value) => !list?.length || list.includes(value);

  const rows = [];
  for (const p of policies) {
    if (!allows(filters.product_types, p.product_type) || !allows(filters.countries, p.country)
      || !allows(filters.cities, p.city) || p.insured < (filters.min_insured ?? 0)) continue;
    const distance_km = distanceKm(shape.center, p);
    if (shape.contains(p, distance_km)) {
      rows.push({ ...p, distance_km, band: bandFor(distance_km, shape.reach) });
    }
  }

  const severe = rows.filter((r) => r.band === 'severe');
  const by_city = breakdown(rows, 'city', (r) => ({ country: r.country }));
  const entry = ({ lat, lon, ...rest }) => rest; // lists don't carry coordinates

  return {
    currency: 'MYR',
    affected_count: rows.length,
    total_insured: sumInsured(rows),
    portfolio_count: policies.length,
    portfolio_insured: sumInsured(policies),
    severe_count: severe.length,
    severe_insured: sumInsured(severe),
    by_country: breakdown(rows, 'country'),
    by_type: breakdown(rows, 'product_type'),
    by_city,
    top_policies: rows.toSorted((a, b) => b.insured - a.insured || byId(a, b))
      .slice(0, request.top_n ?? DEFAULT_TOP_N).map(entry),
    warn_list: rows.toSorted((a, b) => BAND_RANK[a.band] - BAND_RANK[b.band]
      || a.distance_km - b.distance_km || b.insured - a.insured || byId(a, b))
      .slice(0, request.warn_limit ?? DEFAULT_WARN_LIMIT).map(entry),
    city_alerts: by_city.filter((c) => c.insured > threshold)
      .map((c) => ({ city: c.key, country: c.country, insured: c.insured, threshold })),
    affected: rows.map((r) => [r.id, r.band]),
  };
}

const isObject = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);
const inRange = (v, min, max) => Number.isFinite(v) && v >= min && v <= max;
const isLatLon = (p) => isObject(p) && inRange(p.lat, -90, 90) && inRange(p.lon, -180, 180);
const isCount = (v, max) => v === undefined || (Number.isInteger(v) && v >= 1 && v <= max);
const isStringList = (v) => v === undefined || (Array.isArray(v) && v.every((s) => typeof s === 'string'));

/** Returns an error message for a bad request, or null when it is valid. */
export function validateRequest(req) {
  if (!isObject(req) || !isObject(req.event)) return 'event is required';
  const { event, filters = {} } = req;
  if (event.kind === 'circle') {
    if (!isLatLon(event.center)) return 'center must have lat -90..90 and lon -180..180';
    if (!inRange(event.radius_km, 1, 2000)) return 'radius_km must be between 1 and 2000';
  } else if (event.kind === 'polygon') {
    if (!Array.isArray(event.points) || !inRange(event.points.length, 3, 200)) return 'polygon must have 3 to 200 points';
    if (!event.points.every(isLatLon)) return 'polygon points must have lat -90..90 and lon -180..180';
  } else {
    return 'event.kind must be circle or polygon';
  }
  if (!isObject(filters)) return 'filters must be an object';
  for (const name of ['countries', 'cities', 'product_types']) {
    if (!isStringList(filters[name])) return `filters.${name} must be a list of strings`;
  }
  if (filters.product_types?.some((t) => !PRODUCT_TYPES.includes(t))) return 'product_types must be home, shop or car';
  if (filters.min_insured !== undefined && !inRange(filters.min_insured, 0, Infinity)) return 'min_insured must be 0 or more';
  if (req.city_threshold !== undefined && !inRange(req.city_threshold, 0, Infinity)) return 'city_threshold must be 0 or more';
  if (!isCount(req.top_n, 100)) return 'top_n must be between 1 and 100';
  if (!isCount(req.warn_limit, 10_000)) return 'warn_limit must be between 1 and 10000';
  return null;
}
