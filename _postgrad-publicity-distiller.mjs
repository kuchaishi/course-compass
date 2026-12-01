import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  assertLogicalAdmissionStats,
  assertPostgradShape,
  assertZeroPii,
  detectPostgradPii,
} from './_postgrad-contract.mjs';

const require = createRequire(import.meta.url);

/**
 * Cross-university non-standard publicity header synonym dictionary (SDD §2.2)
 */
export const HEADER_SYNONYM_MAP = {
  majorCombined: [
    '专业代码及名称', '拟录取专业代码及名称', '报考专业代码及名称',
    '报考专业', '拟录取专业', '学科专业', '招生专业', '录取专业', '专业及方向',
  ],
  majorCode: [
    '专业代码', '报考专业代码', '拟录取专业代码', '学科代码', '代码',
  ],
  majorName: [
    '专业名称', '报考专业名称', '拟录取专业名称', '学科名称', '专业',
  ],
  initScore: [
    '初试总成绩', '初试总分', '初试成绩', '统考总分', '初试分数', '笔试初试总分', '初试折算前总分',
  ],
  retestScore: [
    '复试成绩', '复试总成绩', '复试总分', '复试综合成绩', '面试及复试成绩',
  ],
  totalScore: [
    '总评成绩', '综合成绩', '录取总成绩', '总成绩', '加权总成绩', '最终总成绩',
  ],
  planTag: [
    '学习方式', '专项计划', '备注', '录取类别', '考生来源', '考试方式', '报考类别', '计划性质', '单列计划',
  ],
  admissionStatus: [
    '拟录取结果', '录取结果', '录取状态', '是否拟录取', '复试结论', '审核结论', '状态',
  ],
  sensitiveDrop: [
    '考生姓名', '姓名', '准考证号', '考生编号', '身份证号', '证件号码', '报名号', '联系电话', '手机号',
  ],
};

/**
 * CRITICAL anti-distortion filter: separates non-full-time and special-plan rows
 * so low special-plan scores (e.g. 255-265) NEVER pollute regular full-time unified score quantiles!
 */
export const SPECIAL_PLAN_FILTER = /(?:非全日制|定向就业\s*[（(]?非全|退役大学生士兵|大学生士兵|士兵计划|退役士兵|少数民族高层次骨干|少数民族骨干|少骨计划?|少干计划?|骨干计划|单独考试|强基计划转段|强基转段|援藏计划|对口支援)/i;

const PART_TIME_RE = /(?:非全日制|定向就业\s*[（(]?非全)/i;
const SPECIAL_QUOTA_RE = /(?:退役大学生士兵|大学生士兵|士兵计划|退役士兵|少数民族高层次骨干|少数民族骨干|少骨计划?|少干计划?|骨干计划|单独考试|强基计划转段|强基转段|援藏计划|对口支援)/i;
const TUIMIAN_ROW_RE = /(?:推免|推荐免试|直博生?|免试生|本科直博)/i;
const TRANSFER_ROW_RE = /(?:^|[^非])调剂(?:生|录取|拟录取|考生|复试)?/i;
const REJECTED_STATUS_RE = /(?:未拟?录取|不予拟?录取|淘汰|不合格|放弃|缺考|候补待定|待递补|未通过)/i;
const ADMITTED_STATUS_RE = /(?:拟录取|已录取|待录取|合格拟录)/i;

export const ZERO_PII_VLM_PROMPT = [
  '你是一个严格遵守零个人隐私（Zero-PII）红线的高校研究生公示统计提取器。',
  '请识别图片中的高校研究生复试/拟录取公示表格，严禁输出任何考生的姓名、15位考生编号/准考证号、身份证号或联系方式！',
  '仅提取每行的非个人敏感统计要素，输出 JSON 数组：',
  '[{"majorCode":"6位代码","majorName":"专业名","initScore":368,"retestScore":86.5,"totalScore":78.2,"planTag":"全日制/非全日制/退役大学生士兵计划/少数民族高层次骨干计划等","status":"拟录取/未录取"}]',
].join('\n');

let cachedPdfJs = null;
async function getServerPdfJs() {
  if (cachedPdfJs) return cachedPdfJs;
  const pkgPath = require.resolve('pdfjs-dist/package.json');
  const rootDir = dirname(pkgPath);
  const modHref = pathToFileURL(join(rootDir, 'legacy', 'build', 'pdf.mjs')).href;
  const cMapUrl = pathToFileURL(join(rootDir, 'cmaps')).href + '/';
  const standardFontDataUrl = pathToFileURL(join(rootDir, 'standard_fonts')).href + '/';
  const lib = await import(modHref);
  cachedPdfJs = { lib, rootDir, cMapUrl, standardFontDataUrl };
  return cachedPdfJs;
}

function decodeHtmlEntities(str) {
  return String(str || '')
    .replace(/&nbsp;|&#160;|&#12288;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeHeaderCell(raw) {
  return String(raw || '')
    .normalize('NFKC')
    .replace(/\s+/g, '')
    .replace(/[（(][^）)]*[）)]/g, '')
    .replace(/[:：*#]/g, '')
    .toLowerCase();
}

function matchSynonymCategory(rawCell, category) {
  const norm = normalizeHeaderCell(rawCell);
  if (!norm) return false;
  const list = HEADER_SYNONYM_MAP[category] || [];
  return list.some(syn => {
    const synNorm = normalizeHeaderCell(syn);
    return norm === synNorm || norm.includes(synNorm);
  });
}

export function mapHeaderColumns(headerRow) {
  const mapping = {
    majorCombinedIdx: -1,
    majorCodeIdx: -1,
    majorNameIdx: -1,
    initScoreIdx: -1,
    retestScoreIdx: -1,
    totalScoreIdx: -1,
    planTagIndices: [],
    statusIdx: -1,
    sensitiveDropIndices: [],
  };

  headerRow.forEach((cell, idx) => {
    if (matchSynonymCategory(cell, 'sensitiveDrop')) {
      mapping.sensitiveDropIndices.push(idx);
      return;
    }
    if (mapping.majorCombinedIdx < 0 && matchSynonymCategory(cell, 'majorCombined')) {
      mapping.majorCombinedIdx = idx;
    } else if (mapping.majorCodeIdx < 0 && matchSynonymCategory(cell, 'majorCode') && !/名称/.test(cell)) {
      mapping.majorCodeIdx = idx;
    } else if (mapping.majorNameIdx < 0 && matchSynonymCategory(cell, 'majorName') && !/代码/.test(cell)) {
      mapping.majorNameIdx = idx;
    }

    if (mapping.initScoreIdx < 0 && matchSynonymCategory(cell, 'initScore')) {
      mapping.initScoreIdx = idx;
    } else if (mapping.retestScoreIdx < 0 && matchSynonymCategory(cell, 'retestScore')) {
      mapping.retestScoreIdx = idx;
    } else if (mapping.totalScoreIdx < 0 && matchSynonymCategory(cell, 'totalScore')) {
      mapping.totalScoreIdx = idx;
    }

    if (matchSynonymCategory(cell, 'planTag')) {
      mapping.planTagIndices.push(idx);
    }
    if (mapping.statusIdx < 0 && matchSynonymCategory(cell, 'admissionStatus')) {
      mapping.statusIdx = idx;
    }
  });

  return mapping;
}

function isLikelyHeaderRow(cells) {
  if (!Array.isArray(cells) || cells.length < 2) return false;
  const map = mapHeaderColumns(cells);
  const hasMajor = map.majorCombinedIdx >= 0 || map.majorCodeIdx >= 0 || map.majorNameIdx >= 0;
  const hasScoreOrPlan = map.initScoreIdx >= 0 || map.totalScoreIdx >= 0 || map.planTagIndices.length > 0 || map.statusIdx >= 0;
  return hasMajor && hasScoreOrPlan;
}

export function parseHtmlTablesToGrid(html) {
  const tables = String(html || '').match(/<table\b[\s\S]*?<\/table>/gi) || [];
  const allRows = [];
  for (const tableHtml of tables) {
    const trMatches = tableHtml.match(/<tr\b[\s\S]*?<\/tr>/gi) || [];
    const spanCarry = new Map(); // colIdx -> { remaining, text }
    for (const trHtml of trMatches) {
      const cellMatches = [...trHtml.matchAll(/<(td|th)\b([^>]*)>([\s\S]*?)<\/\1>/gi)];
      if (!cellMatches.length && spanCarry.size === 0) continue;
      const row = [];
      let colIdx = 0;
      const flushCarry = () => {
        while (spanCarry.has(colIdx)) {
          const carry = spanCarry.get(colIdx);
          row[colIdx] = carry.text;
          carry.remaining -= 1;
          if (carry.remaining <= 0) spanCarry.delete(colIdx);
          colIdx++;
        }
      };
      flushCarry();
      for (const match of cellMatches) {
        flushCarry();
        const attrs = match[2] || '';
        const inner = decodeHtmlEntities(match[3].replace(/<[^>]+>/g, ' '));
        const colspanMatch = attrs.match(/\bcolspan\s*=\s*["']?(\d+)/i);
        const rowspanMatch = attrs.match(/\browspan\s*=\s*["']?(\d+)/i);
        const colspan = Math.min(12, Math.max(1, Number(colspanMatch?.[1] || 1)));
        const rowspan = Math.min(50, Math.max(1, Number(rowspanMatch?.[1] || 1)));
        for (let c = 0; c < colspan; c++) {
          row[colIdx] = inner;
          if (rowspan > 1) {
            spanCarry.set(colIdx, { remaining: rowspan - 1, text: inner });
          }
          colIdx++;
        }
      }
      flushCarry();
      if (row.some(Boolean)) allRows.push(row);
    }
  }
  return allRows;
}

function splitCsvLine(line, delimiter) {
  const out = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

export function parseDelimitedOrMarkdownToGrid(text) {
  const lines = String(text || '')
    .split(/\r?\n/)
    .map(l => l.trim())
    .filter(Boolean);
  if (!lines.length) return [];

  // Markdown pipe table check
  const pipeLines = lines.filter(l => l.includes('|') && l.split('|').length >= 3);
  if (pipeLines.length >= 2) {
    const rows = [];
    for (const line of pipeLines) {
      const stripped = line.replace(/^\||\|$/g, '');
      const cells = stripped.split('|').map(c => c.trim());
      // Skip markdown alignment separator row like | :--- | :---: | ---: |
      if (cells.every(c => /^:?-{2,}:?$/.test(c) || c === '')) continue;
      rows.push(cells);
    }
    return rows;
  }

  // TSV vs CSV auto-detection
  const tabCount = (lines[0].match(/\t/g) || []).length;
  const commaCount = (lines[0].match(/,/g) || []).length;
  const delimiter = tabCount > commaCount ? '\t' : ',';
  return lines.map(l => splitCsvLine(l, delimiter)).filter(r => r.length >= 2);
}

const PAGE_ARTIFACT_RE = /^(?:第\s*\d+\s*页(?:\s*[\/共]\s*\d+\s*页?)?|page\s*\d+(?:\s*of\s*\d+)?|-\s*\d+\s*-|\d+\s*\/\s*\d+)$/i;

/**
 * Tier 2: Reconstructs multi-page borderless vector PDF coordinate streams into a structured 2D grid.
 * Groups items by Y-row tolerance, locates header anchors on X-axis, and aligns cells across pages.
 */
export function reconstructCoordinateGridTable(pagesItems, { yTolerance = 4.2 } = {}) {
  const rawRows = [];
  for (const pageItems of pagesItems || []) {
    const items = (pageItems || [])
      .filter(it => typeof it?.str === 'string' && it.str.replace(/\s+/g, '').length > 0)
      .map(it => ({
        str: it.str.trim(),
        x: Number(it.transform?.[4] ?? it.x ?? 0),
        y: Number(it.transform?.[5] ?? it.y ?? 0),
        w: Math.max(4, Number(it.width ?? it.w ?? it.str.length * 6)),
      }))
      .filter(it => !PAGE_ARTIFACT_RE.test(it.str));

    if (!items.length) continue;
    // Sort top-to-bottom (higher Y first in PDF coordinates), then left-to-right
    items.sort((a, b) => {
      if (Math.abs(b.y - a.y) > yTolerance) return b.y - a.y;
      return a.x - b.x;
    });

    let currentGroup = [];
    let currentY = null;
    for (const item of items) {
      if (currentY !== null && Math.abs(item.y - currentY) > yTolerance) {
        rawRows.push(currentGroup.sort((a, b) => a.x - b.x));
        currentGroup = [item];
        currentY = item.y;
      } else {
        currentGroup.push(item);
        currentY = currentY === null ? item.y : currentY * 0.75 + item.y * 0.25;
      }
    }
    if (currentGroup.length) {
      rawRows.push(currentGroup.sort((a, b) => a.x - b.x));
    }
  }

  if (!rawRows.length) return [];

  // Merge adjacent fragments within the same cell (tiny horizontal gap, never across overlapping DW columns or candidate IDs)
  const mergedItemRows = rawRows.map(row => {
    const merged = [];
    for (const it of row) {
      const prev = merged.at(-1);
      const gap = prev ? it.x - (prev.x + prev.w) : 999;
      const prevIsLongId = prev && /^\d{10,}$/.test(prev.str.trim());
      if (prev && !prevIsLongId && gap >= -1.5 && gap < 4.5 && (it.x - prev.x) < 60) {
        prev.str += it.str;
        prev.w = Math.max(prev.w, it.x + it.w - prev.x);
      } else {
        merged.push({ ...it });
      }
    }
    return merged;
  });

  const headerIdx = mergedItemRows.findIndex(r => isLikelyHeaderRow(r.map(c => c.str)));
  if (headerIdx < 0) {
    return mergedItemRows.map(r => r.map(c => c.str));
  }

  const headerItems = mergedItemRows[headerIdx];
  const anchors = headerItems.map(it => ({
    center: it.x + it.w * 0.5,
    left: it.x,
    right: it.x + it.w,
  }));

  const grid = [headerItems.map(it => it.str)];
  for (let r = headerIdx + 1; r < mergedItemRows.length; r++) {
    const rowItems = mergedItemRows[r];
    const texts = rowItems.map(it => it.str);
    // Skip repeated table headers on page 2..N
    if (isLikelyHeaderRow(texts)) continue;
    // Skip footer notes/stamps with only 1 wide item and no digits
    if (rowItems.length === 1 && !/\d{3}/.test(rowItems[0].str)) continue;

    const aligned = new Array(anchors.length).fill('');
    for (const it of rowItems) {
      const cx = it.x + it.w * 0.5;
      let bestCol = 0;
      let bestDist = Infinity;
      for (let c = 0; c < anchors.length; c++) {
        const leftDist = Math.abs(it.x - anchors[c].left);
        const centerDist = Math.abs(cx - anchors[c].center);
        const dist = leftDist < 18 ? leftDist * 0.5 : Math.min(leftDist, centerDist);
        if (dist < bestDist) {
          bestDist = dist;
          bestCol = c;
        }
      }
      aligned[bestCol] = aligned[bestCol] ? `${aligned[bestCol]} ${it.str}`.trim() : it.str;
    }
    if (aligned.some(Boolean)) grid.push(aligned);
  }
  return grid;
}

function assessGridTextQuality(grid) {
  const sample = grid.flat().join('');
  const trimmed = sample.replace(/\s+/g, '');
  if (trimmed.length < 12) return { ok: false, reason: 'EMPTY_OR_SCANNED_PDF' };
  let garble = 0;
  for (const ch of trimmed) {
    const cp = ch.codePointAt(0);
    if (cp === 0xfffd || (cp >= 0xe000 && cp <= 0xf8ff) || (cp >= 0x00 && cp <= 0x08)) {
      garble++;
    }
  }
  if (garble / trimmed.length > 0.05) {
    return { ok: false, reason: 'GARBLED_FONT_ENCODING' };
  }
  return { ok: true, reason: 'OK' };
}

export async function extractPdfPublicityGrid(pdfBuffer, { maxPages = 25, yTolerance = 4.2 } = {}) {
  const { lib, cMapUrl, standardFontDataUrl } = await getServerPdfJs();
  const bytes = Buffer.isBuffer(pdfBuffer) ? pdfBuffer : Buffer.from(pdfBuffer);
  const data = new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const loadingTask = lib.getDocument({
    data: new Uint8Array(data),
    cMapUrl,
    cMapPacked: true,
    standardFontDataUrl,
    useSystemFonts: true,
    isEvalSupported: false,
    disableFontFace: true,
    verbosity: 0,
  });
  const pdf = await loadingTask.promise;
  try {
    const pagesItems = [];
    const limit = Math.min(pdf.numPages, maxPages);
    for (let p = 1; p <= limit; p++) {
      const page = await pdf.getPage(p);
      const tc = await page.getTextContent();
      pagesItems.push(tc.items || []);
    }
    const grid = reconstructCoordinateGridTable(pagesItems, { yTolerance });
    const quality = assessGridTextQuality(grid);
    return { grid, quality, numPages: pdf.numPages };
  } finally {
    await pdf.destroy().catch(() => {});
  }
}

const THREE_HUNDRED_SCALE_CODES = /^(?:1251|1252|1253|1254|1255|1256|1257|0257)/;

function parseMajorCell(codeCell, nameCell, combinedCell, defaultMajorCode, defaultMajorName) {
  let code = String(codeCell || '').trim();
  let name = String(nameCell || '').trim();
  const combined = String(combinedCell || name || '').trim();

  if ((!code || !name) && combined) {
    const m = combined.match(/[（(【\[]?\b([0-9]{4,6}[A-Z0-9]{0,2})\b[）)】\]]?\s*[-—·\s]*([\u4e00-\u9fa5A-Za-z（()）]+)/);
    if (m) {
      if (!code) code = m[1];
      if (!name || name === combined) name = m[2].trim();
    } else if (/^[0-9]{4,6}[A-Z0-9]{0,2}$/.test(combined)) {
      if (!code) code = combined;
    } else if (!name) {
      name = combined;
    }
  }
  const codeMatch = code.match(/\b([0-9]{4,6}[A-Z0-9]{0,2})\b/);
  code = codeMatch ? codeMatch[1] : (defaultMajorCode || '000000');
  name = name.replace(/^[（(【\[]?[0-9]{4,6}[A-Z0-9]{0,2}[）)】\]]?\s*[-—·]?\s*/, '').trim() || defaultMajorName || '未命名专业';
  return { majorCode: code, majorName: name };
}

function parseValidInitScore(raw, majorCode) {
  if (raw === null || raw === undefined || raw === '') return null;
  const cleaned = String(raw).replace(/[^\d.]/g, '');
  if (!cleaned) return null;
  const val = Number(cleaned);
  if (!Number.isFinite(val)) return null;
  const maxAllowed = THREE_HUNDRED_SCALE_CODES.test(majorCode) ? 300 : 500;
  const minAllowed = THREE_HUNDRED_SCALE_CODES.test(majorCode) ? 100 : 150;
  if (val < minAllowed || val > maxAllowed) return null;
  return val;
}

function computePercentile(sortedAsc, p) {
  if (!sortedAsc.length) return null;
  if (sortedAsc.length === 1) return Math.round(sortedAsc[0]);
  const pos = (sortedAsc.length - 1) * p;
  const base = Math.floor(pos);
  const rest = pos - base;
  const next = sortedAsc[Math.min(sortedAsc.length - 1, base + 1)];
  return Math.round(sortedAsc[base] + rest * (next - sortedAsc[base]));
}

function wipeTemporaryRows(rows) {
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    if (row && typeof row === 'object') {
      if (Array.isArray(row)) {
        row.fill(null);
        row.length = 0;
      } else {
        for (const k of Object.keys(row)) row[k] = null;
      }
    }
  }
  rows.fill(null);
  rows.length = 0;
}

function aggregateAnonymizedRows(anonRows, {
  catalogTotalQuota = null,
  actualTuimianAdmitted = null,
  retestCandidateCount = null,
  quotaByMajorCode = {},
} = {}) {
  const buckets = new Map();

  for (const row of anonRows) {
    if (!row) continue;
    const { majorCode, majorName, initScore, planTag, status } = row;
    const key = majorCode;
    if (!buckets.has(key)) {
      buckets.set(key, {
        majorCode,
        majorName,
        regularAdmittedScores: [],
        regularRetestCount: 0,
        regularAdmittedCount: 0,
        specialPlanCount: 0,
        partTimeCount: 0,
        tuimianRowCount: 0,
        transferAdmittedCount: 0,
      });
    }
    const b = buckets.get(key);
    if (b.majorName === '未命名专业' && majorName && majorName !== '未命名专业') {
      b.majorName = majorName;
    }

    const tagStr = String(planTag || '');
    const statusStr = String(status || '');
    const isRejected = statusStr ? REJECTED_STATUS_RE.test(statusStr) && !ADMITTED_STATUS_RE.test(statusStr) : false;

    if (TUIMIAN_ROW_RE.test(tagStr)) {
      if (!isRejected) b.tuimianRowCount += 1;
      continue;
    }
    if (PART_TIME_RE.test(tagStr)) {
      if (!isRejected) b.partTimeCount += 1;
      continue;
    }
    if (SPECIAL_QUOTA_RE.test(tagStr)) {
      if (!isRejected) b.specialPlanCount += 1;
      continue;
    }
    if (TRANSFER_ROW_RE.test(tagStr)) {
      if (!isRejected) b.transferAdmittedCount += 1;
      continue;
    }

    // Regular full-time first-choice unified exam candidate
    b.regularRetestCount += 1;
    if (!isRejected) {
      b.regularAdmittedCount += 1;
      if (typeof initScore === 'number') {
        b.regularAdmittedScores.push(initScore);
      }
    }
  }

  const majors = [];
  for (const b of [...buckets.values()].sort((x, y) => x.majorCode.localeCompare(y.majorCode))) {
    const scores = b.regularAdmittedScores.slice().sort((x, y) => x - y);
    b.regularAdmittedScores.fill(0);
    b.regularAdmittedScores.length = 0;

    const perMajorCfg = quotaByMajorCode[b.majorCode] || {};
    const resolvedTotalQuota = perMajorCfg.catalogTotalQuota ?? catalogTotalQuota ?? (b.regularAdmittedCount + b.tuimianRowCount);
    const resolvedTuimian = perMajorCfg.actualTuimianAdmitted ?? actualTuimianAdmitted ?? b.tuimianRowCount;
    const netUnifiedQuota = Math.max(0, resolvedTotalQuota - (resolvedTuimian ?? 0));

    const effectiveRetestCnt = perMajorCfg.retestCandidateCount ?? retestCandidateCount ?? b.regularRetestCount;
    const firstChoiceAdmittedCnt = b.regularAdmittedCount;
    const retestRatio = (effectiveRetestCnt > 0 && firstChoiceAdmittedCnt > 0)
      ? Number(Math.min(10, Math.max(1, effectiveRetestCnt / firstChoiceAdmittedCnt)).toFixed(2))
      : null;

    const admittedScoreMin = scores.length ? Math.round(scores[0]) : null;
    const admittedScoreMedian = scores.length ? computePercentile(scores, 0.50) : null;
    const admittedScoreP75 = scores.length ? computePercentile(scores, 0.75) : null;
    const admittedScoreMax = scores.length ? Math.round(scores[scores.length - 1]) : null;

    const statRec = {
      majorCode: b.majorCode,
      majorName: b.majorName,
      catalogTotalQuota: resolvedTotalQuota,
      actualTuimianAdmitted: resolvedTuimian,
      netUnifiedQuota,
      admittedScoreMin,
      admittedScoreMedian,
      admittedScoreP75,
      admittedScoreMax,
      retestCandidateCount: effectiveRetestCnt,
      firstChoiceAdmittedCnt,
      retestRatio,
      specialPlanCount: b.specialPlanCount,
      partTimeCount: b.partTimeCount,
      transferAdmittedCount: b.transferAdmittedCount,
      tuimianCountInTable: b.tuimianRowCount,
    };

    assertLogicalAdmissionStats({ id: `distill_${b.majorCode}`, ...statRec });
    majors.push(statRec);
  }

  return majors;
}

function gridToAnonymizedRows(grid, { defaultMajorCode = '000000', defaultMajorName = '未命名专业' } = {}) {
  const headerIdx = grid.findIndex(isLikelyHeaderRow);
  if (headerIdx < 0) return [];
  const colMap = mapHeaderColumns(grid[headerIdx]);
  const anonRows = [];

  for (let r = headerIdx + 1; r < grid.length; r++) {
    const row = grid[r];
    if (!Array.isArray(row) || isLikelyHeaderRow(row)) continue;

    // Extract ONLY non-PII statistical columns; sensitive columns (name, 15-digit candidate ID) are never copied!
    const codeCell = colMap.majorCodeIdx >= 0 ? row[colMap.majorCodeIdx] : '';
    const nameCell = colMap.majorNameIdx >= 0 ? row[colMap.majorNameIdx] : '';
    const combinedCell = colMap.majorCombinedIdx >= 0 ? row[colMap.majorCombinedIdx] : '';
    const { majorCode, majorName } = parseMajorCell(codeCell, nameCell, combinedCell, defaultMajorCode, defaultMajorName);

    const rawScore = colMap.initScoreIdx >= 0 ? row[colMap.initScoreIdx] : null;
    const initScore = parseValidInitScore(rawScore, majorCode);

    const planParts = colMap.planTagIndices
      .map(idx => String(row[idx] || '').trim())
      .filter(Boolean)
      .filter(val => !detectPostgradPii(val));
    const planTag = planParts.join(' | ');
    const status = colMap.statusIdx >= 0 ? String(row[colMap.statusIdx] || '').trim() : '';

    // Skip pure decorative/summary rows that lack both valid score and tuimian/plan indicator
    if (initScore === null && !TUIMIAN_ROW_RE.test(planTag) && !SPECIAL_PLAN_FILTER.test(planTag)) {
      continue;
    }

    anonRows.push({
      majorCode,
      majorName,
      initScore,
      planTag,
      status: detectPostgradPii(status) ? '' : status,
    });
  }
  return anonRows;
}

/**
 * Main entry point for 3-Tier Multi-Modal Zero-PII Publicity Table Distillation.
 * Supports:
 * - Tier 1: HTML `<table>`, CSV, TSV, or Markdown pipe-table (`format: 'html' | 'csv' | 'tsv' | 'markdown' | 'auto'`)
 * - Tier 2: Vector PDF coordinate grid reconstruction (`pdfBuffer` or pre-extracted `pdfPagesItems`)
 * - Tier 3: Scanned PDF fallback via optional `vlmExtractFn` returning strictly aggregated/anonymized rows
 */
export async function distillPublicityTable(input, options = {}) {
  const {
    format = 'auto',
    defaultMajorCode = '000000',
    defaultMajorName = '未命名专业',
    targetMajorCode = null,
    catalogTotalQuota = null,
    actualTuimianAdmitted = null,
    retestCandidateCount = null,
    quotaByMajorCode = {},
    vlmExtractFn = null,
    yTolerance = 4.2,
  } = options;

  let tierUsed = 'tier1_structured';
  let grid = [];
  let anonRows = [];

  try {
    if (input && typeof input === 'object' && Array.isArray(input.pdfPagesItems)) {
      tierUsed = 'tier2_vector_pdf';
      grid = reconstructCoordinateGridTable(input.pdfPagesItems, { yTolerance });
      const quality = assessGridTextQuality(grid);
      if (!quality.ok && typeof vlmExtractFn === 'function') {
        tierUsed = 'tier3_vlm_scanned';
        const vlmRows = await vlmExtractFn({ prompt: ZERO_PII_VLM_PROMPT, reason: quality.reason });
        anonRows = sanitizeVlmRows(vlmRows, { defaultMajorCode, defaultMajorName });
      } else {
        anonRows = gridToAnonymizedRows(grid, { defaultMajorCode, defaultMajorName });
      }
    } else if (Buffer.isBuffer(input) || input instanceof Uint8Array || format === 'pdf') {
      const buf = Buffer.isBuffer(input) ? input : Buffer.from(input);
      const isPdfMagic = buf.subarray(0, 5).toString('ascii') === '%PDF-';
      if (isPdfMagic || format === 'pdf') {
        tierUsed = 'tier2_vector_pdf';
        let pdfOut = { grid: [], quality: { ok: false, reason: 'PDF_PARSE_FAILED' } };
        try {
          pdfOut = await extractPdfPublicityGrid(buf, { yTolerance });
        } catch {
          pdfOut = { grid: [], quality: { ok: false, reason: 'SCANNED_OR_UNREADABLE_PDF' } };
        }
        grid = pdfOut.grid;
        if ((!pdfOut.quality.ok || grid.length < 2) && typeof vlmExtractFn === 'function') {
          tierUsed = 'tier3_vlm_scanned';
          const vlmRows = await vlmExtractFn({
            buffer: buf,
            mimeType: 'application/pdf',
            prompt: ZERO_PII_VLM_PROMPT,
            reason: pdfOut.quality.reason,
          });
          anonRows = sanitizeVlmRows(vlmRows, { defaultMajorCode, defaultMajorName });
        } else {
          anonRows = gridToAnonymizedRows(grid, { defaultMajorCode, defaultMajorName });
        }
      } else {
        const text = buf.toString('utf8');
        grid = /<table\b/i.test(text) ? parseHtmlTablesToGrid(text) : parseDelimitedOrMarkdownToGrid(text);
        anonRows = gridToAnonymizedRows(grid, { defaultMajorCode, defaultMajorName });
      }
    } else {
      const text = String(input ?? '');
      if (format === 'html' || (format === 'auto' && /<table\b/i.test(text))) {
        tierUsed = 'tier1_html_table';
        grid = parseHtmlTablesToGrid(text);
      } else {
        tierUsed = 'tier1_delimited_table';
        grid = parseDelimitedOrMarkdownToGrid(text);
      }
      anonRows = gridToAnonymizedRows(grid, { defaultMajorCode, defaultMajorName });
    }

    const majors = aggregateAnonymizedRows(anonRows, {
      catalogTotalQuota,
      actualTuimianAdmitted,
      retestCandidateCount,
      quotaByMajorCode,
    });

    const primary = (targetMajorCode ? majors.find(m => m.majorCode === targetMajorCode) : null) || majors[0] || {
      majorCode: defaultMajorCode,
      majorName: defaultMajorName,
      catalogTotalQuota: catalogTotalQuota ?? 0,
      actualTuimianAdmitted: actualTuimianAdmitted ?? 0,
      netUnifiedQuota: Math.max(0, (catalogTotalQuota ?? 0) - (actualTuimianAdmitted ?? 0)),
      admittedScoreMin: null,
      admittedScoreMedian: null,
      admittedScoreP75: null,
      admittedScoreMax: null,
      retestCandidateCount: retestCandidateCount ?? 0,
      firstChoiceAdmittedCnt: 0,
      retestRatio: null,
      specialPlanCount: 0,
      partTimeCount: 0,
      transferAdmittedCount: 0,
      tuimianCountInTable: 0,
    };

    const result = {
      tierUsed,
      zeroPiiVerified: true,
      rawRowsCleared: true,
      majors,
      primary,
      // Top-level convenience mirrors for single-major distillation assertions
      majorCode: primary.majorCode,
      majorName: primary.majorName,
      catalogTotalQuota: primary.catalogTotalQuota,
      actualTuimianAdmitted: primary.actualTuimianAdmitted,
      netUnifiedQuota: primary.netUnifiedQuota,
      admittedScoreMin: primary.admittedScoreMin,
      admittedScoreMedian: primary.admittedScoreMedian,
      admittedScoreP75: primary.admittedScoreP75,
      admittedScoreMax: primary.admittedScoreMax,
      retestCandidateCount: primary.retestCandidateCount,
      firstChoiceAdmittedCnt: primary.firstChoiceAdmittedCnt,
      retestRatio: primary.retestRatio,
      specialPlanCount: primary.specialPlanCount,
      partTimeCount: primary.partTimeCount,
      transferAdmittedCount: primary.transferAdmittedCount,
    };

    // Immediately zero out raw grid & candidate rows in RAM BEFORE running Zero-PII gate!
    wipeTemporaryRows(grid);
    wipeTemporaryRows(anonRows);

    assertZeroPii(result, 'PublicityDistillerResult');
    return result;
  } finally {
    wipeTemporaryRows(grid);
    wipeTemporaryRows(anonRows);
  }
}

function sanitizeVlmRows(vlmRows, { defaultMajorCode, defaultMajorName }) {
  if (!Array.isArray(vlmRows)) return [];
  const clean = [];
  for (const item of vlmRows) {
    if (!item || typeof item !== 'object') continue;
    const { majorCode, majorName } = parseMajorCell(
      item.majorCode,
      item.majorName,
      item.major,
      defaultMajorCode,
      defaultMajorName
    );
    const initScore = parseValidInitScore(item.initScore, majorCode);
    const rawTag = String(item.planTag || '').trim();
    const rawStatus = String(item.status || '').trim();
    clean.push({
      majorCode,
      majorName: detectPostgradPii(majorName) ? defaultMajorName : majorName,
      initScore,
      planTag: detectPostgradPii(rawTag) ? '' : rawTag,
      status: detectPostgradPii(rawStatus) ? '' : rawStatus,
    });
    // Scrub VLM item properties in place in case caller accidentally included PII keys
    for (const k of Object.keys(item)) item[k] = null;
  }
  vlmRows.fill(null);
  vlmRows.length = 0;
  return clean;
}

/**
 * Converts a distilled major summary + program syllabus metadata into a validated PgKaoyanAdmission record.
 */
export function buildPgKaoyanAdmissionFromDistilled(distilledMajor, meta) {
  const record = {
    id: meta.id,
    programId: meta.programId,
    examYear: meta.examYear ?? 2026,
    subjPoliticsCode: meta.subjPoliticsCode ?? '101',
    subjLangCode: meta.subjLangCode ?? '201',
    subjMathOrPro1Code: meta.subjMathOrPro1Code ?? '301',
    subjPro2Code: meta.subjPro2Code ?? '408',
    subjPro2Name: meta.subjPro2Name ?? '计算机学科专业基础',
    isNationalUnifiedPro: Boolean(meta.isNationalUnifiedPro),
    subjectChangedRecent: Boolean(meta.subjectChangedRecent),
    subjectChangeNote: meta.subjectChangeNote ?? null,
    prereqCourseTags: meta.prereqCourseTags ?? [],
    catalogTotalQuota: distilledMajor.catalogTotalQuota,
    actualTuimianAdmitted: distilledMajor.actualTuimianAdmitted,
    netUnifiedQuota: distilledMajor.netUnifiedQuota,
    nationalScoreLine: meta.nationalScoreLine ?? null,
    collegeRetestLine: meta.collegeRetestLine ?? distilledMajor.admittedScoreMin,
    admittedScoreMin: distilledMajor.admittedScoreMin,
    admittedScoreMedian: distilledMajor.admittedScoreMedian,
    admittedScoreP75: distilledMajor.admittedScoreP75,
    admittedScoreMax: distilledMajor.admittedScoreMax,
    retestCandidateCount: distilledMajor.retestCandidateCount,
    firstChoiceAdmittedCnt: distilledMajor.firstChoiceAdmittedCnt,
    retestRatio: distilledMajor.retestRatio,
    initVsRetestWeight: meta.initVsRetestWeight ?? '70:30',
    firstChoiceProtection: meta.firstChoiceProtection ?? 'strong',
    acceptsTransferUsual: Boolean(meta.acceptsTransferUsual),
    transferLockHours: meta.transferLockHours ?? null,
    escapePodProgramIds: meta.escapePodProgramIds ?? [],
    officialSourceUrl: meta.officialSourceUrl,
    sourceQuote: meta.sourceQuote,
    verifiedAt: meta.verifiedAt ?? '2026-11-30',
  };
  assertPostgradShape('PgKaoyanAdmission', record);
  assertLogicalAdmissionStats(record);
  return record;
}
