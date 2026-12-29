import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { brotliCompressSync, constants, gzipSync } from 'node:zlib';

const root = normalize(fileURLToPath(new URL('./site/', import.meta.url)));
const indexFile = join(root, 'index.html');
const publicSiteBase = 'https://cdn.jsdelivr.net/gh/kuchaishi/course-compass@3f90785/site/';
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gz': 'application/gzip',
};
const publicApi = new Map([
  ['/api/search/web', ['GET', 'POST']],
  ['/api/copilot/chat', ['POST']],
  ['/api/employment/llm/chat', ['POST']],
  ['/api/employment/llm/match-copilot', ['POST']],
  ['/api/employment/llm/evidence-analyze', ['POST']],
  ['/api/employment/llm/growth-plan', ['POST']],
  ['/api/employment/llm/parse-jd', ['POST']],
  ['/api/employment/llm/compare-jobs', ['POST']],
  ['/api/employment/llm/status', ['GET', 'HEAD']],
  ['/api/employment/warehouse/search', ['GET', 'HEAD']],
  ['/api/employment/live/sources', ['GET', 'HEAD']],
  ['/api/employment/live/web-jobs', ['POST']],
  ['/api/abroad/programs', ['GET', 'HEAD']],
  ['/api/abroad/cases', ['GET', 'HEAD']],
  ['/api/abroad/alternatives', ['GET', 'HEAD']],
  ['/api/abroad/evaluate', ['POST']],
  ['/api/abroad/live-lookup', ['POST']],
  ['/api/abroad/llm/sop-outline', ['POST']],
  ['/api/abroad/llm/compare', ['POST']],
  ['/api/intel/experiences', ['GET', 'HEAD']],
  ['/api/intel/feed', ['POST']],
]);
const buckets = new Map();
const fileCache = new Map();

const compressible = new Set(['.html', '.css', '.js', '.json', '.svg']);
const renderPublicHtml = (body) => {
  const anchorBridge = `<script>
document.addEventListener("click", function (event) {
  var anchor = event.target && event.target.closest ? event.target.closest('a[href^="#"]') : null;
  if (!anchor || anchor.dataset.page) return;
  var id = anchor.getAttribute("href").slice(1);
  event.preventDefault();
  if (!id) { window.scrollTo({ top: 0, behavior: "smooth" }); return; }
  var target = document.getElementById(id);
  if (!target) return;
  target.scrollIntoView({ behavior: "smooth", block: "start" });
  history.replaceState(null, "", location.origin + location.pathname + location.search + "#" + id);
}, true);
</script>`;
  return Buffer.from(
    body.toString('utf8')
      .replace('<head>', `<head>\n  <base href="${publicSiteBase}">`)
      .replace('window.CC_API_BASE = "";', 'window.CC_API_BASE = location.origin;')
      .replace('</head>', `${anchorBridge}\n</head>`)
  );
};
const readStaticFile = async (file, mtimeMs) => {
  const cached = fileCache.get(file);
  if (cached?.mtimeMs === mtimeMs) return cached;
  const raw = await readFile(file);
  const body = file === indexFile ? renderPublicHtml(raw) : raw;
  const text = compressible.has(extname(file)) && body.length > 1024;
  const entry = {
    mtimeMs,
    body,
    br: text ? brotliCompressSync(body, { params: { [constants.BROTLI_PARAM_QUALITY]: 5 } }) : null,
    gzip: text ? gzipSync(body, { level: 6 }) : null,
  };
  fileCache.set(file, entry);
  return entry;
};

const clientIp = (request) => String(request.headers['x-forwarded-for'] || request.socket.remoteAddress || 'unknown').split(',')[0].trim();
const rateAllowed = (request, pathname) => {
  const ip = clientIp(request);
  const limit = /\/llm\/|\/copilot\/chat/.test(pathname) ? 12 : 60;
  const now = Date.now();
  const key = `${ip}:${limit}`;
  const bucket = buckets.get(key) || { count: 0, resetAt: now + 60_000 };
  if (now > bucket.resetAt) {
    bucket.count = 0;
    bucket.resetAt = now + 60_000;
  }
  bucket.count += 1;
  buckets.set(key, bucket);
  return bucket.count <= limit;
};

const proxy = async (request, response, requestUrl, pathname) => {
  const chunks = [];
  let size = 0;
  if (!['GET', 'HEAD'].includes(request.method)) {
    for await (const chunk of request) {
      size += chunk.length;
      if (size > 25 * 1024 * 1024) {
        response.writeHead(413, { 'Content-Type': 'application/json; charset=utf-8' });
        response.end('{"error":"INPUT_TOO_LARGE"}');
        return;
      }
      chunks.push(chunk);
    }
  }
  const headers = { ...request.headers, host: '127.0.0.1:8090' };
  if (headers.origin) headers.origin = 'http://127.0.0.1:8090';
  delete headers.authorization;
  delete headers.cookie;
  delete headers['content-length'];
  delete headers['x-forwarded-host'];
  const upstream = await fetch(`http://127.0.0.1:8090${pathname}${requestUrl.search}`, {
    method: request.method,
    headers,
    body: ['GET', 'HEAD'].includes(request.method) ? undefined : Buffer.concat(chunks),
    signal: AbortSignal.timeout(120000),
  });
  response.writeHead(upstream.status, {
    'Content-Type': upstream.headers.get('content-type') || 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  if (request.method === 'HEAD' || !upstream.body) response.end();
  else await pipeline(Readable.fromWeb(upstream.body), response);
};

createServer(async (request, response) => {
  const requestUrl = new URL(request.url || '/', 'http://127.0.0.1');
  const pathname = decodeURIComponent(requestUrl.pathname);
  if (pathname.startsWith('/api/') || pathname.startsWith('/employment/')) {
    const methods = publicApi.get(pathname);
    if (!methods || !methods.includes(request.method)) {
      response.writeHead(403, { 'Content-Type': 'application/json; charset=utf-8' });
      response.end('{"error":"PUBLIC_PREVIEW_FORBIDDEN"}');
      return;
    }
    if (!rateAllowed(request, pathname)) {
      response.writeHead(429, { 'Content-Type': 'application/json; charset=utf-8' });
      response.end('{"error":"RATE_LIMIT_EXCEEDED"}');
      return;
    }
    try {
      await proxy(request, response, requestUrl, pathname);
    } catch {
      response.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
      response.end('{"error":"LOCAL_BACKEND_UNAVAILABLE"}');
    }
    return;
  }
  const relative = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const file = normalize(join(root, relative));
  if (!file.startsWith(root)) {
    response.writeHead(403).end();
    return;
  }
  try {
    const info = await stat(file);
    const entry = await readStaticFile(file, info.mtimeMs);
    const encoding = /\bbr\b/i.test(request.headers['accept-encoding'] || '')
      ? 'br'
      : /\bgzip\b/i.test(request.headers['accept-encoding'] || '') ? 'gzip' : '';
    const body = encoding === 'br' ? entry.br : encoding === 'gzip' ? entry.gzip : entry.body;
    response.writeHead(200, {
      'Content-Type': types[extname(file)] || 'application/octet-stream',
      'Content-Length': String(body?.length || 0),
      'Cache-Control': relative === 'index.html' ? 'no-store' : 'public, max-age=300',
      ...(encoding && body !== entry.body ? { 'Content-Encoding': encoding, Vary: 'Accept-Encoding' } : {}),
    });
    response.end(request.method === 'HEAD' ? undefined : body);
  } catch {
    response.writeHead(404).end('Not found');
  }
}).listen(8092, '127.0.0.1', () => console.log('Public preview proxy at http://127.0.0.1:8092/'));
