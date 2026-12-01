import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { assertOfficialPostgradUrl, assertZeroPii } from './_postgrad-contract.mjs';
import { evaluatePostgradSafety, redactPostgradPii } from './_postgrad-cleaner.mjs';

const DEFAULT_REGISTRY_URL = new URL('./docs/sdd/postgrad/college-feeds-registry.json', import.meta.url);

export function loadCollegeFeedsRegistry(file = DEFAULT_REGISTRY_URL) {
  const parsed = JSON.parse(readFileSync(file, 'utf8'));
  return Array.isArray(parsed) ? parsed : (parsed.feeds || []);
}

const NOTICE_CLASSIFIERS = [
  { type: 'subject_change', re: /(?:初试科目调整|自命题.*改考|改考\s*408|初试专业课变更|考试科目变更|调整.*招生专业目录)/i },
  { type: 'publicity_list', re: /(?:拟录取名单公示|复试成绩及拟录取|推免生拟录取公示|推免接收名单|一志愿复试名单)/i },
  { type: 'transfer_notice', re: /(?:调剂公告|调剂复试办法|接收调剂|调剂缺额|调剂系统开放)/i },
  { type: 'pre_tuimian', re: /(?:预推免|推免生预报名|接收推荐免试|推免复试通知|推免招生简章)/i },
  { type: 'summer_camp', re: /(?:夏令营|优秀大学生暑期|暑期学校|暑期学术营|取消夏令营)/i },
  { type: 'retest_rule', re: /(?:复试录取工作办法|复试细则|复试分数线|招生简章|专业目录)/i },
];

export function classifyCollegeNotice(title = '', body = '') {
  const combined = `${title}\n${body}`;
  for (const rule of NOTICE_CLASSIFIERS) {
    if (rule.re.test(combined)) return rule.type;
  }
  return 'general_notice';
}

export function extractNoticeLinksFromHtml(html, baseUrl) {
  const found = [];
  const seen = new Set();
  const re = /<a\b[^>]*href\s*=\s*["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let match;
  while ((match = re.exec(String(html || '')))) {
    const rawHref = match[1].trim();
    const text = match[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    if (!rawHref || text.length < 4) continue;
    let resolved;
    try {
      resolved = new URL(rawHref, baseUrl).href;
    } catch {
      continue;
    }
    if (seen.has(resolved)) continue;
    const kind = classifyCollegeNotice(text, '');
    const isAttachment = /\.(?:pdf|xlsx?|docx?|csv)(?:[?#]|$)/i.test(resolved);
    if (kind === 'general_notice' && !isAttachment) continue;
    seen.add(resolved);
    const dateMatch = text.match(/(202\d[-/.年]\d{1,2}[-/.月]\d{1,2})/);
    const cleanTitle = redactPostgradPii(text).slice(0, 140);
    if (!evaluatePostgradSafety(cleanTitle).safe) continue;
    found.push({
      title: cleanTitle,
      url: resolved,
      noticeType: kind,
      isAttachment,
      observedDate: dateMatch ? dateMatch[1].replace(/[年/.]/g, '-').replace(/月/g, '-').replace(/日/g, '') : null,
    });
  }
  return found.slice(0, 40);
}

export async function watchCollegeFeeds({
  feeds = null,
  fetchImpl = fetch,
  etagCache = new Map(),
  limit = 10,
  politeDelayMs = 250,
  timeoutMs = 8000,
  dryRun = false,
} = {}) {
  const list = (feeds || loadCollegeFeedsRegistry()).slice(0, limit);
  const results = [];
  const hostLastHit = new Map();

  for (const feed of list) {
    assertOfficialPostgradUrl(feed.feedUrl, 'collegeFeed/feedUrl');
    if (dryRun) {
      results.push({
        universityId: feed.universityId,
        collegeName: feed.collegeName,
        majorFamily: feed.majorFamily,
        feedUrl: feed.feedUrl,
        status: 'dry_run_ok',
        notices: [],
      });
      continue;
    }
    const host = new URL(feed.feedUrl).hostname;
    const prevHit = hostLastHit.get(host) || 0;
    const wait = Math.max(0, politeDelayMs - (Date.now() - prevHit));
    if (wait > 0) await new Promise(r => setTimeout(r, wait));
    hostLastHit.set(host, Date.now());

    const headers = { 'User-Agent': 'CourseCompassPoliteWatcher/1.0 (+edu-public-index)' };
    const cached = etagCache.get(feed.feedUrl);
    if (cached?.etag) headers['If-None-Match'] = cached.etag;
    if (cached?.lastModified) headers['If-Modified-Since'] = cached.lastModified;

    try {
      const res = await fetchImpl(feed.feedUrl, { headers, signal: AbortSignal.timeout(timeoutMs) });
      if (res.status === 304) {
        results.push({ ...feed, status: 'not_modified', notices: [] });
        continue;
      }
      if (!res.ok) {
        results.push({ ...feed, status: 'http_' + res.status, notices: [] });
        continue;
      }
      const html = await res.text();
      const bodyHash = createHash('sha256').update(html).digest('hex').slice(0, 16);
      const etag = res.headers?.get?.('etag') || null;
      const lastModified = res.headers?.get?.('last-modified') || null;
      if (cached?.bodyHash === bodyHash) {
        results.push({ ...feed, status: 'unchanged_hash', notices: [] });
        continue;
      }
      etagCache.set(feed.feedUrl, { etag, lastModified, bodyHash });
      const notices = extractNoticeLinksFromHtml(html, feed.feedUrl);
      assertZeroPii(notices, 'CollegeWatcherNotices');
      results.push({
        universityId: feed.universityId,
        collegeName: feed.collegeName,
        majorFamily: feed.majorFamily,
        feedUrl: feed.feedUrl,
        status: 'ok',
        notices,
      });
    } catch (err) {
      results.push({
        universityId: feed.universityId,
        collegeName: feed.collegeName,
        majorFamily: feed.majorFamily,
        feedUrl: feed.feedUrl,
        status: 'fetch_error',
        error: err?.message || 'network_error',
        notices: [],
      });
    }
  }

  return {
    scanned: results.length,
    totalNotices: results.reduce((sum, r) => sum + (r.notices?.length || 0), 0),
    results,
  };
}
