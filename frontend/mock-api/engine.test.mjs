import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildPortfolio, computeExposure, validateRequest, META } from './engine.mjs';

const policies = buildPortfolio();
const run = (req) => computeExposure(policies, req, META);
const req = {
  event: { kind: 'circle', center: { lat: 5.42, lon: 100.3 }, radius_km: 100 },
  city_threshold: 150_000_000,
};
const millions = (v) => Math.round(v / 1e5) / 10;

test('George Town T+18h 100 km matches the design', () => {
  const r = run(req);
  assert.equal(r.currency, 'MYR');
  assert.equal(r.portfolio_count, 5000);
  assert.equal(r.affected_count, 1104);
  assert.equal(millions(r.total_insured), 750.1);
  assert.equal(r.severe_count, 724);
  assert.equal(millions(r.severe_insured), 510.9);
  assert.equal(r.by_city.length, 5);
  assert.equal(r.by_city[0].key, 'George Town');
  assert.equal(r.by_city[0].count, 425);
  assert.deepEqual(r.city_alerts.map((c) => c.city), ['George Town']);
  assert.equal(r.affected.length, 1104);
});

test('every breakdown adds up to the headline total', () => {
  const r = run(req);
  for (const list of [r.by_city, r.by_country, r.by_type]) {
    assert.equal(list.reduce((s, b) => s + b.insured, 0), r.total_insured);
    assert.equal(list.reduce((s, b) => s + b.count, 0), r.affected_count);
  }
});

test('warn list is capped by warn_limit and ordered by band, then distance', () => {
  assert.equal(run(req).warn_list.length, 50);
  const all = run({ ...req, warn_limit: 10_000 }).warn_list;
  assert.equal(all.length, 1104);
  const rank = { severe: 0, high: 1, moderate: 2 };
  for (let i = 1; i < all.length; i++) {
    const [a, b] = [all[i - 1], all[i]];
    assert.ok(rank[a.band] < rank[b.band] || (a.band === b.band && a.distance_km <= b.distance_km));
  }
});

test('top policies are the largest, biggest first', () => {
  const values = run(req).top_policies.map((p) => p.insured);
  assert.equal(values.length, 10);
  assert.deepEqual(values, [...values].sort((a, b) => b - a));
});

test('empty event returns zeros, not errors', () => {
  const r = run({ event: { kind: 'circle', center: { lat: -30, lon: 140 }, radius_km: 10 } });
  assert.equal(r.affected_count, 0);
  assert.equal(r.total_insured, 0);
  assert.deepEqual(r.top_policies, []);
  assert.deepEqual(r.city_alerts, []);
});

test('filters: shop only, min RM 1M', () => {
  const r = run({ ...req, filters: { product_types: ['shop'], min_insured: 1_000_000 } });
  assert.ok(r.affected_count > 0);
  assert.ok(r.top_policies.every((p) => p.product_type === 'shop' && p.insured >= 1_000_000));
});

test('flood polygon matches the design prototype', () => {
  const klang = META.flood_zones.find((z) => z.id === 'klang');
  const r = run({ event: { kind: 'polygon', points: klang.points } });
  assert.equal(r.affected_count, 1264);
  assert.equal(r.total_insured, 888_716_000);
  assert.ok(r.warn_list.every((w) => typeof w.distance_km === 'number'));
});

test('validation accepts good requests and explains bad ones', () => {
  assert.equal(validateRequest(req), null);
  const circle = (o) => ({ event: { ...req.event, ...o } });
  const bad = [
    null, {}, { event: { kind: 'square' } },
    circle({ radius_km: 0 }), circle({ radius_km: 2001 }), circle({ radius_km: '100' }),
    circle({ center: { lat: 91, lon: 0 } }), circle({ center: { lat: 0, lon: 181 } }), circle({ center: null }),
    { event: { kind: 'polygon', points: [{ lat: 1, lon: 1 }, { lat: 2, lon: 2 }] } },
    { ...req, filters: { product_types: ['boat'] } }, { ...req, filters: { countries: 'MY' } },
    { ...req, filters: { min_insured: -1 } },
    { ...req, top_n: 0 }, { ...req, top_n: 101 }, { ...req, warn_limit: 10_001 }, { ...req, city_threshold: -1 },
  ];
  for (const b of bad) assert.equal(typeof validateRequest(b), 'string', JSON.stringify(b));
});
