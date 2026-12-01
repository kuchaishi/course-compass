import { assertZeroPii } from './_postgrad-contract.mjs';
import { evaluatePostgradSafety, redactPostgradPii, simhash64Text } from './_postgrad-cleaner.mjs';

/**
 * Verified Open-Source Postgrad Repositories Whitelist (CONST-PGR-01 & CONST-PGR-04)
 * Strictly open-licensed student community repos — zero commercial copyright scraping!
 */
export const VERIFIED_POSTGRAD_REPOS = [
  {
    id: 'shenyanpai_summer_2026',
    owner: 'shenyanpai',
    repo: 'awesome-summer-camp-2026',
    track: 'baoyan',
    licenseHint: 'MIT/Open',
    url: 'https://github.com/shenyanpai/awesome-summer-camp-2026',
  },
  {
    id: 'shenyanpai_pre_2026',
    owner: 'shenyanpai',
    repo: 'awesome-pre-recommend-2026',
    track: 'baoyan',
    licenseHint: 'MIT/Open',
    url: 'https://github.com/shenyanpai/awesome-pre-recommend-2026',
  },
  {
    id: 'cs_baoyan_ddl',
    owner: 'CS-BAOYAN',
    repo: 'CS-BAOYAN-DDL',
    track: 'baoyan',
    licenseHint: 'MIT',
    url: 'https://github.com/CS-BAOYAN/CS-BAOYAN-DDL',
  },
  {
    id: 'bupt_kaoyan_open',
    owner: 'ningzimu',
    repo: 'See_you_in_BUPT',
    track: 'kaoyan',
    licenseHint: 'CC-BY-4.0',
    url: 'https://github.com/ningzimu/See_you_in_BUPT',
  },
  {
    id: 'sustech_feiyue_domestic',
    owner: 'SUSTechapplication',
    repo: 'SUSTechapplication.github.io',
    track: 'both',
    licenseHint: 'Open',
    url: 'https://github.com/SUSTechapplication/SUSTechapplication.github.io',
  },
];

const REPO_ALLOW_SET = new Set(VERIFIED_POSTGRAD_REPOS.map(r => `${r.owner}/${r.repo}`.toLowerCase()));

export function isVerifiedPostgradRepo(owner, repo) {
  return REPO_ALLOW_SET.has(`${String(owner || '')}/${String(repo || '')}`.toLowerCase());
}

/**
 * Parses open-source Baoyan DDL markdown pipe tables (e.g. | 院校 | 学院 | 阶段 | 截止日期 | 链接 |)
 */
export function parseOpenBaoyanDdlMarkdown(markdown, sourceUrl) {
  const lines = String(markdown || '').split(/\r?\n/);
  const items = [];
  for (const line of lines) {
    if (!line.includes('|')) continue;
    const cells = line.replace(/^\s*\||\|\s*$/g, '').split('|').map(c => c.trim());
    if (cells.length < 3 || cells.every(c => /^:?-{2,}:?$/.test(c))) continue;
    const joined = cells.join(' ');
    if (/^(?:院校|学校|高校)\s/.test(joined) || !evaluatePostgradSafety(joined).safe) continue;
    const dateMatch = joined.match(/(202\d[-/.]\d{1,2}[-/.]\d{1,2})/);
    const linkMatch = joined.match(/https?:\/\/[^\s)>"']+/);
    const stage = /预推免/.test(joined) ? 'pre_tuimian' : /九推/.test(joined) ? 'sept_tuimian' : 'summer_camp';
    const cleanSchool = redactPostgradPii(cells[0]).replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').trim();
    const cleanCollege = redactPostgradPii(cells[1] || '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').trim();
    if (!cleanSchool || cleanSchool.length < 2) continue;
    items.push({
      school: cleanSchool.slice(0, 40),
      college: cleanCollege.slice(0, 60),
      stage,
      deadlineDate: dateMatch ? dateMatch[1].replace(/[/.]/g, '-') : null,
      noticeUrl: linkMatch ? linkMatch[0] : sourceUrl,
      simhash64: simhash64Text(`${cleanSchool}|${cleanCollege}|${stage}|${dateMatch?.[1] || ''}`),
    });
  }
  assertZeroPii(items, 'OpenBaoyanDdlItems');
  return items;
}

/**
 * Parses multi-application domestic Baoyan/Kaoyan student retrospectives from Feiyue manuals,
 * binding multiple camp outcomes of one anonymous senior via `applicantGroupId`.
 */
export function parseDomesticFeiyueCases(markdown, { defaultProgramId, majorFamily = 'cs', sourceUrl, verifiedAt = '2026-11-30' }) {
  const cleanMd = redactPostgradPii(String(markdown || ''));
  if (!evaluatePostgradSafety(cleanMd).safe) return [];
  const groupHash = simhash64Text(cleanMd.slice(0, 260)).slice(0, 10);
  const applicantGroupId = `pg_grp_${groupHash}`;

  const tier = /清北|清华|北大|C9/i.test(cleanMd) ? 'c9'
    : /985/.test(cleanMd) ? '985'
    : /211/.test(cleanMd) ? '211'
    : /双一流/.test(cleanMd) ? 'double_first_class'
    : 'provincial_key';
  const rankMatch = cleanMd.match(/(?:排名|rk|rank)\s*[:：]?\s*(\d+(?:\.\d+)?)\s*%/i);
  const rankPercent = rankMatch ? Math.min(100, Math.max(0.5, Number(rankMatch[1]))) : null;
  const cet6Match = cleanMd.match(/(?:六级|cet-?6)\s*[:：]?\s*([4-6]\d{2})/i);
  const cet6Score = cet6Match ? Number(cet6Match[1]) : null;

  const lines = cleanMd.split(/\r?\n/).filter(l => /[-*•|]/.test(l) && /(?:优营|候补|WL|入营|未入营|被刷|铁offer|拟录取|一志愿|调剂)/i.test(l));
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!evaluatePostgradSafety(line).safe) continue;
    const isKaoyan = /统考|初试|一志愿|调剂|408/.test(line);
    let outcome = isKaoyan ? 'kaoyan_first_admitted' : 'baoyan_iron_offer';
    if (!isKaoyan) {
      if (/未入营|初审被刷|bar|拒信|挂初审/i.test(line)) outcome = 'baoyan_bar_rejected';
      else if (/优营被鸽|超发未录/.test(line)) outcome = 'baoyan_youying_pigeoned';
      else if (/候补|wl|鸽穿递补/i.test(line)) outcome = 'baoyan_waitlist_admitted';
      else if (/面试被刷|机试挂|复试未过/.test(line)) outcome = 'baoyan_camp_rejected_at_retest';
    } else {
      if (/复试被刷|差额淘汰/.test(line)) outcome = 'kaoyan_retest_eliminated';
      else if (/调剂/.test(line)) outcome = 'kaoyan_transfer_admitted';
    }
    const initMatch = line.match(/(?:初试|总分)\s*[:：]?\s*([2-4]\d{2})/);
    const sh = simhash64Text(`${defaultProgramId}|${outcome}|${line}`);
    out.push({
      id: `pgc_fy_${sh.slice(0, 12)}_${i}`,
      applicantGroupId,
      programId: defaultProgramId,
      track: isKaoyan ? 'kaoyan' : 'baoyan',
      cycleYear: 2026,
      outcome,
      undergradTier: tier,
      undergradTag: tier === 'c9' ? 'C9理工高校' : tier === '985' ? '985高校' : tier === '211' ? '211高校' : '双非重点一本',
      undergradMajor: majorFamily,
      majorFamily,
      rankPercent,
      cet6Score,
      kaoyanInitScore: initMatch ? Number(initMatch[1]) : null,
      kaoyanSubScores: null,
      waitlistNote: /候补|wl|鸽穿/i.test(line) ? line.slice(0, 90) : null,
      highlights: ['开源飞跃手册脱敏复盘'],
      keyTakeaway: line.replace(/^[-*•|\s]+/, '').slice(0, 160),
      sourceChannel: 'feiyue_manual',
      sourceUrl,
      simhash64: sh,
      verifiedAt,
    });
  }
  assertZeroPii(out, 'ParsedFeiyueDomesticCases');
  return out;
}

export async function syncVerifiedOpenRepos({ fetchImpl = fetch, dryRun = false, timeoutMs = 8000 } = {}) {
  const summaries = [];
  for (const repo of VERIFIED_POSTGRAD_REPOS) {
    if (!isVerifiedPostgradRepo(repo.owner, repo.repo)) continue;
    if (dryRun) {
      summaries.push({ id: repo.id, status: 'dry_run_ok', ddlCount: 0 });
      continue;
    }
    const rawUrl = `https://raw.githubusercontent.com/${repo.owner}/${repo.repo}/main/README.md`;
    try {
      const res = await fetchImpl(rawUrl, {
        headers: { 'User-Agent': 'CourseCompassOpenRepoSync/1.0' },
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!res.ok) {
        summaries.push({ id: repo.id, status: 'http_' + res.status, ddlCount: 0 });
        continue;
      }
      const md = await res.text();
      const ddls = repo.track === 'baoyan' ? parseOpenBaoyanDdlMarkdown(md, repo.url) : [];
      summaries.push({ id: repo.id, status: 'ok', ddlCount: ddls.length, ddls: ddls.slice(0, 30) });
    } catch (err) {
      summaries.push({ id: repo.id, status: 'fetch_error', error: err?.message || 'network_error', ddlCount: 0 });
    }
  }
  return summaries;
}
