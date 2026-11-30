import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { inflateRawSync } from 'node:zlib';
import { employmentEngine, readEmploymentData } from './_employment-data.mjs';
import { callCloudChat, getEnvCloudConfig, getEnvCloudProviders } from './_employment-llm.mjs';

const require = createRequire(import.meta.url);

let cachedPdfJs = null;
async function getServerPdfJs() {
  if (cachedPdfJs) return cachedPdfJs;
  const pkgPath = require.resolve('pdfjs-dist/package.json');
  const rootDir = dirname(pkgPath);
  const modHref = pathToFileURL(join(rootDir, 'legacy', 'build', 'pdf.mjs')).href;
  const cMapUrl = pathToFileURL(join(rootDir, 'cmaps')).href + '/';
  const standardFontDataUrl = pathToFileURL(join(rootDir, 'standard_fonts')).href + '/';
  const lib = await import(modHref);
  cachedPdfJs = { lib, rootDir, cMapUrl, standardFontDataUrl };
  return cachedPdfJs;
}

export function getPdfJsStaticRoot() {
  try {
    return dirname(require.resolve('pdfjs-dist/package.json'));
  } catch {
    return null;
  }
}

export function assessExtractedTextQuality(rawText) {
  const text = String(rawText || '');
  const trimmed = text.replace(/\s+/g, '');
  if (!trimmed.length) {
    return { ok: false, garbleRatio: 1, readableRatio: 0, qualityScore: 0, reason: 'EMPTY_TEXT' };
  }
  let garbleCount = 0;
  let readableCount = 0;
  for (const ch of trimmed) {
    const cp = ch.codePointAt(0);
    const isControl = (cp >= 0x00 && cp <= 0x08) || cp === 0x0b || cp === 0x0c || (cp >= 0x0e && cp <= 0x1f) || cp === 0x7f;
    const isReplacementOrBox = cp === 0xfffd || cp === 0xfffe || (cp >= 0x25a0 && cp <= 0x25ff) || cp === 0x2610 || cp === 0x00a4;
    const isPua = (cp >= 0xe000 && cp <= 0xf8ff) || (cp >= 0xf0000 && cp <= 0xffffd);
    if (isControl || isReplacementOrBox || isPua) {
      garbleCount++;
      continue;
    }
    const isCjk = (cp >= 0x4e00 && cp <= 0x9fff) || (cp >= 0x3400 && cp <= 0x4dbf);
    const isAsciiReadable = (cp >= 0x30 && cp <= 0x39) || (cp >= 0x41 && cp <= 0x5a) || (cp >= 0x61 && cp <= 0x7a);
    const isCommonPunct = '.,;:!?()[]{}<>/-+*=~@#%&|·、，。；：！？（）【】《》“”‘’—–…%'.includes(ch);
    if (isCjk || isAsciiReadable || isCommonPunct) {
      readableCount++;
    }
  }
  // Detect shifted-CMap ASCII cipher runs mixed with box/symbol noise (e.g. "kl▯UVmn▯op" or "hIOPjk#$%&'()")
  const shiftedRuns = text.match(/(?:[A-Za-z][▯□\uFFFD\u25A0-\u25FF]|[▯□\uFFFD\u25A0-\u25FF][A-Za-z]|[!#$%&'()*+,-./:;<=>?@[\\\]^_`{|}~]{5,})/g) || [];
  const shiftedPenalty = shiftedRuns.reduce((sum, s) => sum + s.length, 0);
  const effectiveGarble = garbleCount + Math.floor(shiftedPenalty * 0.75);
  const garbleRatio = Math.min(1, effectiveGarble / trimmed.length);
  const readableRatio = readableCount / trimmed.length;
  const qualityScore = Math.max(0, Math.min(100, Math.round((1 - garbleRatio * 4.5) * 70 + readableRatio * 30)));
  const ok = trimmed.length >= 16 && garbleRatio <= 0.015 && readableRatio >= 0.55;
  return {
    ok,
    garbleRatio: Number(garbleRatio.toFixed(4)),
    readableRatio: Number(readableRatio.toFixed(4)),
    qualityScore,
    reason: ok ? 'OK' : (garbleRatio > 0.015 ? 'HIGH_GARBLE_RATIO' : 'LOW_READABLE_DENSITY'),
  };
}

function buildLinesFromSortedItems(items) {
  if (!items.length) return [];
  const sorted = items.slice().sort((a, b) => {
    if (Math.abs(b.y - a.y) > 3.8) return b.y - a.y;
    return a.x - b.x;
  });
  const lines = [];
  let curY = null;
  let curXEnd = null;
  let curLine = '';
  for (const it of sorted) {
    if (curY !== null && Math.abs(it.y - curY) > 3.8) {
      if (curLine.trim()) lines.push(curLine.trim());
      curLine = it.str;
    } else {
      const gap = curXEnd !== null ? it.x - curXEnd : 0;
      const needSpace = gap > 5.5 && curLine && !/\s$/.test(curLine) && !/^\s/.test(it.str);
      curLine += (needSpace ? ' ' : '') + it.str;
    }
    curY = curY === null ? it.y : (curY * 0.7 + it.y * 0.3);
    curXEnd = Math.max(curXEnd ?? 0, it.x + Math.max(it.w, it.str.length * 4));
  }
  if (curLine.trim()) lines.push(curLine.trim());
  return lines;
}

export function reconstructPageLinesFromItems(rawItems, pageWidth = 595) {
  const items = (rawItems || [])
    .filter(it => typeof it?.str === 'string' && it.str.replace(/\s+/g, '').length > 0)
    .map(it => ({
      str: it.str,
      x: Number(it.transform?.[4] ?? it.x ?? 0),
      y: Number(it.transform?.[5] ?? it.y ?? 0),
      w: Math.max(0, Number(it.width ?? it.w ?? 0)),
    }));
  if (!items.length) return [];

  // Detect two-column resume layout (e.g. sidebar + main body) without splitting normal right-aligned date headers
  if (items.length >= 10 && pageWidth >= 360) {
    const ys = items.map(i => i.y);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const spanY = Math.max(1, maxY - minY);
    const fullWidthBanner = items.filter(i => i.y > maxY - spanY * 0.14 && i.x < pageWidth * 0.35 && (i.x + i.w) > pageWidth * 0.62);
    const bannerSet = new Set(fullWidthBanner);
    const bodyItems = items.filter(i => !bannerSet.has(i));
    if (bodyItems.length >= 8) {
      let bestSplit = null;
      for (const ratio of [0.28, 0.32, 0.36, 0.40, 0.48, 0.52]) {
        const splitX = pageWidth * ratio;
        const left = bodyItems.filter(i => i.x + i.w <= splitX + 4);
        const right = bodyItems.filter(i => i.x >= splitX + 14);
        const crossing = bodyItems.filter(i => i.x < splitX + 14 && (i.x + i.w) > splitX + 4);
        if (left.length >= 3 && right.length >= 4 && crossing.length <= Math.max(1, Math.floor(bodyItems.length * 0.05))) {
          const rightLongCount = right.filter(i => i.str.trim().length >= 8 && !/^\d{4}[./\-年]/.test(i.str.trim())).length;
          const leftLongCount = left.filter(i => i.str.trim().length >= 4).length;
          if (rightLongCount >= 2 && leftLongCount >= 2) {
            bestSplit = splitX + 9;
            break;
          }
        }
      }
      if (bestSplit !== null) {
        const leftAll = bodyItems.filter(i => (i.x + i.w * 0.5) < bestSplit);
        const rightAll = bodyItems.filter(i => (i.x + i.w * 0.5) >= bestSplit);
        return [
          ...buildLinesFromSortedItems(fullWidthBanner),
          ...buildLinesFromSortedItems(leftAll),
          ...buildLinesFromSortedItems(rightAll),
        ];
      }
    }
  }
  return buildLinesFromSortedItems(items);
}

export async function extractPdfBufferWithPdfJs(buffer) {
  const { lib, cMapUrl, standardFontDataUrl } = await getServerPdfJs();
  const data = new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength);
  const loadingTask = lib.getDocument({
    data: new Uint8Array(data),
    cMapUrl,
    cMapPacked: true,
    standardFontDataUrl,
    useSystemFonts: true,
    isEvalSupported: false,
    disableFontFace: true,
    verbosity: 0,
  });
  const pdf = await loadingTask.promise;
  try {
    const pages = [];
    const maxPages = Math.min(pdf.numPages, 12);
    for (let p = 1; p <= maxPages; p++) {
      const page = await pdf.getPage(p);
      const viewport = page.getViewport({ scale: 1.0 });
      const tc = await page.getTextContent();
      const lines = reconstructPageLinesFromItems(tc.items || [], viewport.width || 595);
      if (lines.length) pages.push(lines.join('\n'));
    }
    return pages.join('\n\n').trim();
  } finally {
    await pdf.destroy().catch(() => {});
  }
}

export function extractDocxBuffer(buffer) {
  const bytes = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer);
  let eocd = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65558); i--) {
    if (bytes.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('INVALID_DOCX_ARCHIVE');
  const cdSize = bytes.readUInt32LE(eocd + 12);
  const cdOffset = bytes.readUInt32LE(eocd + 16);
  let pos = cdOffset;
  let xml = '';
  while (pos < cdOffset + cdSize && pos + 46 <= bytes.length) {
    if (bytes.readUInt32LE(pos) !== 0x02014b50) break;
    const method = bytes.readUInt16LE(pos + 10);
    const compSize = bytes.readUInt32LE(pos + 20);
    const nameLen = bytes.readUInt16LE(pos + 28);
    const extraLen = bytes.readUInt16LE(pos + 30);
    const commentLen = bytes.readUInt16LE(pos + 32);
    const localOff = bytes.readUInt32LE(pos + 42);
    const entryName = bytes.subarray(pos + 46, pos + 46 + nameLen).toString('utf8');
    pos += 46 + nameLen + extraLen + commentLen;
    if (entryName === 'word/document.xml' && localOff + 30 <= bytes.length) {
      const lNameLen = bytes.readUInt16LE(localOff + 26);
      const lExtraLen = bytes.readUInt16LE(localOff + 28);
      const dataStart = localOff + 30 + lNameLen + lExtraLen;
      const slice = bytes.subarray(dataStart, dataStart + compSize);
      if (method === 0) xml = slice.toString('utf8');
      else if (method === 8) xml = inflateRawSync(slice).toString('utf8');
      break;
    }
  }
  if (!xml) throw new Error('DOCX_XML_MISSING');
  return xml
    .replace(/<w:(?:br|cr)\b[^>]*\/?>/gi, '\n')
    .replace(/<w:tab\b[^>]*\/?>/gi, '  ')
    .replace(/<\/w:tc>/gi, ' | ')
    .replace(/<\/w:(?:p|tr)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'")
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

const NOISE_FILENAME_TOKENS = /^(?:个人简历|中文简历|英文简历|求职简历|应聘简历|简历|校招|秋招|春招|暑期实习|日常实习|实习|应届|最新版本|终版|最终版|定稿|resume|cv|curriculum|vitae|v\d+|\d{6,8})$/i;
const ROLE_KEYWORD_RE = /(?:工程师|实习生|研究员|分析师|产品经理|项目经理|客户经理|专员|设计师|架构师|测试开发|运维开发|企业法务|法务合规|律师助理|合规专员|审计员|财务会计|投研|行研|临床监查|药物警戒|药品注册|兽医|教研|主讲教师|教师|编导|内容策划|新媒体运营|产品运营|海外运营|翻译|管培生|顾问|科研助理)/;
const SCHOOL_KEYWORD_RE = /(?:大学|学院|University|College|Institute)/i;

export function extractFilenameHints(fileName = '') {
  const base = String(fileName || '')
    .replace(/^.*[\\/]/, '')
    .replace(/\.[a-z0-9]{1,6}$/i, '')
    .replace(/[（(]\d+[)）]$/, '')
    .trim();
  if (!base) return { intent: '', school: '', graduationYear: null, majorHint: '', nameCandidates: [] };

  const rawParts = base.split(/[_｜|\-—–·\s]+/).map(s => s.trim()).filter(Boolean);
  let intent = '';
  let school = '';
  let graduationYear = null;
  let majorHint = '';
  const nameCandidates = [];

  for (const part of rawParts) {
    if (NOISE_FILENAME_TOKENS.test(part)) continue;
    const gradMatch = part.match(/^(202[5-9])\s*届$/);
    if (gradMatch) {
      graduationYear = Number(gradMatch[1]);
      continue;
    }
    if (!school && SCHOOL_KEYWORD_RE.test(part) && part.length >= 4 && part.length <= 24) {
      school = part;
      continue;
    }
    if (!intent && ROLE_KEYWORD_RE.test(part) && part.length >= 3 && part.length <= 32) {
      intent = part.replace(/(?:中文|英文)?简历$/i, '').trim();
      continue;
    }
    // Likely Chinese personal name (2-4 CJK chars, not matching common degree/major/noise terms)
    if (/^[\u4e00-\u9fa5]{2,4}$/.test(part) &&
        !/^(?:本科|硕士|博士|大一|大二|大三|大四|研一|研二|研三|计算机|软件|自动化|金融|经济|法学|临床|汉语言|求职|应聘|作品集)$/.test(part)) {
      nameCandidates.push(part);
    } else if (!majorHint && /^[\u4e00-\u9fa5]{2,14}$/.test(part)) {
      majorHint = part;
    }
  }
  return { intent, school, graduationYear, majorHint, nameCandidates };
}

export function redactResumePii(rawText, nameCandidates = []) {
  let out = String(rawText || '');
  out = out
    .replace(/(?:姓名|本人姓名|求职者|候选人|学号|身份证(?:号)?|手机(?:号|号码)?|电话|联系电话|微信(?:号)?|QQ(?:号)?|邮箱|电子邮箱|家庭住址|通讯地址|现居地)\s*[:：]\s*[^\n|｜,，;；]{1,50}/gi, '')
    .replace(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi, '')
    .replace(/(?<!\d)(?:\+?86[- ]?)?1[3-9]\d{9}(?!\d)/g, '')
    .replace(/(?<!\d)\d{17}[\dXx](?!\d)/g, '');
  for (const cand of nameCandidates) {
    if (cand && cand.length >= 2 && cand.length <= 4) {
      const escaped = cand.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      out = out.replace(new RegExp(escaped, 'g'), '');
    }
  }
  return out.replace(/[ \t]{3,}/g, '  ').replace(/\n{3,}/g, '\n\n').trim();
}

const VISUAL_DESIGN_STRONG_RE = /(?:视觉设计|交互设计|ui\s*设计|ux\s*设计|ui\/ux|figma|sketch|平面设计|海报设计|品牌视觉|原画|动效设计|游戏美术|技术美术|视觉传达)/i;
const ENGINEERING_ALGO_SKILL_SET = new Set([
  'python', 'java', 'cpp_modern', 'golang', 'embedded_c', 'mcu', 'rtos', 'industrial_bus',
  'computer_vision', 'ros_slam', 'deep_learning', 'ml_basics', 'llm_app_dev', 'ai_agent_workflow',
  'fpga_verilog', 'pcb', 'analog_digital', 'control_system', 'plc', 'solidworks', 'finite_element',
  'spring_boot', 'sql_rdbms', 'linux_deploy', 'cloud_k8s', 'redis', 'mq_kafka', 'algorithms', 'data_structures',
]);

export function inferEntryJobFamilyAndSkills(entry, engine, globalContext = {}) {
  const title = String(entry?.title || '').trim();
  const desc = String(entry?.desc || '').trim();
  const role = String(entry?.role || '').trim();
  const combined = `${title} ${role} ${desc}`.trim();

  const directSkills = [...new Set(engine.extractSkillsFromText(combined).map(s => s.skillId))]
    .filter(sid => !engine.GENERIC_SKILL_IDS?.has(sid));
  const hasEngAlgoSignal = directSkills.some(sid => ENGINEERING_ALGO_SKILL_SET.has(sid))
    || /(?:算法|深度学习|神经网络|多模态|光流|单目深度|点云|slam|ros|具身智能|机器人|嵌入式|stm32|微服务|后端|前端|量化|临床|法务|审计|化工)/i.test(combined + ' ' + (globalContext.intent || ''));

  // Determine candidate jobFamily carefully without bare 2-char substring traps!
  let fam = null;
  const intentFam = globalContext.intent ? engine.jobFamilyOf?.({ title: globalContext.intent }) : null;
  const roleFam = role ? engine.jobFamilyOf?.({ title: role }) : null;
  const titleFam = title ? engine.jobFamilyOf?.({ title }) : null;
  fam = roleFam || titleFam || null;

  // Guard 1: Never classify engineering/algorithm/research entries into visual-design/editorial/store-retail unless strong domain evidence exists
  if (fam && ['visual-design', 'editorial', 'store-retail'].includes(fam.id)) {
    if (hasEngAlgoSignal && !VISUAL_DESIGN_STRONG_RE.test(`${title} ${role}`)) {
      fam = null;
    }
  }

  // Guard 2: If entry is a research paper or technical project whose title didn't name a job role, infer from directSkills or global intent
  if (!fam) {
    if (directSkills.some(s => ['computer_vision', 'deep_learning', 'ml_basics', 'ros_slam', 'nlp'].includes(s)) ||
        /(?:多模态|单目深度|光流|具身智能|transformer|diffusion|点云|大模型微调)/i.test(combined)) {
      fam = engine.CAREER_DIRECTIONS?.flatMap(d => d.families).find(f => f.id === 'machine-learning') || intentFam;
    } else if (directSkills.some(s => ['llm_app_dev', 'ai_agent_workflow'].includes(s))) {
      fam = engine.CAREER_DIRECTIONS?.flatMap(d => d.families).find(f => f.id === 'ai-applications') || intentFam;
    } else if (directSkills.some(s => ['mcu', 'embedded_c', 'rtos', 'industrial_bus'].includes(s))) {
      fam = engine.CAREER_DIRECTIONS?.flatMap(d => d.families).find(f => f.id === 'firmware') || intentFam;
    } else if (directSkills.some(s => ['java', 'spring_boot', 'golang', 'redis', 'mq_kafka'].includes(s))) {
      fam = engine.CAREER_DIRECTIONS?.flatMap(d => d.families).find(f => f.id === 'backend') || intentFam;
    } else if (intentFam && directSkills.length > 0) {
      fam = intentFam;
    }
  }

  // Compute optional suggested skills (NEVER checked by default!)
  const suggestedSkills = [];
  if (fam) {
    const dir = (engine.CAREER_DIRECTIONS || []).find(d => d.id === fam.directionId);
    for (const sid of (dir?.skillIds || [])) {
      if (directSkills.includes(sid) || engine.GENERIC_SKILL_IDS?.has(sid)) continue;
      if (hasEngAlgoSignal && ['copywriting', 'video_editing', 'language_norm', 'new_media_ops', 'store_operations'].includes(sid)) continue;
      suggestedSkills.push(sid);
      if (suggestedSkills.length >= 4) break;
    }
  }

  return {
    jobFamilyId: fam?.id || '',
    jobFamilyName: fam?.name || '',
    directSkills: directSkills.slice(0, 8),
    suggestedSkills,
  };
}

const SECTION_HEADER_PATTERNS = [
  ['education', /^(?:教育背景|教育经历|学历背景|基本资料|基本信息|education(?:al)?(?:\s+background)?)$/i],
  ['实习', /^(?:实习经历|工作经历|实习与工作经历|实习与实践(?:经历)?|实习与项目经历|企业实习|专业实习|(?:work|professional|internship)\s*experience|internships?)$/i],
  ['科研', /^(?:科研经历|研究经历|学术经历|课题经历|科研项目|科研与项目(?:经历)?|研究与项目(?:经历)?|学术与科研(?:经历)?|学术论文|发表论文|论文与专利|学术成果|research(?:\s+experience)?|publications?|papers?)$/i],
  ['项目', /^(?:项目经历|项目经验|代表项目|核心项目|工程项目|技术项目|实践经历|项目与科研(?:经历)?|项目与实践(?:经历)?|课程设计(?:与项目)?(?:经历)?|projects?|project\s+experience|selected\s+projects)$/i],
  ['竞赛', /^(?:竞赛经历|竞赛获奖|学科竞赛|获奖经历|荣誉奖项|荣誉奖励|奖项与荣誉|竞赛与奖项|竞赛与获奖(?:经历)?|awards?|honors?|competitions?)$/i],
  ['courses', /^(?:主修课程|核心课程|相关课程|修读课程|relevant\s+coursework|courses?)$/i],
  ['skills', /^(?:专业技能|个人技能|技术栈|技能清单|技能特长|(?:technical\s+)?skills?)$/i],
  ['校园经历', /^(?:校园经历|社团经历|学生工作|社会实践|校园实践|leadership|activities)$/i],
  ['summary', /^(?:自我评价|个人总结|个人优势|求职意向|summary|objective|profile)$/i],
];

const DATE_RANGE_LINE_RE = /((?:19|20)\d{2}\s*[./\-年]\s*(?:1[0-2]|0?[1-9])\s*月?|(?:19|20)\d{2})\s*(?:-{1,2}|[–—~～至到]|to)\s*((?:19|20)\d{2}\s*[./\-年]\s*(?:1[0-2]|0?[1-9])\s*月?|(?:19|20)\d{2}|至今|现在|present|now)/i;

function classifyHeader(rawLine) {
  const clean = String(rawLine || '')
    .replace(/^[#*>\-\s【\[（(]+|[】\]）):\s：]+$/g, '')
    .replace(/^[一二三四五六七八九十\d]+[、.\s]+/, '')
    .trim();
  if (!clean || clean.length > 28) return null;
  const compact = /^[\u4e00-\u9fa5\s/与及和]+$/.test(clean) ? clean.replace(/\s+/g, '') : clean;
  for (const [kind, re] of SECTION_HEADER_PATTERNS) {
    if (re.test(compact)) return kind;
  }
  return null;
}

export function parseStructuredResumeDeterministic(rawText, { fileName = '', engine } = {}) {
  const hints = extractFilenameHints(fileName);
  const scrubbed = redactResumePii(rawText, hints.nameCandidates);
  const lines = scrubbed.split(/\r?\n/).map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean);

  const profile = {
    school: hints.school || '',
    major: hints.majorHint || '',
    grade: '',
    graduationDate: hints.graduationYear ? `${hints.graduationYear}-06` : '',
    degree: '',
    gpa: '',
    rank: '',
    rankTotal: '',
    intent: hints.intent || '',
    courses: [],
  };

  // Extract header/education facts from top 35 lines
  const headText = lines.slice(0, 35).join('\n');
  if (!profile.school) {
    const schoolMatch = headText.match(/([\u4e00-\u9fa5]{2,16}(?:大学|学院)(?:[（(][\u4e00-\u9fa5A-Za-z0-9]+[)）])?)/);
    if (schoolMatch) profile.school = schoolMatch[1];
  }
  const intentLabeled = headText.match(/(?:求职意向|目标岗位|应聘岗位|意向岗位|应聘职位)\s*[:：]\s*([^\n|｜,，;；]{2,32})/);
  if (intentLabeled) profile.intent = intentLabeled[1].trim();

  const majorLabeled = headText.match(/(?:专业|所学专业|主修专业|修读专业)\s*[:：]\s*([^\n|｜,，;；()（）]{2,22})/);
  if (majorLabeled) {
    profile.major = majorLabeled[1].trim();
  } else if (!profile.major && engine) {
    // Scan lines near school for known MOE major names or major patterns
    for (const line of lines.slice(0, 20)) {
      const tokens = line.split(/[|｜/·\s,，：:（）()]+/).filter(t => t.length >= 2 && t.length <= 18);
      const found = tokens.find(t => (typeof engine.majorFamilyOf === 'function' ? engine.majorFamilyOf(t) : engine.majorOf?.(t)) && !SCHOOL_KEYWORD_RE.test(t) && !ROLE_KEYWORD_RE.test(t));
      if (found) { profile.major = found; break; }
    }
  }

  const degMatch = headText.match(/(博士研究生|硕士研究生|本科生|博士|硕士|本科|学士)/);
  if (degMatch) {
    profile.degree = /博/.test(degMatch[1]) ? 'phd' : /硕/.test(degMatch[1]) ? 'master' : 'bachelor';
  }
  const gpaPct = headText.match(/(?:均分|平均学分绩|加权平均分?|成绩)\s*[:：]?\s*(100|[5-9]\d(?:\.\d{1,2})?)\s*(?:\/100|分|%)/i)
    || headText.match(/GPA\s*[:：]?\s*([2-4]\.\d{1,2})\s*\/\s*(4(?:\.0+)?|5(?:\.0+)?)/i);
  if (gpaPct) {
    if (gpaPct[2]) {
      const val = parseFloat(gpaPct[1]);
      const scale = parseFloat(gpaPct[2]);
      profile.gpa = String(Math.min(100, Math.round((val / scale) * 100 * 10) / 10));
    } else {
      profile.gpa = gpaPct[1];
    }
  }
  const rankMatch = headText.match(/(?:排名|专业排名)\s*[:：]?\s*(\d{1,3})\s*\/\s*(\d{2,4})/);
  if (rankMatch) {
    profile.rank = rankMatch[1];
    profile.rankTotal = rankMatch[2];
  }
  const gradExplicit = headText.match(/(202[5-9])\s*届/);
  if (gradExplicit && !profile.graduationDate) {
    profile.graduationDate = `${gradExplicit[1]}-06`;
  }
  // Only match multi-year education spans (e.g. 2023.09 - 2027.06, span >= 2 years)
  for (const m of headText.matchAll(/(20\d{2})\s*[./\-年]\s*(?:0?[1-9]|1[0-2])?\s*月?\s*(?:-{1,2}|[–—~～至到])\s*(202[5-9])\s*[./\-年]?\s*(1[0-2]|0?[1-9])?/g)) {
    if (profile.graduationDate) break;
    const sy = Number(m[1]);
    const gy = Number(m[2]);
    if (gy - sy >= 2 && gy - sy <= 6) {
      const gm = String(Number(m[3] || 6)).padStart(2, '0');
      profile.graduationDate = `${gy}-${gm}`;
      break;
    }
  }
  if (profile.graduationDate) {
    const gy = Number(profile.graduationDate.slice(0, 4));
    const diff = gy - 2027;
    if (profile.degree === 'master') profile.grade = diff <= 0 ? '研三' : diff === 1 ? '研二' : '研一';
    else profile.grade = diff <= 0 ? '大四' : diff === 1 ? '大三' : diff === 2 ? '大二' : '大一';
  }

  // Course list extraction
  const courseLineMatch = scrubbed.match(/(?:主修课程|核心课程|相关课程)\s*[:：]\s*([^\n]{4,260})/);
  if (courseLineMatch) {
    profile.courses = courseLineMatch[1]
      .split(/[、,，;；|｜/]+/)
      .map(c => c.replace(/[（(][^)）]*[)）]/g, '').trim())
      .filter(c => c.length >= 2 && c.length <= 24)
      .slice(0, 18);
  }

  // Segment experiences by section & date headers
  const entries = [];
  let currentSection = '项目';
  let curEntry = null;

  const flushEntry = () => {
    if (!curEntry) return;
    curEntry.title = curEntry.title.replace(/^[-•●▪◆*·\d.)、\s]+/, '').trim();
    curEntry.desc = curEntry.descLines.join('\n').trim();
    delete curEntry.descLines;
    if ((curEntry.title.length >= 2 && curEntry.desc.length >= 6) || curEntry.title.length >= 8) {
      if (!curEntry.title) curEntry.title = curEntry.desc.slice(0, 28);
      const urlMatch = (curEntry.title + ' ' + curEntry.desc).match(/https?:\/\/[^\s)）\]>"']+/i);
      curEntry.artifactUrl = urlMatch ? urlMatch[0] : '';
      entries.push(curEntry);
    }
    curEntry = null;
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const headerKind = classifyHeader(line);
    if (headerKind) {
      flushEntry();
      currentSection = headerKind;
      continue;
    }
    if (['education', 'skills', 'summary'].includes(currentSection)) continue;
    if (currentSection === 'courses') {
      const more = line.split(/[、,，;；|｜]+/).map(s => s.trim()).filter(s => s.length >= 2 && s.length <= 22);
      for (const c of more) if (!profile.courses.includes(c) && profile.courses.length < 20) profile.courses.push(c);
      continue;
    }

    const dateHit = line.match(DATE_RANGE_LINE_RE);
    const isBullet = /^(?:[-•●▪◆➢*·]|\d{1,2}[.、)]|[（(]\d[)）])\s*/.test(line);
    const looksLikeNewHeader = Boolean(dateHit) && !isBullet && line.length <= 96;

    if (looksLikeNewHeader) {
      flushEntry();
      const period = dateHit[0].replace(/\s+/g, '');
      const rest = line.replace(dateHit[0], ' ').replace(/\s*[|｜·]\s*/g, ' · ').replace(/^[\s·\-–—:：,，]+|[\s·\-–—:：,，]+$/g, '').trim();
      const parts = rest.split(/\s*·\s*/).filter(Boolean);
      let title = parts[0] || rest || '结构化经历';
      let role = parts.slice(1).find(p => ROLE_KEYWORD_RE.test(p) || /一作|二作|负责人|队长|核心成员|独立/.test(p)) || '';
      if (parts.length >= 2 && !role) title = parts.slice(0, 2).join(' · ');
      curEntry = {
        id: `res_ent_${entries.length + 1}`,
        included: true,
        type: ['实习', '科研', '项目', '竞赛', '校园经历'].includes(currentSection) ? currentSection : '项目',
        title,
        period,
        role,
        descLines: [],
        artifactUrl: '',
      };
      continue;
    }

    if (currentSection === '竞赛' && line.length >= 6 && line.length <= 85 && /(?:奖|杯|赛|竞赛|挑战赛|锦标赛|金奖|银奖|铜奖|优胜)/.test(line)) {
      flushEntry();
      const singleDate = line.match(/(?:19|20)\d{2}(?:[./\-年](?:1[0-2]|0?[1-9])月?)?/);
      const period = singleDate ? singleDate[0] : '';
      const title = singleDate ? line.replace(singleDate[0], '').replace(/^[\s·|｜\-–—]+|[\s·|｜\-–—]+$/g, '').trim() : line;
      entries.push({
        id: `res_ent_${entries.length + 1}`,
        included: true,
        type: '竞赛',
        title: title || line,
        period,
        role: '',
        desc: line,
        artifactUrl: '',
      });
      continue;
    }

    if (!curEntry) {
      if (!isBullet && line.length >= 4 && line.length <= 68 && !/[。；！]$/.test(line)) {
        curEntry = {
          id: `res_ent_${entries.length + 1}`,
          included: true,
          type: ['实习', '科研', '项目', '竞赛', '校园经历'].includes(currentSection) ? currentSection : '项目',
          title: line,
          period: '',
          role: '',
          descLines: [],
          artifactUrl: '',
        };
      } else {
        curEntry = {
          id: `res_ent_${entries.length + 1}`,
          included: true,
          type: ['实习', '科研', '项目', '竞赛', '校园经历'].includes(currentSection) ? currentSection : '项目',
          title: line.replace(/^[-•●▪◆➢*·\d.、)\s]+/, '').slice(0, 36),
          period: '',
          role: '',
          descLines: [line],
          artifactUrl: '',
        };
      }
    } else {
      if (!curEntry.role && /^(?:个人角色|担任角色|岗位职责|职责|角色)\s*[:：]\s*(.{2,30})$/.test(line)) {
        curEntry.role = line.replace(/^[^:：]+[:：]\s*/, '').trim();
      } else {
        curEntry.descLines.push(line);
      }
    }
  }
  flushEntry();

  if (engine) {
    for (const ent of entries) {
      const enriched = inferEntryJobFamilyAndSkills(ent, engine, profile);
      ent.jobFamilyId = enriched.jobFamilyId;
      ent.jobFamilyName = enriched.jobFamilyName;
      ent.directSkills = enriched.directSkills;
      ent.suggestedSkills = enriched.suggestedSkills;
    }
  }

  return {
    sourceFileName: fileName,
    rawText: scrubbed,
    profile,
    entries: entries.slice(0, 18),
  };
}

async function refineResumeWithFastLlm(scrubbedText, baseline, { fetcher, engine }) {
  const providers = getEnvCloudProviders();
  const cloudConfig = getEnvCloudConfig();
  if (!cloudConfig && !providers.length) return null;

  const systemPrompt = [
    '你是高精度中文/英文简历结构化解析器。输入文本已完成隐私脱敏，严禁编造原文不存在的学校、专业、成绩或项目经历。',
    '请将简历准确切分为个人学籍摘要与结构化经历数组（同一段项目/论文/实习的多行描述必须合并在同一张经历卡内，绝不能按行切碎！）。',
    '只输出严格合法的 JSON 对象（不要 Markdown 代码块），格式如下：',
    '{"profile":{"school":"","major":"","degree":"bachelor|master|phd|","graduationDate":"YYYY-MM或空","gpa":"百分制数字字符串或空","rank":"","rankTotal":"","intent":"求职意向岗位","courses":["课程1"]},"entries":[{"type":"实习|科研|项目|竞赛|课程项目|校园经历","title":"项目/论文/单位名称","period":"起止年月","role":"个人角色","desc":"完整要点描述（多条用换行分隔）","artifactUrl":"原文中的https链接或空"}]}',
  ].join('\n');

  const res = await callCloudChat({
    cloudConfig,
    providers,
    tier: 'fast',
    system: systemPrompt,
    userContent: scrubbedText.slice(0, 9500),
    stream: false,
    maxTokens: 2000,
    temperature: 0.05,
    timeoutMs: 20000,
    fetcher,
    preserveRawOutput: true,
  });

  const raw = String(res.content || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  const jsonMatch = raw.match(/\{[\s\S]*\}/);
  if (!jsonMatch) return null;
  const parsed = JSON.parse(jsonMatch[0]);
  if (!parsed || typeof parsed !== 'object') return null;

  const mergedProfile = {
    school: String(parsed.profile?.school || baseline.profile.school || '').trim().slice(0, 60),
    major: String(parsed.profile?.major || baseline.profile.major || '').trim().slice(0, 50),
    degree: ['bachelor', 'master', 'phd'].includes(parsed.profile?.degree) ? parsed.profile.degree : baseline.profile.degree,
    graduationDate: /^20\d{2}-(?:0[1-9]|1[0-2])$/.test(parsed.profile?.graduationDate || '')
      ? parsed.profile.graduationDate
      : baseline.profile.graduationDate,
    grade: baseline.profile.grade,
    gpa: String(parsed.profile?.gpa || baseline.profile.gpa || '').trim().slice(0, 12),
    rank: String(parsed.profile?.rank || baseline.profile.rank || '').trim().slice(0, 8),
    rankTotal: String(parsed.profile?.rankTotal || baseline.profile.rankTotal || '').trim().slice(0, 8),
    intent: String(parsed.profile?.intent || baseline.profile.intent || '').trim().slice(0, 50),
    courses: Array.isArray(parsed.profile?.courses) && parsed.profile.courses.length
      ? parsed.profile.courses.map(c => String(c || '').trim()).filter(Boolean).slice(0, 20)
      : baseline.profile.courses,
  };
  if (mergedProfile.graduationDate && !mergedProfile.grade) {
    const gy = Number(mergedProfile.graduationDate.slice(0, 4));
    const diff = gy - 2027;
    mergedProfile.grade = mergedProfile.degree === 'master'
      ? (diff <= 0 ? '研三' : diff === 1 ? '研二' : '研一')
      : (diff <= 0 ? '大四' : diff === 1 ? '大三' : diff === 2 ? '大二' : '大一');
  }

  const validTypes = new Set(['实习', '科研', '项目', '竞赛', '课程项目', '校园经历']);
  const llmEntries = Array.isArray(parsed.entries)
    ? parsed.entries
        .filter(e => e && typeof e.title === 'string' && e.title.trim().length >= 2)
        .slice(0, 18)
        .map((e, idx) => {
          const item = {
            id: `res_ent_${idx + 1}`,
            included: true,
            type: validTypes.has(e.type) ? e.type : (/实习/.test(e.type || '') ? '实习' : '项目'),
            title: String(e.title || '').trim().slice(0, 120),
            period: String(e.period || '').trim().slice(0, 40),
            role: String(e.role || '').trim().slice(0, 50),
            desc: String(e.desc || '').trim().slice(0, 2400),
            artifactUrl: /^https?:\/\//i.test(String(e.artifactUrl || '').trim()) ? String(e.artifactUrl).trim() : '',
          };
          if (engine) {
            const enriched = inferEntryJobFamilyAndSkills(item, engine, mergedProfile);
            item.jobFamilyId = enriched.jobFamilyId;
            item.jobFamilyName = enriched.jobFamilyName;
            item.directSkills = enriched.directSkills;
            item.suggestedSkills = enriched.suggestedSkills;
          }
          return item;
        })
    : [];

  return {
    extractModel: res.model,
    profile: mergedProfile,
    entries: llmEntries.length ? llmEntries : baseline.entries,
  };
}

export function createResumeParserHandler({ catalogFile, llmFetcher = fetch } = {}) {
  let cachedEngine = null;
  const getEngine = () => {
    if (!cachedEngine) cachedEngine = employmentEngine(readEmploymentData(catalogFile));
    return cachedEngine;
  };

  return async function handleResumeParse(request, pathname, send, readLocalJson) {
    if (pathname !== '/api/profile/parse-resume') return false;
    if (request.method !== 'POST') {
      request.resume();
      send(405, { error: 'POST_REQUIRED' });
      return true;
    }
    const input = await readLocalJson({ browserOnly: true, maxBytes: 12 * 1024 * 1024 });
    if (!input.ok) {
      send(input.status, { error: input.error });
      return true;
    }
    const body = input.value || {};
    const fileName = String(body.fileName || '').trim().slice(0, 180);
    const ext = fileName.toLowerCase().split('.').pop() || '';
    const useLlm = body.useLlm !== false;
    const engine = getEngine();

    try {
      let extractedText = '';
      let extractEngine = 'raw-paste';
      if (typeof body.fileBase64 === 'string' && body.fileBase64.length > 0) {
        const buf = Buffer.from(body.fileBase64, 'base64');
        if (buf.byteLength > 8 * 1024 * 1024) {
          send(413, { ok: false, error: 'FILE_TOO_LARGE' });
          return true;
        }
        if (ext === 'pdf' || body.mimeType === 'application/pdf' || buf.subarray(0, 5).toString('latin1') === '%PDF-') {
          extractedText = await extractPdfBufferWithPdfJs(buf);
          extractEngine = 'backend-pdfjs-cmap';
        } else if (ext === 'docx' || body.mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
          extractedText = extractDocxBuffer(buf);
          extractEngine = 'backend-docx-xml';
        } else if (ext === 'doc') {
          send(400, { ok: false, error: 'LEGACY_DOC_FORMAT' });
          return true;
        } else {
          extractedText = buf.toString('utf8');
          extractEngine = 'backend-utf8';
        }
      } else if (typeof body.rawText === 'string') {
        extractedText = body.rawText.slice(0, 30000);
      }

      const quality = assessExtractedTextQuality(extractedText);
      if (!extractedText.trim()) {
        send(422, { ok: false, error: 'EMPTY_EXTRACTED_TEXT', quality });
        return true;
      }

      const baseline = parseStructuredResumeDeterministic(extractedText, { fileName, engine });
      let finalDraft = {
        ok: true,
        sourceFileName: fileName,
        extractEngine,
        extractModel: null,
        qualityScore: quality.qualityScore,
        quality,
        rawText: baseline.rawText,
        profile: baseline.profile,
        entries: baseline.entries,
      };

      if (useLlm && quality.qualityScore >= 45) {
        try {
          const llmRefined = await refineResumeWithFastLlm(baseline.rawText, baseline, { fetcher: llmFetcher, engine });
          if (llmRefined) {
            finalDraft = {
              ...finalDraft,
              extractEngine: `${extractEngine}+llm`,
              extractModel: llmRefined.extractModel,
              profile: llmRefined.profile,
              entries: llmRefined.entries,
            };
          }
        } catch {}
      }

      send(200, finalDraft);
      return true;
    } catch (err) {
      send(422, {
        ok: false,
        error: err?.message === 'LEGACY_DOC_FORMAT' ? 'LEGACY_DOC_FORMAT' : 'RESUME_PARSE_FAILED',
        message: err?.message || 'Failed to parse resume document',
      });
      return true;
    }
  };
}
