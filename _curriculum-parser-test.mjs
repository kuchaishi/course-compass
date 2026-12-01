import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import vm from 'node:vm';
import {
  CURRICULUM_PARSER_VERSION,
  parseCurriculumDocxXml,
  parseCurriculumPdfPages,
  parseCurriculumText,
} from './_curriculum-parser.mjs';
import { extractPdfPagesWithPdfJs, parseCurriculumPayload } from './_curriculum-parser-api.mjs';
import { createCourseCompassServer } from './_serve.mjs';

// Load isomorphic window.CC from _cc-engine.js to verify zero drift
function loadEngineCC() {
  const data = JSON.parse(readFileSync(new URL('./_cc-data.json', import.meta.url), 'utf8'));
  const engineCode = readFileSync(new URL('./_cc-engine.js', import.meta.url), 'utf8');
  const sandbox = { window: { CC_DATA: data }, console, Math, Date, JSON, Set, Map, RegExp, Object, Array, String, Number, Boolean };
  sandbox.globalThis = sandbox;
  vm.runInNewContext(engineCode, sandbox);
  return sandbox.window.CC;
}

const CC = loadEngineCC();
assert.equal(CC.CURRICULUM_PARSER_VERSION, CURRICULUM_PARSER_VERSION);

// 1. Synthetic multi-page coordinate PDF fixture (mirrors real Chinese university accreditation format)
const syntheticPages = [
  // Page 1: Cover page & sign-off lines (MUST be 100% excluded)
  {
    pageNum: 1,
    width: 595,
    height: 842,
    items: [
      { str: '附件 1：', x: 71, y: 765, w: 40, h: 12 },
      { str: '中北大学', x: 246, y: 690, w: 100, h: 20 },
      { str: '本科培养方案', x: 172, y: 630, w: 150, h: 20 },
      { str: '（2023版）', x: 250, y: 591, w: 80, h: 14 },
      { str: '专业名称', x: 169, y: 468, w: 80, h: 12 },
      { str: '机械电子工程', x: 331, y: 468, w: 80, h: 12 },
      { str: '专业代码', x: 169, y: 438, w: 80, h: 12 },
      { str: '080204', x: 331, y: 438, w: 50, h: 12 },
      { str: '学院名称', x: 169, y: 405, w: 80, h: 12 },
      { str: '机械工程学院', x: 331, y: 405, w: 80, h: 12 },
      { str: '培养方案执笔人签字', x: 169, y: 375, w: 110, h: 12 },
      { str: '系主任签字', x: 169, y: 312, w: 100, h: 12 },
    ],
  },
  // Page 2: 培养目标 & 毕业要求 & 核心课程 (prose MUST NOT become courses; core names tag isCore!)
  {
    pageNum: 2,
    width: 595,
    height: 842,
    items: [
      { str: '二、专业培养目标', x: 71, y: 720, w: 100, h: 12 },
      { str: '培养德智体美劳全面发展，适应国家建设战略需求的高素质工程技术人才。', x: 92, y: 695, w: 400, h: 11 },
      { str: '三、毕业要求', x: 71, y: 650, w: 80, h: 12 },
      { str: '（1）工程知识', x: 92, y: 625, w: 90, h: 11 },
      { str: '能够将数学、自然科学知识用于解决复杂工程问题。', x: 92, y: 600, w: 300, h: 11 },
      { str: '四、专业核心课程', x: 71, y: 550, w: 100, h: 12 },
      { str: '机械设计、控制工程基础、机电一体化系统设计等。', x: 92, y: 525, w: 300, h: 11 },
      { str: '九、毕业和学位要求', x: 71, y: 470, w: 100, h: 12 },
      { str: '修满本培养方案规定的170学分，可授予工学学士学位。', x: 92, y: 445, w: 320, h: 11 },
    ],
  },
  // Page 3: Main course table with multi-line headers, wrapped course name, vertical sidebar, subtotal
  {
    pageNum: 3,
    width: 595,
    height: 842,
    items: [
      { str: '机械电子工程专业课程设置及学时（学分）分配表', x: 158, y: 771, w: 260, h: 13 },
      { str: '课程', x: 73, y: 735, w: 20, h: 10 },
      { str: '性质', x: 73, y: 723, w: 20, h: 10 },
      { str: '课程', x: 120, y: 735, w: 20, h: 10 },
      { str: '编号', x: 120, y: 723, w: 20, h: 10 },
      { str: '课程名称', x: 215, y: 729, w: 48, h: 10 },
      { str: '总学', x: 314, y: 735, w: 20, h: 10 },
      { str: '分数', x: 314, y: 723, w: 20, h: 10 },
      { str: '学时', x: 356, y: 735, w: 22, h: 10 },
      { str: '开课', x: 478, y: 735, w: 20, h: 10 },
      { str: '学期', x: 478, y: 723, w: 20, h: 10 },
      { str: '备注', x: 513, y: 729, w: 20, h: 10 },

      // Vertical sidebar: 学科基础教育课程
      { str: '学科', x: 73, y: 660, w: 20, h: 10 },
      { str: '基础', x: 73, y: 645, w: 20, h: 10 },
      { str: '教育', x: 73, y: 630, w: 20, h: 10 },
      { str: '课程', x: 73, y: 615, w: 20, h: 10 },

      // Row 1: single line
      { str: 'X2320000208', x: 102, y: 690, w: 54, h: 10 },
      { str: '机械设计', x: 205, y: 690, w: 40, h: 10 },
      { str: 'B', x: 246, y: 690, w: 8, h: 10 },
      { str: '3.5', x: 317, y: 690, w: 14, h: 10 },
      { str: '56', x: 362, y: 690, w: 12, h: 10 },
      { str: '5', x: 485, y: 690, w: 6, h: 10 },

      // Row 2: vertically centered wrapped 2-line course name!
      { str: '基于倒立摆的机电微机控制系统', x: 176, y: 651, w: 120, h: 10 },
      { str: 'Z2302020618', x: 102, y: 645, w: 54, h: 10 },
      { str: '1.5', x: 317, y: 645, w: 14, h: 10 },
      { str: '32', x: 362, y: 645, w: 12, h: 10 },
      { str: '6', x: 485, y: 645, w: 6, h: 10 },
      { str: '选修', x: 512, y: 651, w: 20, h: 10 },
      { str: '设计与实践', x: 210, y: 639, w: 50, h: 10 },
      { str: '做中学', x: 508, y: 639, w: 28, h: 10 },

      // Subtotal divider
      { str: '小计', x: 191, y: 600, w: 24, h: 10 },
      { str: '5.0', x: 317, y: 600, w: 16, h: 10 },

      // Vertical sidebar: 专业教育课程
      { str: '专业', x: 73, y: 560, w: 20, h: 10 },
      { str: '教育', x: 73, y: 545, w: 20, h: 10 },
      { str: '课程', x: 73, y: 530, w: 20, h: 10 },

      // Row 3: 专业必修
      { str: 'Z2302020303', x: 102, y: 565, w: 54, h: 10 },
      { str: '控制工程基础', x: 200, y: 565, w: 60, h: 10 },
      { str: '2', x: 320, y: 565, w: 8, h: 10 },
      { str: '32', x: 362, y: 565, w: 12, h: 10 },
      { str: '5', x: 485, y: 565, w: 6, h: 10 },

      // Row 4: Generic placeholder row (no code -> MUST be rejected!)
      { str: '专业选修课', x: 107, y: 530, w: 48, h: 10 },
      { str: '专业方向选修课', x: 201, y: 530, w: 70, h: 10 },
      { str: '5', x: 320, y: 530, w: 8, h: 10 },

      // Subtotal
      { str: '小计', x: 191, y: 495, w: 24, h: 10 },
      { str: '7', x: 320, y: 495, w: 8, h: 10 },
    ],
  },
  // Page 4: Continuation page WITHOUT repeated header + 总计 + 注：
  {
    pageNum: 4,
    width: 595,
    height: 842,
    items: [
      { str: '实践', x: 73, y: 745, w: 20, h: 10 },
      { str: '教学', x: 73, y: 730, w: 20, h: 10 },
      { str: '环节', x: 73, y: 715, w: 20, h: 10 },
      { str: 'X2320000710', x: 104, y: 755, w: 54, h: 10 },
      { str: '机械设计课程设计', x: 197, y: 755, w: 80, h: 10 },
      { str: '3', x: 320, y: 755, w: 8, h: 10 },
      { str: '3W', x: 360, y: 755, w: 16, h: 10 },
      { str: '5', x: 485, y: 755, w: 6, h: 10 },

      { str: 'Z2302020801', x: 104, y: 720, w: 54, h: 10 },
      { str: '毕业设计（论文）', x: 197, y: 720, w: 80, h: 10 },
      { str: '10', x: 318, y: 720, w: 12, h: 10 },
      { str: '16W', x: 358, y: 720, w: 20, h: 10 },
      { str: '8', x: 485, y: 720, w: 6, h: 10 },

      { str: '总计', x: 175, y: 675, w: 24, h: 10 },
      { str: '170', x: 315, y: 675, w: 20, h: 10 },
      { str: '注：', x: 71, y: 640, w: 20, h: 10 },
      { str: '四年学制本科培养方案总学分为 B+X。', x: 91, y: 620, w: 220, h: 10 },
    ],
  },
  // Page 5: Graduation requirement support matrix trap (MUST be 100% skipped!)
  {
    pageNum: 5,
    width: 595,
    height: 842,
    items: [
      { str: '附件 1：课程体系支撑毕业要求矩阵图', x: 64, y: 57, w: 220, h: 12 },
      ...Array.from({ length: 12 }, (_, i) => ({ str: '●', x: 150 + i * 22, y: 500 - i * 18, w: 8, h: 8 })),
      { str: '课程名称', x: 105, y: 102, w: 40, h: 10 },
      { str: '义思想概论', x: 187, y: 102, w: 50, h: 10 },
    ],
  },
];

const synRes = parseCurriculumPdfPages(syntheticPages, { fileName: '机械电子工程专业本科培养方案（2023版）.pdf' });
const synEngineRes = CC.parseCurriculumPdfPages(syntheticPages, { fileName: '机械电子工程专业本科培养方案（2023版）.pdf' });
assert.deepEqual(JSON.parse(JSON.stringify(synEngineRes)), synRes, 'Isomorphic _cc-engine.js output must match _curriculum-parser.mjs');
assert.equal(synRes.strategy, 'pdf-coordinate-table');
assert.equal(synRes.metadata.school, '中北大学');
assert.equal(synRes.metadata.major, '机械电子工程');
assert.equal(synRes.metadata.majorCode, '080204');
assert.equal(synRes.metadata.version, '2023版');
assert.equal(synRes.metadata.totalCredits, 170);
assert.equal(synRes.courses.length, 5, 'Synthetic PDF must yield exactly 5 genuine courses');
assert.deepEqual(
  synRes.courses.map(c => c.n),
  ['机械设计B', '基于倒立摆的机电微机控制系统设计与实践', '控制工程基础', '机械设计课程设计', '毕业设计（论文）'],
  'Wrapped names and distinct 机械设计B vs 机械设计课程设计 must both be preserved intact'
);
assert.equal(synRes.courses[0].isCore, true);
assert.equal(synRes.courses[0].cat, '学科基础');
assert.equal(synRes.courses[1].cat, '专业高阶选修');
assert.equal(synRes.courses[2].cat, '专业必修');
assert.equal(synRes.courses[3].cat, '实践环节');

// 2. CSV & Markdown table parsing
const csvSample = `机械电子工程课程表
课程性质,课程编号,课程名称,总学分,开课学期,备注
学科基础,X2318000202,理论力学B,3.0,3,必修
专业必修,Z2302020306,电气控制与PLC,2.5,6,必修
小计,,小计,5.5,,
注：以上课程按2023版执行`;
const csvRes = parseCurriculumText(csvSample);
assert.equal(csvRes.strategy, 'delimited-table');
assert.equal(csvRes.courses.length, 2);
assert.equal(csvRes.courses[0].code, 'X2318000202');
assert.equal(csvRes.courses[0].cr, 3);
assert.equal(csvRes.courses[1].n, '电气控制与PLC');
assert.equal(csvRes.courses[1].tm, 6);

// 3. DOCX XML table parsing
const docxXml = `<w:document><w:body><w:p><w:r><w:t>专业名称：机械电子工程</w:t></w:r></w:p>
<w:tbl>
  <w:tr><w:tc><w:p><w:r><w:t>课程编号</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>课程名称</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>学分</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>开课学期</w:t></w:r></w:p></w:tc></w:tr>
  <w:tr><w:tc><w:p><w:r><w:t>Z2302020305</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>测试与传感技术</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>2.0</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>5</w:t></w:r></w:p></w:tc></w:tr>
  <w:tr><w:tc><w:p><w:r><w:t>Z2302020308</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>机电一体化系统设计</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>2.0</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>7</w:t></w:r></w:p></w:tc></w:tr>
  <w:tr><w:tc><w:p><w:r><w:t>小计</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>小计</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>4.0</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t></w:t></w:r></w:p></w:tc></w:tr>
</w:tbl></w:body></w:document>`;
const docxRes = parseCurriculumDocxXml(docxXml);
assert.equal(docxRes.strategy, 'docx-xml-table');
assert.equal(docxRes.courses.length, 2);
assert.equal(docxRes.courses[0].n, '测试与传感技术');
assert.equal(docxRes.courses[1].n, '机电一体化系统设计');

// 4. Plain-text course list & prose rejection
const plainRes = CC.parseCurriculumText('数学分析、高等代数、解析几何、常微分方程、概率论、机械设计、机械设计课程设计');
assert.equal(plainRes.courses.length, 7, 'Must keep both 机械设计 and 机械设计课程设计 as distinct courses');

const noisyProse = `中北大学本科培养方案
培养方案执笔人签字
二、专业培养目标
培养德智体美劳全面发展，树立和践行社会主义核心价值观。
三、毕业要求
（1）工程知识：能够将数学、自然科学知识用于解决复杂工程问题。
四、专业核心课程
理论力学、材料力学、控制工程基础、机电一体化系统设计等。
九、毕业和学位要求
修满本培养方案规定的170学分，可授予工学学士学位。`;
const proseRes = parseCurriculumText(noisyProse);
assert.ok(proseRes.courses.length === 4, `Prose fallback should only extract the 4 core courses, got ${proseRes.courses.length}`);
assert.ok(!proseRes.courses.some(c => /签字|培养目标|毕业要求|工程知识|核心价值观|学士学位/.test(c.n)));

// 5. Server HTTP endpoint security & real PDF test (if user sample exists locally)
const srv = createCourseCompassServer();
await new Promise(resolve => srv.listen(0, '127.0.0.1', resolve));
const { port } = srv.address();
const baseUrl = `http://127.0.0.1:${port}`;
try {
  // Cross-origin MUST be rejected with 403
  const badRes = await fetch(`${baseUrl}/api/profile/parse-curriculum`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'https://evil.example' },
    body: JSON.stringify({ text: '高等数学、线性代数' }),
  });
  assert.equal(badRes.status, 403, 'Cross-origin parse-curriculum must return 403');

  // Valid local CSV payload via HTTP API
  const okRes = await fetch(`${baseUrl}/api/profile/parse-curriculum`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: baseUrl },
    body: JSON.stringify({ fileName: 'plan.csv', text: csvSample }),
  });
  assert.equal(okRes.status, 200);
  const okJson = await okRes.json();
  assert.equal(okJson.ok, true);
  assert.equal(okJson.courses.length, 2);

  // Optional real 18-page PDF regression check when CC_CURRICULUM_TEST_PDF is provided
  const realPdf = process.env.CC_CURRICULUM_TEST_PDF || '';
  if (realPdf && existsSync(realPdf)) {
    const buf = readFileSync(realPdf);
    const apiRes = await fetch(`${baseUrl}/api/profile/parse-curriculum`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: baseUrl },
      body: JSON.stringify({
        fileName: '机械电子工程专业本科培养方案（2023版）.pdf',
        mimeType: 'application/pdf',
        fileBase64: buf.toString('base64'),
      }),
    });
    assert.equal(apiRes.status, 200);
    const body = await apiRes.json();
    assert.equal(body.ok, true);
    assert.equal(body.strategy, 'pdf-coordinate-table');
    assert.equal(body.pageCount, 18);
    assert.equal(body.metadata.school, '中北大学');
    assert.equal(body.metadata.major, '机械电子工程');
    assert.equal(body.metadata.majorCode, '080204');
    assert.equal(body.metadata.version, '2023版');
    assert.equal(body.metadata.totalCredits, 170);
    assert.ok(body.courses.length >= 85 && body.courses.length <= 92, `Expected ~89 genuine courses, got ${body.courses.length}`);

    // Verify ZERO non-course noise leaked into the 89 courses
    const forbiddenRe = /签字|培养目标|毕业要求|工程知识|问题分析|核心价值观|太行精神|小计|合计|总计|矩阵图|拓扑图|分解权重|内涵观测点|学时学分分配表|比例\(%|选修其它|由文明与经典|专业方向选修课|见附件|授予.*学位/;
    const badHits = body.courses.filter(c => forbiddenRe.test(c.n));
    assert.deepEqual(badHits, [], `Non-course noise leaked: ${JSON.stringify(badHits)}`);

    // Verify tricky wrapped & distinct courses are 100% intact
    const names = new Set(body.courses.map(c => c.n));
    for (const mustHave of [
      '毛泽东思想和中国特色社会主义理论体系概论',
      '习近平新时代中国特色社会主义思想概论',
      '高等数学A(1)',
      '机械设计B',
      '机械设计课程设计',
      '计算机原理与接口技术课程设计',
      '基于倒立摆的机电微机控制系统设计与实践',
      '并联精密运动控制机器人设计与实践',
      '电气控制与PLC',
      '机电一体化系统设计',
      '工业机器人编程技术及应用',
      '毕业设计（论文）',
    ]) {
      assert.ok(names.has(mustHave), `Missing expected course: ${mustHave}`);
    }
    // Check offline pdfjs-pages parity too
    const pages = await extractPdfPagesWithPdfJs(buf);
    const offlineParsed = CC.parseCurriculumPdfPages(pages, { fileName: '机械电子工程专业本科培养方案（2023版）.pdf' });
    assert.equal(offlineParsed.courses.length, body.courses.length, 'Offline browser engine must match server API course count');
    console.log(`REAL_PDF_VERIFIED: ${body.courses.length} courses, 0 noise, ${body.tablePages} table pages parsed, ${body.skippedPages} non-course pages filtered`);
  }
} finally {
  await new Promise(resolve => srv.close(resolve));
}

console.log('CURRICULUM_PARSER_ALL_TESTS_OK');
