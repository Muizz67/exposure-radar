// HTTP layer of the mock API: routes, JSON and error responses.
import { createServer } from 'node:http';
import { buildPortfolio, computeExposure, validateRequest, META } from './engine.mjs';

const POLICY_PATH = '/api/policies/';

export const toPoints = (policies) => policies.map((p) => [p.id, p.lat, p.lon, p.insured, p.product_type]);

function send(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

async function readJson(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

async function postExposure(req, res, policies) {
  let body;
  try {
    body = await readJson(req);
  } catch {
    return send(res, 400, { error: 'request body must be valid JSON' });
  }
  const error = validateRequest(body);
  if (error) return send(res, 400, { error });
  const start = performance.now();
  const result = computeExposure(policies, body, META);
  send(res, 200, { ...result, elapsed_ms: performance.now() - start });
}

/** Builds the server without starting it, so tests can pick a free port. */
export function createApp(policies = buildPortfolio()) {
  const policyById = new Map(policies.map((p) => [p.id, p]));

  return createServer(async (req, res) => {
    try {
      const path = req.url.split('?')[0];
      const route = `${req.method} ${path}`;
      if (route === 'GET /api/health') return send(res, 200, { status: 'ok', policies: policies.length });
      if (route === 'GET /api/meta') return send(res, 200, META);
      if (route === 'GET /api/policies/points') return send(res, 200, toPoints(policies));
      if (route === 'POST /api/exposure') return await postExposure(req, res, policies);
      const policy = req.method === 'GET' && path.startsWith(POLICY_PATH)
        && policyById.get(path.slice(POLICY_PATH.length));
      return policy ? send(res, 200, policy) : send(res, 404, { error: 'not found' });
    } catch (err) {
      console.error(err);
      if (!res.headersSent) send(res, 500, { error: 'internal error' });
    }
  });
}
