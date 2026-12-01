import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  assertLogicalAdmissionStats,
  assertOfficialPostgradUrl,
  assertPostgradShape,
  assertZeroPii,
} from './_postgrad-contract.mjs';
import { openPostgradDb } from './_postgrad-db.mjs';
import { buildCoreUniversitiesSeed, SPECIAL_TRACKS_SEED } from './_postgrad-seed-universities.mjs';
import { assertPostgradSnapshot, buildPostgradSnapshot } from './_postgrad-snapshot.mjs';

function runContractTests() {
  const universities = buildCoreUniversitiesSeed();
  assert.ok(universities.length >= 65, 'Should seed at least 65 representative domestic universities');
  for (const u of universities) {
    assertPostgradShape('PgUniversity', u);
  }
  for (const s of SPECIAL_TRACKS_SEED) {
    assertPostgradShape('PgSpecialTrack', s);
  }

  // Verify non-tuimian benchmark exists
  const nonTm = universities.find(u => u.id === 'u_dgut');
  assert.equal(nonTm?.hasTuimianQual, false);
  assert.equal(nonTm?.estTuimianRateHigh, 0);

  // Verify Zero-PII gate catches 15-digit candidate ID, 18-digit ID card, phone, and raw name fields
  assert.throws(
    () => assertZeroPii({ note: '考生编号 100034110000189 拟录取' }),
    /DETECTED_15_DIGIT_CANDIDATE_ID/
  );
  assert.throws(
    () => assertZeroPii({ note: '身份证 11010820030516123X' }),
    /DETECTED_18_DIGIT_ID_CARD/
  );
  assert.throws(
    () => assertZeroPii({ note: '联系手机 13812345678' }),
    /DETECTED_MOBILE_PHONE/
  );
  assert.throws(
    () => assertZeroPii({ note: '考生姓名：张三 初试380' }),
    /DETECTED_RAW_CANDIDATE_NAME_OR_ID_FIELD/
  );

  // Verify official URL gate blocks commercial / non-official domains
  const thu = universities.find(u => u.id === 'u_thu');
  assertOfficialPostgradUrl('https://www.cs.tsinghua.edu.cn/info/1089/5621.htm', 'url', thu);
  assertOfficialPostgradUrl('https://yz.chsi.com.cn/zsml/queryAction.do', 'url', thu);
  assert.throws(
    () => assertOfficialPostgradUrl('https://www.baoyandao-commercial-example.com/list', 'url', thu),
    /must belong to an official/
  );

  // Verify logical admission stats gate
  assert.throws(
    () => assertLogicalAdmissionStats({
      id: 'bad_stats',
      catalogTotalQuota: 30,
      actualTuimianAdmitted: 15,
      admittedScoreMin: 380,
      admittedScoreMedian: 360,
      admittedScoreP75: 375,
      admittedScoreMax: 400,
    }),
    /score quantiles must satisfy/
  );

  // Verify SQLite STRICT roundtrip & snapshot builder
  const tmpDir = mkdtempSync(join(tmpdir(), 'cc-pgr-m0-'));
  try {
    const db = openPostgradDb(join(tmpDir, 'postgrad.db'));
    try {
      const prog = {
        id: 'pgp_bupt_scs_085404',
        schemaVersion: '1.0',
        universityId: 'u_bupt',
        collegeName: '计算机学院（国家示范性软件学院）',
        majorCode: '085404',
        majorName: '计算机技术',
        degreeType: 'prof_master',
        majorFamily: 'cs',
        crossMajorAllowed: 'same_discipline_group',
        durationYears: 3,
        tuitionRmbPerYear: 8000,
        dormPolicy: 'guaranteed',
        estRentRmbPerYear: 0,
        stipendRmbPerYear: 6000,
        officialCollegeUrl: 'https://scs.bupt.edu.cn/zsjy/yjszs.htm',
        verifiedAt: '2026-11-30',
      };
      const batch = {
        id: 'byb_bupt_085404_2027_pre',
        programId: prog.id,
        intakeYear: 2027,
        stage: 'pre_tuimian',
        seasonMode: 'active_selection',
        youyingValidity: 'iron_offer',
        tierRankBar: { c9: 0.45, '985': 0.35, '211': 0.18, double_first_class: 0.18, provincial_key: 0.05, blockedTiers: [] },
        minCet6Score: 425,
        codingTestPolicy: 'ccf_csp_replaceable',
        assessmentFormat: ['机试或CCF-CSP认证抵免', '综合专业面试', '英语听说测试'],
        openDate: '2026-08-25',
        deadlineDate: '2026-09-12',
        campStartDate: '2026-09-18',
        campEndDate: '2026-09-20',
        officialNoticeUrl: 'https://scs.bupt.edu.cn/zsjy/yjszs.htm',
        policyQuote: '接收优秀应届本科毕业生免试攻读硕士学位研究生，通过复试考核合格者直接进入拟录取名单。',
        corroborationCount: 2,
        verifiedAt: '2026-11-30',
      };
      const kaoyan = {
        id: 'kya_bupt_085404_2026',
        programId: prog.id,
        examYear: 2026,
        subjPoliticsCode: '101',
        subjLangCode: '201',
        subjMathOrPro1Code: '301',
        subjPro2Code: '408',
        subjPro2Name: '计算机学科专业基础',
        isNationalUnifiedPro: true,
        subjectChangedRecent: false,
        subjectChangeNote: null,
        prereqCourseTags: ['math_calculus', 'math_linear_algebra', 'math_prob_stat', 'prog_basic', 'cs_core'],
        catalogTotalQuota: 145,
        actualTuimianAdmitted: 72,
        netUnifiedQuota: 73,
        nationalScoreLine: 273,
        collegeRetestLine: 326,
        admittedScoreMin: 331,
        admittedScoreMedian: 356,
        admittedScoreP75: 371,
        admittedScoreMax: 412,
        retestCandidateCount: 96,
        firstChoiceAdmittedCnt: 73,
        retestRatio: 1.32,
        initVsRetestWeight: '70:30',
        firstChoiceProtection: 'strong',
        acceptsTransferUsual: false,
        transferLockHours: null,
        escapePodProgramIds: [],
        officialSourceUrl: 'https://yzb.bupt.edu.cn/',
        sourceQuote: '全日制计算机技术专业统考剩余招生计划73人，严格保护第一志愿合格生源。',
        verifiedAt: '2026-11-30',
      };
      const posCase = {
        id: 'pgc_bupt_ky_pos_01',
        applicantGroupId: null,
        programId: prog.id,
        track: 'kaoyan',
        cycleYear: 2026,
        outcome: 'kaoyan_first_admitted',
        undergradTier: 'provincial_key',
        undergradTag: '华北省属重点一本理工',
        undergradMajor: '软件工程',
        majorFamily: 'cs',
        rankPercent: 28,
        cet6Score: 468,
        kaoyanInitScore: 358,
        kaoyanSubScores: '政69 英一72 数一108 408:109',
        waitlistNote: null,
        highlights: ['1项蓝桥杯省一', '机试AC 3/4题逆袭提分'],
        keyTakeaway: '北邮统考408不歧视双非本科，初试过中位线+复试机试稳定发挥即可稳录。',
        sourceChannel: 'github_open',
        sourceUrl: 'https://github.com/ningzimu/See_you_in_BUPT',
        simhash64: '1a2b3c4d5e6f7081',
        verifiedAt: '2026-11-30',
      };
      const negCase = {
        id: 'pgc_bupt_by_neg_01',
        applicantGroupId: 'grp_applicant_01',
        programId: prog.id,
        track: 'baoyan',
        cycleYear: 2026,
        outcome: 'baoyan_bar_rejected',
        undergradTier: 'provincial_key',
        undergradTag: '普通双非一本',
        undergradMajor: '计算机科学与技术',
        majorFamily: 'cs',
        rankPercent: 6.5,
        cet6Score: 435,
        kaoyanInitScore: null,
        kaoyanSubScores: null,
        waitlistNote: null,
        highlights: ['校级大创1项', '无CCF-CSP高分认证'],
        keyTakeaway: '双非保研冲热门211计算机学院通常要求专业前2%~3%或具备ACM铜牌/CSP 300+硬通货。',
        sourceChannel: 'feiyue_manual',
        sourceUrl: 'https://github.com/CS-BAOYAN/CS-BAOYAN-DDL',
        simhash64: '9f8e7d6c5b4a3210',
        verifiedAt: '2026-11-30',
      };
      const lab = {
        id: 'pgl_bupt_scs_netai',
        programId: prog.id,
        groupOrDirection: '网络与交换技术全国重点实验室 · 智能网络与大模型系统方向',
        recent3yWorksCnt: 94,
        activityLevel: 'high_active',
        researchTopics: ['智能算力网络', '大模型分布式推理', '边缘智能系统'],
        matchedSkillIds: ['python', 'cpp_modern', 'cloud_k8s'],
        industryJointNote: '承担国家工程硕博士培养改革专项（联合运营商与头部通信企业）',
        officialFacultyUrl: 'https://scs.bupt.edu.cn/szdw/jsml.htm',
        verifiedAt: '2026-11-30',
      };

      db.upsert({
        universities,
        programs: [prog],
        baoyanBatches: [batch],
        kaoyanAdmissions: [kaoyan],
        cases: [posCase, negCase],
        labSignals: [lab],
        specialTracks: SPECIAL_TRACKS_SEED,
      });

      const snapshot = buildPostgradSnapshot(db);
      assertPostgradSnapshot(snapshot);
      assert.equal(snapshot.programs.length, 1);
      assert.equal(snapshot.cases.length, 2);
      assert.equal(snapshot.specialTracks.length, 5);
    } finally {
      db.close();
    }
  } finally {
    rmSync(tmpDir, { recursive: true, force: true });
  }

  console.log('POSTGRAD_M0_CONTRACT_OK');
}

runContractTests();
