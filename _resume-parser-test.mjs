import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { employmentEngine, readEmploymentData } from './_employment-data.mjs';
import {
  assessExtractedTextQuality,
  extractFilenameHints,
  extractPdfBufferWithPdfJs,
  inferEntryJobFamilyAndSkills,
  parseStructuredResumeDeterministic,
  reconstructPageLinesFromItems,
} from './_resume-parser-api.mjs';

const require = createRequire(import.meta.url);
const engine = employmentEngine(readEmploymentData());

test('assessExtractedTextQuality rejects garbled CMap/ObjStm mojibake and accepts clean CJK resumes', () => {
  const garbledSample = '▯▯▯\n▯▯▯b▯f▯▯ ▯▯▯▯▯▯\nkl▯▯▯UVmn▯op▯qrsBtTuvwxyz{F·}\n耦合冻结单目深u特征▯深u图引导运动聚合；进一步提出▯▯!设计hIOPjk#$%&\'()';
  const qBad = assessExtractedTextQuality(garbledSample);
  assert.equal(qBad.ok, false, 'Garbled PDF native fallback output must fail quality check');
  assert.ok(qBad.garbleRatio > 0.05);

  const cleanSample = [
    '教育背景：中南大学 · 自动化（本科） · 2023.09 - 2027.06 · 均分 88.6/100（排名 8/145）',
    '科研与项目经历：',
    '耦合冻结单目深度特征与深度图引导运动聚合的无监督光流与三维场景流估计系统  2025.03 - 2025.11',
    '- 基于 PyTorch 与计算机视觉三维几何约束完成端到端网络模块设计，在 KITTI 基准上误差显著下降。',
  ].join('\n');
  const qGood = assessExtractedTextQuality(cleanSample);
  assert.equal(qGood.ok, true);
  assert.equal(qGood.garbleRatio, 0);
  assert.ok(qGood.qualityScore >= 90);
});

test('extractFilenameHints extracts target role, grad year, school, and isolates personal name for PII scrubbing', () => {
  const h1 = extractFilenameHints('张明远_具身智能算法工程师实习生_中文简历.pdf');
  assert.equal(h1.intent, '具身智能算法工程师实习生');
  assert.ok(h1.nameCandidates.includes('张明远'));

  const h2 = extractFilenameHints('2027届_中南大学_法学_李知行_企业法务实习生.pdf');
  assert.equal(h2.graduationYear, 2027);
  assert.equal(h2.school, '中南大学');
  assert.equal(h2.intent, '企业法务实习生');
  assert.ok(h2.nameCandidates.includes('李知行'));
});

test('Anti-misclassification guard prevents "模块设计" in Embodied AI / CV research from matching visual-design or copywriting', () => {
  const entry = {
    title: '基于单目深度特征引导运动聚合的具身视觉感知架构研究',
    role: '第一作者 / 核心算法研发',
    desc: '耦合冻结单目深度特征与深度图引导运动聚合；进一步提出跨模态融合模块设计与 PyTorch 训练流水线，部署于 ROS2 机器人平台。',
  };
  const res = inferEntryJobFamilyAndSkills(entry, engine, { intent: '具身智能算法工程师实习生' });
  assert.notEqual(res.jobFamilyId, 'visual-design', 'Must never misclassify "模块设计" in CV/Robotics as visual-design');
  assert.equal(res.jobFamilyId, 'machine-learning');
  assert.ok(res.directSkills.includes('computer_vision') || res.directSkills.includes('deep_learning'));
  assert.ok(res.directSkills.includes('ros_slam'));
  for (const wrong of ['copywriting', 'video_editing', 'language_norm']) {
    assert.ok(!res.directSkills.includes(wrong), `Must not include ${wrong} in directSkills`);
    assert.ok(!res.suggestedSkills.includes(wrong), `Must not suggest ${wrong} for algorithm role`);
  }
});

test('reconstructPageLinesFromItems separates two-column resume sidebars without interleaving left and right columns', () => {
  const twoColItems = [
    { str: '教育背景', x: 36, y: 700, w: 60 },
    { str: '中南大学 · 自动化专业', x: 36, y: 680, w: 120 },
    { str: '加权均分：88.5 / 100', x: 36, y: 660, w: 120 },
    { str: '主修课程：自动控制原理', x: 36, y: 640, w: 130 },
    { str: '现代控制理论、计算机视觉', x: 36, y: 620, w: 140 },
    { str: '机器人学导论、C++程序设计', x: 36, y: 600, w: 145 },

    { str: '科研与项目经历', x: 230, y: 700, w: 110 },
    { str: '2025.03 - 2025.10  具身双臂协同视觉伺服抓取系统', x: 230, y: 680, w: 280 },
    { str: '- 基于 PyTorch 与 ROS2 构建 RGB-D 点云抓取位姿估计网络', x: 230, y: 660, w: 300 },
    { str: '- 设计卡尔曼滤波与双闭环阻抗控制策略完成真机联调', x: 230, y: 640, w: 290 },
    { str: '2024.07 - 2024.09  某机器人科技公司 · 感知算法实习生', x: 230, y: 615, w: 290 },
    { str: '- 负责 YOLOv8 与单目深度估计模型 TensorRT 量化部署', x: 230, y: 595, w: 295 },
    { str: '- 在嵌入式边缘端实现实时推理闭环验证', x: 230, y: 575, w: 240 },
    { str: '竞赛获奖：RoboMaster 机甲大师全国一等奖', x: 230, y: 550, w: 250 },
  ];
  const lines = reconstructPageLinesFromItems(twoColItems, 595);
  const eduIdx = lines.findIndex(l => l.includes('中南大学'));
  const courseIdx = lines.findIndex(l => l.includes('机器人学导论'));
  const projIdx = lines.findIndex(l => l.includes('具身双臂协同'));
  assert.ok(eduIdx >= 0 && courseIdx > eduIdx && projIdx > courseIdx, 'Left column lines must all precede right column lines');
  assert.ok(!lines.some(l => l.includes('中南大学') && l.includes('具身双臂协同')), 'Left and right columns must not merge onto same line');
});

test('End-to-end subsetted CJK PDF generation via Chromium + server pdfjs-dist CMap extraction achieves >=99% fidelity and PII scrubbing', async () => {
  const { chromium } = require('playwright');
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CC_BROWSER_PATH });
  try {
    const page = await browser.newPage();
    await page.setContent(`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
      <style>
        body { font-family: "Microsoft YaHei", "SimHei", sans-serif; font-size: 12px; line-height: 1.5; padding: 24px; }
        .cols { display: flex; gap: 28px; }
        .left { width: 30%; }
        .right { width: 70%; }
        h2 { font-size: 14px; margin: 10px 0 4px; }
      </style></head><body>
      <div class="cols">
        <div class="left">
          <h2>基本信息</h2>
          <p>姓名：测试同学</p>
          <p>电话：13912345678</p>
          <p>邮箱：candidate@test.edu.cn</p>
          <h2>教育背景</h2>
          <p>中南大学</p>
          <p>专业：机器人工程</p>
          <p>本科 · 2027届</p>
          <p>均分：89.2/100</p>
          <p>排名：6/120</p>
          <p>主修课程：自动控制原理、计算机视觉、操作系统、数据结构</p>
        </div>
        <div class="right">
          <h2>科研经历</h2>
          <p>2025.02 - 2025.11 · 具身智能多模态视觉语言导航算法研究 · 核心一作</p>
          <p>- 耦合冻结单目深度特征与光流运动聚合，完成跨模态注意力模块设计与 PyTorch 消融验证。</p>
          <p>- 开源代码仓库：https://github.com/example/embodied-vln</p>
          <h2>实习经历</h2>
          <p>2025.06 - 2025.09 · 智元机器人科技有限公司 · 具身算法实习生</p>
          <p>- 基于 ROS2 与 C++ 完成机械臂视觉伺服闭环控制与 Sim2Real 迁移部署。</p>
          <h2>竞赛经历</h2>
          <p>2025.08 RoboMaster 机甲大师高校系列赛全国一等奖</p>
        </div>
      </div>
    </body></html>`);
    const pdfBuffer = await page.pdf({ format: 'A4' });
    const extracted = await extractPdfBufferWithPdfJs(pdfBuffer);
    const quality = assessExtractedTextQuality(extracted);
    assert.equal(quality.ok, true, `Expected clean CJK PDF extraction, got ${JSON.stringify(quality)}`);
    assert.equal(quality.garbleRatio, 0);

    for (const phrase of ['中南大学', '机器人工程', '耦合冻结单目深度特征', '模块设计', '智元机器人科技有限公司', 'RoboMaster']) {
      assert.ok(extracted.includes(phrase), `Extracted PDF text missing "${phrase}"`);
    }

    const parsed = parseStructuredResumeDeterministic(extracted, {
      fileName: '测试同学_具身智能算法工程师实习生_中文简历.pdf',
      engine,
    });
    assert.doesNotMatch(parsed.rawText, /测试同学|13912345678|candidate@test\.edu\.cn/);
    assert.equal(parsed.profile.school, '中南大学');
    assert.equal(parsed.profile.major, '机器人工程');
    assert.equal(parsed.profile.intent, '具身智能算法工程师实习生');
    assert.equal(parsed.profile.gpa, '89.2');
    assert.equal(parsed.profile.graduationDate, '2027-06');
    assert.ok(parsed.entries.length >= 2);
    assert.ok(parsed.entries.every(e => e.jobFamilyId !== 'visual-design'));
  } finally {
    await browser.close();
  }
});
