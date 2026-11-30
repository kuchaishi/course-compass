import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createFirecrawlLocalEngine } from './_firecrawl-local-serve.mjs';
import { classifyDomainTrustTier, runUnifiedWebSearch } from './_web-search-api.mjs';

test('Keyless multi-source search fuses web + OpenAlex + GitHub, strips SSRF targets, and skips CAPTCHA challenges without anti-bot bypass', async () => {
  const mockFetch = async (url) => {
    const u = String(url);
    if (u.startsWith('https://www.so.com/s')) {
      return new Response([
        '<html><head><title>2027届 法学 校园招聘_360搜索</title></head><body>',
        '<li class="res-list"><h3 class="res-title"><a href="https://www.so.com/link?m=abc" data-mdurl="https://www.ncss.cn/student/jobs/law2027">2027届法律合规校园招聘专场 - 国家大学生就业服务平台</a></h3><p class="res-desc">面向法学、知识产权本科及硕士应届毕业生。</p></li>',
        '<li class="res-list"><h3 class="res-title"><a href="http://127.0.0.1:8080/internal" data-mdurl="http://127.0.0.1:8080/internal">SSRF 内网陷阱</a></h3><p class="res-desc">必须被过滤</p></li>',
        '</body></html>',
      ].join(''), { status: 200 });
    }
    if (u.startsWith('https://api.openalex.org/works')) {
      return Response.json({
        results: [{
          display_name: 'Empirical Study of Legal Compliance in Corporate Governance',
          publication_year: 2025,
          cited_by_count: 19,
          primary_location: { landing_page_url: 'https://doi.org/10.1234/law.2025.01', source: { display_name: 'Law Review' } },
        }],
      });
    }
    if (u.startsWith('https://api.github.com/search/repositories')) {
      return Response.json({
        items: [{ full_name: 'openlaw/contract-review-kit', description: 'Open source contract checklist' }],
      });
    }
    if (u.endsWith('/robots.txt')) {
      return new Response('User-agent: *\nAllow: /\n', { status: 200 });
    }
    return new Response('<html><head><title>2027 法务校招详情</title></head><body><article>' + '法务合规校招岗位职责与法考A证要求。'.repeat(12) + '</article></body></html>', { status: 200 });
  };

  const engine = createFirecrawlLocalEngine({
    env: { FIRECRAWL_LOCAL_BROWSER: 'never' },
    fetchImpl: mockFetch,
    lookupImpl: async (host) => [{ address: host === '127.0.0.1' ? '127.0.0.1' : '93.184.216.34' }],
  });

  try {
    const res = await runUnifiedWebSearch({
      query: '2027届 法学 校园招聘',
      scope: 'jobs',
      limit: 6,
      scrapeTopK: 1,
      firecrawlEngine: engine,
      fetchImpl: mockFetch,
    });
    assert.equal(res.ok, true);
    assert.ok(res.items.length >= 3);
    assert.ok(!res.items.some(i => i.url.includes('127.0.0.1')), 'SSRF localhost links must be strictly filtered');
    assert.equal(res.items[0].url, 'https://www.ncss.cn/student/jobs/law2027');
    assert.equal(res.items[0].trustTier, 'A_OFFICIAL');
    assert.match(res.items[0].markdownExcerpt, /法务合规校招岗位职责/);
  } finally {
    await engine.close();
  }
});

test('Challenge page in one search adapter silently degrades to OpenAlex/GitHub with zero bypass attempt', async () => {
  let challengeHits = 0;
  const mockFetch = async (url) => {
    const u = String(url);
    if (u.startsWith('https://www.so.com/s')) {
      challengeHits++;
      return new Response('<html><head><title>安全验证 - 请完成验证码</title></head><body></body></html>', { status: 200 });
    }
    if (u.startsWith('https://api.openalex.org/institutions')) {
      return Response.json({
        results: [{ display_name: 'The University of Hong Kong', homepage_url: 'https://www.hku.hk', country_code: 'HK', works_count: 150000 }],
      });
    }
    if (u.startsWith('https://api.openalex.org/works')) {
      return Response.json({ results: [] });
    }
    return new Response(null, { status: 429 });
  };

  const engine = createFirecrawlLocalEngine({
    env: { FIRECRAWL_LOCAL_BROWSER: 'never' },
    fetchImpl: mockFetch,
    lookupImpl: async () => [{ address: '93.184.216.34' }],
  });
  try {
    const out = await engine.search({ query: 'University of Hong Kong Master admission', limit: 5 });
    assert.equal(out.httpStatus, 200);
    assert.equal(challengeHits, 1, 'Must never retry or solve CAPTCHA pages');
    assert.equal(out.body.data.web[0].url, 'https://www.hku.hk/');
    assert.equal(classifyDomainTrustTier('https://admissions.hku.hk/tpg').trustTier, 'A_OFFICIAL');
  } finally {
    await engine.close();
  }
});

test('Live keyless search recalls real Chinese campus recruitment and overseas official university pages in <8s', async () => {
  const engine = createFirecrawlLocalEngine({ env: { FIRECRAWL_LOCAL_BROWSER: 'never' } });
  try {
    const t0 = Date.now();
    const cnRes = await runUnifiedWebSearch({
      query: '2027届 临床医学 校园招聘',
      scope: 'jobs',
      limit: 5,
      scrapeTopK: 0,
      firecrawlEngine: engine,
    });
    assert.equal(cnRes.ok, true);
    assert.ok(cnRes.items.length >= 3, `Expected >=3 live Chinese recall items, got ${cnRes.items.length}`);
    assert.ok(Date.now() - t0 < 8500);

    const enRes = await runUnifiedWebSearch({
      query: 'HKU Master of Laws official admission requirements',
      scope: 'abroad',
      limit: 5,
      scrapeTopK: 0,
      firecrawlEngine: engine,
    });
    assert.equal(enRes.ok, true);
    assert.ok(enRes.items.length >= 3, `Expected >=3 live overseas official items, got ${enRes.items.length}`);
    assert.ok(enRes.items.some(i => i.url.includes('hku.hk')), 'Expected official hku.hk domain in top results');
  } finally {
    await engine.close();
  }
});
