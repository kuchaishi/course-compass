/**
 * Course Compass · Universal Chinese University Curriculum Parser
 *
 * Handles:
 *  1. Coordinate-aware PDF tables (pdfjs-dist items with x/y/width across ALL pages)
 *     - Multi-line headers, vertically centered wrapped course names (Voronoi row bands)
 *     - Vertical merged `课程性质` sidebar reconstruction
 *     - Continuation-page column inheritance (e.g. Page 6 -> Page 7)
 *     - Multiple tables per page (e.g. semester-by-semester tables)
 *     - Automatic rejection of cover pages, 培养目标, 毕业要求, 支撑矩阵图, 内涵观测点,
 *       拓扑图, 学时学分比例汇总表, 小计/合计/总计, 脚注说明
 *  2. Structured DOCX XML `<w:tbl>` tables
 *  3. CSV / TSV / Markdown / pipe-delimited tables with header auto-detection
 *  4. Pasted plain-text course lists & section-filtered curriculum text
 */

export const CURRICULUM_PARSER_VERSION = 'curriculum-parser-2.0';

const CODE_RE = /^[A-Za-z]{0,5}\d{5,14}(?:[-_]\d{1,2})?$/;
const CODE_EMBED_RE = /\b([A-Za-z]{0,4}\d{6,14}(?:[-_]\d{1,2})?)\b/;
const CREDIT_RE = /^\d{1,2}(?:\.\d{1,2})?$/;
const HOURS_RE = /^(?:\d{1,4}(?:\+\d{1,2}[Ww周])?|\d{1,2}[Ww周]|\/|-|—)$/;
const TERM_RE = /^(?:[1-8](?:\s*[-–—~～、,，]\s*[1-8])*|第?[一二三四五六七八1-8]学期(?:[、,，]\s*第?[一二三四五六七八1-8]学期)*|秋|春|夏|短)$/;

const NON_COURSE_PAGE_RE = /(?:课程体系支撑毕业要求矩阵|毕业要求.*矩阵图|课程.*毕业要求.*对应关系|内涵观测点|分解权重|专业课程体系拓扑图|课程体系拓扑图|图例说明|毕业要求指标点分解)/;
const SUMMARY_TABLE_TITLE_RE = /^(?:学时学分分配表|学分结构(?:汇总)?表|学分分配(?:汇总)?表|各类课程学分(?:比例|分布)表|课程结构及学分比例表|教学进程总体安排表)$/;
const SUBTOTAL_ROW_RE = /^(?:小\s*计|合\s*计|总\s*计|[A-Za-z]\s*类\s*合\s*计|必修小计|选修小计|限选小计|通识.*小计|专业.*小计|实践.*小计|毕业生学分最低要求|毕业最低学分|总学分要求|合计\s*[（(])/;
const TABLE_STOP_RE = /^(?:注\s*[:：]|说明\s*[:：]|【(?:专业方向|注|说明|毕业要求)】|建议按方向选课|四年学制本科培养方案|附\s*件\s*\d|一、|二、|三、|四、|五、|六、|七、|八、|九、|十、)/;

const NON_COURSE_NAME_EXACT = new Set([
  '课程', '课程名', '课程名称', '课程编号', '课程代码', '课程性质', '课程类别', '课程类型', '课程模块',
  '总学分', '总学分数', '学分', '学分数', '总学时', '总学时数', '学时', '学时数', '学时分配', '时数分配',
  '讲授', '讲授学时', '理论', '理论学时', '实验', '实践', '实验学时', '实践学时', '上机', '周数',
  '开课学期', '学期', '建议修读学期', '考核方式', '备注', '说明', '序号', '比例', '占比',
  '必修', '选修', '限选', '任选', '必修课', '选修课', '必修课程', '选修课程', '专业选修课', '专业方向选修课',
  '通识教育课程', '通识必修课程', '通识选修课程', '学科基础教育课程', '学科基础课程', '学科基础课',
  '专业教育课程', '专业核心课程', '专业必修课程', '实践教学环节', '素质拓展课程', '挑战性课程', '专业高阶课程',
  '跨学科交叉融合课程', '个性化发展与素质拓展课程', '通识教育选修课程', '理论教学', '实践教学',
  '培养方案', '本科培养方案', '专业培养方案', '专业基本信息', '专业培养目标', '培养目标', '毕业要求',
  '毕业和学位要求', '学位要求', '主要实践教学环节', '学生在校课程安排', '学时学分分配表',
  '工程知识', '问题分析', '设计/开发解决方案', '研究', '使用现代工具', '工程与社会',
  '环境和可持续发展', '环境与可持续发展', '职业规范', '个人和团队', '个人团队', '沟通', '项目管理', '终身学习',
  '分解权重', '内涵观测点', '图例说明', '基本学分', '总学分', '个性素质拓展学分', '理论课程', '实践环节',
  '小计', '合计', '总计', '做中学', '专业方向', '方向选修课', '其它素质拓展课程',
]);

const NON_COURSE_NAME_PATTERNS = [
  /签\s*字\s*$/,
  /培养方案(?:[（(][^）)]*[）)])?$/,
  /^(?:附件|附表)\s*\d/,
  /^(?:第\s*[1-8一二三四五六七八]\s*学年|第\s*[1-8一二三四五六七八]\s*学期)/,
  /^(?:专业名称|专业代码|学院名称|学科门类|专业类别|学制|授予学位|培养目标|毕业要求|注|说明)\s*[:：]?/,
  /^(?:能够|具备|掌握|理解|培养|树立|适应|具有|通过|运用|遵循|遵从|坚持|弘扬|成为|修满|符合|建议|具体|详见|见附件|预期学生|毕业生应|本专业学生|选修其它|选修其他|学校相关|其它素质|其他素质|由.{2,}组成|其中[（(]?\d)/,
  /(?:复杂工程问题|社会主义核心价值观|社会主义事业建设者|社会责任感|职业道德和规范|可持续发展的影响|授予.*学士学位|本科毕业证书|培养方案规定的|教务部在每个学期|不参与毕业要求达成评价|最低要求为|至少修读\s*\d+|每学年不少于|等\s*\d+\s*大?模块课程组成|其它学科专业的挑战类|其它素质拓展课程)/,
  /[。！？!?]/,
  /^[（(]?\d{1,2}[)）.]\s*(?:工程知识|问题分析|设计|研究|使用现代工具|工程与社会|环境|职业规范|个人|沟通|项目管理|终身学习)/,
  /^[A-Za-z]\s*[:：]/,
  /^(?:大学|学院|系|教务处|教务部)$/,
  /(?:大学|学院)$/,
  /^[\d\s.\-–—+*/%≥≤()（）:：,，、Ww周●◎√]+$/,
  /^(?:义思想概论|义理论体系概论|统设计与实践|热学基础|礼仪沟通|目管理|理学|纲要|论类|合实践|践类|持续发展|与实践|计|程|课)$/,
];

export function normalizeCurriculumCourseKey(name) {
  return String(name || '')
    .normalize('NFKC')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/[（(]/g, '(')
    .replace(/[）)]/g, ')');
}

export function cleanCourseNameText(raw) {
  let s = String(raw || '')
    .replace(/\r?\n/g, '')
    .replace(/\u00a0/g, ' ')
    .replace(/^["'《<【]+|["'》>】]+$/g, '')
    .replace(/^[•●·\-*]+\s*/, '')
    .trim();
  // Remove spaces adjacent to CJK characters, Chinese/ASCII parens, slashes, hyphens
  s = s
    .replace(/([\u4e00-\u9fff])\s+([\u4e00-\u9fff])/g, '$1$2')
    .replace(/([\u4e00-\u9fff])\s+([A-Za-z0-9（(])/g, '$1$2')
    .replace(/([A-Za-z0-9）)])\s+([\u4e00-\u9fff])/g, '$1$2')
    .replace(/([（(])\s+/g, '$1')
    .replace(/\s+([）)])/g, '$1')
    .replace(/\s*([/／])\s*/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .replace(/[。；;，,、]+$/, '')
    .trim();
  // Fix accidental leading/trailing orphan punctuation
  s = s.replace(/^[,，、;；:：]+/, '').trim();
  return s;
}

export function joinCellFragments(parts) {
  const clean = (parts || []).map(p => String(p || '').trim()).filter(Boolean);
  if (!clean.length) return '';
  let out = clean[0];
  for (let i = 1; i < clean.length; i++) {
    const prev = out;
    const next = clean[i];
    const needSpace = /[A-Za-z]$/.test(prev) && /^[A-Za-z]/.test(next);
    out += (needSpace ? ' ' : '') + next;
  }
  return cleanCourseNameText(out);
}

export function normalizeCategoryLabel(rawCat, note = '', tableTitle = '') {
  const s = `${rawCat || ''} ${tableTitle || ''}`.replace(/\s+/g, '');
  const n = String(note || '').replace(/\s+/g, '');
  if (/专业方向选修|专业选修/.test(s)) return '专业选修';
  if (/挑战性/.test(s) || /挑战性/.test(n)) return '挑战性选修';
  if (/专业高阶|高阶/.test(s) || /高阶|做中学/.test(n)) return '专业高阶选修';
  if (/跨学科/.test(s)) return '跨学科选修';
  if (/素质拓展/.test(s)) return '素质拓展';
  if (/实践教学|独立设实验|实践环节|集中实践/.test(s)) return '实践环节';
  if (/学科基础|大类基础|专业基础/.test(s)) return '学科基础';
  if (/专业教育|专业核心|专业必修/.test(s)) {
    return /选修/.test(n) && !/必修/.test(s) ? '专业选修' : '专业必修';
  }
  if (/通识教育|通识/.test(s)) {
    if (/选修/.test(s) || (/选修/.test(n) && !/必修/.test(s))) return '通识选修';
    return '通识必修';
  }
  if (/公共必修|公共基础/.test(s)) return '通识必修';
  if (/公共选修|任意选修|公选/.test(s)) return '通识选修';
  if (/必修/.test(s)) return '专业必修';
  if (/选修|限选/.test(s)) return '专业选修';
  if (/A方向|B方向|C方向|方向选修|[ABC]限选|[ABC]选修/.test(n)) return '专业选修';
  return '';
}

export function inferRequiredType(cat, rawNature, note) {
  const combo = `${rawNature || ''} ${note || ''} ${cat || ''}`.replace(/\s+/g, '');
  if (/限选/.test(combo)) return '限选';
  if (/选修|挑战性|高阶|跨学科|素质拓展/.test(combo) && !/必修/.test(rawNature || '')) return '选修';
  if (/必修|学科基础|专业核心|实践环节/.test(combo)) return '必修';
  return '必修';
}

export function isLikelyNonCourseName(name, { hasCode = false, fromStructuredTable = false } = {}) {
  const s = cleanCourseNameText(name);
  if (!s || s.length < 2) return true;
  if (s.length > (hasCode ? 42 : 34)) return true;
  const compact = s.replace(/\s+/g, '');
  if (NON_COURSE_NAME_EXACT.has(compact)) return true;
  if (SUBTOTAL_ROW_RE.test(compact)) return true;
  if (!hasCode && CODE_RE.test(compact)) return true;
  // Unbalanced trailing/leading fragments
  const openCn = (s.match(/（/g) || []).length, closeCn = (s.match(/）/g) || []).length;
  const openEn = (s.match(/\(/g) || []).length, closeEn = (s.match(/\)/g) || []).length;
  if (Math.abs(openCn - closeCn) > 0 || Math.abs(openEn - closeEn) > 0) {
    // Allow minor typos only if coded and readable, otherwise reject broken wrap fragment
    if (!hasCode) return true;
  }
  // Reject multi-clause prose
  if ((s.match(/[，,、]/g) || []).length >= 2 && !/[（(][^）)]*[，,、][^）)]*[）)]/.test(s)) return true;
  for (const pat of NON_COURSE_NAME_PATTERNS) {
    if (pat.test(s) || pat.test(compact)) {
      // Genuine courses rarely end with 学院/大学 unless it's e.g. 大学物理 / 大学英语 (starts with 大学, doesn't end with 大学)
      return true;
    }
  }
  // If not from a structured table and not coded, require at least 2 CJK chars or clear English course words
  if (!fromStructuredTable && !hasCode) {
    const cjkCount = (s.match(/[\u4e00-\u9fff]/g) || []).length;
    if (cjkCount < 2 && !/^[A-Za-z][A-Za-z0-9+#.\s-]{2,30}$/.test(s)) return true;
  }
  return false;
}

export function parseCreditValue(raw) {
  const s = String(raw || '').replace(/\s+/g, '').replace(/学分$/, '');
  if (!CREDIT_RE.test(s)) return null;
  const v = Number(s);
  return Number.isFinite(v) && v > 0 && v <= 30 ? v : null;
}

export function parseTermValue(raw) {
  const full = String(raw || '').replace(/\s+/g, '');
  if (!full || /学时|周|学分|次|不少于|≥|≤/.test(full)) return null;
  const s = full.replace(/^第/, '').replace(/学期$/, '');
  if (!s) return null;
  const rangeM = s.match(/^([1-8])[-–—~～]([1-8])$/);
  if (rangeM) return `${rangeM[1]}-${rangeM[2]}`;
  const listM = s.match(/^([1-8](?:[、,，][1-8])+)$/);
  if (listM) return listM[1].replace(/[,，]/g, '、');
  const singleM = s.match(/^([1-8])$/);
  if (singleM) return Number(singleM[1]);
  const cnMap = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8 };
  if (cnMap[s]) return cnMap[s];
  return null;
}

export function extractCurriculumMetadata(fullText, fileName = '') {
  const text = String(fullText || '');
  const head = text.slice(0, 6000);
  const meta = {
    school: '',
    college: '',
    major: '',
    majorCode: '',
    version: '',
    totalCredits: null,
    durationYears: null,
    coreCourseNames: [],
  };

  // School name (usually near top of cover page or in "《XX大学本科生...》")
  const schoolLineMatch = head.match(/(?:^|\n)\s*([\u4e00-\u9fff]{2,14}(?:大学|学院))\s*(?:\n|$)/);
  if (schoolLineMatch && !/(?:机械|电子|信息|计算|经济|管理|理学|文法|工程|能源|材料|航空|化工|艺术|外语|软件|建筑|土木|电气|自动化|医学|农学|教育|法学|金融|商)学院$/.test(schoolLineMatch[1])) {
    meta.school = schoolLineMatch[1].trim();
  }
  if (!meta.school) {
    const ruleSchool = head.match(/《\s*([\u4e00-\u9fff]{2,14}(?:大学|学院))(?:本科生|学生|学士|学位)/);
    if (ruleSchool) meta.school = ruleSchool[1].trim();
  }

  // College
  const collegeM = head.match(/学\s*院\s*(?:名\s*称)?\s*[:：]?\s*([\u4e00-\u9fff]{2,16}(?:学院|学部|系))/)
    || head.match(/学院\s*[:：]\s*([\u4e00-\u9fff]{2,14})/);
  if (collegeM) {
    meta.college = /学院$|学部$|系$/.test(collegeM[1]) ? collegeM[1].trim() : `${collegeM[1].trim()}学院`;
  }

  // Major
  const majorM = head.match(/专\s*业\s*名\s*称\s*[:：]?\s*([\u4e00-\u9fffA-Za-z（）()]{2,20})/)
    || head.match(/([\u4e00-\u9fff]{2,18})专业(?:本科)?培养方案/)
    || String(fileName || '').match(/([\u4e00-\u9fff]{2,18})专业(?:本科)?培养方案/);
  if (majorM) {
    meta.major = majorM[1].replace(/\s+/g, '').replace(/(?:本科)?培养方案$/, '').trim();
  }

  // Major code
  const codeM = head.match(/专\s*业\s*代\s*码\s*[:：]?\s*(\d{6}[A-Za-z]?)/);
  if (codeM) meta.majorCode = codeM[1].trim();

  // Version
  const verM = head.match(/[（(]\s*(20\d{2}\s*(?:版|级))\s*[）)]/)
    || String(fileName || '').match(/[（(]?\s*(20\d{2}\s*(?:版|级))\s*[）)]?/)
    || head.match(/(20\d{2})\s*版\s*本科培养方案/);
  if (verM) meta.version = verM[1].replace(/\s+/g, '') + (/版$|级$/.test(verM[1].trim()) ? '' : '版');

  // Total graduation credits
  const crM = text.match(/修满本培养方案规定的\s*(\d{2,3}(?:\.\d)?)\s*学分/)
    || text.match(/毕业生学分最低要求[^\d\n]{0,12}(\d{2,3}(?:\.\d)?)/)
    || text.match(/总学分(?:要求)?(?:为|[:：])\s*(\d{2,3}(?:\.\d)?)\s*学分?/);
  if (crM) meta.totalCredits = Number(crM[1]);

  // Duration
  const durM = head.match(/学制\s*[:：]\s*(\d)\s*年/);
  if (durM) meta.durationYears = Number(durM[1]);

  // Core courses section ("四、专业核心课程" / "专业核心课程") — used ONLY for tagging isCore (and fallback if no tables exist)
  const coreSec = text.match(/(?:[一二三四五六七八九十]+、|\d+[.、])\s*(?:专业核心课程|核心课程|主干课程|专业主干课程)\s*\n([\s\S]{10,900}?)(?=\n\s*(?:[一二三四五六七八九十]+、|\d+[.、]|附\s*件))/);
  if (coreSec) {
    const body = coreSec[1].replace(/\r?\n/g, '').replace(/\s+/g, '').replace(/等[。.]?$/, '');
    meta.coreCourseNames = body
      .split(/[、,，;；]+/)
      .map(cleanCourseNameText)
      .filter(n => n && !isLikelyNonCourseName(n));
  }

  return meta;
}

/* ==================== Coordinate-Aware PDF Table Parser ==================== */

function classifyHeaderText(raw) {
  const s = String(raw || '').replace(/\s+/g, '');
  if (!s) return null;
  if (/比例|占比|%/.test(s)) return 'ratio';
  if (/课程性质|课程类别|课程类型|课程模块|修读性质|模块/.test(s)) return 'nature';
  if (/课程编号|课程代码|课号|课程号/.test(s)) return 'code';
  if (/课程名称|课程中文名|课程名/.test(s)) return 'name';
  if (/总学分数|总学分|学分数|学分/.test(s)) return 'credit';
  if (/总学时数|总学时|学时数|学时\(周数\)|学时（周数）|学时/.test(s) && !/讲授|理论|实验|实践|上机|分配/.test(s)) return 'hours';
  if (/讲授|理论/.test(s)) return 'lecture';
  if (/实验|实践|上机/.test(s)) return 'lab';
  if (/开课学期|建议修读学期|修读学期|推荐学期|开课时间|学期/.test(s)) return 'term';
  if (/备注|说明|考核方式|考核|修读要求/.test(s)) return 'note';
  if (/^性质$|^类别$/.test(s)) return 'nature';
  if (/^编号$|^代码$/.test(s)) return 'code';
  if (/^名称$|^课程$/.test(s)) return 'name';
  return null;
}

function buildSimpleLines(items, yTol = 3.5) {
  const clean = (items || [])
    .filter(it => it && typeof it.str === 'string' && it.str.trim())
    .map(it => ({
      str: it.str,
      x: Number(it.x ?? it.transform?.[4] ?? 0),
      y: Number(it.y ?? it.transform?.[5] ?? 0),
      w: Math.max(0, Number(it.w ?? it.width ?? 0)),
      h: Math.max(6, Number(it.h ?? it.height ?? Math.abs(it.transform?.[3] ?? 10) ?? 10)),
    }));
  const rows = [];
  const sorted = [...clean].sort((a, b) => (Math.abs(b.y - a.y) > yTol ? b.y - a.y : a.x - b.x));
  for (const it of sorted) {
    let target = null;
    for (const r of rows) {
      if (Math.abs(r.y - it.y) <= yTol) { target = r; break; }
    }
    if (!target) {
      target = { y: it.y, items: [] };
      rows.push(target);
    }
    target.items.push(it);
  }
  rows.sort((a, b) => b.y - a.y);
  for (const r of rows) {
    r.items.sort((a, b) => a.x - b.x);
    let text = '';
    let prevEnd = null;
    for (const it of r.items) {
      const gap = prevEnd !== null ? it.x - prevEnd : 0;
      text += (gap > 6 && text && !/\s$/.test(text) ? ' ' : '') + it.str;
      prevEnd = it.x + it.w;
    }
    r.text = text.trim();
  }
  return rows;
}

function isNonCourseMatrixOrDiagramPage(pageText, items) {
  const dotCount = (items || []).filter(it => /^[●◎√○■◆]$/.test(String(it.str || '').trim())).length;
  if (dotCount >= 8) return true;
  if (NON_COURSE_PAGE_RE.test(pageText)) return true;
  return false;
}

function detectHeaderBlocksOnPage(items, pageHeight) {
  // Find every anchor item that looks like `课程名称` / `课程名`
  const nameAnchors = items.filter(it => {
    const s = it.str.replace(/\s+/g, '');
    return /^(?:课程名称|课程名|课程中文名|CourseName)$/i.test(s);
  });
  // Also handle vertically split `课程` + `名称`
  if (!nameAnchors.length) {
    for (const it of items) {
      if (it.str.replace(/\s+/g, '') === '课程') {
        const below = items.find(o => o !== it && o.str.replace(/\s+/g, '') === '名称' && Math.abs(o.x - it.x) < 18 && it.y - o.y > 4 && it.y - o.y < 24);
        if (below) nameAnchors.push({ ...it, y: (it.y + below.y) / 2, str: '课程名称' });
      }
    }
  }
  if (!nameAnchors.length) return [];

  // Deduplicate anchors close in y (same header band)
  nameAnchors.sort((a, b) => b.y - a.y);
  const uniqAnchors = [];
  for (const a of nameAnchors) {
    if (!uniqAnchors.some(u => Math.abs(u.y - a.y) < 30)) uniqAnchors.push(a);
  }

  const headers = [];
  for (const anchor of uniqAnchors) {
    // Reject bottom-rotated matrix headers (e.g. Page 10 y=102)
    if (anchor.y < Math.min(160, pageHeight * 0.22)) continue;
    // Collect header items in [anchor.y - 24, anchor.y + 20] that aren't course codes/data
    const bandTop = anchor.y + 20;
    const bandBottom = anchor.y - 24;
    const bandItems = items.filter(it => {
      if (it.y > bandTop || it.y < bandBottom) return false;
      const s = it.str.replace(/\s+/g, '');
      if (CODE_RE.test(s)) return false;
      if (/^(?:学时分配|时数分配)$/.test(s)) return false;
      return true;
    });

    // Cluster horizontally by x-overlap or center proximity
    const byX = [...bandItems].sort((a, b) => a.x - b.x);
    const clusters = [];
    for (const it of byX) {
      const itCenter = it.x + it.w / 2;
      const itRight = it.x + Math.max(it.w, 8);
      let matched = null;
      for (const cl of clusters) {
        const overlaps = it.x <= cl.xRight + 6 && itRight >= cl.xLeft - 6;
        const closeCenter = Math.abs(itCenter - cl.xCenter) <= 14;
        if (overlaps || closeCenter) { matched = cl; break; }
      }
      if (!matched) {
        clusters.push({
          xLeft: it.x,
          xRight: itRight,
          xCenter: itCenter,
          yTop: it.y,
          yBottom: it.y,
          items: [it],
        });
      } else {
        matched.items.push(it);
        matched.xLeft = Math.min(matched.xLeft, it.x);
        matched.xRight = Math.max(matched.xRight, itRight);
        matched.xCenter = (matched.xLeft + matched.xRight) / 2;
        matched.yTop = Math.max(matched.yTop, it.y);
        matched.yBottom = Math.min(matched.yBottom, it.y);
      }
    }

    const cols = [];
    let hasRatio = false;
    for (const cl of clusters) {
      cl.items.sort((a, b) => (Math.abs(b.y - a.y) > 3 ? b.y - a.y : a.x - b.x));
      const label = cl.items.map(i => i.str.trim()).join('').replace(/\s+/g, '');
      const role = classifyHeaderText(label);
      if (role === 'ratio') hasRatio = true;
      if (role) {
        cols.push({ role, label, xLeft: cl.xLeft, xRight: cl.xRight, xCenter: cl.xCenter, yBottom: cl.yBottom });
      }
    }

    const roles = new Set(cols.map(c => c.role));
    if (hasRatio && !roles.has('code') && !roles.has('term')) continue;
    if (!roles.has('name')) continue;
    if (!roles.has('code') && !roles.has('credit') && !roles.has('hours') && !roles.has('term')) continue;

    // Deduplicate same role (keep leftmost for nature/code/name/credit, rightmost for note/term)
    const dedupCols = [];
    const seenRoles = new Set();
    for (const c of cols.sort((a, b) => a.xCenter - b.xCenter)) {
      if (seenRoles.has(c.role)) continue;
      seenRoles.add(c.role);
      dedupCols.push(c);
    }

    const headerBottomY = Math.min(...dedupCols.map(c => c.yBottom)) - 4;
    // Detect table title / semester header immediately above this header band
    const titleItems = items.filter(it => it.y > bandTop && it.y <= bandTop + 55);
    const titleLines = buildSimpleLines(titleItems, 4).map(l => l.text);
    const tableTitle = titleLines.join(' ').trim();
    if (SUMMARY_TABLE_TITLE_RE.test(tableTitle.replace(/\s+/g, ''))) continue;

    let sectionTerm = null;
    const parenSemM = tableTitle.match(/[（(]\s*第\s*([1-8一二三四五六七八])\s*学期\s*[）)]/);
    const yearSemM = tableTitle.match(/第\s*([1-4一二三四])\s*学年\s*第\s*([1-2一二])\s*学期/);
    const plainSemM = tableTitle.match(/第\s*([1-8一二三四五六七八])\s*学期/);
    if (parenSemM) {
      sectionTerm = parseTermValue(parenSemM[1]);
    } else if (yearSemM) {
      const yVal = parseTermValue(yearSemM[1]);
      const sVal = parseTermValue(yearSemM[2]);
      if (typeof yVal === 'number' && typeof sVal === 'number') sectionTerm = (yVal - 1) * 2 + sVal;
    } else if (plainSemM) {
      sectionTerm = parseTermValue(plainSemM[1]);
    }

    headers.push({
      headerTopY: bandTop,
      headerBottomY,
      cols: dedupCols,
      tableTitle,
      sectionTerm,
    });
  }
  return headers.sort((a, b) => b.headerTopY - a.headerTopY);
}

function refineColumnBounds(cols, dataItems, pageWidth) {
  const sorted = [...cols].sort((a, b) => a.xCenter - b.xCenter);
  const byRole = new Map(sorted.map(c => [c.role, { ...c }]));

  // Anchor `code` column bounds using real course code items in the data region
  if (byRole.has('code')) {
    const codeCol = byRole.get('code');
    const codeHits = dataItems.filter(it => {
      const s = it.str.replace(/\s+/g, '');
      return CODE_RE.test(s) && Math.abs((it.x + it.w / 2) - codeCol.xCenter) <= 55;
    });
    if (codeHits.length >= 2) {
      const minX = Math.min(...codeHits.map(i => i.x));
      const maxX = Math.max(...codeHits.map(i => i.x + Math.max(i.w, 42)));
      codeCol.dataMinX = minX;
      codeCol.dataMaxX = maxX;
    }
  }

  // Anchor `credit` column bounds using real credit numbers near credit header
  if (byRole.has('credit')) {
    const crCol = byRole.get('credit');
    const crHits = dataItems.filter(it => {
      const s = it.str.replace(/\s+/g, '');
      return parseCreditValue(s) !== null && Math.abs((it.x + it.w / 2) - crCol.xCenter) <= 28;
    });
    if (crHits.length >= 2) {
      crCol.dataMinX = Math.min(...crHits.map(i => i.x));
      crCol.dataMaxX = Math.max(...crHits.map(i => i.x + Math.max(i.w, 12)));
    }
  }

  const ordered = sorted.map(c => byRole.get(c.role));
  const bounds = [];
  for (let i = 0; i < ordered.length; i++) {
    const cur = ordered[i];
    const prev = ordered[i - 1] || null;
    const next = ordered[i + 1] || null;

    let minX = 0;
    if (prev) {
      if (cur.role === 'code' && cur.dataMinX != null) {
        minX = cur.dataMinX - 6;
      } else if (prev.role === 'code' && prev.dataMaxX != null) {
        minX = prev.dataMaxX + 4;
      } else if (cur.role === 'credit' && cur.dataMinX != null) {
        minX = cur.dataMinX - 8;
      } else {
        const prevRight = prev.dataMaxX ?? prev.xRight;
        const curLeft = cur.dataMinX ?? cur.xLeft;
        minX = curLeft > prevRight ? (prevRight + curLeft) / 2 : (prev.xCenter + cur.xCenter) / 2;
      }
    }

    let maxX = pageWidth + 50;
    if (next) {
      if (next.role === 'code' && next.dataMinX != null) {
        maxX = next.dataMinX - 6;
      } else if (cur.role === 'code' && cur.dataMaxX != null) {
        maxX = cur.dataMaxX + 4;
      } else if (next.role === 'credit' && next.dataMinX != null) {
        maxX = next.dataMinX - 8;
      } else {
        const curRight = cur.dataMaxX ?? cur.xRight;
        const nextLeft = next.dataMinX ?? next.xLeft;
        maxX = nextLeft > curRight ? (curRight + nextLeft) / 2 : (cur.xCenter + next.xCenter) / 2;
      }
    }

    bounds.push({ role: cur.role, minX, maxX, xCenter: cur.xCenter });
  }
  return bounds;
}

function assignColumn(item, colBounds) {
  const xStart = item.x;
  const xCenter = item.x + (item.w || 0) / 2;
  // Prefer column containing item's left anchor for text columns, center for narrow numeric columns
  for (const b of colBounds) {
    if (xCenter >= b.minX && xCenter < b.maxX) return b.role;
  }
  for (const b of colBounds) {
    if (xStart >= b.minX && xStart < b.maxX) return b.role;
  }
  return null;
}

function reconstructVerticalSidebarCategory(natureItems) {
  if (!natureItems.length) return '';
  // Group into vertical x-subcolumns (e.g. x=79 "通识教育课程" + x=99 "必修课程")
  const subCols = [];
  for (const it of [...natureItems].sort((a, b) => a.x - b.x)) {
    let sc = subCols.find(c => Math.abs(c.x - it.x) <= 12);
    if (!sc) {
      sc = { x: it.x, items: [] };
      subCols.push(sc);
    }
    sc.items.push(it);
  }
  subCols.sort((a, b) => a.x - b.x);
  return subCols
    .map(sc => sc.items.sort((a, b) => (Math.abs(b.y - a.y) > 3 ? b.y - a.y : a.x - b.x)).map(i => i.str.trim()).join(''))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseTableSectionItems(sectionItems, headerDef, pageWidth, activeCategoryRef) {
  if (!sectionItems.length) return [];

  // Exclude bottom page numbers
  const validItems = sectionItems.filter(it => {
    if (it.y < 58 && /^(?:\d{1,3}|[IVX]+)$/i.test(it.str.trim())) return false;
    return true;
  });

  // First group into simple horizontal lines to find table stop lines & subtotal dividers
  const simpleLines = buildSimpleLines(validItems, 3.5);
  let stopY = -Infinity;
  const dividerYs = [];

  for (const line of simpleLines) {
    const compact = line.text.replace(/\s+/g, '');
    if (TABLE_STOP_RE.test(compact) || SUMMARY_TABLE_TITLE_RE.test(compact)) {
      stopY = Math.max(stopY, line.y + 3);
      break;
    }
    if (/^(?:总\s*计|[A-Za-z]\s*类\s*合\s*计|合\s*计\s*[（(]|毕业生学分最低要求)/.test(compact)) {
      dividerYs.push(line.y);
      stopY = Math.max(stopY, line.y + 3);
      break;
    }
    if (SUBTOTAL_ROW_RE.test(compact)) {
      dividerYs.push(line.y);
    }
  }

  const tableItems = validItems.filter(it => it.y > stopY);
  if (!tableItems.length) return [];

  const colBounds = refineColumnBounds(headerDef.cols, tableItems, pageWidth);
  const hasCodeCol = colBounds.some(b => b.role === 'code');
  const hasCreditCol = colBounds.some(b => b.role === 'credit');
  const natureBound = colBounds.find(b => b.role === 'nature') || null;
  const codeBound = colBounds.find(b => b.role === 'code') || null;
  const nameBound = colBounds.find(b => b.role === 'name') || null;
  const creditBound = colBounds.find(b => b.role === 'credit') || null;

  // Partition table vertically by subtotal dividerYs into category blocks
  const blockTop = headerDef.headerBottomY + 2;
  const sortedDividers = [...new Set(dividerYs.filter(y => y > stopY && y < blockTop))].sort((a, b) => b - a);
  const blockLimits = [blockTop, ...sortedDividers, stopY];

  const extractedRows = [];

  for (let bi = 0; bi < blockLimits.length - 1; bi++) {
    const yHigh = blockLimits[bi];
    const yLow = blockLimits[bi + 1];
    // Exclude items sitting directly on a subtotal divider line
    const blockItems = tableItems.filter(it => it.y < yHigh - 2 && it.y > yLow + 4);
    if (!blockItems.length) continue;

    // Reconstruct vertical merged category sidebar for this block
    let blockRawCat = '';
    if (natureBound) {
      const natureItems = blockItems.filter(it => assignColumn(it, colBounds) === 'nature');
      blockRawCat = reconstructVerticalSidebarCategory(natureItems);
    }
    const blockCategory = normalizeCategoryLabel(blockRawCat, '', headerDef.tableTitle)
      || activeCategoryRef.value
      || normalizeCategoryLabel('', '', headerDef.tableTitle);
    if (blockCategory) activeCategoryRef.value = blockCategory;

    // Identify row anchors inside this block!
    // Priority 1: every item in `code` column matching CODE_RE
    // Priority 2: every item in `credit` column matching valid numeric credit (handles uncoded rows like 公共艺术课程 / 国家安全教育专题教育, or codeless tables)
    const anchors = [];
    const pushAnchor = (y, source) => {
      const existing = anchors.find(a => Math.abs(a.y - y) <= 6);
      if (!existing) anchors.push({ y, source });
      else if (source === 'code' && existing.source !== 'code') {
        existing.y = y;
        existing.source = 'code';
      }
    };

    if (hasCodeCol) {
      for (const it of blockItems) {
        if (assignColumn(it, colBounds) === 'code' && CODE_RE.test(it.str.replace(/\s+/g, ''))) {
          pushAnchor(it.y, 'code');
        }
      }
    }
    if (hasCreditCol) {
      for (const it of blockItems) {
        if (assignColumn(it, colBounds) === 'credit' && parseCreditValue(it.str) !== null) {
          // Ensure this isn't a prose block credit (like "由...7大模块... 7") unless there's a clean short name on same y
          pushAnchor(it.y, 'credit');
        }
      }
    }
    // Fallback if table has neither code nor credit anchors: use name-column line starts
    if (!anchors.length && nameBound) {
      const nameItems = blockItems.filter(it => assignColumn(it, colBounds) === 'name');
      for (const ln of buildSimpleLines(nameItems, 4)) {
        if (!isLikelyNonCourseName(ln.text, { fromStructuredTable: true })) pushAnchor(ln.y, 'name');
      }
    }

    anchors.sort((a, b) => b.y - a.y);
    if (!anchors.length) continue;

    // Build Voronoi vertical bands around each anchor (clamped to ±18pt so multi-line wrapped names stick to their anchor, while distant prose notes don't bleed in)
    for (let ai = 0; ai < anchors.length; ai++) {
      const ay = anchors[ai].y;
      const prevY = ai > 0 ? anchors[ai - 1].y : yHigh;
      const nextY = ai + 1 < anchors.length ? anchors[ai + 1].y : yLow;

      const bandHigh = Math.min(ay + 16, (prevY + ay) / 2);
      const bandLow = Math.max(ay - 16, (ay + nextY) / 2);

      const rowItems = blockItems.filter(it => it.y <= bandHigh && it.y > bandLow);
      const cellMap = { nature: [], code: [], name: [], credit: [], hours: [], lecture: [], lab: [], term: [], note: [] };
      for (const it of rowItems) {
        const role = assignColumn(it, colBounds);
        if (role && cellMap[role]) cellMap[role].push(it);
      }

      const sortCell = arr => arr.sort((a, b) => (Math.abs(b.y - a.y) > 3.5 ? b.y - a.y : a.x - b.x));

      const codeText = sortCell(cellMap.code).map(i => i.str.trim()).join('').replace(/\s+/g, '');
      const validCode = CODE_RE.test(codeText) ? codeText : '';

      // If no valid code and the code cell contains prose text starting with "由..." or spanning into name, check combined prose guard!
      const rawCodeAndName = [codeText, ...sortCell(cellMap.name).map(i => i.str.trim())].join('');
      if (!validCode && /(?:由.{2,}组成|模块课程组成|其它素质拓展|其它学科专业|选修其它|学校相关职能部门|具体开课情况由)/.test(rawCodeAndName)) {
        continue;
      }

      // Join name fragments top-to-bottom, left-to-right
      const nameItems = sortCell(cellMap.name);
      const nameLines = buildSimpleLines(nameItems, 3.5);
      const name = joinCellFragments(nameLines.map(l => joinCellFragments(l.items.map(i => i.str))));

      if (!name || isLikelyNonCourseName(name, { hasCode: !!validCode, fromStructuredTable: true })) continue;

      const creditText = sortCell(cellMap.credit).map(i => i.str.trim()).join('').replace(/\s+/g, '');
      const cr = parseCreditValue(creditText);

      const hoursText = sortCell(cellMap.hours).map(i => i.str.trim()).join('').replace(/\s+/g, '');
      const hours = HOURS_RE.test(hoursText) && hoursText !== '/' ? hoursText : null;

      const termText = sortCell(cellMap.term).map(i => i.str.trim()).join('');
      const tm = parseTermValue(termText) ?? headerDef.sectionTerm ?? null;

      const noteText = sortCell(cellMap.note).map(i => i.str.trim()).join(' ').replace(/\s+/g, ' ').trim();
      const rowNatureText = validCode ? '' : codeText; // e.g., "审美与艺术类", "安全教育类"
      const cat = normalizeCategoryLabel(blockRawCat || rowNatureText, noteText, headerDef.tableTitle)
        || blockCategory
        || '待分类课程';
      const required = inferRequiredType(cat, blockRawCat || rowNatureText, noteText);

      extractedRows.push({
        code: validCode || null,
        n: name,
        cat,
        cr,
        hours,
        tm,
        required,
        note: noteText || null,
        isSemesterTable: headerDef.sectionTerm != null,
        conf: 'hi',
      });
    }
  }

  return extractedRows;
}

function mergeParsedCourses(rawCourses, metadata, knownTemplateCourses = []) {
  const coreKeys = new Set((metadata.coreCourseNames || []).map(normalizeCurriculumCourseKey));
  const knownByExact = new Map();
  for (const k of knownTemplateCourses || []) {
    knownByExact.set(normalizeCurriculumCourseKey(k.n), k);
  }

  // Prefer master table rows over semester-schedule appendix rows (e.g. Pages 5-9 vs Pages 15-18)
  const ordered = [
    ...rawCourses.filter(c => !c.isSemesterTable),
    ...rawCourses.filter(c => c.isSemesterTable),
  ];

  const byKey = new Map();
  const byBaseCode = new Map();
  const list = [];

  for (const item of ordered) {
    const cleanName = cleanCourseNameText(item.n);
    if (!cleanName) continue;
    const key = normalizeCurriculumCourseKey(cleanName);
    const baseCode = item.code ? item.code.replace(/[-_]\d{1,2}$/, '').toUpperCase() : '';
    // Also strip trailing level letters like "高等数学a(1)" -> "高等数学" ONLY for isCore / skill matching, NEVER for overwriting or deduping distinct parts!
    const strippedForCore = key.replace(/[a-d](?:\(\d+\)|\d+)?$/i, '').replace(/\(\d+\)$/, '');
    const isCore = coreKeys.has(key) || coreKeys.has(strippedForCore);

    const existing = byKey.get(key) || (baseCode ? byBaseCode.get(baseCode) : null);
    if (existing) {
      // Fill missing metadata from semester appendix without overwriting master credits/category
      if (existing.cr == null && item.cr != null) existing.cr = item.cr;
      if (existing.tm == null && item.tm != null) existing.tm = item.tm;
      if (!existing.code && item.code) existing.code = item.code;
      if (!existing.hours && item.hours) existing.hours = item.hours;
      if ((!existing.cat || existing.cat === '待分类课程') && item.cat && item.cat !== '待分类课程') existing.cat = item.cat;
      if (!existing.note && item.note) existing.note = item.note;
      if (isCore) existing.isCore = true;
      continue;
    }

    const exactKnown = knownByExact.get(key) || null;
    let inferredCat = (item.cat && item.cat !== '待分类课程') ? item.cat : (exactKnown?.cat || '');
    if (!inferredCat) {
      if (/(?:思想|马克思|毛泽东|习近平|近代史|近现代史|形势与政策|体育|大学英语|心理|安全教育|美学|艺术|军事|导论)/.test(cleanName)) inferredCat = '通识必修';
      else if (/(?:实验|实习|课程设计|综合实践|毕业设计|毕业论文|工程训练)/.test(cleanName)) inferredCat = '实践环节';
      else inferredCat = '专业课程';
    }
    const merged = {
      code: item.code || null,
      n: cleanName,
      cat: inferredCat,
      cr: item.cr ?? exactKnown?.cr ?? null,
      hours: item.hours || null,
      tm: item.tm ?? exactKnown?.tm ?? null,
      required: item.required || '必修',
      isCore,
      note: item.note || null,
      conf: item.conf || 'hi',
    };
    byKey.set(key, merged);
    if (baseCode) byBaseCode.set(baseCode, merged);
    list.push(merged);
  }

  return list;
}

/**
 * Primary coordinate-aware parser for PDF pages extracted from pdfjs-dist.
 * `pages` is Array<{ pageNum, width, height, items: Array<{ str, x, y, w, h }> }>
 */
export function parseCurriculumPdfPages(pages, { fileName = '', knownCourses = [] } = {}) {
  const allPageTexts = [];
  const rawCourses = [];
  let activeHeader = null;
  const activeCategoryRef = { value: '' };
  let skippedPages = 0;
  let tablePages = 0;

  for (const page of pages || []) {
    const items = (page.items || [])
      .filter(it => it && typeof it.str === 'string' && it.str.trim())
      .map(it => ({
        str: it.str,
        x: Number(it.x ?? it.transform?.[4] ?? 0),
        y: Number(it.y ?? it.transform?.[5] ?? 0),
        w: Math.max(0, Number(it.w ?? it.width ?? 0)),
        h: Math.max(6, Number(it.h ?? it.height ?? 10)),
      }));
    const width = Number(page.width || 595);
    const height = Number(page.height || 842);
    const lines = buildSimpleLines(items, 3.5);
    const pageText = lines.map(l => l.text).join('\n');
    allPageTexts.push(pageText);

    if (isNonCourseMatrixOrDiagramPage(pageText, items)) {
      activeHeader = null;
      activeCategoryRef.value = '';
      skippedPages++;
      continue;
    }

    const headers = detectHeaderBlocksOnPage(items, height);
    if (headers.length > 0) {
      tablePages++;
      for (let hi = 0; hi < headers.length; hi++) {
        const hdr = headers[hi];
        const nextHdrTop = hi + 1 < headers.length ? headers[hi + 1].headerTopY + 42 : -Infinity;
        const sectionItems = items.filter(it => it.y < hdr.headerBottomY && it.y > nextHdrTop);
        // Reset activeCategory when entering a brand new named table
        if (hdr.tableTitle && !/续表/.test(hdr.tableTitle)) {
          activeCategoryRef.value = normalizeCategoryLabel('', '', hdr.tableTitle) || '';
        }
        const rows = parseTableSectionItems(sectionItems, hdr, width, activeCategoryRef);
        rawCourses.push(...rows);
        activeHeader = rows.length ? hdr : null;
      }
      continue;
    }

    // Check continuation page (no repeated table header, e.g. Page 7 following Page 6!)
    if (activeHeader && !activeHeader.sectionTerm) {
      const codeCol = activeHeader.cols.find(c => c.role === 'code');
      const creditCol = activeHeader.cols.find(c => c.role === 'credit');
      const topItems = items.filter(it => it.y > height * 0.55);
      const codeAligned = codeCol
        ? topItems.filter(it => CODE_RE.test(it.str.replace(/\s+/g, '')) && Math.abs((it.x + it.w / 2) - codeCol.xCenter) <= 60).length
        : 0;
      const creditAligned = creditCol
        ? topItems.filter(it => parseCreditValue(it.str) !== null && Math.abs((it.x + it.w / 2) - creditCol.xCenter) <= 35).length
        : 0;

      if (codeAligned >= 2 || (codeAligned >= 1 && creditAligned >= 2)) {
        tablePages++;
        const continuationHdr = {
          ...activeHeader,
          headerTopY: height,
          headerBottomY: height - 20,
          tableTitle: '',
        };
        const rows = parseTableSectionItems(items, continuationHdr, width, activeCategoryRef);
        rawCourses.push(...rows);
        // Stop continuing if page contained 总计 / 注：
        if (/(?:总\s*计|B\s*类\s*合\s*计|注\s*[:：])/.test(pageText)) {
          activeHeader = null;
          activeCategoryRef.value = '';
        }
        continue;
      }
    }

    activeHeader = null;
    activeCategoryRef.value = '';
    skippedPages++;
  }

  const fullText = allPageTexts.join('\n\n');
  const metadata = extractCurriculumMetadata(fullText, fileName);

  // If coordinate table extraction succeeded, merge & return high-precision courses
  if (rawCourses.length >= 3) {
    const courses = mergeParsedCourses(rawCourses, metadata, knownCourses);
    return {
      parserVersion: CURRICULUM_PARSER_VERSION,
      strategy: 'pdf-coordinate-table',
      pageCount: (pages || []).length,
      tablePages,
      skippedPages,
      metadata,
      courses,
    };
  }

  // Fallback to structured text parser if PDF didn't contain standard tabular layout
  const textRes = parseCurriculumText(fullText, { fileName, knownCourses });
  return {
    ...textRes,
    pageCount: (pages || []).length,
    tablePages,
    skippedPages,
  };
}

/* ==================== DOCX XML Table Parser ==================== */

function decodeXmlEntities(str) {
  return String(str || '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(Number(d)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
}

export function parseCurriculumDocxXml(documentXml, { fileName = '', knownCourses = [] } = {}) {
  const xml = String(documentXml || '');
  const plainText = xml
    .replace(/<\/w:p>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/\r/g, '');
  const metadata = extractCurriculumMetadata(decodeXmlEntities(plainText), fileName);

  const rawCourses = [];
  const tables = xml.match(/<w:tbl\b[\s\S]*?<\/w:tbl>/gi) || [];
  let tableCount = 0;

  for (const tbl of tables) {
    const trList = tbl.match(/<w:tr\b[\s\S]*?<\/w:tr>/gi) || [];
    const matrix = trList.map(tr => {
      const tcs = tr.match(/<w:tc\b[\s\S]*?<\/w:tc>/gi) || [];
      return tcs.map(tc => {
        const text = tc.replace(/<[^>]+>/g, '');
        return decodeXmlEntities(text).replace(/\s+/g, ' ').trim();
      });
    });

    // Find header row in first 4 rows
    let hdrIdx = -1;
    let colMap = null;
    for (let r = 0; r < Math.min(matrix.length, 4); r++) {
      const map = mapHeaderCellsToRoles(matrix[r]);
      if (map && map.name >= 0 && (map.code >= 0 || map.credit >= 0 || map.hours >= 0 || map.term >= 0) && !map.hasRatio) {
        hdrIdx = r;
        colMap = map;
        break;
      }
    }
    if (hdrIdx < 0 || !colMap) continue;
    tableCount++;

    let activeCat = '';
    for (let r = hdrIdx + 1; r < matrix.length; r++) {
      const row = matrix[r];
      const joined = row.join('').replace(/\s+/g, '');
      if (!joined || SUBTOTAL_ROW_RE.test(joined) || TABLE_STOP_RE.test(joined)) continue;

      if (colMap.nature >= 0 && row[colMap.nature]) {
        const mappedCat = normalizeCategoryLabel(row[colMap.nature]);
        if (mappedCat) activeCat = mappedCat;
      }

      const rawCode = colMap.code >= 0 ? String(row[colMap.code] || '').replace(/\s+/g, '') : '';
      const validCode = CODE_RE.test(rawCode) ? rawCode : null;
      const rawName = cleanCourseNameText(row[colMap.name] || '');
      if (!rawName || isLikelyNonCourseName(rawName, { hasCode: !!validCode, fromStructuredTable: true })) continue;

      const cr = colMap.credit >= 0 ? parseCreditValue(row[colMap.credit]) : null;
      const hours = colMap.hours >= 0 && HOURS_RE.test(String(row[colMap.hours] || '').replace(/\s+/g, ''))
        ? String(row[colMap.hours]).replace(/\s+/g, '')
        : null;
      const tm = colMap.term >= 0 ? parseTermValue(row[colMap.term]) : null;
      const note = colMap.note >= 0 ? String(row[colMap.note] || '').trim() || null : null;
      const cat = normalizeCategoryLabel(colMap.nature >= 0 ? row[colMap.nature] : '', note || '') || activeCat || '专业课程';
      const required = inferRequiredType(cat, colMap.nature >= 0 ? row[colMap.nature] : '', note || '');

      rawCourses.push({ code: validCode, n: rawName, cat, cr, hours, tm, required, note, conf: 'hi' });
    }
  }

  if (rawCourses.length >= 2) {
    return {
      parserVersion: CURRICULUM_PARSER_VERSION,
      strategy: 'docx-xml-table',
      tablePages: tableCount,
      skippedPages: 0,
      metadata,
      courses: mergeParsedCourses(rawCourses, metadata, knownCourses),
    };
  }
  return parseCurriculumText(decodeXmlEntities(plainText), { fileName, knownCourses });
}

/* ==================== Universal Text / CSV / TSV / Markdown Parser ==================== */

function splitDelimitedRow(line) {
  const trimmed = String(line || '').trim();
  if (!trimmed) return [];
  if (trimmed.includes('\t')) return trimmed.split('\t').map(s => s.trim().replace(/^"(.*)"$/, '$1').trim());
  if (/[|｜]/.test(trimmed)) {
    return trimmed.replace(/^[|｜]\s*|\s*[|｜]$/g, '').split(/[|｜]/).map(s => s.trim());
  }
  if (/[,，]/.test(trimmed)) {
    // Respect quoted CSV cells
    const out = [];
    let cur = '', inQ = false;
    for (let i = 0; i < trimmed.length; i++) {
      const ch = trimmed[i];
      if (ch === '"') { inQ = !inQ; continue; }
      if (!inQ && (ch === ',' || ch === '，')) { out.push(cur.trim()); cur = ''; }
      else cur += ch;
    }
    out.push(cur.trim());
    return out;
  }
  return trimmed.split(/\s{2,}/).map(s => s.trim());
}

function mapHeaderCellsToRoles(cells) {
  const map = { nature: -1, code: -1, name: -1, credit: -1, hours: -1, term: -1, note: -1, hasRatio: false };
  for (let i = 0; i < cells.length; i++) {
    const role = classifyHeaderText(cells[i]);
    if (role === 'ratio') map.hasRatio = true;
    else if (role && map[role] === -1) map[role] = i;
  }
  return map;
}

export function parseCurriculumText(text, { fileName = '', knownCourses = [] } = {}) {
  const rawStr = String(text || '').trim();
  const metadata = extractCurriculumMetadata(rawStr, fileName);
  if (!rawStr) {
    return { parserVersion: CURRICULUM_PARSER_VERSION, strategy: 'empty', metadata, courses: [] };
  }

  const lines = rawStr.split(/\r?\n/).map(l => l.trim()).filter(Boolean);

  // Strategy 1: Structured Delimited Table (CSV / TSV / Markdown / Pipe-separated)
  let headerIdx = -1;
  let colMap = null;
  for (let i = 0; i < Math.min(lines.length, 30); i++) {
    const cells = splitDelimitedRow(lines[i]);
    if (cells.length < 2) continue;
    const map = mapHeaderCellsToRoles(cells);
    if (map.name >= 0 && !map.hasRatio && (map.code >= 0 || map.credit >= 0 || map.hours >= 0 || map.term >= 0 || cells.length >= 2)) {
      headerIdx = i;
      colMap = map;
      break;
    }
  }

  if (headerIdx >= 0 && colMap) {
    const rawCourses = [];
    let activeCat = '';
    for (let i = headerIdx + 1; i < lines.length; i++) {
      if (/^[-|:\s]+$/.test(lines[i])) continue; // Markdown separator row
      const cells = splitDelimitedRow(lines[i]);
      const compact = cells.join('').replace(/\s+/g, '');
      if (!compact || SUBTOTAL_ROW_RE.test(compact) || TABLE_STOP_RE.test(compact)) continue;
      if (colMap.nature >= 0 && cells[colMap.nature]) {
        const mc = normalizeCategoryLabel(cells[colMap.nature]);
        if (mc) activeCat = mc;
      }
      const rawCode = colMap.code >= 0 ? String(cells[colMap.code] || '').replace(/\s+/g, '') : '';
      const validCode = CODE_RE.test(rawCode) ? rawCode : null;
      const name = cleanCourseNameText(cells[colMap.name] || '');
      if (!name || isLikelyNonCourseName(name, { hasCode: !!validCode, fromStructuredTable: true })) continue;

      const cr = colMap.credit >= 0 ? parseCreditValue(cells[colMap.credit]) : null;
      const hours = colMap.hours >= 0 && HOURS_RE.test(String(cells[colMap.hours] || '').replace(/\s+/g, ''))
        ? String(cells[colMap.hours]).replace(/\s+/g, '')
        : null;
      const tm = colMap.term >= 0 ? parseTermValue(cells[colMap.term]) : null;
      const note = colMap.note >= 0 ? String(cells[colMap.note] || '').trim() || null : null;
      const cat = normalizeCategoryLabel(colMap.nature >= 0 ? cells[colMap.nature] : '', note || '') || activeCat || '专业课程';
      const required = inferRequiredType(cat, colMap.nature >= 0 ? cells[colMap.nature] : '', note || '');

      rawCourses.push({ code: validCode, n: name, cat, cr, hours, tm, required, note, conf: 'hi' });
    }
    if (rawCourses.length) {
      return {
        parserVersion: CURRICULUM_PARSER_VERSION,
        strategy: 'delimited-table',
        metadata,
        courses: mergeParsedCourses(rawCourses, metadata, knownCourses),
      };
    }
  }

  // Strategy 2: Line-level Course Code Regex Extraction (e.g. copied text from a curriculum PDF table)
  const codedRows = [];
  let currentCat = '';
  for (const line of lines) {
    const compact = line.replace(/\s+/g, '');
    if (SUBTOTAL_ROW_RE.test(compact) || TABLE_STOP_RE.test(compact)) continue;
    const catHint = normalizeCategoryLabel(compact);
    if (catHint && compact.length <= 16 && !CODE_EMBED_RE.test(line)) {
      currentCat = catHint;
      continue;
    }
    const m = line.match(CODE_EMBED_RE);
    if (!m) continue;
    const code = m[1];
    const afterCode = line.slice(m.index + code.length).trim();
    const parts = afterCode.split(/\s+/);
    const nameTokens = [];
    let cr = null, tm = null, hours = null, noteTokens = [];
    let hitNumbers = false;
    for (const p of parts) {
      if (!hitNumbers && parseCreditValue(p) !== null) {
        hitNumbers = true;
        cr = parseCreditValue(p);
        continue;
      }
      if (!hitNumbers) {
        nameTokens.push(p);
      } else {
        if (!hours && HOURS_RE.test(p) && p !== '/' && Number(p) > 6) hours = p;
        else if (tm == null && parseTermValue(p) !== null) tm = parseTermValue(p);
        else if (/限选|选修|必修|做中学|方向/.test(p)) noteTokens.push(p);
      }
    }
    const name = joinCellFragments(nameTokens);
    if (!name || isLikelyNonCourseName(name, { hasCode: true, fromStructuredTable: true })) continue;
    const note = noteTokens.join(' ') || null;
    const cat = normalizeCategoryLabel(currentCat, note || '') || currentCat || '专业课程';
    codedRows.push({
      code,
      n: name,
      cat,
      cr,
      hours,
      tm,
      required: inferRequiredType(cat, currentCat, note || ''),
      note,
      conf: 'hi',
    });
  }
  if (codedRows.length >= 3) {
    return {
      parserVersion: CURRICULUM_PARSER_VERSION,
      strategy: 'coded-lines',
      metadata,
      courses: mergeParsedCourses(codedRows, metadata, knownCourses),
    };
  }

  // Strategy 3: Full-document prose — ONLY read explicit course sections (never 培养目标 / 毕业要求!)
  const isFullCurriculumDoc = /(?:培养目标|毕业要求|授予学位|修满本培养方案)/.test(rawStr) && (metadata.coreCourseNames.length > 0 || rawStr.length > 120);
  if (isFullCurriculumDoc) {
    const sectionRows = [];
    for (const n of metadata.coreCourseNames) {
      sectionRows.push({ code: null, n, cat: '专业核心课程', cr: null, hours: null, tm: null, required: '必修', note: '核心课程', conf: 'hi' });
    }
    const pracSec = rawStr.match(/(?:[一二三四五六七八九十]+、|\d+[.、])\s*(?:主要实践教学环节|实践教学环节|集中实践环节)[^\n]*\n([\s\S]{6,700}?)(?=\n\s*(?:[一二三四五六七八九十]+、|\d+[.、]|附\s*件))/);
    if (pracSec) {
      const body = pracSec[1].replace(/\r?\n/g, '').replace(/\s+/g, '').replace(/等[。.]?$/, '');
      for (const tok of body.split(/[、,，;；]+/)) {
        const cn = cleanCourseNameText(tok);
        if (cn && !isLikelyNonCourseName(cn)) {
          sectionRows.push({ code: null, n: cn, cat: '实践环节', cr: null, hours: null, tm: null, required: '必修', note: null, conf: 'hi' });
        }
      }
    }
    if (sectionRows.length) {
      return {
        parserVersion: CURRICULUM_PARSER_VERSION,
        strategy: 'document-core-sections',
        metadata,
        courses: mergeParsedCourses(sectionRows, metadata, knownCourses),
      };
    }
  }

  // Strategy 4: Short pasted course list (e.g. "数学分析、高等代数、解析几何、常微分方程、概率论")
  const tokens = rawStr
    .split(/[\n\r;；、,，|｜\t]+/)
    .map(s => cleanCourseNameText(s.replace(/^\d{1,3}[.、)\s]+/, '')))
    .filter(Boolean);

  const knownExactMap = new Map((knownCourses || []).map(k => [normalizeCurriculumCourseKey(k.n), k]));
  const plainRows = [];
  for (const t of tokens) {
    if (isLikelyNonCourseName(t, { hasCode: false, fromStructuredTable: false })) continue;
    const hit = knownExactMap.get(normalizeCurriculumCourseKey(t)) || null;
    const looksCourse = !!hit
      || /(?:学|论|基础|原理|设计|语言|文化|史|法|经济|管理|营销|材料|物理|实验|写作|编程|导论|系统|工程|网络|算法|结构|电路|控制|信号|机器|智能|数据|开发|测试|英语|体育|思政|马克思|心理|力学|制图|实训|实习|实践|分析|代数|几何|方程|概率|统计|传感|仿真|制造|电子|电工|机电|液压|传动|数控|嵌入式|单片机|微机|接口|通信|自动|优化|诊断|振动)/.test(t);
    if (!looksCourse) continue;
    plainRows.push({
      code: null,
      n: hit ? hit.n : t,
      cat: hit ? hit.cat : '待核对课程',
      cr: hit ? hit.cr : null,
      hours: null,
      tm: hit ? hit.tm : null,
      required: '必修',
      note: null,
      conf: hit ? 'hi' : 'mid',
    });
  }

  return {
    parserVersion: CURRICULUM_PARSER_VERSION,
    strategy: 'plain-course-list',
    metadata,
    courses: mergeParsedCourses(plainRows, metadata, knownCourses),
  };
}
