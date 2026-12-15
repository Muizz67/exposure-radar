import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from './app.mjs';

const server = createApp();
let base;
before(async () => {
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

const post = (body) =>
  fetch(`${base}/api/exposure`, { method: 'POST', headers: { 'content-type': 'application/json' }, body });

test('GET /api/health', async () => {
  assert.deepEqual(await (await fetch(`${base}/api/health`)).json(), { status: 'ok', policies: 5000 });
});

test('GET /api/meta has filters, track and four basins', async () => {
  const m = await (await fetch(`${base}/api/meta`)).json();
  assert.deepEqual(m.countries, ['ID', 'MY', 'SG', 'TH']);
  assert.equal(m.cities.length, 18);
  assert.equal(m.forecast_track.points.length, 9);
  assert.equal(m.flood_zones.length, 4);
  assert.equal(m.default_city_threshold, 150_000_000);
});

test('GET /api/policies/points returns compact rows', async () => {
  const rows = await (await fetch(`${base}/api/policies/points`)).json();
  assert.equal(rows.length, 5000);
  assert.equal(rows[0].length, 5);
});

test('GET /api/policies/{id}: found and not found', async () => {
  const p = await (await fetch(`${base}/api/policies/POL-00001`)).json();
  assert.deepEqual(Object.keys(p).sort(),
    ['city', 'country', 'customer_name', 'id', 'insured', 'lat', 'lon', 'product_type']);
  for (const id of ['NOPE', '%']) {
    const res = await fetch(`${base}/api/policies/${id}`);
    assert.equal(res.status, 404);
    assert.deepEqual(await res.json(), { error: 'not found' });
  }
});

test('POST /api/exposure returns a result with timing', async () => {
  const res = await post(JSON.stringify({ event: { kind: 'circle', center: { lat: 5.42, lon: 100.3 }, radius_km: 100 } }));
  assert.equal(res.status, 200);
  const r = await res.json();
  assert.equal(r.affected_count, 1104);
  assert.ok(r.elapsed_ms >= 0);
});

test('POST /api/exposure rejects bad input with 400 {error}', async () => {
  for (const body of ['{not json', '{"event":{"kind":"circle","center":{"lat":5,"lon":100},"radius_km":0}}']) {
    const res = await post(body);
    assert.equal(res.status, 400);
    assert.equal(typeof (await res.json()).error, 'string');
  }
});
