import { createEmploymentLlmHandler } from '../../_employment-llm.mjs';
import { runUnifiedWebSearch } from '../../_web-search-api.mjs';

const handler = createEmploymentLlmHandler({ webSearchFn: runUnifiedWebSearch });
const rateBuckets = new Map();

function isAllowedOrigin(origin, host) {
  try {
    if (new URL(origin).host.toLowerCase() === String(host || '').toLowerCase()) return true;
  } catch {}
  return origin === 'https://kuchaishi.github.io'
    || /^https:\/\/course-compass-[a-z0-9-]+\.vercel\.app$/i.test(origin)
    || /^http:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?$/i.test(origin);
}

function rateLimited(request) {
  const ip = String(request.headers['x-forwarded-for'] || request.socket?.remoteAddress || 'unknown').split(',')[0].trim();
  const now = Date.now();
  const bucket = rateBuckets.get(ip) || { count: 0, resetAt: now + 60_000 };
  if (now > bucket.resetAt) {
    bucket.count = 0;
    bucket.resetAt = now + 60_000;
  }
  bucket.count += 1;
  rateBuckets.set(ip, bucket);
  if (rateBuckets.size > 2000) {
    for (const [key, value] of rateBuckets) if (value.resetAt < now) rateBuckets.delete(key);
  }
  return bucket.count > 40;
}

export default async function copilotChat(request, response) {
  const origin = String(request.headers.origin || '').trim().replace(/\/+$/, '');
  const corsOrigin = isAllowedOrigin(origin, request.headers.host) ? origin : '';
  if (corsOrigin) {
    response.setHeader('Access-Control-Allow-Origin', corsOrigin);
    response.setHeader('Vary', 'Origin');
  }
  if (request.method === 'OPTIONS') {
    response.writeHead(204, {
      ...(corsOrigin ? { 'Access-Control-Allow-Origin': corsOrigin } : {}),
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400',
    });
    response.end();
    return;
  }
  if (request.headers.origin && !corsOrigin) {
    response.writeHead(403, { 'Content-Type': 'application/json; charset=utf-8' });
    response.end(JSON.stringify({ error: 'CROSS_ORIGIN_FORBIDDEN' }));
    return;
  }
  if (request.method !== 'POST') {
    response.writeHead(405, { 'Content-Type': 'application/json; charset=utf-8', Allow: 'POST, OPTIONS' });
    response.end(JSON.stringify({ error: 'POST_REQUIRED' }));
    return;
  }
  if (rateLimited(request)) {
    response.writeHead(429, {
      'Content-Type': 'application/json; charset=utf-8',
      ...(corsOrigin ? { 'Access-Control-Allow-Origin': corsOrigin } : {}),
    });
    response.end(JSON.stringify({ error: 'RATE_LIMIT_EXCEEDED' }));
    return;
  }

  let body = request.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      response.writeHead(400, {
        'Content-Type': 'application/json; charset=utf-8',
        ...(corsOrigin ? { 'Access-Control-Allow-Origin': corsOrigin } : {}),
      });
      response.end(JSON.stringify({ error: 'INVALID_JSON' }));
      return;
    }
  }

  const mockRequest = {
    method: 'POST',
    url: '/api/copilot/chat',
    headers: request.headers || {},
    socket: { remoteAddress: request.socket?.remoteAddress || '' },
    resume() {},
  };
  const readBody = async () => ({ ok: true, value: body && typeof body === 'object' ? body : {} });
  const send = (status, payload, type = 'application/json; charset=utf-8', headers = {}) => {
    if (response.headersSent) return;
    response.writeHead(status, {
      'Content-Type': type,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...(corsOrigin ? { 'Access-Control-Allow-Origin': corsOrigin } : {}),
      ...headers,
    });
    response.end(type.startsWith('application/json') ? JSON.stringify(payload) : payload);
  };

  await handler(mockRequest, '/api/copilot/chat', send, readBody, response);
}
