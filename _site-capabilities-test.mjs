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
  await page.addInitScript(() => {
    localStorage.setItem('course-compass-v1', JSON.stringify({
      profile: {
        school: '临江大学',
        major: '汉语言文学',
        grade: '大三',
        graduationDate: '2028-06',
        degree: 'bachelor',
        weeklyHours: 8,
        courses: [{ name: '现代汉语', status: '已通过' }],
        achievements: [{ title: '全国大学生数学建模竞赛', type: '竞赛', desc: '国家级一等奖', verified: true }],
        selfSkills: ['python'],
        saved: true
      },
      paths: ['liuxue', 'jiuye'],
      jobs: { targetReqIds: [], savedIds: [] },
      abroadPrefs: { savedIds: [] }
    }));
  });

  await page.goto(`${base}/#capabilities`, { waitUntil: 'domcontentloaded' });
  const frame = await (await page.locator('[data-capability-frame]').elementHandle()).contentFrame();
  await frame.waitForSelector('#basic-school', { timeout: 30000 });
  assert.equal(await frame.locator('#basic-school').inputValue(), '临江大学');
  assert.equal(await frame.evaluate(() => getComputedStyle(document.querySelector('#sidebar')).display), 'none');
  assert.equal(await frame.locator('#basic-gpa').count(), 1);

  const markers = [
    ['evidence', '.cc-ws-stepper'],
    ['jobs', '.cc-atlas'],
    ['roadmap', '.cc-section'],
    ['abroad', '.cc-abroad-tabs'],
    ['comps', '.cc-comp-card'],
    ['paths', '.path-opt'],
    ['intel', 'h1'],
    ['conflict', 'h1'],
    ['tech', '.tech-h']
  ];
  for (const [module, selector] of markers) {
    await page.locator(`[data-capability-tab="${module}"]`).click();
    await frame.waitForSelector(selector, { state: 'attached', timeout: 12000 });
  }
  assert.equal(await frame.locator('.tech-h').count() >= 10, true);
  assert.equal(pageErrors.length, 0, pageErrors.join('\n'));

  await page.locator('[data-capability-tab="comps"]').click();
  await frame.waitForSelector('.cc-comp-card', { state: 'attached' });
  assert.equal(await frame.locator('.cc-comp-card').count(), 97);
  await page.locator('[data-capability-tab="paths"]').click();
  await frame.waitForSelector('.path-opt', { state: 'attached' });
  assert.equal(await frame.locator('.path-opt').count(), 4);

  await page.goto(`${base}/#comps`, { waitUntil: 'domcontentloaded' });
  const entry = page.locator('.capability-hub-entry');
  await entry.waitFor();
  assert.match(await entry.innerText(), /97 项完整竞赛库/);
  await context.close();
  console.log('PASS site capabilities smoke test');
} finally {
  await browser.close();
  await new Promise((resolve) => server.close(resolve));
}
