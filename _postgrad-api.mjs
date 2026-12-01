import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { employmentEngine, readEmploymentData } from './_employment-data.mjs';
import { callCloudChat, getEnvCloudConfig, getEnvCloudProviders } from './_employment-llm.mjs';
import { openPostgradDb } from './_postgrad-db.mjs';
import { runUnifiedWebSearch } from './_web-search-api.mjs';

const defaultDb = fileURLToPath(new URL('./_research/postgrad.db', import.meta.url));
const emptyCatalog = {
  schemaVersion: '1.0',
  universities: [],
  programs: [],
  baoyanBatches: [],
  kaoyanAdmissions: [],
  cases: [],
  labSignals: [],
  specialTracks: [],
};

function directLoopback(request) {
  const address = request.socket?.remoteAddress?.replace(/^::ffff:/, '');
  const host = request.headers.host || '';
  return (address === '127.0.0.1' || address === '::1') &&
    /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i.test(host) &&
    !Object.keys(request.headers).some(name => name === 'forwarded' || name.startsWith('x-forwarded-'));
}

function sanitizeProfilePayload(body = {}) {
  const raw = body?.profile;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  return {
    school: typeof raw.school === 'string' ? raw.school.slice(0, 80) : '',
    major: typeof raw.major === 'string' ? raw.major.slice(0, 80) : '',
    grade: typeof raw.grade === 'string' ? raw.grade.slice(0, 20) : '',
    gpa: typeof raw.gpa === 'number' && Number.isFinite(raw.gpa) ? raw.gpa : null,
    rank: raw.rank && typeof raw.rank === 'object'
      ? { position: Number(raw.rank.position) || 0, total: Number(raw.rank.total) || 0 }
      : (typeof raw.rank === 'number' ? raw.rank : null),
    rankTotal: typeof raw.rankTotal === 'number' ? raw.rankTotal : null,
    rankPercent: typeof raw.rankPercent === 'number' ? raw.rankPercent : null,
    cet6Score: typeof raw.cet6Score === 'number' ? raw.cet6Score : null,
    courses: Array.isArray(raw.courses)
      ? raw.courses.slice(0, 80).filter(c => c && typeof c === 'object').map(({ id, name, status }) => ({ id, name, status }))
      : [],
    completedCourseIds: Array.isArray(raw.completedCourseIds) ? raw.completedCourseIds.filter(x => typeof x === 'string').slice(0, 80) : [],
    selfSkills: Array.isArray(raw.selfSkills) ? raw.selfSkills.filter(x => typeof x === 'string').slice(0, 60) : [],
    evidences: Array.isArray(raw.evidences)
      ? raw.evidences.slice(0, 30).filter(e => e && typeof e === 'object').map(e => ({
          id: String(e.id || '').slice(0, 64),
          type: String(e.type || '项目').slice(0, 30),
          title: String(e.title || '').slice(0, 140),
          description: String(e.description || e.desc || '').slice(0, 600),
          verificationStatus: e.verificationStatus || 'unverified',
          verified: Boolean(e.verified),
          metrics: Array.isArray(e.metrics) ? e.metrics.slice(0, 8) : [],
        }))
      : [],
    achievements: Array.isArray(raw.achievements)
      ? raw.achievements.slice(0, 30).filter(a => a && typeof a === 'object').map(a => ({
          id: String(a.id || '').slice(0, 64),
          type: String(a.type || '项目').slice(0, 30),
          title: String(a.title || '').slice(0, 140),
          desc: String(a.desc || '').slice(0, 600),
          verified: Boolean(a.verified),
          verificationStatus: a.verificationStatus || 'unverified',
          metrics: Array.isArray(a.metrics) ? a.metrics.slice(0, 8) : [],
        }))
      : [],
  };
}

async function generateGroundedPostgradDoc({ kind, baseDoc, program, university, extraContext, fetcher }) {
  const providers = getEnvCloudProviders();
  const cloudConfig = getEnvCloudConfig();
  if (!cloudConfig && !providers.length) return null;
  try {
    const system = kind === 'cold_email'
      ? [
          '你是国内双一流高校研究生导师视角的「保研有据套磁邮件与学术简历提纲」润色参谋。',
          '铁律 1：只能引用 user 输入中 verifiedCourses 与 materials 列出的真实课程和绑定 evidenceId 的经历，严禁编造任何未提供的论文、竞赛、实验或数字指标。',
          '铁律 2：凡涉及尚未实测的量化成效，必须原样保留 `[待补充实测数据]`；凡涉及导师具体论文细节，必须保留 `[请阅读导师近2年1篇代表作摘要后填入具体契合思考]` 占位符。',
          '铁律 3：语气克制、真诚、学术化，控制在 450–650 字以内，附上每段经历的 evidenceId 锚点。',
        ].join('\n')
      : [
          '你是国内高校硕士研究生复试评委视角的「考研复试一页纸个人陈述与项目深挖防穿帮问答卡」参谋。',
          '铁律 1：只能引用 user 输入中 verifiedCourses 与 materials 列出的真实课程与经历（含 evidenceId），严禁编造虚假科研或量化指标。',
          '铁律 2：凡涉及缺失实测指标处，必须原样保留 `[待补充实测数据]` 占位符。',
          '铁律 3：输出 Markdown，包含：① 3分钟个人陈述提纲；② 针对本人真实项目的 3 组导师连环追问及坦诚应答要点。',
        ].join('\n');

    const res = await callCloudChat({
      cloudConfig,
      providers,
      fetcher,
      tier: 'deep',
      stream: false,
      maxTokens: 1200,
      temperature: 0.25,
      system,
      userContent: {
        university: university?.nameZh || program.universityId,
        college: program.collegeName,
        major: `${program.majorCode} ${program.majorName}`,
        verifiedCourses: baseDoc.verifiedCourses,
        materials: baseDoc.materials,
        ...extraContext,
      },
    });
    let md = String(res.content || res.text || '').trim();
    if (!md) return null;
    const needsMetricPlaceholder = !baseDoc.materials.length || baseDoc.materials.some(m => (m.metrics || []).some(x => x.includes('[待补充实测数据]')));
    if (needsMetricPlaceholder && !md.includes('[待补充实测数据]')) {
      md += '\n\n> 真实性校验提醒：定稿前请核实并将待测指标替换为真实数据（当前保留 `[待补充实测数据]`）。';
    }
    if (kind === 'cold_email' && !md.includes('代表作')) {
      md += '\n\n> 套磁提醒：`[请阅读导师近2年1篇代表作摘要后填入具体契合思考]`。';
    }
    return {
      mode: 'cloud',
      model: res.model,
      providerId: res.providerId,
      markdown: md,
    };
  } catch {
    return null;
  }
}

export function createPostgradApiHandler({
  catalogFile,
  postgradDbPath = defaultDb,
  llmFetcher,
  webSearchFn = runUnifiedWebSearch,
  postgradCrawlRunner = null,
} = {}) {
  let crawlInProgress = false;
  let cachedWarehouse = null;

  function loadCatalog(data) {
    const fallback = data.postgrad || emptyCatalog;
    if (!existsSync(postgradDbPath)) return { catalog: fallback, source: 'snapshot' };
    if (cachedWarehouse && (Date.now() - cachedWarehouse.at) < 30_000 && cachedWarehouse.path === postgradDbPath) {
      return { catalog: cachedWarehouse.catalog, source: 'warehouse' };
    }
    const db = openPostgradDb(postgradDbPath);
    try {
      const catalog = db.readCatalog();
      if (catalog.programs.length) {
        cachedWarehouse = { at: Date.now(), path: postgradDbPath, catalog };
        return { catalog, source: 'warehouse' };
      }
      return { catalog: fallback, source: 'snapshot' };
    } finally {
      db.close();
    }
  }

  return async function handlePostgrad(request, pathname, send, readJson, response) {
    if (!pathname.startsWith('/api/postgrad/')) return false;

    if (pathname === '/api/postgrad/crawl/trigger') {
      if (request.method !== 'POST' || !directLoopback(request)) {
        request.resume();
        send(request.method === 'POST' ? 403 : 405, { error: request.method === 'POST' ? 'LOOPBACK_ONLY' : 'POST_REQUIRED' });
        return true;
      }
      const body = await readJson({ maxBytes: 1024 });
      if (!body.ok) { send(body.status, { error: body.error }); return true; }
      if (crawlInProgress) { send(409, { error: 'CRAWL_IN_PROGRESS' }); return true; }
      crawlInProgress = true;
      try {
        const runner = postgradCrawlRunner || (await import('./_crawl-postgrad.mjs')).runPostgradCrawl;
        const result = await runner({
          dbPath: postgradDbPath,
          seedOnly: body.value?.seedOnly !== false,
          dryRun: Boolean(body.value?.dryRun),
        });
        cachedWarehouse = null;
        send(200, {
          ok: true,
          programs: result.programs ?? 0,
          baoyanBatches: result.baoyanBatches ?? 0,
          kaoyanAdmissions: result.kaoyanAdmissions ?? 0,
          cases: result.cases ?? 0,
        });
      } catch (error) {
        send(502, { error: 'POSTGRAD_CRAWL_FAILED', message: error?.message || 'Unknown error' });
      } finally {
        crawlInProgress = false;
      }
      return true;
    }

    if (pathname === '/api/postgrad/probe-live') {
      if (request.method !== 'POST') {
        request.resume();
        send(405, { error: 'POST_REQUIRED' });
        return true;
      }
      const body = await readJson({ maxBytes: 8192 });
      if (!body.ok) { send(body.status, { error: body.error }); return true; }
      const rawQuery = [body.value?.university, body.value?.college, body.value?.keyword, body.value?.query]
        .filter(x => typeof x === 'string' && x.trim())
        .join(' ')
        .trim()
        .slice(0, 140);
      if (rawQuery.length < 2) { send(400, { error: 'QUERY_REQUIRED' }); return true; }
      const track = body.value?.track === 'baoyan' ? 'baoyan' : 'kaoyan';
      try {
        const searchRes = await webSearchFn({
          query: rawQuery,
          scope: track,
          limit: 8,
          scrapeTopK: 2,
          fetchImpl: llmFetcher || fetch,
        });
        send(200, {
          ok: true,
          query: rawQuery,
          track,
          fetchedAt: searchRes.fetchedAt || new Date().toISOString(),
          items: (searchRes.items || []).map(it => ({
            title: it.title,
            url: it.url,
            domain: it.domain,
            trustTier: it.trustTier,
            snippet: it.snippet,
            markdownExcerpt: it.markdownExcerpt || (it.markdown ? String(it.markdown).slice(0, 800) : ''),
          })),
        });
      } catch (err) {
        send(502, { error: 'LIVE_PROBE_FAILED', message: err?.message || 'Unknown error' });
      }
      return true;
    }

    const data = readEmploymentData(catalogFile);
    const { catalog, source } = loadCatalog(data);
    const engine = employmentEngine(data);

    if (pathname === '/api/postgrad/overview') {
      if (request.method !== 'GET') { request.resume(); send(405, { error: 'GET_REQUIRED' }); return true; }
      send(200, {
        ok: true,
        source,
        counts: {
          universities: catalog.universities.length,
          tuimianUniversities: catalog.universities.filter(u => u.hasTuimianQual).length,
          programs: catalog.programs.length,
          baoyanBatches: catalog.baoyanBatches.length,
          kaoyanAdmissions: catalog.kaoyanAdmissions.length,
          cases: catalog.cases.length,
          labSignals: catalog.labSignals.length,
          specialTracks: catalog.specialTracks.length,
        },
        specialTracks: catalog.specialTracks,
      });
      return true;
    }

    if (pathname === '/api/postgrad/cases') {
      if (request.method !== 'GET') { request.resume(); send(405, { error: 'GET_REQUIRED' }); return true; }
      const u = new URL(request.url, 'http://127.0.0.1');
      const programId = u.searchParams.get('programId') || null;
      const track = u.searchParams.get('track') || null;
      const outcome = u.searchParams.get('outcome') || null;
      const groupId = u.searchParams.get('applicantGroupId') || null;
      const limit = Math.min(200, Math.max(1, Number(u.searchParams.get('limit')) || 60));
      const items = catalog.cases.filter(c =>
        (!programId || c.programId === programId) &&
        (!track || c.track === track) &&
        (!outcome || c.outcome === outcome) &&
        (!groupId || c.applicantGroupId === groupId)
      ).slice(0, limit);
      send(200, { ok: true, source, count: items.length, items });
      return true;
    }

    if (pathname === '/api/postgrad/labs') {
      if (request.method !== 'GET') { request.resume(); send(405, { error: 'GET_REQUIRED' }); return true; }
      const u = new URL(request.url, 'http://127.0.0.1');
      const programId = u.searchParams.get('programId') || null;
      const items = catalog.labSignals
        .filter(l => !programId || l.programId === programId)
        .slice(0, 80);
      send(200, { ok: true, source, count: items.length, items });
      return true;
    }

    if (['/api/postgrad/baoyan/search', '/api/postgrad/kaoyan/search', '/api/postgrad/dual-hedge', '/api/postgrad/llm/cold-email', '/api/postgrad/llm/retest-kit'].includes(pathname)) {
      if (request.method !== 'POST') {
        request.resume();
        send(405, { error: 'POST_REQUIRED' });
        return true;
      }
      const body = await readJson({ maxBytes: 32768 });
      if (!body.ok) { send(body.status, { error: body.error }); return true; }
      const profile = sanitizeProfilePayload(body.value);
      const prefs = body.value?.prefs && typeof body.value.prefs === 'object' ? body.value.prefs : {};
      const limit = Math.min(300, Math.max(1, Number(body.value?.limit) || 120));
      const q = String(body.value?.query || body.value?.q || '').trim().toLowerCase();

      if (pathname === '/api/postgrad/baoyan/search') {
        const tuimianGate = engine.evaluateTuimianGate(profile, prefs, catalog);
        let items = engine.matchBaoyanBatches(profile, prefs, catalog, new Date());
        if (body.value?.stage && body.value.stage !== 'all') items = items.filter(x => x.batch.stage === body.value.stage);
        if (body.value?.seasonMode && body.value.seasonMode !== 'all') items = items.filter(x => x.batch.seasonMode === body.value.seasonMode);
        if (body.value?.majorFamily && body.value.majorFamily !== 'all') items = items.filter(x => x.program.majorFamily === body.value.majorFamily);
        if (body.value?.degreeType && body.value.degreeType !== 'all') items = items.filter(x => x.program.degreeType === body.value.degreeType);
        if (q) {
          items = items.filter(x =>
            [x.university?.nameZh, x.university?.shortName, x.university?.city, x.program.collegeName, x.program.majorName, x.program.majorCode]
              .filter(Boolean).join(' ').toLowerCase().includes(q)
          );
        }
        send(200, { ok: true, source, tuimianGate, total: items.length, items: items.slice(0, limit) });
        return true;
      }

      if (pathname === '/api/postgrad/kaoyan/search') {
        const allRanked = engine.matchKaoyanPrograms(profile, prefs, catalog, new Date());
        let items = allRanked;
        if (body.value?.majorFamily && body.value.majorFamily !== 'all') items = items.filter(x => x.program.majorFamily === body.value.majorFamily);
        if (body.value?.degreeType && body.value.degreeType !== 'all') items = items.filter(x => x.program.degreeType === body.value.degreeType);
        if (body.value?.onlyGuaranteedDorm) items = items.filter(x => x.program.dormPolicy === 'guaranteed' || x.program.dormPolicy === 'subsidy_provided');
        if (Number(body.value?.minNetQuota) > 0) items = items.filter(x => x.kaoyan.netUnifiedQuota >= Number(body.value.minNetQuota));
        if (body.value?.onlyStrongProtection) items = items.filter(x => x.kaoyan.firstChoiceProtection === 'strong');
        if (body.value?.acceptsTransfer) items = items.filter(x => x.kaoyan.acceptsTransferUsual);
        if (q) {
          items = items.filter(x =>
            [x.university?.nameZh, x.university?.shortName, x.university?.city, x.program.collegeName, x.program.majorName, x.program.majorCode, x.kaoyan.subjPro2Name, x.kaoyan.subjPro2Code]
              .filter(Boolean).join(' ').toLowerCase().includes(q)
          );
        }
        const sliced = items.slice(0, limit).map(entry => ({
          ...entry,
          escapePods: engine.recommendEscapePods(entry, allRanked, 2).map(ep => ({
            programId: ep.entry.program.id,
            universityName: ep.entry.university?.nameZh || '',
            majorName: ep.entry.program.majorName,
            compatibility: ep.compatibility,
            switchSummary: ep.switchSummary,
          })),
        }));
        send(200, { ok: true, source, total: items.length, items: sliced });
        return true;
      }

      if (pathname === '/api/postgrad/dual-hedge') {
        const result = engine.evaluateDualHedge(profile, prefs, catalog, new Date());
        send(200, { ok: true, source, ...result });
        return true;
      }

      if (pathname === '/api/postgrad/llm/cold-email' || pathname === '/api/postgrad/llm/retest-kit') {
        const programId = String(body.value?.programId || '');
        const program = catalog.programs.find(p => p.id === programId);
        if (!program) { send(404, { error: 'PROGRAM_NOT_FOUND' }); return true; }
        const university = catalog.universities.find(u => u.id === program.universityId) || null;
        const isColdEmail = pathname === '/api/postgrad/llm/cold-email';
        const labSignal = isColdEmail
          ? (catalog.labSignals.find(l => l.id === body.value?.labId) || catalog.labSignals.find(l => l.programId === programId) || null)
          : null;
        const kaoyan = !isColdEmail
          ? (catalog.kaoyanAdmissions.find(k => k.programId === programId) || null)
          : null;

        const baseDoc = isColdEmail
          ? engine.buildPostgradColdEmail(profile, program, university, labSignal)
          : engine.buildKaoyanRetestKit(profile, program, university, kaoyan);

        const cloudDoc = await generateGroundedPostgradDoc({
          kind: isColdEmail ? 'cold_email' : 'retest_kit',
          baseDoc,
          program,
          university,
          extraContext: isColdEmail ? { labSignal } : { kaoyan },
          fetcher: llmFetcher,
        });

        const payload = cloudDoc
          ? { ok: true, source, ...baseDoc, ...cloudDoc }
          : { ok: true, source, mode: 'rule_fallback', ...baseDoc };

        if (request.headers.accept?.includes('text/event-stream')) {
          response.writeHead(200, {
            'Content-Type': 'text/event-stream; charset=utf-8',
            'Cache-Control': 'no-store',
            'X-Content-Type-Options': 'nosniff',
          });
          response.write('event: result\ndata: ' + JSON.stringify(payload) + '\n\n');
          response.end();
          return true;
        }
        send(200, payload);
        return true;
      }
    }

    return false;
  };
}
