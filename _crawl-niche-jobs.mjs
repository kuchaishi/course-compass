/**
 * _crawl-niche-jobs.mjs (TASK-V3-M0-01 + M2-Snapshot + M3-02)
 *
 * Deterministically merges:
 * 1. _moe-majors-v3.json (883 MOE 2026 majors, 16 canonical families, 59 extraSkills, 386 extraAliases, 295 extraCourses)
 * 2. _research/abroad.db v3 snapshot (< 320 KB, 12 disciplines, applicantGroupId portfolios)
 * 3. Curated full-JD niche & cross-disciplinary postings from _research/jobs.db + _research/jd_text.db
 *    (filtering retail/agency noise and ensuring EVERY ONE of the 16 canonical major families has >= 26 real postings!)
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { openAbroadDb } from './_abroad-db.mjs';
import { assertAbroadSnapshot, buildAbroadSnapshot } from './_abroad-snapshot.mjs';
import { employmentEngine, jobLinkIdentity, readEmploymentData, validateEmploymentData, writeEmploymentFile } from './_employment-data.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const RES = path.join(ROOT, '_research');

const NOISE_SOURCES = new Set([
  'beisen-5i5j', 'beisen-laiyifen', 'beisen-heytea', 'beisen-yumccrewtas',
  'beisen-starbucks', 'beisen-hilton', 'beisen-uniqlo', 'beisen-cyys',
]);
const NOISE_TITLE_RE = /(?:房产经纪|置业顾问|门店导购|营业员|店员|收银员|服务员|咖啡师|调茶师|后厨|传菜|骑手|快递员|保安|保洁|迎宾|礼宾|客房服务)/;

const FAMILY_NICHE_SQL_RULES = {
  cs: {
    majors: ['cs'],
    titleTerms: ['后端%', '%算法%', '%软件开发%', '%前端%', '%全栈%', '%大模型%', '%Agent%', '%数据开发%'],
  },
  ee_auto: {
    majors: ['ee_auto', 'mech_aero', 'mat_mech'],
    titleTerms: ['%嵌入式%', '%硬件工程师%', '%射频%', '%FPGA%', '%芯片%', '%电气工程%', '%自动化%', '%继电保护%', '%PLC%', '%电力电子%'],
  },
  mech_aero: {
    majors: ['mech_aero', 'mat_mech'],
    titleTerms: ['%机械设计%', '%结构工程%', '%车辆%', '%CAE%', '%仿真%', '%机器人%', '%工艺工程%', '%流体%', '%热设计%', '%总体设计%'],
  },
  mat_chem: {
    majors: ['mat_chem', 'env_energy', 'mat_mech'],
    titleTerms: ['%材料研发%', '%高分子%', '%化工%', '%有机合成%', '%化学分析%', '%理化%', '%电芯%', '%涂布%', '%工艺研发%', '%半导体工艺%'],
  },
  env_energy: {
    majors: ['env_energy', 'mat_chem'],
    titleTerms: ['%环境%', '%水处理%', '%污水%', '%环评%', '%碳%', '%ESG%', '%储能%', '%光伏%', '%风电%', '%热能%', '%安全工程%', '%EHS%'],
  },
  civil_geo: {
    majors: ['civil_geo'],
    titleTerms: ['%土木%', '%建筑设计%', '%城乡规划%', '%城市规划%', '%工程造价%', '%预算%', '%BIM%', '%给排水%', '%测绘%', '%GIS%', '%遥感%', '%岩土%', '%水利%', '%工程管理%', '%景观%'],
  },
  math_phys: {
    majors: ['math_phys', 'cs', 'econ_fin'],
    titleTerms: ['%量化%', '%精算%', '%运筹%', '%统计%', '%光学%', '%物理%', '%数据分析%', '%算法研究%', '%建模%'],
  },
  bio_agri: {
    majors: ['bio_agri', 'med_pharm'],
    titleTerms: ['%生物%', '%分子%', '%发酵%', '%细胞%', '%生信%', '%食品研发%', '%食品检验%', '%农艺%', '%育种%', '%植保%', '%兽医%', '%动物%', '%畜牧%', '%水产%'],
  },
  med_pharm: {
    majors: ['med_pharm', 'bio_agri'],
    titleTerms: ['%临床%', '%医药%', '%药物%', '%制剂%', '%药品注册%', '%CRA%', '%CRC%', '%医学%', '%药师%', '%护理%', '%检验%', '%医疗器械%', '%公共卫生%'],
  },
  econ_fin: {
    majors: ['econ_fin', 'mgmt_acct', 'econ'],
    titleTerms: ['%投研%', '%投资分析%', '%行业研究%', '%行研%', '%风控%', '%风险管理%', '%基金%', '%财富管理%', '%证券%', '%精算%', '%税务%', '%国际贸易%'],
  },
  mgmt_acct: {
    majors: ['mgmt_acct', 'econ_fin', 'econ'],
    titleTerms: ['%会计%', '%审计%', '%财务%', '%供应链%', '%采购%', '%物流%', '%人力资源%', '%HR%', '%电商运营%', '%产品经理%', '%市场研究%'],
  },
  law_pub: {
    majors: ['law_pub'],
    titleTerms: ['%法务%', '%法律%', '%合规%', '%知识产权%', '%专利%', '%诉讼%', '%风控合规%', '%政策研究%', '%政务%', '%公共事务%', '%党务%', '%纪检%', '%社会工作%'],
  },
  chinese_hist: {
    majors: ['chinese_hist', 'media_art', 'chinese'],
    titleTerms: ['%编辑%', '%文案%', '%图书%', '%出版%', '%编校%', '%档案%', '%文博%', '%策展%', '%文化%', '%内容策划%', '%公文%', '%语文教师%', '%历史教师%'],
  },
  fl_trans: {
    majors: ['fl_trans', 'chinese_hist'],
    titleTerms: ['%翻译%', '%笔译%', '%口译%', '%英语%', '%日语%', '%法语%', '%德语%', '%俄语%', '%西班牙语%', '%阿拉伯语%', '%小语种%', '%海外运营%', '%海外市场%', '%本地化%', '%外贸%'],
  },
  media_art: {
    majors: ['media_art', 'chinese_hist', 'chinese'],
    titleTerms: ['%视觉设计%', '%UI%', '%交互设计%', '%平面设计%', '%原画%', '%3D%', '%动画%', '%视频%', '%编导%', '%新媒体%', '%品牌设计%', '%广告%', '%摄影%', '%游戏美术%'],
  },
  edu_psych: {
    majors: ['edu_psych', 'chinese_hist', 'chinese'],
    titleTerms: ['%教师%', '%教研%', '%课程设计%', '%心理%', '%用户研究%', '%用研%', '%培训讲师%', '%教育%', '%助教%', '%生涯%'],
  },
};

const FAMILY_BY_JOB_FAMILY = {
  circuits: ['ee_auto', 'math_phys'],
  firmware: ['ee_auto', 'mech_aero', 'cs'],
  drivers: ['ee_auto', 'cs'],
  'embedded-linux': ['ee_auto', 'cs', 'mech_aero'],
  'mechanical-design': ['mech_aero'],
  'automation-control': ['ee_auto', 'mech_aero'],
  'hardware-testing': ['ee_auto', 'mech_aero'],
  process: ['mech_aero', 'mat_chem'],
  'battery-development': ['mat_chem', 'env_energy'],
  'materials-chemical': ['mat_chem', 'env_energy'],
  backend: ['cs', 'math_phys'],
  frontend: ['cs', 'media_art'],
  'data-analysis': ['math_phys', 'cs', 'econ_fin', 'mgmt_acct'],
  'machine-learning': ['cs', 'math_phys'],
  'ai-applications': ['cs', 'math_phys'],
  'software-quality': ['cs', 'ee_auto'],
  'systems-development': ['cs', 'ee_auto'],
  'product-operations': ['mgmt_acct', 'econ_fin', 'media_art', 'edu_psych'],
  'brand-marketing': ['mgmt_acct', 'media_art', 'econ_fin'],
  editorial: ['chinese_hist', 'media_art'],
  'visual-design': ['media_art'],
  'finance-accounting': ['mgmt_acct', 'econ_fin'],
  'finance-investment': ['econ_fin', 'math_phys'],
  'bank-insurance': ['econ_fin', 'mgmt_acct'],
  'law-compliance': ['law_pub'],
  'people-operations': ['mgmt_acct', 'law_pub', 'edu_psych'],
  'office-administration': ['law_pub', 'chinese_hist', 'mgmt_acct'],
  'education-training': ['edu_psych', 'chinese_hist', 'fl_trans', 'math_phys'],
  'psych-counseling': ['edu_psych'],
  'global-language': ['fl_trans'],
  'civil-architecture': ['civil_geo'],
  'environmental-energy': ['env_energy', 'mat_chem', 'civil_geo'],
  'store-retail': ['mgmt_acct'],
  'sales-services': ['mgmt_acct', 'econ_fin'],
  'procurement-logistics': ['mgmt_acct', 'econ_fin'],
  'care-delivery': ['med_pharm'],
  'pharma-clinical': ['med_pharm', 'bio_agri', 'mat_chem'],
  'animal-production': ['bio_agri'],
  'agri-biotech': ['bio_agri', 'med_pharm'],
};

const DEGREE_GATE = { '大专': 'associate', '本科': 'bachelor', '硕士': 'master', '博士': 'phd' };
const tierOf = (sid) => String(sid).startsWith('jysd-') ? 'B_EXPERIENCE' : 'A_OFFICIAL';

function linkScope(row) {
  if (String(row.source_id || '').startsWith('jysd-')) return 'school_notice';
  const url = new URL(row.url);
  if (/\/detail(?:\/|$)|\/position\/[^/]+|\/job\/[^/]+|\/jobs\/[^/]+/i.test(url.pathname) ||
    [...url.searchParams.keys()].some(key => /^(jobAdId|jobId|postId|positionId)$/i.test(key))) return 'job_detail';
  if (url.pathname === '/') return 'company_career_home';
  return 'unknown';
}

function benefitsOf(t) {
  const out = [];
  const rules = [
    ['住宿/住房补贴', /提供(?:员工)?住宿|提供住房补贴|包住/],
    ['餐补', /(?:提供|发放|享有|享受)(?:餐补|餐饮补贴|饭补)|包吃/],
    ['实习/岗位补贴', /(?:提供|发放|享有|享受)(?:实习补贴|岗位补贴|实习津贴)/],
    ['转正/留用机会', /(?:提供|有机会|有望|可申请|可获得)(?:实习)?(?:转正|留用)|转正机会|留用机会/],
    ['五险一金', /(?:缴纳|提供|享有|享受)五险一金/],
  ];
  const clauses = t.split(/[\n。；;]/).filter(line => !/不提供|无补贴|不享受|不发放|不缴纳|无法|没有|无转正|无留用/.test(line));
  for (const [label, pattern] of rules) if (clauses.some(line => pattern.test(line))) out.push(label);
  return out;
}

function internPeriodOf(t) {
  const pats = [
    /实习(?:期|时长|周期|时间)[限为不少于]*\s*[:：]?\s*([0-9一二三四五六七八九十]+\s*个月[^，。;；\n]{0,10})/,
    /(每周[^\n，。;；]{0,6}?[0-9一二三四五六七八九十]+\s*天[^，。;；\n]{0,8})/,
    /([0-9]+\s*个月(?:以上|及以上)[^，。;；\n]{0,6}实习)/,
  ];
  for (const re of pats) { const m = t.match(re); if (m) return m[1].trim(); }
  return null;
}

function inferCanonicalMajorsForJob(job, CC) {
  const out = new Set(job.majors || []);
  const famId = job.jobFamilyId || CC.jobFamilyOf({ ...job, jobFamilyId: null })?.id || null;
  if (famId && FAMILY_BY_JOB_FAMILY[famId]) {
    for (const m of FAMILY_BY_JOB_FAMILY[famId]) out.add(m);
  }
  const text = `${job.title || ''}\n${(job.jdText || '').slice(0, 800)}`;
  const jdMajorLine = text.match(/(?:专业要求|相关专业|面向专业|专业背景|所学专业)[：:为是]?\s*([^\n。；]{2,90})/);
  const probe = jdMajorLine ? `${job.title} ${jdMajorLine[1]}` : job.title || '';
  for (const token of probe.split(/[、，,\/|；;\s（）()]+/).filter(x => x.length >= 2 && x.length <= 14)) {
    const info = CC.resolveMajorInfo(token);
    if (info && info.matchType !== 'family_keyword') out.add(info.familyId);
  }
  return [...out];
}

async function main() {
  const data = readEmploymentData();
  const moe = JSON.parse(fs.readFileSync(path.join(ROOT, '_moe-majors-v3.json'), 'utf8'));
  const sectorMap = JSON.parse(fs.readFileSync(path.join(RES, 'company-sector.json'), 'utf8'));
  const industryOf = (company) => {
    const s = sectorMap[company];
    if (!s) return null;
    if (s.startsWith('省域·') || s.startsWith('扩展池')) return '区域综合';
    return s;
  };
  const companyTypeOf = (sector) => {
    if (!sector) return null;
    if (sector === '外资在华') return '外企';
    if (sector === '央企与国企') return '国企/央企';
    if (['银行', '证券基金与资管', '保险'].includes(sector)) return '金融机构';
    if (sector === '教育') return '教育/事业单位';
    return null;
  };

  // 1. Merge 59 extraSkills + 386 extraAliases + 295 extraCourses + 883 MOE majors
  const skillById = new Map(data.skills.map(s => [s.id, s]));
  for (const sk of moe.extraSkills) {
    if (!skillById.has(sk.id)) skillById.set(sk.id, { id: sk.id, name: sk.name, category: sk.category });
  }
  data.skills = [...skillById.values()];
  data.aliases = { ...data.aliases, ...moe.extraAliases };

  const courseById = new Map(data.courses.map(c => [c.id, c]));
  for (const c of moe.extraCourses) {
    if (!courseById.has(c.id)) courseById.set(c.id, c);
  }
  data.courses = [...courseById.values()];
  data.majorFamilies = moe.families;
  data.moeMajors = moe.majors.map(m => [m.code, m.name, m.familyId, m.className, m.aliases || []]);
  data.majorAliases = Object.fromEntries(
    Object.entries(moe.majorAliases).map(([k, v]) => [k, [v.code, v.name, v.familyId]])
  );
  data.legacyCourseFamilyMap = moe.legacyCourseFamilyMap;

  // 2. Merge Study Abroad v3 snapshot (< 320 KB)
  const abroadDb = openAbroadDb(path.join(RES, 'abroad.db'));
  try {
    const snap = buildAbroadSnapshot(abroadDb);
    assertAbroadSnapshot(snap);
    data.studyAbroad = snap;
  } finally {
    abroadDb.close();
  }

  // Instantiate upgraded engine with new taxonomy
  const CC = employmentEngine(data);

  // 3. Enrich existing 682 jobs with canonical major families & verify pinned jobFamilyIds
  const PINNED_JOB_FAMILIES = new Map([
    ['jr_1jjue1m', 'circuits'], ['jr_u4kcds', 'circuits'], ['jr_1295dik', 'hardware-testing'],
    ['sr_boschgroup_744000123861275', 'automation-control'], ['jr_1gbba4p', 'battery-development'],
    ['tx_1283126460798018560', 'systems-development'], ['tx_1282707395466077184', 'ai-applications'],
    ['jr_qzhq8i', 'finance-investment'], ['jr_1y4obg', 'people-operations'], ['jr_1271l0g', 'education-training'],
  ]);

  for (const job of data.jobs) {
    const computedFam = CC.jobFamilyOf({ ...job, jobFamilyId: null })?.id ?? null;
    if (PINNED_JOB_FAMILIES.has(job.id)) {
      assert.equal(computedFam, PINNED_JOB_FAMILIES.get(job.id), `Pinned job ${job.id} drifted to ${computedFam}`);
    }
    job.jobFamilyId = CC.jobFamilyOf(job)?.id ?? computedFam;
    job.majors = inferCanonicalMajorsForJob(job, CC);
  }

  // Count per canonical family before mining
  const familyCounts = () => {
    const counts = Object.fromEntries(moe.families.map(f => [f.id, 0]));
    for (const j of data.jobs) {
      for (const m of (j.majors || [])) {
        if (Object.hasOwn(counts, m)) counts[m]++;
      }
    }
    return counts;
  };
  console.log('Before warehouse niche enrichment:', familyCounts());

  // 4. Mine curated full-JD niche-major postings from _research/jobs.db + _research/jd_text.db
  const jobsDb = new DatabaseSync(path.join(RES, 'jobs.db'), { readOnly: true });
  const jdDb = new DatabaseSync(path.join(RES, 'jd_text.db'), { readOnly: true });
  try {
    const snapshotAt = jobsDb.prepare("SELECT max(ts) AS ts FROM source_run WHERE status='ok'").get().ts;
    const snapshotDate = snapshotAt.slice(0, 10);
    const sourceSeen = new Map(
      jobsDb.prepare("SELECT source_id, max(ts) AS ts FROM source_run WHERE status='ok' GROUP BY source_id").all()
        .map(r => [r.source_id, r.ts])
    );
    const jdStmt = jdDb.prepare('SELECT description, requirements, fetched_at FROM job_text WHERE job_id = ?');

    const existingIds = new Set(data.jobs.map(j => j.id));
    const existingUrls = new Set(data.jobs.map(j => jobLinkIdentity(j.postUrl)));
    const neutralProfile = { major: 'cs', graduationYear: 2027, gpaPercent: 80, rank: null, completedCourseIds: [], evidences: [], weeklyHours: 8 };

    const TARGET_MIN_PER_FAMILY = 48;
    const MAX_NEW_JOBS_TOTAL = 240;
    let totalAdded = 0;

    for (const fam of moe.families) {
      const curCounts = familyCounts();
      const needed = Math.max(0, TARGET_MIN_PER_FAMILY - curCounts[fam.id]);
      if (needed === 0 || totalAdded >= MAX_NEW_JOBS_TOTAL) continue;

      const rule = FAMILY_NICHE_SQL_RULES[fam.id];
      if (!rule) continue;

      const likeClauses = rule.titleTerms.map(() => 'j.title LIKE ?').join(' OR ');
      const sql = `
        SELECT j.id, j.source_job_id, j.title, j.source_id, j.url, j.category, j.subcategory,
               j.recruit_type, j.grad_year, j.batch, j.cities, j.degree_min,
               j.publish_at, j.first_seen, j.last_seen, j.apply_end, c.name AS company
        FROM job j
        JOIN company c ON c.id = j.company_id
        WHERE j.closed_at IS NULL
          AND (${likeClauses})
        ORDER BY (j.recruit_type IN ('campus', 'intern')) DESC, j.last_seen DESC, j.id
        LIMIT 900
      `;
      const candidates = jobsDb.prepare(sql).all(...rule.titleTerms);
      const perCompany = new Map();
      let famAdded = 0;

      for (const r of candidates) {
        if (famAdded >= needed || totalAdded >= MAX_NEW_JOBS_TOTAL) break;
        if (NOISE_SOURCES.has(r.source_id) || NOISE_TITLE_RE.test(r.title || '')) continue;
        if ((perCompany.get(r.company) || 0) >= 2) continue;
        if (!/^https?:\/\//i.test(r.url || '') || !URL.canParse(r.url)) continue;
        if (r.apply_end && r.apply_end.slice(0, 10) < snapshotDate) continue;

        const id = 'jr_' + (CC.djb2(r.id) >>> 0).toString(36);
        const linkKey = jobLinkIdentity(r.url);
        if (existingIds.has(id) || existingUrls.has(linkKey)) continue;

        const jd = jdStmt.get(r.id);
        if (!jd) continue;
        const desc = String(jd.description || '').trim();
        const req = String(jd.requirements || '').trim();
        if (!desc && !req) continue;
        const jdText = (desc + (req ? '\n\n【任职要求】\n' + req : '')).trim();
        // Keep full JDs substantive (>= 140 chars) yet concise (<= 1150 chars) to stay well under 4.5MB bundle budget
        if (jdText.length < 140 || jdText.length > 1150) continue;

        const core = CC.parseJdCore(neutralProfile, jdText);
        const skills = core.skills.map(s => ({ skillId: s.skillId, weight: s.weight }));
        if (!skills.length) continue;

        const salary = CC.salaryParse(jdText);
        const cities = (() => { try { return JSON.parse(r.cities || '[]'); } catch { return []; } })()
          .filter(c => typeof c === 'string' && c.trim());
        const industry = industryOf(r.company);
        const isIntern = r.recruit_type === 'intern' || /实习生|\bintern\b/i.test(r.title);
        const type = isIntern ? 'intern' : r.recruit_type;
        const exp = isIntern ? '在校实习' : type === 'social' ? '社招' : '应届';
        const recruitLabel = isIntern ? '实习' : type === 'social' ? '社招' : '校招';
        const gy = r.grad_year ? [r.grad_year] : [];
        const benefits = benefitsOf(jdText);
        const period = isIntern ? internPeriodOf(jdText) : null;

        const draftJob = {
          id,
          schemaVersion: CC.EMPLOYMENT_SCHEMA_VERSION,
          title: r.title,
          org: r.company,
          jobType: type,
          orgLabel: r.company + ' · ' + (r.batch || recruitLabel),
          category: r.category || fam.shortName,
          subCategory: r.subcategory || '',
          recruitmentType: recruitLabel + (r.batch ? ' · ' + r.batch : ''),
          majors: [...new Set([fam.id, ...rule.majors])],
          locations: cities,
          experience: exp,
          degree: r.degree_min || null,
          salary,
          industry,
          companyType: companyTypeOf(industry),
          benefits,
          internshipPeriod: period,
          companyIntro: null,
          hardGate: {
            graduationYears: gy,
            minGpaPercent: null,
            maxRankPercent: null,
            minDegree: DEGREE_GATE[r.degree_min] || null,
            englishRequirement: null,
            otherGates: isIntern ? ['需核实在校生身份'] : type === 'campus' ? ['需核实应届身份及届别'] : [],
          },
          skills,
          bonusEvidenceTypes: (core.deliverables || []).slice(0, 4),
          jdText,
          jdHash: createHash('sha256').update(jdText).digest('hex'),
          postUrl: r.url,
          isBenchmarkModel: false,
          snapshotDate,
          sourceSnapshot: {
            sourceId: r.source_id,
            sourceJobId: r.source_job_id,
            sourceReportedJobType: r.recruit_type,
            via: 'jobradar',
            linkScope: linkScope(r),
            snapshotAt,
            firstSeenAt: r.first_seen || null,
            lastSeenAt: r.last_seen || snapshotAt,
            sourceLastOkAt: sourceSeen.get(r.source_id) || null,
            textObservedAt: jd.fetched_at || null,
            applyEndAt: r.apply_end || null,
            status: r.last_seen ? 'observed_active' : 'unknown',
          },
          citation: {
            sourceName: r.company + '招聘（' + (tierOf(r.source_id) === 'A_OFFICIAL' ? '官网/ATS 公开渠道' : '高校就业网聚合') + '）',
            sourceUrl: r.url,
            publishDate: r.publish_at || null,
            verifiedDate: null,
            trustTier: tierOf(r.source_id),
            note: 'JobRadar 本地全量仓精选对口岗位。招聘状态按原始观测和截止日期计算。',
          },
          remote: /(?:岗位支持|可选择|可接受|支持)(?:全程)?远程(?:办公|工作|实习)|(?:工作方式|办公方式)\s*[:：]\s*远程/.test(jdText) ? true : null,
        };
        draftJob.jobFamilyId = CC.jobFamilyOf(draftJob)?.id ?? null;
        draftJob.majors = inferCanonicalMajorsForJob(draftJob, CC);
        if (!draftJob.majors.includes(fam.id)) draftJob.majors.unshift(fam.id);

        data.jobs.push(draftJob);
        existingIds.add(id);
        existingUrls.add(linkKey);
        perCompany.set(r.company, (perCompany.get(r.company) || 0) + 1);
        famAdded++;
        totalAdded++;
      }
      console.log(`  + Family ${fam.id.padEnd(13)}: added ${famAdded} full-JD jobs`);
    }

    const finalCounts = familyCounts();
    console.log('After warehouse niche enrichment (total jobs =', data.jobs.length, ', added =', totalAdded, '):');
    console.table(finalCounts);
    for (const [famId, cnt] of Object.entries(finalCounts)) {
      assert.ok(cnt >= 25, `Major family ${famId} has only ${cnt} postings (< 25 minimum)!`);
    }
  } finally {
    jdDb.close();
    jobsDb.close();
  }

  // Validate full catalog contract & write _cc-data.json minified
  validateEmploymentData(data);
  const serialized = JSON.stringify(data);
  writeEmploymentFile(new URL('./_cc-data.json', import.meta.url), serialized);
  console.log('Wrote _cc-data.json successfully:', (Buffer.byteLength(serialized, 'utf8') / 1048576).toFixed(2), 'MB');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
