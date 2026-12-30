import { createCourseCompassServer } from '../_serve.mjs';

const server = createCourseCompassServer({ identityDbPath: ':memory:' });
const handle = server.listeners('request')[0];

export default async function apiHandler(request, response) {
  try {
    const chunks = [];
    let size = 0;
    if (request.body === undefined) {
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
    const body = request.body === undefined
      ? Buffer.concat(chunks)
      : Buffer.from(typeof request.body === 'string' ? request.body : JSON.stringify(request.body));
    let consumed = false;
    const path = Array.isArray(request.query?.path)
      ? request.query.path.join('/')
      : String(request.query?.path || '');
    const url = String(request.url || '').startsWith('/api/')
      ? String(request.url || '')
      : `/api/${path}${String(request.url || '').includes('?') ? `?${String(request.url).split('?').slice(1).join('?')}` : ''}`;
    const mockRequest = {
      method: request.method,
      url,
      headers: request.headers || {},
      socket: { remoteAddress: String(request.headers?.['x-forwarded-for'] || '').split(',')[0].trim() },
      async *iterator() {
        if (consumed) return;
        consumed = true;
        if (body.length) yield body;
      },
      resume() {
        consumed = true;
      },
      destroy() {
        consumed = true;
      },
    };
    await handle(mockRequest, response);
  } catch (error) {
    if (!response.headersSent) {
      response.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      response.end(JSON.stringify({ error: 'API_HANDLER_FAILED', message: error?.message || 'UNKNOWN' }));
    } else if (!response.writableEnded) {
      response.end();
    }
  }
}
