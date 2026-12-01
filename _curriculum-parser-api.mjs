import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { inflateRawSync } from 'node:zlib';
import {
  CURRICULUM_PARSER_VERSION,
  parseCurriculumDocxXml,
  parseCurriculumPdfPages,
  parseCurriculumText,
} from './_curriculum-parser.mjs';

const require = createRequire(import.meta.url);

let cachedPdfJs = null;
async function getServerPdfJs() {
  if (cachedPdfJs) return cachedPdfJs;
  const pkgPath = require.resolve('pdfjs-dist/package.json');
  const rootDir = dirname(pkgPath);
  const lib = await import(pathToFileURL(join(rootDir, 'legacy/build/pdf.mjs')).href);
  const cMapUrl = pathToFileURL(join(rootDir, 'cmaps')).href + '/';
  const standardFontDataUrl = pathToFileURL(join(rootDir, 'standard_fonts')).href + '/';
  cachedPdfJs = { lib, cMapUrl, standardFontDataUrl };
  return cachedPdfJs;
}

export async function extractPdfPagesWithPdfJs(buffer, { maxPages = 60 } = {}) {
  const { lib, cMapUrl, standardFontDataUrl } = await getServerPdfJs();
  const view = buffer instanceof Uint8Array
    ? new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength)
    : new Uint8Array(buffer);
  const data = new Uint8Array(view);
  const doc = await lib.getDocument({
    data,
    cMapUrl,
    cMapPacked: true,
    standardFontDataUrl,
    useSystemFonts: true,
    disableFontFace: true,
    isEvalSupported: false,
    verbosity: 0,
  }).promise;
  try {
    const pages = [];
    const total = Math.min(doc.numPages, maxPages);
    for (let p = 1; p <= total; p++) {
      const page = await doc.getPage(p);
      const vp = page.getViewport({ scale: 1 });
      const tc = await page.getTextContent();
      const items = (tc.items || [])
        .filter(it => typeof it?.str === 'string' && it.str.trim())
        .map(it => ({
          str: it.str,
          x: Number(it.transform?.[4] ?? 0),
          y: Number(it.transform?.[5] ?? 0),
          w: Math.max(0, Number(it.width ?? 0)),
          h: Math.max(6, Number(it.height ?? Math.abs(it.transform?.[3] ?? 10) ?? 10)),
        }));
      pages.push({ pageNum: p, width: vp?.width || 595, height: vp?.height || 842, items });
    }
    return pages;
  } finally {
    await doc.destroy().catch(() => {});
  }
}

export function extractDocxDocumentXmlFromBuffer(buffer) {
  const buf = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer);
  if (buf.length < 22 || buf.readUInt32LE(0) !== 0x04034b50) {
    throw new Error('NOT_DOCX_ZIP');
  }
  let eocd = -1;
  const minPos = Math.max(0, buf.length - 65557);
  for (let i = buf.length - 22; i >= minPos; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('DOCX_EOCD_MISSING');
  const cdCount = buf.readUInt16LE(eocd + 10);
  let pos = buf.readUInt32LE(eocd + 16);
  for (let i = 0; i < cdCount && pos + 46 <= buf.length; i++) {
    if (buf.readUInt32LE(pos) !== 0x02014b50) break;
    const method = buf.readUInt16LE(pos + 10);
    const compSize = buf.readUInt32LE(pos + 20);
    const nameLen = buf.readUInt16LE(pos + 28);
    const extraLen = buf.readUInt16LE(pos + 30);
    const commentLen = buf.readUInt16LE(pos + 32);
    const localOff = buf.readUInt32LE(pos + 42);
    const entryName = buf.subarray(pos + 46, pos + 46 + nameLen).toString('utf8');
    if (entryName === 'word/document.xml') {
      const lNameLen = buf.readUInt16LE(localOff + 26);
      const lExtraLen = buf.readUInt16LE(localOff + 28);
      const dataStart = localOff + 30 + lNameLen + lExtraLen;
      const slice = buf.subarray(dataStart, dataStart + compSize);
      const xmlBytes = method === 0 ? slice : inflateRawSync(slice);
      return xmlBytes.toString('utf8');
    }
    pos += 46 + nameLen + extraLen + commentLen;
  }
  throw new Error('DOCX_XML_MISSING');
}

export async function parseCurriculumPayload({ fileName = '', mimeType = '', fileBase64 = '', text = '' } = {}) {
  const safeName = String(fileName || '').slice(0, 180);
  const ext = (safeName.split('.').pop() || '').toLowerCase();
  const mime = String(mimeType || '').toLowerCase();

  if (fileBase64 && typeof fileBase64 === 'string') {
    const buf = Buffer.from(fileBase64, 'base64');
    if (buf.length > 15 * 1024 * 1024) {
      return { ok: false, status: 413, error: 'CURRICULUM_FILE_TOO_LARGE' };
    }
    if (ext === 'pdf' || mime === 'application/pdf' || buf.subarray(0, 5).toString('ascii') === '%PDF-') {
      const pages = await extractPdfPagesWithPdfJs(buf, { maxPages: 60 });
      const parsed = parseCurriculumPdfPages(pages, { fileName: safeName });
      return { ok: true, engine: 'server-pdfjs-coordinate', ...parsed };
    }
    if (ext === 'docx' || mime.includes('wordprocessingml')) {
      const xml = extractDocxDocumentXmlFromBuffer(buf);
      const parsed = parseCurriculumDocxXml(xml, { fileName: safeName });
      return { ok: true, engine: 'server-docx-table', ...parsed };
    }
    if (ext === 'doc') {
      return { ok: false, status: 400, error: 'LEGACY_DOC_FORMAT' };
    }
    const decoded = buf.toString('utf8');
    const parsed = parseCurriculumText(decoded, { fileName: safeName });
    return { ok: true, engine: 'server-text-table', ...parsed };
  }

  if (typeof text === 'string' && text.trim()) {
    const parsed = parseCurriculumText(text, { fileName: safeName });
    return { ok: true, engine: 'server-text-table', ...parsed };
  }

  return {
    ok: false,
    status: 400,
    error: 'EMPTY_CURRICULUM_INPUT',
    parserVersion: CURRICULUM_PARSER_VERSION,
  };
}

export function createCurriculumParserHandler() {
  return async (request, pathname, send, readLocalJson) => {
    if (pathname !== '/api/profile/parse-curriculum') return false;
    if (request.method !== 'POST') {
      send(405, { error: 'METHOD_NOT_ALLOWED' });
      return true;
    }
    const parsedBody = await readLocalJson({ maxBytes: 22 * 1024 * 1024 });
    if (!parsedBody.ok) {
      send(parsedBody.status || 400, { error: parsedBody.error || 'INVALID_REQUEST' });
      return true;
    }
    try {
      const result = await parseCurriculumPayload(parsedBody.value || {});
      if (!result.ok) {
        send(result.status || 400, { error: result.error || 'CURRICULUM_PARSE_FAILED' });
        return true;
      }
      send(200, result);
      return true;
    } catch (err) {
      send(422, { error: 'CURRICULUM_PARSE_ERROR', detail: String(err?.message || err) });
      return true;
    }
  };
}
