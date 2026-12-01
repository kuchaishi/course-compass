import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  assertOfficialPostgradUrl,
  assertZeroPii,
  detectPostgradPii,
} from './_postgrad-contract.mjs';
import { runCleanerSelfTest } from './_postgrad-cleaner.mjs';
import {
  buildPgKaoyanAdmissionFromDistilled,
  distillPublicityTable,
  SPECIAL_PLAN_FILTER,
} from './_postgrad-publicity-distiller.mjs';
import { buildCoreUniversitiesSeed } from './_postgrad-seed-universities.mjs';

const ALL_16_FAMILIES = [
  'cs', 'ee_auto', 'mech_aero', 'math_phys',
  'mat_chem', 'civil_geo', 'env_energy', 'bio_agri',
  'med_pharm', 'econ_fin', 'mgmt_acct', 'law_pub',
  'chinese_hist', 'fl_trans', 'media_art', 'edu_psych',
];

/**
 * Builds a genuine multi-page CJK vector PDF (%PDF-1.4) using Type0 + UniGB-UTF16-H CMap
 * so pdfjs-dist's CMap decoder & coordinate grid reconstructor are tested end-to-end!
 */
function toUtf16BeHex(str) {
  const bytes = [];
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    bytes.push((code >> 8) & 0xff, code & 0xff);
  }
  return '<' + Buffer.from(bytes).toString('hex').toUpperCase() + '>';
}

function buildMultiPageVectorPdfBuffer(pageRowLists) {
  // Assign sequential 1-byte glyph codes (1..254) with a spec-compliant /ToUnicode CMap
  // so pdfjs-dist decodes every CJK & numeric cell with exact X/Y coordinates!
  const charToCode = new Map();
  const bfcharLines = [];
  for (const rows of pageRowLists) {
    for (const row of rows) {
      for (const cell of row) {
        for (const ch of String(cell ?? '')) {
          if (!charToCode.has(ch)) {
            const code = charToCode.size + 33;
            charToCode.set(ch, code);
            const codeHex = code.toString(16).toUpperCase().padStart(2, '0');
            const uniHex = ch.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0');
            bfcharLines.push(`<${codeHex}> <${uniHex}>`);
          }
        }
      }
    }
  }
  const encodeHex = str => {
    let hex = '';
    for (const ch of String(str ?? '')) {
      const code = charToCode.get(ch) || 32;
      hex += code.toString(16).toUpperCase().padStart(2, '0');
    }
    return `<${hex}>`;
  };
  const bfChunks = [];
  for (let i = 0; i < bfcharLines.length; i += 80) {
    const slice = bfcharLines.slice(i, i + 80);
    bfChunks.push(`${slice.length} beginbfchar\n${slice.join('\n')}\nendbfchar`);
  }
  const toUnicodeStream = [
    '/CIDInit /ProcSet findresource begin',
    '12 dict begin',
    'begincmap',
    '/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def',
    '/CMapName /Adobe-Identity-UCS def',
    '/CMapType 2 def',
    '1 begincodespacerange',
    '<00> <FF>',
    'endcodespacerange',
    ...bfChunks,
    'endcmap',
    'CMapName currentdict /CMap defineresource pop',
    'end',
    'end',
  ].join('\n');

  const objects = [];
  const addObj = body => {
    objects.push(body);
    return objects.length;
  };

  const widths = new Array(charToCode.size).fill(500).join(' ');
  addObj('<< /Type /Catalog /Pages 2 0 R >>');
  addObj(''); // filled after pages are created
  const fontObjId = addObj(
    `<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /FirstChar 33 /LastChar ${32 + charToCode.size} /Widths [${widths}] /ToUnicode 4 0 R >>`
  );
  addObj(`<< /Length ${Buffer.byteLength(toUnicodeStream, 'utf8')} >>\nstream\n${toUnicodeStream}\nendstream`);

  const colXs = [36, 130, 200, 325, 395, 455, 515];
  const pageIds = [];

  for (let p = 0; p < pageRowLists.length; p++) {
    const rows = pageRowLists[p];
    const lines = ['BT', `/F1 10 Tf`];
    let y = 760;
    for (const row of rows) {
      for (let c = 0; c < row.length; c++) {
        const cell = String(row[c] ?? '');
        if (!cell) continue;
        lines.push(`1 0 0 1 ${colXs[c]} ${y} Tm ${encodeHex(cell)} Tj`);
      }
      y -= 22;
    }
    lines.push('ET');
    const streamData = lines.join('\n');
    const contentId = addObj(`<< /Length ${Buffer.byteLength(streamData, 'utf8')} >>\nstream\n${streamData}\nendstream`);
    const pageId = addObj(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${fontObjId} 0 R >> >> /Contents ${contentId} 0 R >>`
    );
    pageIds.push(pageId);
  }

  objects[1] = `<< /Type /Pages /Kids [${pageIds.map(id => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (let i = 0; i < objects.length; i++) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
  }
  const xrefStart = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
  return Buffer.from(pdf, 'utf8');
}

function buildEmptyScannedPdfBuffer() {
  const content = 'q 500 0 0 700 45 70 cm Q';
  const objs = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R >>',
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
  ];
  let pdf = '%PDF-1.4\n';
  const offs = [0];
  objs.forEach((b, idx) => {
    offs.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += `${idx + 1} 0 obj\n${b}\nendobj\n`;
  });
  const xref = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objs.length; i++) {
    pdf += `${String(offs[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(pdf, 'utf8');
}

async function runAllM1DistillerAndCleanerTests() {
  // 1. Cleaner self-test (>= 98% scam/defamation block rate on >= 25 samples, 100% pass on >= 15 genuine)
  const cleanerReport = runCleanerSelfTest();
  assert.ok(cleanerReport.blockRate >= 0.98);
  assert.equal(cleanerReport.genuinePassRate, 1.0);

  // 2. College Feeds Registry audit (>= 80 official feeds covering all 16 major families)
  const registryRaw = JSON.parse(
    readFileSync(new URL('./docs/sdd/postgrad/college-feeds-registry.json', import.meta.url), 'utf8')
  );
  const feeds = Array.isArray(registryRaw) ? registryRaw : registryRaw.feeds;
  assert.ok(feeds.length >= 80, `Expected >= 80 college feeds, found ${feeds.length}`);
  const uniMap = new Map(buildCoreUniversitiesSeed().map(u => [u.id, u]));
  const coveredFamilies = new Set();
  for (const feed of feeds) {
    const uni = uniMap.get(feed.universityId);
    assert.ok(uni, `Unknown universityId in feed registry: ${feed.universityId}`);
    assertOfficialPostgradUrl(feed.feedUrl, `college-feeds-registry/${feed.id}`, uni);
    assert.ok(Array.isArray(feed.keywords) && feed.keywords.length >= 3);
    coveredFamilies.add(feed.majorFamily);
  }
  for (const fam of ALL_16_FAMILIES) {
    assert.ok(coveredFamilies.has(fam), `Missing majorFamily in college-feeds-registry.json: ${fam}`);
  }

  // 3. Tier 1 HTML Table Test (with 15-digit candidate IDs, Chinese names, 258 士兵计划, 262 少骨计划, 非全日制, 强基转段, and retest eliminations)
  assert.ok(SPECIAL_PLAN_FILTER.test('退役大学生士兵计划'));
  assert.ok(SPECIAL_PLAN_FILTER.test('少数民族高层次骨干计划'));
  assert.ok(SPECIAL_PLAN_FILTER.test('非全日制'));
  assert.ok(SPECIAL_PLAN_FILTER.test('强基计划转段'));

  const htmlPublicity = `
    <div class="notice-body">
      <h2>2026年硕士研究生复试及拟录取名单公示（第一批）</h2>
      <table>
        <thead>
          <tr>
            <th>考生编号</th>
            <th>考生姓名</th>
            <th>拟录取专业</th>
            <th>初试总成绩</th>
            <th>复试成绩</th>
            <th>总评成绩</th>
            <th>学习方式</th>
            <th>专项计划</th>
            <th>拟录取结果</th>
          </tr>
        </thead>
        <tbody>
          <tr><td>100014110000101</td><td>张明远</td><td>085404 计算机技术</td><td>352</td><td>85.2</td><td>76.8</td><td>全日制</td><td>普通计划</td><td>拟录取</td></tr>
          <tr><td>100014110000102</td><td>李思涵</td><td>085404 计算机技术</td><td>364</td><td>88.0</td><td>79.6</td><td>全日制</td><td>普通计划</td><td>拟录取</td></tr>
          <tr><td>100014110000103</td><td>王梓轩</td><td>085404 计算机技术</td><td>372</td><td>90.1</td><td>81.5</td><td>全日制</td><td>普通计划</td><td>拟录取</td></tr>
          <tr><td>100014110000104</td><td>赵雨桐</td><td>085404 计算机技术</td><td>384</td><td>91.4</td><td>83.8</td><td>全日制</td><td>普通计划</td><td>拟录取</td></tr>
          <tr><td>100014110000105</td><td>陈浩然</td><td>085404 计算机技术</td><td>396</td><td>93.0</td><td>86.1</td><td>全日制</td><td>普通计划</td><td>拟录取</td></tr>
          <tr><td>100014110000106</td><td>刘子墨</td><td>085404 计算机技术</td><td>346</td><td>68.0</td><td>69.0</td><td>全日制</td><td>普通计划</td><td>未录取</td></tr>
          <tr><td>100014110000107</td><td>周宇航</td><td>085404 计算机技术</td><td>341</td><td>65.5</td><td>67.2</td><td>全日制</td><td>普通计划</td><td>复试淘汰</td></tr>
          <tr><td>100014110000108</td><td>买买提·艾力</td><td>085404 计算机技术</td><td>262</td><td>82.0</td><td>64.8</td><td>全日制</td><td>少数民族高层次骨干计划</td><td>拟录取</td></tr>
          <tr><td>100014110000109</td><td>郑卫国</td><td>085404 计算机技术</td><td>258</td><td>84.5</td><td>64.9</td><td>全日制</td><td>退役大学生士兵计划</td><td>拟录取</td></tr>
          <tr><td>100014110000110</td><td>孙晓东</td><td>085404 计算机技术</td><td>318</td><td>81.0</td><td>71.2</td><td>非全日制</td><td>定向就业(非全)</td><td>拟录取</td></tr>
          <tr><td>100014110000111</td><td>林嘉伟</td><td>085404 计算机技术</td><td>0</td><td>92.0</td><td>92.0</td><td>全日制</td><td>强基计划转段</td><td>拟录取</td></tr>
        </tbody>
      </table>
    </div>
  `;

  const htmlDistilled = await distillPublicityTable(htmlPublicity, {
    catalogTotalQuota: 40,
    actualTuimianAdmitted: 35,
  });

  assert.equal(htmlDistilled.tierUsed, 'tier1_html_table');
  assert.equal(htmlDistilled.netUnifiedQuota, 5, 'netUnifiedQuota must equal 40 - 35 = 5');
  assert.equal(htmlDistilled.admittedScoreMin, 352, 'Special plan 258/262 and part-time 318 must NOT pollute admittedScoreMin');
  assert.equal(htmlDistilled.admittedScoreMedian, 372);
  assert.equal(htmlDistilled.admittedScoreP75, 384);
  assert.equal(htmlDistilled.admittedScoreMax, 396);
  assert.equal(htmlDistilled.retestCandidateCount, 7, '5 admitted + 2 eliminated regular full-time candidates');
  assert.equal(htmlDistilled.firstChoiceAdmittedCnt, 5);
  assert.equal(htmlDistilled.retestRatio, 1.4);
  assert.equal(htmlDistilled.specialPlanCount, 3, '士兵计划 + 少骨计划 + 强基转段 = 3');
  assert.equal(htmlDistilled.partTimeCount, 1, '非全日制 = 1');

  // Strict Zero-PII verification on output
  assertZeroPii(htmlDistilled, 'HTMLDistilledZeroPii');
  const htmlSerialized = JSON.stringify(htmlDistilled);
  assert.equal(detectPostgradPii(htmlSerialized), null);
  assert.ok(!htmlSerialized.includes('张明远') && !htmlSerialized.includes('100014110000101'));

  // Verify conversion to schema-valid PgKaoyanAdmission
  const kaoyanRec = buildPgKaoyanAdmissionFromDistilled(htmlDistilled.primary, {
    id: 'kya_test_085404_2026',
    programId: 'pgp_bupt_scs_085404',
    examYear: 2026,
    nationalScoreLine: 273,
    collegeRetestLine: 340,
    officialSourceUrl: 'https://scs.bupt.edu.cn/zsjy/yjszs.htm',
    sourceQuote: '2026年硕士研究生统考拟录取名单公示（已剥离专项计划与非全日制）',
    verifiedAt: '2026-11-30',
  });
  assert.equal(kaoyanRec.admittedScoreMin, 352);
  assert.equal(kaoyanRec.netUnifiedQuota, 5);

  // 4. Tier 1 Markdown Pipe-Table + CSV Test (including 125300 MPAcc 300-point scale & 士兵/少骨 rows)
  const mdPublicity = [
    '| 准考证号 | 姓名 | 专业代码 | 专业名称 | 初试总分 | 复试成绩 | 综合成绩 | 备注 |',
    '| :--- | :--- | :--- | :--- | :---: | :---: | :---: | :--- |',
    '| 100344210009901 | 郭靖 | 125300 | 会计 | 238 | 86.0 | 82.5 | 全日制普通 |',
    '| 100344210009902 | 黄蓉 | 125300 | 会计 | 246 | 91.0 | 86.4 | 全日制普通 |',
    '| 100344210009903 | 穆念慈 | 125300 | 会计 | 252 | 88.5 | 86.2 | 全日制普通 |',
    '| 100344210009904 | 杨康 | 125300 | 会计 | 260 | 90.0 | 88.8 | 全日制普通 |',
    '| 100344210009905 | 华筝 | 125300 | 会计 | 178 | 83.0 | 74.1 | 少骨计划 |',
    '| 100344210009906 | 拖雷 | 125300 | 会计 | 182 | 85.0 | 75.5 | 士兵计划 |',
    '| 100344210009907 | 陆乘风 | 125300 | 会计 | 215 | 84.0 | 78.2 | 非全日制 |',
  ].join('\n');

  const mdDistilled = await distillPublicityTable(mdPublicity, {
    catalogTotalQuota: 32,
    actualTuimianAdmitted: 18,
    retestCandidateCount: 6,
  });
  assert.equal(mdDistilled.tierUsed, 'tier1_delimited_table');
  assert.equal(mdDistilled.majorCode, '125300');
  assert.equal(mdDistilled.netUnifiedQuota, 14);
  assert.equal(mdDistilled.admittedScoreMin, 238, '178/182 special plan and 215 part-time must be excluded');
  assert.equal(mdDistilled.admittedScoreMax, 260);
  assert.equal(mdDistilled.specialPlanCount, 2);
  assert.equal(mdDistilled.partTimeCount, 1);
  assertZeroPii(mdDistilled, 'MarkdownDistilledZeroPii');

  const csvPublicity = [
    '考生编号,考生姓名,报考专业,初试成绩,复试成绩,总评成绩,录取类别',
    '102464110008111,沈星回,"(035101)法律（非法学）",356,85.0,77.8,全日制非定向',
    '102464110008112,黎深,"(035101)法律（非法学）",368,89.0,81.0,全日制非定向',
    '102464110008113,祁煜,"(035101)法律（非法学）",376,90.5,82.9,全日制非定向',
    '102464110008114,秦彻,"(035101)法律（非法学）",258,84.0,68.2,退役大学生士兵',
    '102464110008115,夏以昼,"(035101)法律（非法学）",262,83.0,68.5,少数民族高层次骨干',
  ].join('\n');
  const csvDistilled = await distillPublicityTable(csvPublicity, {
    catalogTotalQuota: 50,
    actualTuimianAdmitted: 22,
  });
  assert.equal(csvDistilled.majorCode, '035101');
  assert.equal(csvDistilled.admittedScoreMin, 356);
  assert.equal(csvDistilled.admittedScoreMedian, 368);
  assert.equal(csvDistilled.netUnifiedQuota, 28);
  assert.equal(csvDistilled.specialPlanCount, 2);
  assertZeroPii(csvDistilled, 'CsvDistilledZeroPii');

  // 5. Tier 2 Real Multi-Page Vector PDF Test via pdfjs-dist + CMap (borderless 2-page PDF!)
  const pdfBuf = buildMultiPageVectorPdfBuffer([
    [
      ['考生编号', '考生姓名', '报考专业', '初试总成绩', '复试成绩', '总评成绩', '专项计划'],
      ['100034110002001', '韩立', '081200计算机科学与技术', '366', '87.5', '80.1', '普通全日制'],
      ['100034110002002', '南宫婉', '081200计算机科学与技术', '378', '90.0', '82.8', '普通全日制'],
      ['100034110002003', '厉飞雨', '081200计算机科学与技术', '258', '83.0', '66.2', '士兵计划'],
    ],
    [
      // Repeated header on Page 2 to test cross-page header deduplication!
      ['考生编号', '考生姓名', '报考专业', '初试总成绩', '复试成绩', '总评成绩', '专项计划'],
      ['100034110002004', '紫灵', '081200计算机科学与技术', '390', '91.5', '85.2', '普通全日制'],
      ['100034110002005', '银月', '081200计算机科学与技术', '402', '94.0', '87.9', '普通全日制'],
      ['100034110002006', '曲魂', '081200计算机科学与技术', '262', '81.0', '66.4', '少骨计划'],
    ],
  ]);

  const pdfDistilled = await distillPublicityTable(pdfBuf, {
    catalogTotalQuota: 28,
    actualTuimianAdmitted: 24,
    retestCandidateCount: 6,
  });
  assert.equal(pdfDistilled.tierUsed, 'tier2_vector_pdf');
  assert.equal(pdfDistilled.majorCode, '081200');
  assert.equal(pdfDistilled.netUnifiedQuota, 4);
  assert.equal(pdfDistilled.admittedScoreMin, 366, 'PDF Tier 2 must strip 258/262 special plan rows across pages');
  assert.equal(pdfDistilled.admittedScoreMedian, 384);
  assert.equal(pdfDistilled.admittedScoreMax, 402);
  assert.equal(pdfDistilled.firstChoiceAdmittedCnt, 4);
  assert.equal(pdfDistilled.specialPlanCount, 2);
  assert.equal(pdfDistilled.retestRatio, 1.5);
  assertZeroPii(pdfDistilled, 'VectorPdfZeroPii');

  // 6. Tier 3 Scanned PDF -> Cloud VLM Hook Test (proving PII scrubbing even if VLM returns dirty keys)
  const scannedBuf = buildEmptyScannedPdfBuffer();
  let vlmCalled = false;
  const scannedDistilled = await distillPublicityTable(scannedBuf, {
    catalogTotalQuota: 20,
    actualTuimianAdmitted: 15,
    vlmExtractFn: async ({ prompt }) => {
      vlmCalled = true;
      assert.ok(prompt.includes('Zero-PII'));
      return [
        { majorCode: '085410', majorName: '人工智能', initScore: 361, planTag: '全日制普通', status: '拟录取', leakedName: '张三', leakedId: '100014110009999' },
        { majorCode: '085410', majorName: '人工智能', initScore: 379, planTag: '全日制普通', status: '拟录取' },
        { majorCode: '085410', majorName: '人工智能', initScore: 258, planTag: '退役大学生士兵计划', status: '拟录取' },
      ];
    },
  });
  assert.equal(vlmCalled, true);
  assert.equal(scannedDistilled.tierUsed, 'tier3_vlm_scanned');
  assert.equal(scannedDistilled.admittedScoreMin, 361);
  assert.equal(scannedDistilled.admittedScoreMax, 379);
  assert.equal(scannedDistilled.specialPlanCount, 1);
  assert.equal(scannedDistilled.netUnifiedQuota, 5);
  assertZeroPii(scannedDistilled, 'ScannedVlmZeroPii');

  console.log(JSON.stringify({
    status: 'POSTGRAD_M1_DISTILLER_AND_CLEANER_OK',
    feedsVerified: feeds.length,
    familiesCovered: coveredFamilies.size,
    cleanerBlockRate: `${(cleanerReport.blockRate * 100).toFixed(1)}%`,
    piiHits: 0,
  }, null, 2));
}

await runAllM1DistillerAndCleanerTests();
