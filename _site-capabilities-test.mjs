import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = fileURLToPath(new URL('./site/', import.meta.url));
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gz': 'application/gzip'
};

const server = createServer(async (request, response) => {
  const pathname = decodeURIComponent((request.url || '/').split('?')[0]);
  if (pathname.startsWith('/api/') || pathname.startsWith('/employment/')) {
    response.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
    response.end('{"error":"STATIC_TEST_HOST"}');
    return;
  }
  const relative = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const file = normalize(join(root, relative));
  if (!file.startsWith(normalize(root))) {
    response.writeHead(403).end();
    return;
  }
  try {
    const body = await readFile(file);
    response.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream' });
    response.end(body);
  } catch {
    response.writeHead(404).end('Not found');
  }
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const { port } = server.address();
const base = `http://127.0.0.1:${port}`;
const browser = await chromium.launch({
  headless: true,
  ...(process.env.PLAYWRIGHT_CHANNEL ? { channel: process.env.PLAYWRIGHT_CHANNEL } : {})
});

try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: 'zh-CN' });
  const page = await context.newPage();
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));

  await page.goto(`${base}/#profile`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-resume-input]', { state: 'attached' });
  assert.equal(await page.locator('.profile-academic-card').isVisible(), true);
  assert.equal(await page.locator('.profile-schedule-card').isVisible(), true);
  assert.equal(await page.locator('details .profile-schedule-card').count(), 0);
  assert.equal(await page.locator('[data-action="profile-history"]').count(), 1);
  assert.equal(await page.locator('[data-action="profile-export"]').count(), 1);
  assert.equal(await page.locator('[data-action="profile-import"]').count(), 1);
  assert.equal(await page.locator('[data-action="profile-account"]').count(), 1);

  await page.locator('[data-engine-profile-field="gpa"]').fill('86.5');
  await page.locator('[data-engine-profile-field="gpa"]').press('Tab');
  await page.locator('[data-engine-profile-field="rank"]').fill('12');
  await page.locator('[data-engine-profile-field="rank"]').press('Tab');
  await page.locator('[data-engine-profile-field="rankTotal"]').fill('60');
  await page.locator('[data-engine-profile-field="rankTotal"]').press('Tab');
  await page.locator('[data-schedule-form] [name="title"]').fill('期末集中考试');
  await page.locator('[data-schedule-form]').evaluate((form) => form.requestSubmit());
  await page.waitForSelector('.profile-schedule-item');
  assert.match(await page.locator('.profile-schedule-item').first().innerText(), /期末集中考试/);
  const savedAdvanced = await page.evaluate(() => JSON.parse(localStorage.getItem('course-compass-v1') || '{}').profile || {});
  assert.equal(savedAdvanced.gpa, 86.5);
  assert.equal(savedAdvanced.rank, 12);
  assert.equal(savedAdvanced.schedules?.length, 1);

  const resume = [
    '张三', '求职意向：数据分析实习生', '教育背景',
    '临江大学 汉语言文学 本科 2024.09 - 2028.06',
    '实习经历', '江苏为恒智能科技有限公司 数据分析实习生 2025.06 - 2025.09',
    '负责 SQL 数据清洗与可视化。',
    '获奖情况：2024 全国大学生数学建模竞赛 国家级一等奖；2025 蓝桥杯全国软件大赛 省级一等奖'
  ].join('\n');
  await page.locator('[data-resume-input]').setInputFiles({ name: 'resume.txt', mimeType: 'text/plain', buffer: Buffer.from(resume, 'utf8') });
  await page.locator('[data-resume-note].success').waitFor({ timeout: 15000 });
  await page.evaluate(() => { location.hash = 'evidence'; });
  await page.waitForSelector('.evidence-saved-row');
  assert.equal(await page.locator('.evidence-saved-type').filter({ hasText: '竞赛' }).count(), 2);

  await page.evaluate(() => { location.hash = 'jobs'; });
  await page.waitForSelector('.job-card');
  const firstMenuTrigger = page.locator('.library-menu-trigger').first();
  const triggerBox = await firstMenuTrigger.boundingBox();
  await page.mouse.move(5, 260);
  await page.mouse.move(triggerBox.x + triggerBox.width / 2, triggerBox.y + triggerBox.height / 2, { steps: 4 });
  await page.waitForSelector('.library-menu.is-open .library-menu-panel a');
  const firstMenuLink = page.locator('.library-menu.is-open .library-menu-panel a').first();
  const menuLinkBox = await firstMenuLink.boundingBox();
  await page.mouse.move(menuLinkBox.x + menuLinkBox.width / 2, menuLinkBox.y + menuLinkBox.height / 2);
  await page.waitForTimeout(80);
  assert.equal(await page.locator('.library-menu').first().evaluate(menu => menu.classList.contains('is-open')), true);
  await page.mouse.move(5, 260);
  await page.waitForTimeout(260);
  assert.equal(await page.locator('.library-menu').first().evaluate(menu => menu.classList.contains('is-open')), false);
  await page.locator('[data-job-view="overview"]').click();
  await page.waitForSelector('.career-atlas-grid');
  assert.equal(await page.locator('.career-category-tags button span').evaluateAll((labels) => new Set(labels.map((label) => label.textContent.trim())).size), 21);
  assert.ok(await page.locator('.direction-other-chip').isVisible());
  assert.match(await page.locator('.direction-other-chip').innerText(), /其他岗位/);
  assert.equal(await page.locator('.career-direction-card').count() >= 22, true);
  const libraryHierarchy = await page.evaluate(() => {
    const pageTitle = document.querySelector('.module-header h1');
    const recommendationTitle = document.querySelector('.recommendation-panel h2');
    return {
      pageTitle: parseFloat(getComputedStyle(pageTitle).fontSize),
      recommendationTitle: parseFloat(getComputedStyle(recommendationTitle).fontSize)
    };
  });
  assert.ok(libraryHierarchy.recommendationTitle < libraryHierarchy.pageTitle * 0.6);
  const workspaceDensity = await page.evaluate(() => {
    const header = document.querySelector('.module-header');
    const tabs = document.querySelector('.catalog-view-tabs');
    const recommendation = document.querySelector('.recommendation-panel');
    const overview = document.querySelector('.catalog-overview');
    return {
      headerToTabs: Math.round(tabs.getBoundingClientRect().top - header.getBoundingClientRect().bottom),
      tabsToRecommendation: Math.round(recommendation.getBoundingClientRect().top - tabs.getBoundingClientRect().bottom),
      overviewGap: parseFloat(getComputedStyle(overview).rowGap)
    };
  });
  assert.ok(workspaceDensity.headerToTabs <= 20, `header/tabs gap ${workspaceDensity.headerToTabs}`);
  assert.ok(workspaceDensity.tabsToRecommendation <= 20, `tabs/recommendation gap ${workspaceDensity.tabsToRecommendation}`);
  assert.ok(workspaceDensity.overviewGap <= 24, `overview gap ${workspaceDensity.overviewGap}`);
  await page.locator('[data-job-direction-search]').fill('科研');
  const researchMatches = page.locator('[data-direction-item]:visible');
  assert.ok(await researchMatches.count() >= 1);
  assert.equal(await researchMatches.evaluateAll((items) => items.every((item) => item.dataset.directionLabel.includes('科研'))), true);
  await page.locator('[data-job-direction-search]').fill('');
  assert.ok(await page.locator('.career-direction-card').count() >= 22);
  assert.ok(await page.locator('[data-native-job-preferences]').isVisible());
  const reliabilityCard = page.locator('.career-direction-card').filter({ hasText: '测试与可靠性' });
  const reliabilityPrimary = reliabilityCard.locator('[data-job-direction-role="primary"]');
  await reliabilityPrimary.scrollIntoViewIfNeeded();
  await reliabilityPrimary.focus();
  const scrollBeforePreference = await page.evaluate(() => Math.round(scrollY));
  await page.keyboard.press('Enter');
  await page.waitForTimeout(120);
  const preferenceUpdate = await page.evaluate(() => ({
    scrollY: Math.round(scrollY),
    focusLabel: document.activeElement?.getAttribute('aria-label')
  }));
  assert.ok(Math.abs(preferenceUpdate.scrollY - scrollBeforePreference) <= 2);
  assert.equal(preferenceUpdate.focusLabel, '主方向：测试与可靠性');
  await page.locator('.career-category-tags button').first().click();
  await page.waitForSelector('.job-card');
  assert.notEqual((await page.evaluate(() => catalogState.jobs.direction)), 'all');
  await page.locator('[data-job-category="all"]').click();
  await page.locator('[data-job-view="overview"]').click();
  await page.waitForSelector('.career-direction-card');
  await page.locator('.career-direction-card [data-job-direction-filter]:not([disabled])').first().click();
  await page.waitForSelector('.job-card');
  await page.locator('[data-job-view="overview"]').click();
  await page.waitForSelector('.career-direction-card');
  await page.locator('.career-direction-card').filter({ hasText: '教学、教研与心理发展' }).locator('.career-category-tags button').filter({ hasText: '教育培训' }).first().click();
  await page.waitForSelector('.job-card');
  const scopedFilter = await page.evaluate(() => ({ category: catalogState.jobs.category, direction: catalogState.jobs.direction }));
  assert.deepEqual(scopedFilter, { category: '教育培训', direction: 'education' });
  assert.ok(await page.locator('.job-card').count() >= 1);
  await page.locator('[data-job-category="all"]').click();
  await page.waitForSelector('.job-card');
  await page.locator('[data-job-view="overview"]').click();
  await page.waitForSelector('.career-direction-card');
  await page.locator('.career-direction-card [data-job-direction-filter]:not([disabled])').first().click();
  await page.waitForSelector('.job-card');
  const targetTitle = (await page.locator('.job-card .module-row-main b').first().innerText()).trim();
  await page.locator('.job-card').first().click();
  await page.waitForSelector('.eight-dim-grid');
  assert.ok(await page.locator('.eight-dim-item').count() >= 8);
  assert.ok(await page.locator('.native-practice-section').isVisible());
  assert.ok(await page.locator('[data-job-compare]').isVisible());
  assert.ok(await page.locator('[data-ai-job-explain]').isVisible());
  await page.locator('[data-job-compare]').click();
  await page.locator('[data-target-job]').click();
  await page.locator('.detail-drawer .drawer-close').click();
  await page.locator('[data-job-view="list"]').click();
  await page.waitForSelector('.native-job-compare');
  assert.ok(await page.locator('.native-job-compare .compare-row').count() >= 5);

  await page.evaluate(() => { location.hash = 'comps'; });
  await page.waitForSelector('.competition-card');
  assert.equal(await page.locator('.competition-card').count(), 97);
  assert.ok(await page.locator('[data-comp-major]').isVisible());
  assert.ok(await page.locator('[data-comp-path]').count() >= 4);
  assert.equal(await page.locator('.filter-group-label').count(), 2);
  assert.ok(await page.locator('.competition-skill-tags span').count() >= 10);

  await page.evaluate(() => { location.hash = 'paths'; });
  await page.waitForSelector('[data-path-choice="job"]');
  const abroadPath = page.locator('[data-path-choice="abroad"]');
  if (await abroadPath.getAttribute('aria-pressed') === 'true') await abroadPath.click({ force: true });
  const jobPath = page.locator('[data-path-choice="job"]');
  if (await jobPath.getAttribute('aria-pressed') !== 'true') await jobPath.click({ force: true });
  await page.evaluate(() => { location.hash = 'roadmap'; });
  await page.waitForSelector('.native-roadmap-panel');
  assert.match(await page.locator('.native-roadmap-panel h2').innerText(), new RegExp(targetTitle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.ok(await page.locator('.native-roadmap-task').count() >= 1);

  await page.evaluate(() => { location.hash = 'abroad'; });
  await page.waitForSelector('.program-card');
  assert.ok(await page.locator('.native-abroad-lookup').isVisible());
  await page.locator('.program-card').first().click();
  await page.waitForSelector('.detail-drawer:not([hidden])');
  assert.ok(await page.locator('.native-abroad-advanced, .program-advanced-note').isVisible());
  await page.locator('.detail-drawer .drawer-close').click();

  await page.evaluate(() => { location.hash = 'intel'; });
  await page.waitForSelector('.native-intel-list');
  assert.ok(await page.locator('.native-intel-card').count() >= 1);
  assert.ok(await page.locator('.intel-digest-grid').isVisible());

  await page.evaluate(() => { location.hash = 'conflict'; });
  await page.waitForSelector('.dynamic-conflict-panel');
  assert.ok(await page.locator('.weekly-load-panel').isVisible());
  assert.ok(await page.locator('.uncertainty-panel').isVisible());

  await page.evaluate(() => { location.hash = 'tech'; });
  await page.waitForSelector('.native-tech-details');
  assert.equal(await page.locator('.native-tech-details > details').count(), 7);

  const shell = await page.evaluate(() => ({
    iframes: document.querySelectorAll('iframe').length,
    legacyCenter: document.body.textContent.includes('完整能力中心')
  }));
  assert.equal(shell.iframes, 0);
  assert.equal(shell.legacyCenter, false);
  assert.equal(pageErrors.length, 0, pageErrors.join('\n'));

  await context.close();
  console.log('PASS integrated site capabilities smoke test');
} finally {
  await browser.close();
  await new Promise((resolve) => server.close(resolve));
}
