import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { openAbroadDb } from './_abroad-db.mjs';
import { employmentEngine, readEmploymentData } from './_employment-data.mjs';
import { callCloudChat, getEnvCloudConfig, getEnvCloudProviders } from './_employment-llm.mjs';
import { runAbroadCrawl } from './_crawl-abroad.mjs';
import { runUnifiedWebSearch } from './_web-search-api.mjs';

const defaultDb = fileURLToPath(new URL('./_research/abroad.db', import.meta.url));
const emptyCatalog = { universities: [], programs: [], cases: [] };
const programPath = '/api/abroad/programs';
const casePath = '/api/abroad/cases';
const alternativesPath = '/api/abroad/alternatives';
const liveLookupPath = '/api/abroad/live-lookup';
const evaluatePath = '/api/abroad/evaluate';
const outlinePath = '/api/abroad/llm/sop-outline';
const comparePath = '/api/abroad/llm/compare';
const triggerPath = '/api/abroad/crawl/trigger';

function directLoopback(request) {
  const address = request.socket?.remoteAddress?.replace(/^::ffff:/, '');
  const host = request.headers.host || '';
  return (address === '127.0.0.1' || address === '::1') &&
    /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i.test(host) &&
    !Object.keys(request.headers).some(name => name === 'forwarded' || name.startsWith('x-forwarded-'));
}

async function comparePrograms(rows, fetcher, stream) {
  const providers = getEnvCloudProviders();
  const cloudConfig = getEnvCloudConfig();
  const available = rows.filter(row => row.status !== 'FAIL');
  if ((!cloudConfig && !providers.length) || available.length < 2) return { mode: 'rule_fallback', rows };
  try {
    const modelRows = available.map(({ programId, band, status, nextDeadline, action }) => ({ programId, band, status, nextDeadline, action }));
    const result = await callCloudChat({
      cloudConfig, providers, fetcher, stream: false, tier: 'fast', maxTokens: 320, temperature: 0,
      system: '你是留学申请排程助手。输入是已核验项目评估。结合截止日和待办先后，返回一个 JSON 数组，将输入的 programId 各使用一次，按建议办理顺序排列。只输出 JSON 数组，不输出说明，不新增或变更任何事实。',
      userContent: modelRows,
      preserveRawOutput: true,
    });
    const rawJson = String(result.text || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
    const arrMatch = rawJson.match(/\[[\s\S]*\]/);
    const order = JSON.parse(arrMatch ? arrMatch[0] : rawJson);
    const byId = new Map(available.map(row => [row.programId, row]));
    if (!Array.isArray(order) || order.length !== byId.size || new Set(order).size !== byId.size ||
      order.some(id => !byId.has(id))) return { mode: 'rule_fallback', rows };
    return { mode: 'cloud', model: result.model, rows: [...order.map(id => byId.get(id)), ...rows.filter(row => row.status === 'FAIL')] };
  } catch {
    return { mode: 'rule_fallback', rows };
  }
}

async function generateCloudSopOutline({ baseOutline, program, university, fetcher }) {
  const providers = getEnvCloudProviders();
  const cloudConfig = getEnvCloudConfig();
  if (!cloudConfig && !providers.length) return null;
  try {
    const verifiedMaterials = (baseOutline.materials || []).map(m => ({
      evidenceId: m.evidenceId,
      title: m.title,
      skills: m.skills || [],
      verifiedMetrics: m.metrics || [],
    }));
    const res = await callCloudChat({
      cloudConfig,
      providers,
      fetcher,
      tier: 'deep',
      stream: false,
      maxTokens: 1200,
      temperature: 0.25,
      allowedUrls: [program.officialUrl].filter(Boolean),
      system: [
        '你是高校留学文书（SOP / Personal Statement）结构化提纲导师。',
        '铁律 1：只能引用 user 输入中 verifiedMaterials 列出的已核验经历，严禁编造任何未提供的项目、实习、竞赛或数字指标。',
        '铁律 2：凡涉及尚未实测的量化成效，必须原样写出占位符 `[待补充实测数据]`。',
        '铁律 3：紧密结合目标项目的官方核心课程（coreModules）与先修要求（requirementQuote），给出中英双语段落大纲（Motivation -> Academic & Project Readiness -> Why This Program & Core Modules -> Career Plan）。',
      ].join('\n'),
      userContent: {
        university: university ? `${university.nameZh} (${university.nameEn})` : program.universityId,
        programTitleEn: program.titleEn,
        programTitleZh: program.titleZh,
        orientation: program.orientation,
        coreModules: (program.coreModules || []).slice(0, 6),
        requirementQuote: program.requirementQuote,
        verifiedMaterials,
      },
    });
    let md = String(res.content || '').trim();
    if (!md) return null;
    if (!md.includes('[待补充实测数据]')) {
      md += '\n\n> 注：定稿前请将文书中量化指标核对并替换 `[待补充实测数据]`。';
    }
    return {
      mode: 'cloud',
      model: res.model,
      providerId: res.providerId,
      materials: baseOutline.materials,
      sections: baseOutline.sections,
      markdown: md,
    };
  } catch {
    return null;
  }
}

function filterNumber(query, name) {
  const value = query.get(name);
  if (value === null || value === '') return null;
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0) throw new RangeError('Invalid ' + name);
  return number;
}

function matches(query, name, value) {
  return !query.get(name) || query.get(name) === value;
}

function profileProjection(value) {
  const profile = value?.profile;
  const prefs = value?.abroadPrefs;
  if (!profile || Array.isArray(profile) || typeof profile !== 'object' ||
      (prefs != null && (Array.isArray(prefs) || typeof prefs !== 'object'))) return null;
  if (profile.courses != null && (!Array.isArray(profile.courses) || profile.courses.some(
    course => !course || typeof course !== 'object' || Array.isArray(course)))) return null;
  return {
    profile: {
      schoolTier: profile.schoolTier, gpa: profile.gpa, major: profile.major,
      courses: (profile.courses || []).map(({ id, name, status }) => ({ id, name, status })),
      completedCourseIds: Array.isArray(profile.completedCourseIds) ? profile.completedCourseIds.filter(id => typeof id === 'string') : [],
      evidences: Array.isArray(profile.evidences) ? profile.evidences.filter(item => item && typeof item.type === 'string')
        .map(({ type, verificationStatus }) => ({ type, verificationStatus })) : [],
    },
    prefs: {
      schoolTier: prefs?.schoolTier, gpa: prefs?.gpa, budgetRmb: prefs?.budgetRmb,
      language: prefs?.language, meetsGreGmat: prefs?.meetsGreGmat,
    },
  };
}

export function createAbroadApiHandler({
  catalogFile, abroadDbPath = defaultDb, llmFetcher, webSearchFn = runUnifiedWebSearch,
  abroadManifest = process.env.CC_ABROAD_MANIFEST, abroadCrawlRunner = runAbroadCrawl,
} = {}) {
  let inProgress = false;
  let cachedWarehouse = null;

  function loadCatalog(data) {
    const fallback = data.studyAbroad || emptyCatalog;
    if (!existsSync(abroadDbPath)) return { catalog: fallback, source: 'snapshot' };
    if (cachedWarehouse && (Date.now() - cachedWarehouse.at) < 30_000 && cachedWarehouse.path === abroadDbPath) {
      return { catalog: cachedWarehouse.catalog, source: 'warehouse' };
    }
    const db = openAbroadDb(abroadDbPath);
    try {
      const catalog = db.readCatalog();
      if (catalog.programs.length) {
        cachedWarehouse = { at: Date.now(), path: abroadDbPath, catalog };
        return { catalog, source: 'warehouse' };
      }
      return { catalog: fallback, source: 'snapshot' };
    } finally {
      db.close();
    }
  }

  return async function handleAbroad(request, pathname, send, readJson, response) {
    if (pathname === triggerPath) {
      if (request.method !== 'POST' || !directLoopback(request)) {
        request.resume();
        const allowedMethod = request.method === 'POST';
        send(allowedMethod ? 403 : 405, { error: allowedMethod ? 'LOOPBACK_ONLY' : 'POST_REQUIRED' });
        return true;
      }
      const body = await readJson({ maxBytes: 512 });
      if (!body.ok) { send(body.status, { error: body.error }); return true; }
      if (!abroadManifest || inProgress) {
        send(inProgress ? 409 : 503, { error: inProgress ? 'CRAWL_IN_PROGRESS' : 'ABROAD_MANIFEST_NOT_CONFIGURED' });
        return true;
      }
      inProgress = true;
      try {
        const result = await abroadCrawlRunner({ manifest: abroadManifest, abroadDbPath });
        cachedWarehouse = null;
        send(200, { programs: result.programs.length, cases: result.cases.length });
      } catch (error) {
        console.error('Study abroad crawl:', error.message);
        send(502, { error: 'ABROAD_CRAWL_FAILED' });
      } finally {
        inProgress = false;
      }
      return true;
    }

    if (pathname === liveLookupPath) {
      if (request.method !== 'POST') {
        request.resume();
        send(405, { error: 'POST_REQUIRED' });
        return true;
      }
      const body = await readJson({ maxBytes: 8192 });
      if (!body.ok) { send(body.status, { error: body.error }); return true; }
      const q = String(body.value?.query || '').trim().slice(0, 140);
      if (q.length < 2) { send(400, { error: 'QUERY_REQUIRED' }); return true; }
      try {
        const searchRes = await webSearchFn({
          query: /admission|requirements|master|msc|ma|llm|硕士|申请/i.test(q) ? q : `${q} master official admission requirements`,
          scope: 'abroad_official',
          limit: 6,
          scrapeTopK: 2,
          fetcher: llmFetcher || fetch,
        });
        send(200, {
          ok: true,
          query: q,
          degraded: Boolean(searchRes.degraded),
          items: (searchRes.items || []).map(item => ({
            title: item.title,
            url: item.url,
            domain: item.domain,
            trustTier: item.trustTier,
            snippet: item.snippet,
            markdownExcerpt: item.markdown ? String(item.markdown).slice(0, 900) : null,
            sources: item.sources || [],
          })),
        });
      } catch (err) {
        send(502, { error: 'LIVE_LOOKUP_FAILED', message: err?.message || 'Unknown error' });
      }
      return true;
    }

    if (![programPath, casePath, alternativesPath, evaluatePath, outlinePath, comparePath].includes(pathname)) return false;
    const method = [evaluatePath, outlinePath, comparePath].includes(pathname) ? 'POST' : 'GET';
    if (request.method !== method) {
      request.resume();
      send(405, { error: method + '_REQUIRED' });
      return true;
    }
    try {
      const data = readEmploymentData(catalogFile);
      const { catalog, source } = loadCatalog(data);
      if (method === 'POST') {
        const body = await readJson({ maxBytes: 32768 });
        if (!body.ok) { send(body.status, { error: body.error }); return true; }
        const projected = profileProjection(body.value);
        if (!projected) { send(400, { error: 'INVALID_PROFILE' }); return true; }
        const engine = employmentEngine(data);
        if (pathname === comparePath) {
          const ids = body.value.programIds;
          if (!Array.isArray(ids) || ids.length < 2 || ids.length > 4 || new Set(ids).size !== ids.length ||
              ids.some(id => typeof id !== 'string')) { send(400, { error: 'INVALID_PROGRAM_IDS' }); return true; }
          const programs = catalog.programs.filter(item => ids.includes(item.id));
          if (programs.length !== ids.length) { send(404, { error: 'PROGRAM_NOT_FOUND' }); return true; }
          const ranked = engine.matchAbroadPrograms(projected.profile, projected.prefs, programs, new Date(), catalog.cases);
          const rows = engine.buildAbroadComparison(ranked);
          const stream = request.headers.accept?.includes('text/event-stream');
          if (stream) {
            response.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
            response.write('event: assessment\ndata: ' + JSON.stringify({ source, mode: 'rule_fallback', rows }) + '\n\n');
          }
          const result = body.value.useCloud === true ? await comparePrograms(rows, llmFetcher, stream) : { mode: 'rule_fallback', rows };
          if (stream) {
            if (!response.destroyed) response.end('event: result\ndata: ' + JSON.stringify({ source, ...result }) + '\n\n');
          } else send(200, { source, ...result });
          return true;
        }
        if (pathname === outlinePath) {
          const program = catalog.programs.find(item => item.id === body.value.programId);
          if (!program) { send(404, { error: 'PROGRAM_NOT_FOUND' }); return true; }
          const evidences = Array.isArray(body.value.profile.evidences) ? body.value.profile.evidences : [];
          projected.profile.evidences = evidences.filter(item => item && typeof item === 'object').map(item => ({
            id: item.id, title: item.title, verificationStatus: item.verificationStatus,
            skillIds: item.skillIds, metrics: item.metrics,
          }));
          const baseOutline = engine.buildAbroadOutline(projected.profile, program);
          if (body.value.useCloud === true) {
            const university = catalog.universities.find(u => u.id === program.universityId) || null;
            const cloudOutline = await generateCloudSopOutline({ baseOutline, program, university, fetcher: llmFetcher });
            if (cloudOutline) {
              send(200, { source, ...cloudOutline });
              return true;
            }
          }
          send(200, { source, mode: 'rule_fallback', ...baseOutline });
          return true;
        }
        const ranked = engine.matchAbroadPrograms(projected.profile, projected.prefs, catalog.programs, new Date(), catalog.cases);
        const available = ranked.filter(item => item.band !== 'blocked');
        const payload = { source, readinessScore: available[0]?.score ?? null, blockedCount: ranked.length - available.length };
        for (const band of ['reach', 'match', 'safety']) payload[band] = available.filter(item => item.band === band);
        send(200, payload);
        return true;
      }

      const query = new URL(request.url, 'http://localhost').searchParams;
      if (pathname === alternativesPath) {
        const pid = (query.get('programId') || '').trim();
        const target = catalog.programs.find(p => p.id === pid);
        if (!target) { send(404, { error: 'PROGRAM_NOT_FOUND' }); return true; }
        const schools = new Map(catalog.universities.map(s => [s.id, s]));
        const targetSchool = schools.get(target.universityId);
        const sameSchool = catalog.programs
          .filter(p => p.id !== target.id && p.universityId === target.universityId && p.livenessStatus !== 'archived')
          .sort((a, b) =>
            Number(b.prereqMode === 'cross_major_friendly') - Number(a.prereqMode === 'cross_major_friendly') ||
            Number(b.discipline === target.discipline) - Number(a.discipline === target.discipline) ||
            (a.estTotalRmbPerYear || 0) - (b.estTotalRmbPerYear || 0))
          .slice(0, 4)
          .map(p => ({ ...p, university: targetSchool, relation: p.prereqMode === 'cross_major_friendly' ? '同校跨专业友好平替' : '同校相近方向备选' }));
        const regionConversion = catalog.programs
          .filter(p => p.id !== target.id && p.universityId !== target.universityId &&
            schools.get(p.universityId)?.region === targetSchool?.region &&
            (p.discipline === target.discipline || p.prereqMode === 'cross_major_friendly'))
          .sort((a, b) => Number(b.prereqMode === 'cross_major_friendly') - Number(a.prereqMode === 'cross_major_friendly'))
          .slice(0, 3)
          .map(p => ({ ...p, university: schools.get(p.universityId), relation: '同地区跨申友好备选' }));
        send(200, { source, programId: pid, items: [...sameSchool, ...regionConversion].slice(0, 6) });
        return true;
      }

      const limit = filterNumber(query, 'limit') ?? 50;
      const offset = filterNumber(query, 'offset') ?? 0;
      if (!Number.isInteger(limit) || limit < 1 || limit > 500) throw new RangeError('Invalid limit');
      if (!Number.isSafeInteger(offset)) throw new RangeError('Invalid offset');
      const schools = new Map(catalog.universities.map(school => [school.id, school]));
      let items;
      if (pathname === programPath) {
        const budget = filterNumber(query, 'maxBudgetRmb');
        const term = (query.get('q') || '').trim().toLowerCase();
        items = catalog.programs.map(program => ({ ...program, university: schools.get(program.universityId) }))
          .filter(program => matches(query, 'region', program.university?.region) &&
            matches(query, 'discipline', program.discipline) &&
            matches(query, 'langPolicy', program.langPolicy) &&
            matches(query, 'prereqMode', program.prereqMode) &&
            matches(query, 'universityId', program.universityId) &&
            (budget === null || (program.estTotalRmbPerYear !== null && program.estTotalRmbPerYear <= budget)) &&
            (!term || [
              program.titleZh,
              program.titleEn,
              program.university?.nameZh,
              program.university?.nameEn,
              ...(program.coreModules || []),
            ].join(' ').toLowerCase().includes(term)));
        send(200, {
          source,
          items: items.slice(offset, offset + limit),
          total: items.length,
          totalSchools: catalog.universities.length,
          totalPrograms: catalog.programs.length,
          totalCases: catalog.cases.length,
        });
        return true;
      } else {
        const min = filterNumber(query, 'gpaMin');
        const max = filterNumber(query, 'gpaMax');
        if (min !== null && max !== null && min > max) throw new RangeError('Invalid GPA range');
        const progById = new Map(catalog.programs.map(p => [p.id, p]));
        const wantMeta = Boolean(query.get('applicantGroupId')) || query.get('includeMeta') === '1';
        items = catalog.cases.filter(item => ['programId', 'undergradTier', 'majorFamily', 'outcome', 'applicantGroupId']
          .every(key => matches(query, key, item[key])) &&
          (!query.get('universityId') || progById.get(item.programId)?.universityId === query.get('universityId')) &&
          (min === null || (item.gpaPercent !== null && item.gpaPercent >= min)) &&
          (max === null || (item.gpaPercent !== null && item.gpaPercent <= max)));
        const sliced = items.slice(offset, offset + limit).map(item => {
          if (!wantMeta) return item;
          const prog = progById.get(item.programId);
          const univ = prog ? schools.get(prog.universityId) : null;
          return {
            ...item,
            programTitleZh: prog?.titleZh || null,
            programTitleEn: prog?.titleEn || null,
            universityNameZh: univ?.nameZh || null,
            universityRegion: univ?.region || null,
          };
        });
        send(200, { source, items: sliced, total: items.length });
        return true;
      }
    } catch (error) {
      if (!(error instanceof RangeError)) console.error('Study abroad API:', error.message);
      if (response?.headersSent) {
        if (!response.destroyed) response.end();
        return true;
      }
      send(error instanceof RangeError ? 400 : 500,
        { error: error instanceof RangeError ? 'INVALID_FILTER' : 'ABROAD_DATA_UNAVAILABLE' });
    }
    return true;
  };
}
