import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, resolve, sep } from 'node:path';
import { chromium } from 'playwright';
import { createCourseCompassServer } from './_serve.mjs';
import { runPostgradCrawl } from './_crawl-postgrad.mjs';

const temporary = mkdtempSync(join(tmpdir(), 'cc-postgrad-e2e-'));
const postgradDbPath = join(temporary, 'postgrad.db');
await runPostgradCrawl({ dbPath: postgradDbPath, seedOnly: true });

const server = createCourseCompassServer({
  identityDbPath: join(temporary, 'identity.sqlite'),
  postgradDbPath,
  webSearchFn: async ({ query, scope }) => ({
    ok: true,
    query,
    scope,
    fetchedAt: '2026-12-01T00:00:00Z',
    items: [
      {
        title: '中国农业大学动物医学院2027年接收推免生与统考招生目录通知',
        url: 'https://yz.cau.edu.cn/art/2026/10/12/art_41740_1001.html',
        domain: 'yz.cau.edu.cn',
        trustTier: 'A_OFFICIAL',
        snippet: '2027年兽医专硕全日制计划招收42人，含校内宿舍保障，一志愿保护。',
        markdownExcerpt: '2027年兽医专硕全日制计划招收42人（推免接收14人，统考净剩28人），复试差额比1:1.25。',
      },
    ],
  }),
});
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const origin = `http://127.0.0.1:${server.address().port}`;

let browser;
const pageErrors = [];
try {
  // 1. Server API & Security Contract Checks
  const ovRes = await fetch(`${origin}/api/postgrad/overview`, { headers: { Origin: origin } });
  assert.equal(ovRes.status, 200);
  const ov = await ovRes.json();
  assert.equal(ov.source, 'warehouse');
  assert.ok(ov.counts.programs >= 320, `Expected >=320 warehouse programs, got ${ov.counts.programs}`);
  assert.ok(ov.counts.cases >= 440, `Expected >=440 warehouse cases, got ${ov.counts.cases}`);

  // Cross-origin forbidden check
  const crossRes = await fetch(`${origin}/api/postgrad/overview`, {
    headers: { Origin: 'https://evil.example.com', 'Sec-Fetch-Site': 'cross-site' },
  });
  assert.equal(crossRes.status, 403);

  // Non-loopback header forwarded check on crawl/trigger
  const fwdRes = await fetch(`${origin}/api/postgrad/crawl/trigger`, {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json', 'X-Forwarded-For': '8.8.8.8' },
    body: JSON.stringify({ dryRun: true }),
  });
  assert.equal(fwdRes.status, 403);

  // Live probe endpoint
  const probeRes = await fetch(`${origin}/api/postgrad/probe-live`, {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: '中国农业大学 动物医学院 兽医', track: 'kaoyan' }),
  });
  assert.equal(probeRes.status, 200);
  const probeData = await probeRes.json();
  assert.equal(probeData.items[0].trustTier, 'A_OFFICIAL');

  // Grounded cold email & retest kit API endpoints (anti-hallucination verification)
  const coldRes = await fetch(`${origin}/api/postgrad/llm/cold-email`, {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      programId: 'pgp_cs_bupt_081200_0',
      profile: {
        school: '北京邮电大学', major: '软件工程', rank: 12, rankTotal: 100,
        courses: [{ name: '数据结构', status: '已通过' }],
        evidences: [{ id: 'ev_101', title: '分布式缓存系统课设', description: '高并发读写模块', verified: true, metrics: [] }],
      },
    }),
  });
  assert.equal(coldRes.status, 200);
  const coldJson = await coldRes.json();
  assert.ok(coldJson.markdown.includes('[待补充实测数据]') && coldJson.markdown.includes('代表作'));
  console.log('POSTGRAD_API_SECURITY_AND_CONTRACTS_OK');

  // 2. Playwright Headless Browser Full User Journey E2E (Desktop + Mobile)
  browser = await chromium.launch(process.env.CC_BROWSER_PATH
    ? { executablePath: process.env.CC_BROWSER_PATH }
    : process.platform === 'win32' ? { channel: 'msedge' } : {});
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
  await context.route('**/*', route => route.request().url().startsWith(origin + '/')
    ? route.continue() : route.fulfill({ status: 200, body: '' }));
  const page = await context.newPage();
  page.on('pageerror', err => pageErrors.push(err.message));

  await page.goto(origin, { waitUntil: 'domcontentloaded' });

  // Journey A: Non-tuimian undergrad (东莞理工学院, Rank 1/120) — honest zero-misguidance check!
  await page.evaluate(() => {
    state.profile.school = '东莞理工学院';
    state.profile.major = '机械工程';
    state.profile.rank = 1;
    state.profile.rankTotal = 120;
    state.profile.gpa = 89.2;
    state.profile.saved = true;
    state.paths = ['baoyan', 'kaoyan'];
    state.postgrad.modeTouched = false;
    save();
    render();
  });
  await page.locator('#sidebar .nav-item[data-module="paths"]').click();
  await page.locator('[data-action="diag-tab"][data-path="baoyan"]').click();
  const diagText = await page.locator('#diag-main').innerText();
  assert.ok(diagText.includes('本校暂不设推免名额'), 'Diagnosis must honestly flag non-tuimian university instead of hardcoded 8%');

  // Navigate to 保研·考研库 -> should auto-route to Kaoyan mode for non-tuimian school!
  await page.locator('#sidebar .nav-item[data-module="postgrad"]').click();
  await page.waitForSelector('.cc-pg-modebtn.on');
  assert.equal(await page.evaluate(() => state.postgrad.mode), 'kaoyan');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, 'Desktop overflow on postgrad kaoyan');

  // Filter guaranteed dorm & min net quota >= 10, open detail, switch to escape pod, check score decomposer
  await page.locator('[data-action="pg-quick-filter"][data-key="onlyGuaranteedDorm"]').click();
  await page.locator('[data-action="pg-quick-filter"][data-key="minNetQuota10"]').click();
  await page.locator('[data-action="pg-ky-detail"]').first().click();
  await page.waitForSelector('#pg-kaoyan-detail');
  const escapeBtn = page.locator('[data-action="pg-ky-escape-switch"]').first();
  if (await escapeBtn.count()) {
    await escapeBtn.click();
  } else {
    await page.locator('#pg-kaoyan-detail [data-action="pg-ky-primary"]').click();
  }
  await page.locator('[data-action="pg-ky-tab"][data-tab="decompose"]').click();
  assert.ok((await page.locator('#view').innerText()).includes('四科目标分数动态拆解器'));

  // Test Live College Probe UI
  await page.locator('[data-action="pg-toggle-probe"]').click();
  await page.locator('#pg-live-probe-form input[name="query"]').fill('中国农业大学 动物医学院 兽医');
  await page.locator('#pg-live-probe-form button[type="submit"]').click();
  await page.waitForFunction(() => document.querySelector('#view')?.innerText.includes('中国农业大学动物医学院'));

  // Journey B: Borderline 211 CS student (北京邮电大学, Rank 22/100) -> Dual-Hedge Sandbox + Conflict Chart sync!
  await page.evaluate(() => {
    state.profile.school = '北京邮电大学';
    state.profile.major = '软件工程';
    state.profile.rank = 22;
    state.profile.rankTotal = 100;
    state.profile.gpa = 86.5;
    state.postgrad.modeTouched = false;
    save();
    render();
  });
  assert.equal(await page.evaluate(() => state.postgrad.mode), 'dual_hedge', 'Borderline 211 student should auto-activate dual_hedge mode');
  await page.locator('[data-action="pg-dual-add"]').first().click();
  await page.locator('#sidebar .nav-item[data-module="conflict"]').click();
  const conflictPostgradCount = await page.locator('[data-postgrad-deadline]').count();
  assert.ok(conflictPostgradCount >= 3, `Expected >=3 postgrad milestones synced into conflict chart, got ${conflictPostgradCount}`);

  // Journey C: Baoyan Workspace (5 sub-tabs + portfolio modal + 12-item checklist)
  await page.locator('#sidebar .nav-item[data-module="postgrad"]').click();
  await page.locator('[data-action="pg-mode"][data-mode="baoyan"]').click();
  await page.locator('.cc-abroad-tabs [data-action="pg-by-tab"][data-tab="batches"]').click();
  await page.locator('[data-action="pg-by-detail"]').first().click();
  await page.waitForSelector('#pg-baoyan-detail');
  await page.locator('[data-action="pg-by-tab"][data-tab="cases"]').click();
  const portfolioBtn = page.locator('[data-action="pg-open-portfolio"]').first();
  if (await portfolioBtn.count()) {
    await portfolioBtn.click();
    await page.waitForSelector('.cc-modal-backdrop');
    await page.locator('[data-action="cc-close-modal"]').click();
  }
  await page.locator('[data-action="pg-by-tab"][data-tab="labs"]').click();
  await page.locator('[data-action="pg-toggle-check12"]').first().click();
  await page.locator('[data-action="pg-by-tab"][data-tab="board"]').click();
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, 'Desktop overflow on postgrad baoyan');

  // Mobile Viewport Layout Overflow Check (390x844) across all 3 modes
  const mobileCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  await mobileCtx.route('**/*', route => route.request().url().startsWith(origin + '/')
    ? route.continue() : route.fulfill({ status: 200, body: '' }));
  const mobile = await mobileCtx.newPage();
  mobile.on('pageerror', err => pageErrors.push(err.message));
  await mobile.goto(origin, { waitUntil: 'domcontentloaded' });
  await mobile.evaluate(() => { state.module = 'postgrad'; render(); });
  for (const m of ['baoyan', 'kaoyan', 'dual_hedge']) {
    await mobile.locator(`[data-action="pg-mode"][data-mode="${m}"]`).click();
    assert.equal(
      await mobile.evaluate(() => document.documentElement.scrollWidth > innerWidth),
      false,
      `Mobile 390px horizontal overflow in postgrad mode: ${m}`
    );
  }
  assert.deepEqual(pageErrors, [], `Unexpected browser page errors: ${pageErrors.join('; ')}`);
  console.log('POSTGRAD_E2E_ALL_JOURNEYS_OK');
} finally {
  await browser?.close();
  server.closeAllConnections?.();
  await new Promise((res, rej) => server.close(err => err ? rej(err) : res()));
  const target = resolve(temporary);
  if (target.startsWith(resolve(tmpdir()) + sep) && basename(target).startsWith('cc-postgrad-e2e-')) {
    rmSync(target, { recursive: true, force: true });
  }
}
