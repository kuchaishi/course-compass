import { createFirecrawlLocalEngine } from './_firecrawl-local-serve.mjs';

const OFFICIAL_DOMAIN_RE = /(?:^|\.)(?:[a-z0-9-]+\.(?:edu|edu\.cn|ac\.cn|edu\.hk|edu\.sg|ac\.uk|ac\.jp|edu\.au|ac\.kr|gov\.cn|org\.cn)|chsi\.com\.cn|cas\.cn|ucas\.ac\.cn|cass\.cn|hku\.hk|ust\.hk|ethz\.ch|epfl\.ch|tum\.de|rwth-aachen\.de|kit\.edu|tudelft\.nl|uva\.nl|wur\.nl|kuleuven\.be|kth\.se|dtu\.dk|aalto\.fi|utoronto\.ca|ubc\.ca|uwaterloo\.ca|mcgill\.ca|polimi\.it)$/i;
const OFFICIAL_CAREER_HOST_RE = /(?:join\.qq\.com|jobs\.bytedance\.com|talent\.alibaba\.com|career\.huawei\.com|zhaopin\.meituan\.com|campus\.jd\.com|campus\.163\.com|campus\.kuaishou\.cn|mokahr\.com|zhiye\.com|hotjob\.cn|jobs\.feishu\.cn|smartrecruiters\.com|greenhouse\.io|ncss\.cn|iguopin\.com|chsi\.com\.cn|sgcc\.com\.cn)$/i;

export function classifyDomainTrustTier(rawUrl) {
  try {
    const u = new URL(rawUrl);
    const host = u.hostname.toLowerCase();
    if (OFFICIAL_DOMAIN_RE.test(host) || OFFICIAL_CAREER_HOST_RE.test(host)) {
      return { domain: host, trustTier: 'A_OFFICIAL' };
    }
    if (/(?:github\.com|openalex\.org|doi\.org|arxiv\.org|nowcoder\.com|yingjiesheng\.com|zhihu\.com|bilibili\.com)$/i.test(host)) {
      return { domain: host, trustTier: 'B_EXPERIENCE' };
    }
    return { domain: host, trustTier: 'B_EXPERIENCE' };
  } catch {
    return { domain: '', trustTier: 'C_UNVERIFIED' };
  }
}

export function rewriteSearchQuery(rawQuery, scope = 'general') {
  const q = String(rawQuery || '').trim().slice(0, 140);
  if (!q) return '';
  if (scope === 'jobs') {
    if (!/(?:招聘|校招|实习|岗位|careers?|jobs?|intern)/i.test(q)) {
      return `${q} 2027届 校园招聘 实习`;
    }
    return q;
  }
  if (scope === 'abroad' || scope === 'abroad_official') {
    if (!/(?:admission|requirements?|programme|program|master|msc|llm|mphil|phd|申请|招生|硕士)/i.test(q)) {
      return `${q} Master official admission requirements`;
    }
    return q;
  }
  if (scope === 'baoyan') {
    if (!/(?:推免|保研|夏令营|预推免|直博|国优计划|工程硕博)/i.test(q)) {
      return `${q} 接收推免生 预推免 夏令营 通知 edu.cn`;
    }
    return q;
  }
  if (scope === 'kaoyan') {
    if (!/(?:考研|统考|招生目录|专业目录|复试|拟录取|报录比|调剂)/i.test(q)) {
      return `${q} 硕士研究生 招生专业目录 复试拟录取公示 edu.cn`;
    }
    return q;
  }
  return q;
}

export async function runUnifiedWebSearch({
  query,
  scope = 'general',
  limit = 8,
  scrapeTopK = 2,
  firecrawlEngine = null,
  localFirecrawlUrl = process.env.FIRECRAWL_API_URL || 'http://127.0.0.1:3002',
  fetchImpl = fetch,
  lookupImpl,
} = {}) {
  const rawQ = String(query || '').trim();
  if (!rawQ) {
    return { ok: false, error: 'EMPTY_QUERY', items: [] };
  }
  const safeLimit = Math.min(20, Math.max(1, Number(limit) || 8));
  const safeScrapeTopK = Math.min(4, Math.max(0, Number(scrapeTopK) ?? 2));
  const effectiveQuery = rewriteSearchQuery(rawQ, scope);
  const fetchedAt = new Date().toISOString();

  let engine = firecrawlEngine;
  let ownedEngine = false;
  let rawWeb = null;

  // Try local Firecrawl daemon (:3002) first if no injected engine
  if (!engine && fetchImpl === fetch) {
    try {
      const res = await fetchImpl(`${localFirecrawlUrl.replace(/\/+$/, '')}/v2/search`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: effectiveQuery, limit: safeLimit }),
        signal: AbortSignal.timeout(9000),
      });
      if (res.ok) {
        const json = await res.json();
        if (json?.success && Array.isArray(json?.data?.web) && json.data.web.length > 0) {
          rawWeb = json.data.web;
        }
      }
    } catch {}
  }

  if (!rawWeb) {
    if (!engine) {
      engine = createFirecrawlLocalEngine({
        env: { ...process.env, FIRECRAWL_LOCAL_BROWSER: 'never' },
        fetchImpl,
        ...(lookupImpl ? { lookupImpl } : {}),
      });
      ownedEngine = true;
    }
    try {
      const out = await engine.search({ query: effectiveQuery, limit: safeLimit });
      rawWeb = Array.isArray(out?.body?.data?.web) ? out.body.data.web : [];
    } finally {
      if (ownedEngine && safeScrapeTopK === 0) {
        await engine.close().catch(() => {});
      }
    }
  }

  const decorated = (rawWeb || []).map(item => {
    const { domain, trustTier } = classifyDomainTrustTier(item.url);
    return {
      title: String(item.title || '').trim(),
      url: item.url,
      domain,
      trustTier,
      sourceAdapter: item.sourceAdapter || 'web',
      snippet: String(item.description || '').trim(),
      markdownExcerpt: '',
      fetchedAt,
    };
  });

  // Sort A_OFFICIAL first for abroad, jobs, and postgrad scopes
  if (['abroad', 'abroad_official', 'jobs', 'baoyan', 'kaoyan'].includes(scope)) {
    decorated.sort((a, b) => Number(b.trustTier === 'A_OFFICIAL') - Number(a.trustTier === 'A_OFFICIAL'));
  }

  const finalItems = decorated.slice(0, safeLimit);

  if (safeScrapeTopK > 0 && finalItems.length > 0) {
    if (!engine) {
      engine = createFirecrawlLocalEngine({
        env: { ...process.env, FIRECRAWL_LOCAL_BROWSER: 'never' },
        fetchImpl,
        ...(lookupImpl ? { lookupImpl } : {}),
      });
      ownedEngine = true;
    }
    try {
      const topSlice = finalItems.slice(0, safeScrapeTopK);
      await Promise.allSettled(topSlice.map(async (entry) => {
        try {
          const scraped = await engine.scrape({ url: entry.url, onlyMainContent: true, timeout: 6000 });
          if (scraped?.httpStatus === 200 && scraped?.body?.data?.markdown) {
            entry.markdownExcerpt = String(scraped.body.data.markdown).replace(/\s+/g, ' ').trim().slice(0, 720);
          }
        } catch {}
      }));
    } finally {
      if (ownedEngine) await engine.close().catch(() => {});
    }
  }

  return {
    ok: true,
    query: rawQ,
    effectiveQuery,
    scope,
    count: finalItems.length,
    fetchedAt,
    items: finalItems,
  };
}

export function createWebSearchHandler({ firecrawlEngine = null, fetchImpl = fetch, lookupImpl } = {}) {
  return async function handleWebSearch(request, pathname, send, readLocalJson) {
    if (pathname !== '/api/search/web') return false;

    if (request.method === 'GET') {
      const u = new URL(request.url, 'http://127.0.0.1');
      const query = (u.searchParams.get('q') || u.searchParams.get('query') || '').trim();
      const scope = (u.searchParams.get('scope') || 'general').trim();
      const limit = Number(u.searchParams.get('limit')) || 8;
      const scrapeTopK = u.searchParams.has('scrapeTopK') ? Number(u.searchParams.get('scrapeTopK')) : 1;
      if (!query) {
        send(400, { ok: false, error: 'MISSING_QUERY' });
        return true;
      }
      const res = await runUnifiedWebSearch({ query, scope, limit, scrapeTopK, firecrawlEngine, fetchImpl, lookupImpl });
      send(res.ok ? 200 : 400, res);
      return true;
    }

    if (request.method !== 'POST') {
      request.resume();
      send(405, { error: 'POST_OR_GET_REQUIRED' });
      return true;
    }

    const input = await readLocalJson({ maxBytes: 16384 });
    if (!input.ok) {
      send(input.status, { error: input.error });
      return true;
    }
    const body = input.value || {};
    const query = String(body.query || body.q || '').trim();
    if (!query) {
      send(400, { ok: false, error: 'MISSING_QUERY' });
      return true;
    }
    const res = await runUnifiedWebSearch({
      query,
      scope: String(body.scope || 'general'),
      limit: Number(body.limit) || 8,
      scrapeTopK: body.scrapeTopK ?? 2,
      firecrawlEngine,
      fetchImpl,
      lookupImpl,
    });
    send(res.ok ? 200 : 400, res);
    return true;
  };
}
