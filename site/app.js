const PAGE_META = {
  home: "海图首页",
  profile: "建立档案",
  courses: "课程",
  skills: "技能",
  evidence: "经历工坊",
  preview: "档案预览",
  paths: "路径与诊断",
  jobs: "岗位库",
  abroad: "留学库",
  comps: "竞赛库",
  roadmap: "我的成长路线",
  intel: "实战情报",
  conflict: "冲突海图",
  tech: "引擎与技术"
};
const API_BASE = String(window.CC_API_BASE || "").replace(/\/+$/, "");
const apiUrl = (path) => /^https?:\/\//i.test(path) ? path : `${API_BASE}${path}`;

const PATH_DIAGNOSIS = {
  abroad: {
    label: "留学",
    score: "68",
    title: "值得保留的方向，但证据还不够",
    copy: "专业背景与目标方向相关；课程和成果证据不足，建议先补一段可写进文书的研究或项目经历。",
    next: "把《市场营销》课设升级为项目证据",
    nextNote: "预计 40 分钟 · 留学 / 就业共用",
    nextPage: "evidence",
    deadline: "文书 + 材料窗口",
    deadlineNote: "2027.06–08 · 剩 267 天"
  },
  job: {
    label: "就业",
    score: "74",
    title: "方向匹配较高，先把经历变成作品",
    copy: "内容运营与市场调研已经形成基础，目前缺少可展示的数据作品和业务分析证据。",
    next: "完成一份数据运营分析小作品",
    nextNote: "预计 2 小时 · 就业 / 留学共用",
    nextPage: "evidence",
    deadline: "暑期实习投递窗口",
    deadlineNote: "2027.03–04 · 剩 84 天"
  },
  baoyan: {
    label: "保研",
    score: "62",
    title: "有一条可走的路，但排名与科研证据仍不足",
    copy: "当前专业匹配稳定，下一步需要确认专业排名，并补齐一段能进入夏令营材料的科研或竞赛成果。",
    next: "确认专业排名与推免资格",
    nextNote: "本周完成 · 影响后续院校范围",
    nextPage: "profile",
    deadline: "夏令营报名窗口",
    deadlineNote: "2027.04–06 · 剩 129 天"
  },
  exam: {
    label: "考研",
    score: "55",
    title: "先确定目标院校，再开始长期复习",
    copy: "目前方向仍较宽，专业课和院校范围尚未确定。先锁定 3 所目标院校，再决定复习投入。",
    next: "建立 3 所目标院校对比",
    nextNote: "预计 90 分钟 · 先看报录比与专业课",
    nextPage: "roadmap",
    deadline: "考研正式报名",
    deadlineNote: "2027.10 · 剩 312 天"
  }
};

const selectedPaths = new Set(["abroad"]);
let primaryPath = "abroad";
let profileIsReset = true;
let profileDraft = null;
let profileBasics = null;
let profileDirty = false;
let evidenceSaved = false;
let profileConfirmed = false;
const selectedProfileCourses = new Map();
const selectedProfileSkills = new Map();
const profileCurriculumSelection = new Set();
let profileCurriculumStatus = "已通过";
let profileCurriculumQuery = "";
let profileSkillCategory = "all";
let profileCourseReview = null;
let profileCourseImportBusy = false;
let resumeProfileHints = null;
let resumeFormPending = false;
let roadmapFocusRoute = "";
let pendingProfileEvidenceEdit = "";
const roadmapDone = new Set();
const examTargets = ["", "", ""];
let selectedTargetJobId = "";
const VISUAL_STATE_KEY = "course-compass-visual-v1";
const VISUAL_HISTORY_KEY = "course-compass-history-v1";
const LEGACY_STATE_KEY = "course-compass-v1";
let nativeVault = null;
let nativeVaultWrite = Promise.resolve();
let nativeEngineStateShadow = null;

const EVIDENCE_TYPES = ["课程作业", "项目", "实习实践", "竞赛", "科研", "其他"];
const EVIDENCE_SCENARIOS = [
  {
    id: "marketing",
    chip: "奶茶店推广 · 经管",
    detectedType: "课程作业",
    kw: ["营销", "奶茶", "推广", "竞品", "调研", "渠道"],
    text: "《市场营销》期末作业：给本地一家奶茶店做推广方案。4 人小组，我负责竞品调研和投放渠道选择，最终形成 18 页报告。",
    project: {
      name: "本地奶茶品牌竞品分析与渠道策略",
      skills: ["市场/用户调研", "竞品分析", "市场营销", "团队协作与沟通"],
      roles: "市场运营实习 / 品牌助理 / 本地生活运营"
    },
    gaps: ["补 3 家门店实地观察记录", "记录 30 天团购销量变化并加一张趋势图", "把方案给店主看，要到一句真实反馈"],
    bullets: ["设计问卷并走访 3 家门店完成竞品调研", "对比 4 个投放渠道并给出预算分配建议", "作为 4 人小组调研负责人按时交付方案"],
    hidden: "市场运营实习的 JD 里常写明“有竞品分析经验优先”。一次课程作业，只要补齐角色、动作与真实结果，就能成为可复用的岗位证据。"
  },
  {
    id: "cs",
    chip: "图书管理系统 · 计算机",
    detectedType: "项目",
    kw: ["图书管理", "课设", "课程设计", "java", "管理系统", "数据库"],
    text: "我就做过一个课程设计，做了一个图书管理系统，使用 Java 和 MySQL，实现了借阅、归还和查询功能。",
    project: {
      name: "图书管理系统（全栈课程项目）",
      skills: ["程序设计基础", "关系型数据库与SQL", "API设计与联调", "软件测试"],
      roles: "Java 后端实习 / 软件开发实习"
    },
    gaps: ["部署到云服务器，拿到一个可访问的地址", "补 README 与演示截图，让别人能复现", "加输入校验与异常测试，证明工程质量"],
    bullets: ["完成需求分析与 MySQL 数据库建模", "实现借阅、归还与查询等核心功能并联调测试", "独立交付可演示的完整课程项目"],
    hidden: "这个课设已经覆盖后端岗位的基础要求，缺的是可访问地址、README 和测试记录。把这三项补齐，比继续堆功能更有说服力。"
  },
  {
    id: "thesis",
    chip: "课程论文 · 保研",
    detectedType: "课程作业",
    kw: ["论文", "保研", "排名", "综述"],
    text: "我排名 12/60，想看看保研机会。手里有一篇专业课程论文，做过文献检索和课程汇报。",
    project: {
      name: "课程论文 → 科研训练证明",
      skills: ["学术写作与文献综述", "行业研究", "逻辑表达与演讲"],
      roles: "夏令营申请材料 / 预推免科研证明"
    },
    gaps: ["补一页规范的文献综述", "把结论量化：数据、图表、可检验的判断", "按目标院校模板重排格式"],
    bullets: ["完成指定课题的课程论文并获课程成绩认定", "独立进行文献检索与综述写作", "整理出可复用的研究结论与汇报材料"],
    hidden: "保研材料看的是研究潜力，不是论文期刊级别本身。论文的检索过程、分析方法和可复现结论，都可以成为科研训练证据。"
  },
  {
    id: "report",
    chip: "实验报告 · 考研",
    detectedType: "科研",
    kw: ["实验报告", "考研", "实验", "课题组", "导师"],
    text: "我完成了一篇课程实验报告，独立记录实验过程与数据，希望用于考研复试材料。",
    project: {
      name: "课程实验报告 → 研究方向匹配材料",
      skills: ["实验设计DOE", "数据分析", "学术写作与文献综述"],
      roles: "考研复试作品 / 套磁邮件附件"
    },
    gaps: ["整理成可复现的实验记录（步骤 + 原始数据）", "写清它与目标导师课题组方向的对应关系", "起草一封附报告的套磁邮件"],
    bullets: ["独立完成课程实验并撰写完整报告", "掌握实验方法与数据处理流程", "整理可复现记录用于复试展示"],
    hidden: "复试和套磁时，一份能说明方法、数据和结论的对口报告，比抽象的“对贵校很向往”更有用。"
  },
  {
    id: "abroad",
    chip: "留学准备 · 外语",
    detectedType: "其他",
    kw: ["雅思", "留学", "均分", "托福", "gpa"],
    text: "我正在准备留学申请，均分 82，目前还没有雅思成绩，需要安排语言考试和背景提升计划。",
    project: {
      name: "留学背景提升计划（进行中）",
      skills: ["英语六级", "雅思/托福", "办公自动化"],
      roles: "27Fall 申请 · 商科方向"
    },
    gaps: ["约一次雅思模考，拿到真实起始分", "把均分换算成目标校的 GPA 或百分制口径", "从课程作业里列出 3 个文书可用的具体事例"],
    bullets: [],
    hidden: "正在进行中的准备也可以成为可核验经历，先把目标、当前进度和下一次检查点写清楚，再补真实成绩或产出。"
  },
  {
    id: "teach",
    chip: "机构兼职 · 师范",
    detectedType: "实习实践",
    kw: ["讲课", "家教", "教育机构", "兼职", "教案", "师范"],
    text: "我在教育机构兼职讲过课，独立设计教案并完成课堂授课，希望用于教师岗位申请。",
    project: {
      name: "教学实践经历（教育机构兼职）",
      skills: ["教学设计", "逻辑表达与演讲", "团队协作与沟通"],
      roles: "教师编制 / 民办学校 / 教研岗"
    },
    gaps: ["向机构申请一份带课时的实践证明", "留存 1 段课堂录像作为可核验材料", "统计带过的学生数与独立设计的教案数"],
    bullets: ["在教育机构兼职授课（课时数以实践证明为准）", "独立设计教案并完整交付课堂（数量待统计）", "留存课堂记录，可应招聘方要求出示"],
    hidden: "教师岗位看重真实课堂经验。带课时证明、教案和课堂记录，能把“兼职讲过课”变成可核验的教学能力。"
  }
];
const evidenceItems = [];
let evidenceRawText = "";
let evidenceScenarioId = "";
let evidenceSelectedType = "其他";
let evidenceTypeOverride = false;
let evidenceTargetId = "";
let evidenceResult = null;
let evidenceDraft = null;
let evidenceBusy = false;
let evidenceResultSaved = false;
let evidenceAttachedFile = "";
let evidenceTimer = 0;
let evidenceEngine = "rule";

const WECHAT_RAW = window.CC_WECHAT_RAW || { schools: [], schoolIds: [], facultyIds: [], rows: [], cases: [] };
const WECHAT_PROGRAM_DETAILS = window.CC_WECHAT_PROGRAM_DETAILS || {};
const PROFILE_AUTOCOMPLETE = window.CC_PROFILE_AUTOCOMPLETE || { universities: [], majors: [] };
const GROWTH_RESOURCE_DATA = window.CC_GROWTH_RESOURCE_DATA || {};
const PROFILE_COURSE_BY_ID = new Map((PROFILE_AUTOCOMPLETE.courses || []).map((course) => [course.id, course]));
const PROFILE_LIBRARY_COURSES = [...PROFILE_COURSE_BY_ID.values()];
const PROFILE_CLASS_COURSE_OVERRIDES = window.CLASS_COURSE_OVERRIDES || {};
const PROFILE_SKILL_BY_ID = new Map((PROFILE_AUTOCOMPLETE.skills || []).map((skill) => [skill.id, skill]));
const PROFILE_LEGACY_COURSE_FAMILY_MAP = {
  cs_intro: "cs", cs_ds: "cs", cs_db: "cs", cs_java: "cs", cs_statistics: "cs", cs_os: "cs",
  cs_net: "cs", cs_web: "cs", cs_se: "cs", cs_ml: "cs", cs_ai: "cs",
  chn_modern: "chinese_hist", chn_writing: "chinese_hist", chn_literature: "chinese_hist",
  chn_media: "chinese_hist", chn_marketing: "chinese_hist", chn_statistics: "chinese_hist",
  chn_admin: "chinese_hist", chn_research: "chinese_hist", chn_ai: "chinese_hist", chn_speech: "chinese_hist",
  econ_math: "econ_fin", econ_micro: "econ_fin", econ_finance: "econ_fin",
  econ_statistics: "econ_fin", econ_invest: "econ_fin", econ_ba: "econ_fin",
  econ_accounting: "mgmt_acct", econ_marketing: "mgmt_acct", econ_audit: "mgmt_acct", econ_consult: "mgmt_acct",
  mm_math: "mech_aero", mm_cad: "mech_aero", mm_mechanics: "mech_aero", mm_design: "mech_aero", mm_automation: "mech_aero",
  mm_materials: "mat_chem", mm_quality: "mat_chem", mm_process: "mat_chem", mm_battery: "mat_chem", mm_experiment: "mat_chem"
};
const PROFILE_MAJOR_FAMILY_LABELS = {
  cs: "计算机·AI",
  ee_auto: "电子·电气·自动化",
  mech_aero: "机械·车辆·航空机器人",
  mat_chem: "材料·化学·化工",
  env_energy: "能动·环境·双碳",
  civil_geo: "土建·城规·测绘地矿",
  math_phys: "数学·统计·物理力学",
  bio_agri: "生科·农林·动医·食品",
  med_pharm: "临床·口腔·公卫·药护",
  econ_fin: "经济·金融·财税·国贸",
  mgmt_acct: "工商·财会·电商·供应链",
  law_pub: "法学·知产·公管·政社",
  chinese_hist: "中文·历史·哲学·文博",
  fl_trans: "外语·翻译·小语种",
  media_art: "新传·设计·影视·美音",
  edu_psych: "教育·心理·体育"
};
const PROFILE_SEMESTER_NUMBER = { "大一上": 1, "大一下": 2, "大二上": 3, "大二下": 4, "大三上": 5, "大三下": 6, "大四上": 7, "大四下": 8 };
const PROFILE_COMMON_COURSES = [
  { n: "思想道德与法治", cr: 2 }, { n: "中国近现代史纲要", cr: 2 }, { n: "马克思主义基本原理", cr: 3 },
  { n: "大学英语", cr: 8 }, { n: "体育", cr: 4 }, { n: "大学生心理健康", cr: 2 }, { n: "计算机基础", cr: 3 }
];
const PROFILE_FALLBACK_CURRICULA = {
  math: { label: "数学类", kw: ["数学", "统计", "精算"], groups: [
    { cat: "专业必修", courses: [{ n: "数学分析", cr: 6, tm: "1-1起" }, { n: "高等代数", cr: 5, tm: "1-1起" }, { n: "解析几何", cr: 3, tm: "1-1" }, { n: "常微分方程", cr: 4, tm: "2-1" }, { n: "概率论", cr: 4, tm: "2-1" }, { n: "数理统计", cr: 4, tm: "2-2" }, { n: "实变函数", cr: 4, tm: "3-1" }, { n: "复变函数", cr: 3, tm: "2-2" }, { n: "近世代数", cr: 4, tm: "3-1" }, { n: "数值分析", cr: 4, tm: "3-1" }, { n: "数学建模", cr: 3, tm: "2-2" }, { n: "大学物理", cr: 6, tm: "1-2起" }] },
    { cat: "专业选修", courses: [{ n: "拓扑学", cr: 3, tm: "3-2" }, { n: "泛函分析", cr: 3, tm: "3-2" }, { n: "微分几何", cr: 3, tm: "3-2" }, { n: "运筹学", cr: 3, tm: "3-1" }, { n: "离散数学", cr: 3, tm: "2-2" }, { n: "随机过程", cr: 3, tm: "3-2" }, { n: "偏微分方程", cr: 3, tm: "3-2" }, { n: "数学实验", cr: 2, tm: "2-2" }] },
    { cat: "实践环节", courses: [{ n: "数学建模竞赛训练", cr: 2, tm: "2-3" }, { n: "专业实习", cr: 4, tm: "3-3" }, { n: "毕业论文", cr: 8, tm: "4-2" }] }
  ] },
  cs: { label: "计算机类", kw: ["计算机", "软件", "数据科学", "人工智能", "网络工程", "信息安全", "物联网"], groups: [
    { cat: "专业必修", courses: [{ n: "程序设计基础", cr: 4, tm: "1-1" }, { n: "数据结构", cr: 4, tm: "2-1" }, { n: "计算机组成原理", cr: 4, tm: "2-2" }, { n: "操作系统", cr: 4, tm: "3-1" }, { n: "计算机网络", cr: 4, tm: "3-1" }, { n: "数据库原理", cr: 4, tm: "2-2" }, { n: "离散数学", cr: 4, tm: "1-2" }, { n: "线性代数", cr: 3, tm: "1-2" }, { n: "概率论与数理统计", cr: 4, tm: "2-1" }, { n: "算法设计与分析", cr: 3, tm: "3-1" }, { n: "软件工程", cr: 3, tm: "3-2" }, { n: "大学物理", cr: 5, tm: "1-2" }] },
    { cat: "专业选修", courses: [{ n: "编译原理", cr: 3, tm: "3-2" }, { n: "人工智能导论", cr: 3, tm: "3-1" }, { n: "Web前端开发", cr: 3, tm: "2-2" }, { n: "JavaEE企业级开发", cr: 3, tm: "3-1" }, { n: "机器学习", cr: 3, tm: "3-2" }, { n: "计算机视觉", cr: 2, tm: "3-2" }, { n: "网络安全", cr: 2, tm: "3-1" }, { n: "云计算与大数据", cr: 2, tm: "3-2" }] },
    { cat: "实践环节", courses: [{ n: "课程设计", cr: 2, tm: "2-3" }, { n: "毕业实习", cr: 4, tm: "3-3" }, { n: "毕业设计", cr: 8, tm: "4-2" }] }
  ] },
  chinese: { label: "中国语言文学类", kw: ["汉语", "中文", "文学", "汉语言"], groups: [
    { cat: "专业必修", courses: [{ n: "现代汉语", cr: 4, tm: "1-1" }, { n: "古代汉语", cr: 4, tm: "2-1" }, { n: "中国古代文学史", cr: 6, tm: "1-2起" }, { n: "中国现当代文学", cr: 4, tm: "2-1" }, { n: "外国文学", cr: 4, tm: "2-2" }, { n: "文学概论", cr: 3, tm: "1-2" }, { n: "语言学概论", cr: 3, tm: "2-2" }, { n: "写作", cr: 3, tm: "1-1" }, { n: "美学", cr: 2, tm: "3-1" }, { n: "中国古典文献学", cr: 2, tm: "3-1" }] },
    { cat: "专业选修", courses: [{ n: "逻辑学", cr: 2, tm: "2-1" }, { n: "影视文学", cr: 2, tm: "3-1" }, { n: "比较文学", cr: 2, tm: "3-2" }, { n: "文字学", cr: 2, tm: "3-1" }, { n: "修辞学", cr: 2, tm: "2-2" }, { n: "新媒体写作", cr: 2, tm: "3-1" }, { n: "传播学概论", cr: 2, tm: "2-2" }, { n: "秘书学", cr: 2, tm: "3-2" }] },
    { cat: "实践环节", courses: [{ n: "学年论文", cr: 2, tm: "3-1" }, { n: "毕业实习", cr: 4, tm: "3-3" }, { n: "毕业论文", cr: 8, tm: "4-2" }] }
  ] },
  marketing: { label: "工商管理 / 经管类", kw: ["营销", "工商", "管理", "经济", "金融", "会计", "市场", "商务"], groups: [
    { cat: "专业必修", courses: [{ n: "管理学", cr: 3, tm: "1-2" }, { n: "微观经济学", cr: 3, tm: "2-1" }, { n: "宏观经济学", cr: 3, tm: "2-2" }, { n: "市场营销学", cr: 3, tm: "2-1" }, { n: "会计学", cr: 3, tm: "1-2" }, { n: "统计学", cr: 3, tm: "2-2" }, { n: "消费者行为学", cr: 3, tm: "3-1" }, { n: "市场调查与预测", cr: 3, tm: "3-1" }, { n: "财务管理", cr: 3, tm: "3-1" }, { n: "经济法", cr: 2, tm: "2-2" }] },
    { cat: "专业选修", courses: [{ n: "品牌管理", cr: 2, tm: "3-2" }, { n: "渠道与零售管理", cr: 2, tm: "3-2" }, { n: "数字营销", cr: 2, tm: "3-1" }, { n: "广告学", cr: 2, tm: "3-1" }, { n: "国际市场营销", cr: 2, tm: "3-2" }, { n: "客户关系管理", cr: 2, tm: "3-2" }, { n: "电子商务", cr: 2, tm: "2-2" }, { n: "商务数据分析", cr: 2, tm: "3-1" }] },
    { cat: "实践环节", courses: [{ n: "营销模拟实训", cr: 2, tm: "2-3" }, { n: "毕业实习", cr: 4, tm: "3-3" }, { n: "毕业论文", cr: 6, tm: "4-2" }] }
  ] },
  english: { label: "外国语言文学类", kw: ["英语", "外语", "翻译", "日语", "外国语"], groups: [
    { cat: "专业必修", courses: [{ n: "综合英语", cr: 8, tm: "1-1起" }, { n: "英语听力", cr: 4, tm: "1-1起" }, { n: "英语口语", cr: 4, tm: "1-1起" }, { n: "英语写作", cr: 4, tm: "2-1" }, { n: "高级英语", cr: 4, tm: "3-1" }, { n: "翻译理论与实践", cr: 4, tm: "3-1" }, { n: "语言学导论", cr: 3, tm: "2-2" }, { n: "英国文学", cr: 3, tm: "3-1" }, { n: "美国文学", cr: 3, tm: "3-2" }, { n: "跨文化交际", cr: 2, tm: "2-2" }] },
    { cat: "专业选修", courses: [{ n: "第二外语", cr: 4, tm: "2-1起" }, { n: "商务英语", cr: 2, tm: "3-1" }, { n: "英语演讲与辩论", cr: 2, tm: "2-2" }, { n: "西方文明史", cr: 2, tm: "3-1" }, { n: "同声传译入门", cr: 2, tm: "3-2" }, { n: "英语教学法", cr: 2, tm: "3-2" }] },
    { cat: "实践环节", courses: [{ n: "语言实习", cr: 4, tm: "3-3" }, { n: "毕业论文", cr: 6, tm: "4-2" }] }
  ] },
  physics: { label: "物理学类", kw: ["物理", "光电", "天文"], groups: [
    { cat: "专业必修", courses: [{ n: "力学", cr: 4, tm: "1-1" }, { n: "热学", cr: 3, tm: "1-2" }, { n: "电磁学", cr: 4, tm: "2-1" }, { n: "光学", cr: 4, tm: "2-2" }, { n: "原子物理", cr: 3, tm: "2-2" }, { n: "理论力学", cr: 4, tm: "3-1" }, { n: "电动力学", cr: 4, tm: "3-1" }, { n: "量子力学", cr: 4, tm: "3-2" }, { n: "热力学与统计物理", cr: 3, tm: "3-2" }, { n: "数学物理方法", cr: 4, tm: "2-2" }, { n: "固体物理", cr: 3, tm: "3-2" }] },
    { cat: "专业选修", courses: [{ n: "计算物理", cr: 3, tm: "3-1" }, { n: "激光原理", cr: 2, tm: "3-2" }, { n: "半导体物理", cr: 2, tm: "3-2" }, { n: "天体物理导论", cr: 2, tm: "3-1" }, { n: "粒子物理导论", cr: 2, tm: "3-2" }] },
    { cat: "实践环节", courses: [{ n: "普通物理实验", cr: 4, tm: "1-2起" }, { n: "近代物理实验", cr: 3, tm: "3-1" }, { n: "毕业论文", cr: 8, tm: "4-2" }] }
  ] },
  material: { label: "材料 / 化学类", kw: ["材料", "化学", "化工", "高分子"], groups: [
    { cat: "专业必修", courses: [{ n: "材料科学基础", cr: 4, tm: "2-1" }, { n: "材料物理化学", cr: 4, tm: "2-1" }, { n: "材料力学性能", cr: 3, tm: "2-2" }, { n: "材料分析测试方法", cr: 3, tm: "3-1" }, { n: "金属学与热处理", cr: 3, tm: "3-1" }, { n: "高分子材料", cr: 3, tm: "3-1" }, { n: "无机非金属材料", cr: 3, tm: "3-2" }, { n: "复合材料", cr: 3, tm: "3-2" }, { n: "材料成型工艺", cr: 3, tm: "3-1" }] },
    { cat: "专业选修", courses: [{ n: "纳米材料", cr: 2, tm: "3-2" }, { n: "功能材料", cr: 2, tm: "3-2" }, { n: "材料腐蚀与防护", cr: 2, tm: "3-2" }, { n: "半导体材料", cr: 2, tm: "3-2" }, { n: "材料计算与设计", cr: 2, tm: "3-1" }] },
    { cat: "实践环节", courses: [{ n: "材料基础实验", cr: 3, tm: "2-2起" }, { n: "专业综合实验", cr: 3, tm: "3-2" }, { n: "毕业论文", cr: 8, tm: "4-2" }] }
  ] },
  mechatronics: { label: "机电 / 机器人 / 自动化类", kw: ["机械电子", "机电", "机器人", "自动化", "测控", "车辆", "机械", "智能制造", "电气", "电子信息"], groups: [
    { cat: "专业必修", courses: [{ n: "控制工程基础", cr: 4, tm: "2-2" }, { n: "信号与系统", cr: 4, tm: "2-1" }, { n: "嵌入式接口与技术", cr: 4, tm: "3-1" }, { n: "模拟与数字电子技术", cr: 4, tm: "2-1" }, { n: "单片机原理与应用", cr: 3, tm: "2-2" }, { n: "传感器与检测技术", cr: 3, tm: "3-1" }, { n: "C/C++ 程序设计", cr: 4, tm: "1-1" }, { n: "机械设计基础", cr: 4, tm: "2-1" }, { n: "微机原理与接口技术", cr: 3, tm: "3-1" }, { n: "现代控制理论", cr: 3, tm: "3-2" }] },
    { cat: "专业选修", courses: [{ n: "机器人学导论", cr: 3, tm: "3-1" }, { n: "ROS 机器人操作系统", cr: 2, tm: "3-2" }, { n: "机器视觉与图像处理", cr: 3, tm: "3-2" }, { n: "深度学习与 PyTorch 基础", cr: 2, tm: "3-2" }, { n: "运动控制与伺服系统", cr: 3, tm: "3-2" }, { n: "RTOS 实时嵌入式系统", cr: 2, tm: "3-1" }, { n: "CAN 总线与车载网络", cr: 2, tm: "3-2" }, { n: "MATLAB / Simulink 仿真", cr: 2, tm: "2-2" }] },
    { cat: "实践环节", courses: [{ n: "机器人综合创新实践", cr: 3, tm: "2-3" }, { n: "嵌入式系统课程设计", cr: 2, tm: "3-1" }, { n: "专业实习", cr: 4, tm: "3-3" }, { n: "毕业设计", cr: 8, tm: "4-2" }] }
  ] },
  generic: { label: "通识与方法", kw: [], groups: [
    { cat: "方法与工具", courses: [{ n: "学术写作", cr: 2, tm: "2-1" }, { n: "文献检索与利用", cr: 1, tm: "1-2" }, { n: "数据分析基础", cr: 3, tm: "2-2" }, { n: "逻辑与批判性思维", cr: 2, tm: "2-1" }, { n: "项目管理入门", cr: 2, tm: "3-1" }, { n: "沟通与表达", cr: 2, tm: "1-2" }] },
    { cat: "实践环节", courses: [{ n: "毕业实习", cr: 4, tm: "3-3" }, { n: "毕业论文", cr: 6, tm: "4-2" }] }
  ] }
};
const profileCourseKey = (name = "") => String(name || "").normalize("NFKC").trim().toLowerCase().replace(/\s+/g, "");
const profileCourseConcepts = (name = "") => String(name || "")
  .normalize("NFKC")
  .toLowerCase()
  .replace(/\([^)]*\)|（[^）]*）/g, " ")
  .replace(/\s+(?:i{1,3}|iv|v|vi{0,3}|ix|x)$/i, "")
  .split(/[：:、，,；;/｜|]+/)
  .flatMap((part) => part.split(/[与和及或]/))
  .map((concept) => {
    let key = concept.replace(/[^a-z0-9\u4e00-\u9fff]/g, "");
    for (let round = 0; round < 2; round += 1) {
      key = key
        .replace(/^(?:基础|现代|普通|医用|系统|综合|大学|临床|中级|高级|理论|公司|中国)/, "")
        .replace(/(?:基础|导论|概论|原理|技术|应用|实践|系统)$/, "");
    }
    return key;
  })
  .filter((key) => key.length >= 2);
const profileCourseConceptSimilar = (left, right) => {
  if (left === right) return true;
  if (left.length < 4 || right.length < 4) return false;
  const shorter = left.length <= right.length ? left : right;
  const longer = shorter === left ? right : left;
  return Math.abs(left.length - right.length) <= 2 && longer.includes(shorter);
};
const profileCourseSimilar = (leftName, rightName) => {
  const left = profileCourseConcepts(leftName);
  const right = profileCourseConcepts(rightName);
  return left.some((leftKey) => right.some((rightKey) => profileCourseConceptSimilar(leftKey, rightKey)));
};
const profileCourseCoveredByRequired = (name, requiredCourses = []) => {
  const requiredKeys = [...new Set(requiredCourses.flatMap((course) => profileCourseConcepts(course.name)))];
  const keys = profileCourseConcepts(name);
  if (keys.length >= 3) return requiredKeys.includes(keys[0]);
  return keys.some((key) => requiredKeys.some((requiredKey) => profileCourseConceptSimilar(key, requiredKey)));
};
const PROFILE_CLASS_REQUIRED_COURSES = new Map();
const PROFILE_EXTRA_COURSE_BY_NAME = new Map();
Object.entries(PROFILE_CLASS_COURSE_OVERRIDES).forEach(([classCode, override]) => {
  const family = override.familyId || "";
  const seen = new Set();
  const courses = [];
  (override.courses || []).forEach((name, index) => {
    const key = profileCourseKey(name);
    if (!key || seen.has(key)) return;
    seen.add(key);
    let library = PROFILE_LIBRARY_COURSES.find((course) => profileCourseKey(course.name) === key) || null;
    if (!library) {
      library = PROFILE_EXTRA_COURSE_BY_NAME.get(key) || null;
      if (!library) {
        library = {
          id: `class:${classCode}:${index}`,
          name,
          family,
          credits: null,
          teaches: [],
          classCode,
          requiredReference: true
        };
        PROFILE_EXTRA_COURSE_BY_NAME.set(key, library);
        PROFILE_COURSE_BY_ID.set(library.id, library);
      }
    }
    courses.push(library);
  });
  PROFILE_CLASS_REQUIRED_COURSES.set(classCode, courses);
});
const profileCourseFamily = (course) => PROFILE_LEGACY_COURSE_FAMILY_MAP[course.id] || course.family || "";
const profileMajorClassCode = (info) => String(info?.code || "").replace(/\D/g, "").slice(0, 4);
const profileMajorInfo = (value = "") => {
  const raw = String(value || "").trim();
  if (!raw) return null;
  const lower = raw.toLowerCase();
  return (PROFILE_AUTOCOMPLETE.majors || []).find((item) => item.name === raw || (item.aliases || []).includes(raw))
    || (PROFILE_AUTOCOMPLETE.majors || []).find((item) => item.name.toLowerCase() === lower || (item.aliases || []).some((alias) => String(alias).toLowerCase() === lower))
    || null;
};
const matchProfileFallbackCurriculum = (major = "") => {
  const value = String(major || "").toLowerCase();
  for (const key of ["mechatronics", "cs", "math", "chinese", "english", "physics", "material", "marketing"]) {
    if (PROFILE_FALLBACK_CURRICULA[key].kw.some((keyword) => value.includes(keyword))) return { key, ...PROFILE_FALLBACK_CURRICULA[key] };
  }
  return { key: "generic", ...PROFILE_FALLBACK_CURRICULA.generic };
};
const profilePlanCourse = (course, groupCat = "", library = null) => ({
  id: library?.id || `plan:${profileCourseKey(course.name || course.n)}`,
  name: course.name || course.n,
  n: course.name || course.n,
  credits: course.credits ?? course.cr ?? null,
  cr: course.credits ?? course.cr ?? null,
  category: groupCat,
  semester: library?.semester || null,
  teaches: library?.teaches || [],
  course: library,
  family: library ? profileCourseFamily(library) : ""
});
const getProfileCurriculum = (major = "") => {
  const raw = String(major || "").trim();
  if (!raw) return { key: "", label: "", matched: false, source: "", groups: [] };
  const info = profileMajorInfo(raw);
  const family = info?.family || "";
  if (family) {
    const classCode = profileMajorClassCode(info);
    const requiredCourses = PROFILE_CLASS_REQUIRED_COURSES.get(classCode) || [];
    const familyPool = PROFILE_LIBRARY_COURSES.filter((course) => profileCourseFamily(course) === family);
    const familyCourses = [];
    familyPool
      .filter((course) => !profileCourseCoveredByRequired(course.name, requiredCourses))
      .forEach((course) => {
        const duplicateIndex = familyCourses.findIndex((existing) => profileCourseSimilar(existing.name, course.name));
        if (duplicateIndex < 0) {
          familyCourses.push(course);
          return;
        }
        const current = familyCourses[duplicateIndex];
        const currentWeight = profileCourseConcepts(current.name).length * 100 + current.name.length;
        const nextWeight = profileCourseConcepts(course.name).length * 100 + course.name.length;
        if (nextWeight > currentWeight) familyCourses[duplicateIndex] = course;
      });
    if (familyPool.length >= 12) {
      const foundation = [];
      const core = [];
      const advanced = [];
      familyCourses.forEach((course) => {
        const stage = PROFILE_SEMESTER_NUMBER[course.semester] || 4;
        const row = profilePlanCourse({ n: course.name, cr: course.credits || 3 }, "", course);
        if (stage <= 2) foundation.push(row);
        else if (stage <= 4) core.push(row);
        else advanced.push(row);
      });
      const groups = [{ key: "public", cat: "公共必修", courses: PROFILE_COMMON_COURSES.map((course) => profilePlanCourse(course, "公共必修")) }];
      const combinedRequired = [
        ...requiredCourses.map((course) => profilePlanCourse({ n: course.name, cr: course.credits }, "专业必修", course)),
        ...foundation,
        ...core
      ];
      if (combinedRequired.length) {
        groups.push({
          key: "required",
          cat: "专业必修",
          courses: combinedRequired
        });
      }
      if (advanced.length) groups.push({ key: "advanced", cat: "专业进阶与综合实践", courses: advanced });
      return {
        key: family,
        label: PROFILE_MAJOR_FAMILY_LABELS[family] || info?.category || family,
        matched: true,
        source: requiredCourses.length
          ? "参考：教育部《普通高等学校本科专业目录（2026年）》、专业类教学质量国家标准及公开培养方案（以你校实际方案为准）"
          : "参考：教育部《普通高等学校本科专业目录（2026年）》与专业教学质量国家标准（以你校实际方案为准）",
        groups
      };
    }
  }
  const fallback = matchProfileFallbackCurriculum(raw);
  const groups = [{ key: "public", cat: "公共必修", courses: PROFILE_COMMON_COURSES.map((course) => profilePlanCourse(course, "公共必修")) }];
  fallback.groups.forEach((group) => {
    const key = group.cat === "专业必修" ? "required" : group.cat === "专业选修" ? "elective" : "practice";
    groups.push({
      key,
      cat: group.cat,
      courses: group.courses.map((course) => {
        const library = [...PROFILE_COURSE_BY_ID.values()].find((item) => profileCourseKey(item.name) === profileCourseKey(course.n)) || null;
        return profilePlanCourse(course, group.cat, library);
      })
    });
  });
  return {
    key: fallback.key,
    label: fallback.label,
    matched: fallback.key !== "generic",
    source: "参考：教育部专业教学质量国家标准与高校公开培养方案（演示聚合，以你校实际方案为准）",
    groups
  };
};
const allProfileCurriculumCourses = (major) => getProfileCurriculum(major).groups.flatMap((group) => group.courses.map((course) => ({ ...course, category: group.cat })));
const profileCurriculumCoreGroup = (curriculum) => curriculum.groups.find((group) => group.cat === "专业必修") || curriculum.groups.find((group) => group.cat !== "公共必修");
const WECHAT_LIVING_COSTS = {
  hk: { months: 12, monthlyMin: 8000, monthlyMax: 12000, currency: "HKD", rateToRmb: 0.86 }
};
const SCHOOL_ROLLING_TIPS = {
  cuhk: { title: "截止日期仅供参考", text: "本校实行滚动录取（Rolling Admission），按递交先后分批审阅、录满即止。越早递交越有利，很多热门专业 10 月、11 月就已经发完 offer，卡着截止日投递实际已无名额。" }
};
const SCHOOL_SCORE_NOTES = {
  cuhk: { title: "上列最低线仅供参考", text: "本校另设校级成绩门槛：须取得认可大学的学士学位，且一般要求荣誉等级不低于二等（Second Class Honours）；本科未分荣誉等级的，要求平均成绩不低于 B 等级。未达这条等级线时不满足基本入学要求。" }
};
const SCHOOL_DEPOSIT_POLICIES = {
  hku: "留位费通常不可直接转移到其他项目，个别项目或特殊情况需提前向学院确认。",
  cuhk: "多数项目留位费不可转，个别情况可能与院系协调，需邮件确认。",
  hkust: "学校无统一的转移政策，不同项目处理方式不同，建议提前向项目确认。",
  polyu: "留位费跨学院可转，但不同项目情况可能存在差异，仍需提前咨询学校。",
  cityu: "同校不同专业可转，部分情况支持跨学院转移，整体政策相对友好。",
  nus: "多数项目留位费不可退、不可转，具体以项目 Offer 要求为准。",
  ntu: "多数项目留位费不可退、不可转；部分项目接受 Offer 后会影响其他申请。"
};
const SCHOOL_DEPOSIT_RANGES = {
  hku: { range: "约 10 - 18w+ 港币" },
  cuhk: { range: "约 5 - 20w+ 港币", note: "金融/商科等热门项目偏高，其他项目约 5 - 13w" },
  hkust: { range: "约 3 - 18w 港币", note: "商科/工科项目偏高，其他项目约 3 - 8w" },
  polyu: { range: "约 5 - 15w 港币" },
  cityu: { range: "约 3 - 10w 港币", note: "热门项目偏高，其他项目约 3 - 6w" },
  nus: { range: "约 3 - 13w+ 港币" },
  ntu: { range: "约 1.5 - 8w+ 港币" }
};
let wechatCoursesPromise = null;
let wechatCoursesData = null;
const loadWechatCourses = () => {
  if (!wechatCoursesPromise) {
    wechatCoursesPromise = fetch("assets/wechat-program-courses.json.gz")
      .then((response) => {
        if (!response.ok || !response.body || !window.DecompressionStream) throw new Error("COURSE_DATA_UNAVAILABLE");
        return new Response(response.body.pipeThrough(new DecompressionStream("gzip"))).json();
      })
      .then((payload) => {
        wechatCoursesData = payload || {};
        return wechatCoursesData;
      })
      .catch(() => ({}));
  }
  return wechatCoursesPromise;
};
let wechatPortraitsPromise = null;
let wechatPortraitsData = null;
const loadWechatPortraits = () => {
  if (!wechatPortraitsPromise) {
    wechatPortraitsPromise = fetch("assets/wechat-admission-portraits.json.gz")
      .then((response) => {
        if (!response.ok || !response.body || !window.DecompressionStream) throw new Error("PORTRAIT_DATA_UNAVAILABLE");
        return new Response(response.body.pipeThrough(new DecompressionStream("gzip"))).json();
      })
      .then((payload) => {
        wechatPortraitsData = payload.programs || {};
        return wechatPortraitsData;
      })
      .catch(() => ({}));
  }
  return wechatPortraitsPromise;
};
const MONEY_UNIT_PATTERN = "(?:HK\\$|HKD|CNY|RMB|RM|USD|SGD|US\\$|S\\$|¥|￥|£|€|港元|港币|元|人民币)";
const moneyRange = (value) => String(value || "").replace(/,/g, "").match(/(\d+(?:\.\d+)?)\s*(?:-|~|–|—|至)\s*(\d+(?:\.\d+)?)/);
const moneyAmount = (value) => {
  const text = String(value || "").replace(/[,\s]/g, "");
  if (/官网未公布申请费|无单独申请费|无需申请费|免申请费|不适用/.test(text)) return null;
  const range = moneyRange(text);
  if (range) return Math.max(Number(range[1]), Number(range[2]));
  const match = text.match(new RegExp(`${MONEY_UNIT_PATTERN}(\\d+(?:\\.\\d+)?)`, "i"))
    || text.match(new RegExp(`(\\d+(?:\\.\\d+)?)${MONEY_UNIT_PATTERN}`, "i"));
  const amount = match ? Number(match[1]) : NaN;
  return Number.isFinite(amount) && amount > 0 ? amount : null;
};
const applicationFeeInfo = (value) => {
  const source = String(value || "").trim();
  if (!source) return { amount: 0, label: "", source: "", currency: "" };
  const amount = moneyAmount(source);
  const currency = /HK\$|HKD|港元|港币/.test(source) ? "HK$"
    : /RM/.test(source) ? "RM"
    : /CNY|RMB|人民币|¥|￥/.test(source) ? "CNY"
    : /USD|US\$/.test(source) ? "US$"
    : /SGD|S\$/.test(source) ? "S$"
    : "";
  if (!amount) {
    return { amount: 0, label: /未公布|无单独|无需|免申请费|不适用/.test(source) ? "不适用" : "以官网为准", source, currency };
  }
  const range = moneyRange(source);
  const format = (number) => Number(number).toLocaleString("zh-CN");
  const label = range
    ? `${currency || "金额"} ${format(Math.min(Number(range[1]), Number(range[2])))} – ${format(Math.max(Number(range[1]), Number(range[2])))}`
    : `${currency || "金额"} ${format(amount)}`;
  return { amount, label, source, currency };
};
const programYears = (program) => Number(String(program.duration || "").match(/(\d+(?:\.\d+)?)\s*年/)?.[1] || 1);
const programCostEstimate = (program) => {
  const living = WECHAT_LIVING_COSTS[program.region];
  const tuition = moneyAmount(program.tuition);
  if (!living || !tuition || !/HKD|HK\$/.test(program.tuition || "")) return null;
  const years = programYears(program);
  const fee = applicationFeeInfo(program.applicationFee);
  const applicationFee = fee.currency === "HK$" ? fee.amount : 0;
  const livingMin = living.monthlyMin * living.months * years;
  const livingMax = living.monthlyMax * living.months * years;
  const toWan = (amount) => amount * living.rateToRmb / 10000;
  return {
    tuition,
    applicationFee,
    applicationFeeLabel: fee.label,
    applicationFeeSource: fee.source,
    applicationFeeRmb: fee.currency === "HK$" ? fee.amount * living.rateToRmb : null,
    livingMin,
    livingMax,
    livingMonths: living.months * years,
    totalMin: toWan(tuition + applicationFee + livingMin).toFixed(1),
    totalMax: toWan(tuition + applicationFee + livingMax).toFixed(1)
  };
};
const deadlineDaysLeft = (value) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return [...String(value || "").matchAll(/(20\d{2})[年./-](\d{1,2})[月./-](\d{1,2})/g)]
    .map((match) => new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])))
    .filter((date) => date >= today)
    .sort((a, b) => a - b)
    .map((date) => Math.ceil((date - today) / 86400000))
    .find((days) => days >= 0) ?? null;
};
const renderProgramCourseGroups = (groups = []) => `
  <div class="course-tabbar" role="tablist" aria-label="课程分类">
    ${groups.map((group, index) => `<button type="button" role="tab" id="course-tab-${index}" class="course-tab ${index === 0 ? "active" : ""}" data-course-tab="${index}" aria-selected="${index === 0}" aria-controls="course-panel-${index}"><span>${escapeHtml(group.t || "课程模块")}</span><em>${(group.c || []).length} 门</em></button>`).join("")}
  </div>
  <div class="course-panels">
    ${groups.map((group, index) => `<section class="course-panel" id="course-panel-${index}" role="tabpanel" aria-labelledby="course-tab-${index}" data-course-panel="${index}" ${index === 0 ? "" : "hidden"}>
      <ul class="course-card-list">${(group.c || []).map((course, courseIndex) => `<li><span>${String(courseIndex + 1).padStart(2, "0")}</span><p>${escapeHtml(course)}</p></li>`).join("")}</ul>
    </section>`).join("")}
  </div>`;
const programCourseFactsMarkup = (program) => {
  const ielts = program.ieltsDetail || String(program.ielts || "").split("|")[0] || "待核验";
  return `<div class="admission-threshold-grid course-fact-grid">
    <div><span>学制</span><b>${escapeHtml(program.duration || "待核验")}</b></div>
    <div><span>专业方向</span><b>${escapeHtml(ABROAD_DISCIPLINE_LABELS[program.discipline] || program.discipline || "待核验")}</b></div>
    <div><span>留服认证参考</span><b>${escapeHtml(program.cscseMajor || "暂无认证参考")}</b></div>
    <div><span>语言要求</span><b>${escapeHtml(ielts)}</b></div>
  </div>`;
};
const programPeerCourseGroups = (program, courses = {}) => {
  if (!program || !courses) return [];
  const tokens = new Set();
  for (const word of String(`${program.titleZh || ""} ${program.titleEn || ""}`).toLowerCase().match(/[a-z]{4,}/g) || []) tokens.add(word);
  const chinese = String(program.titleZh || "").replace(/[^\u4e00-\u9fff]/g, "");
  for (let index = 0; index < chinese.length - 1; index += 1) tokens.add(chinese.slice(index, index + 2));
  const peers = CATALOGUE_PROGRAMS
    .filter((peer) => peer.id !== program.id
      && peer.catalogSchoolId === program.catalogSchoolId
      && peer.discipline === program.discipline
      && courses[`${peer.catalogSchoolId}:${peer.catalogProgramId}`]?.length)
    .map((peer) => {
      const peerText = String(`${peer.titleZh || ""} ${peer.titleEn || ""}`).toLowerCase();
      let score = 0;
      tokens.forEach((token) => { if (peerText.includes(token)) score += 1; });
      return { peer, score };
    })
    .sort((left, right) => right.score - left.score || Number(left.peer.catalogProgramId) - Number(right.peer.catalogProgramId))
    .slice(0, 3);
  const groups = new Map();
  peers.forEach(({ peer }) => {
    const peerGroups = courses[`${peer.catalogSchoolId}:${peer.catalogProgramId}`] || [];
    peerGroups.forEach((group) => {
      const title = group.t || "课程模块";
      if (!groups.has(title)) groups.set(title, new Set());
      (group.c || []).forEach((course) => {
        if (course) groups.get(title).add(String(course));
      });
    });
  });
  return [...groups.entries()]
    .sort((left, right) => right[1].size - left[1].size)
    .slice(0, 3)
    .map(([title, set]) => ({ t: title, c: [...set].slice(0, 18) }));
};
const programCourseLoadingMarkup = (program) => `
  ${programCourseFactsMarkup(program)}
  <p class="course-loading">正在载入逐门课程与培养方案…</p>`;
const programCourseFallbackMarkup = (program, courses = {}) => {
  const groups = programPeerCourseGroups(program, courses);
  if (groups.length) {
    return `<div class="course-reference-banner"><b>同校同方向课程参考</b><span>小程序未单列该项目逐门课程，以下为同校同方向已收录项目课程，供了解培养方向。</span></div>${renderProgramCourseGroups(groups)}`;
  }
  return `<div class="course-reference-banner"><b>课程信息说明</b><span>小程序公开目录未提供该项目的逐门课程清单，以下为已核验项目字段，完整培养方案以学校官网为准。</span></div>${programCourseFactsMarkup(program)}`;
};
const programSectionHead = (icon, title, kicker = "") => `
  <div class="program-section-head">
    <span class="program-section-icon"><i data-lucide="${icon}" aria-hidden="true"></i></span>
    <div><small>${escapeHtml(kicker)}</small><h3>${escapeHtml(title)}</h3></div>
  </div>`;
const admissionPosition = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, Math.min(100, (number - 70) / 25 * 100)) : 0;
};
const admissionShare = (value) => {
  const number = Number(value) || 0;
  return number > 0 && number < 1 ? "<1%" : `${Math.round(number)}%`;
};
const wechatProgramPublicStats = (program) => {
  const schoolId = program.catalogSchoolId;
  const programId = program.catalogProgramId;
  const admissions = schoolId ? WECHAT_RAW.admissions?.[schoolId] : null;
  const classSize = schoolId ? WECHAT_RAW.classSize?.[schoolId] : null;
  return {
    admission: admissions?.stats?.[programId] || null,
    admissionLabel: admissions?.label || "",
    admissionNote: admissions?.note || "",
    classSize: classSize?.stats?.[programId] || null,
    classLabel: classSize?.label || ""
  };
};
const renderAdmissionFallback = (program, loading = false) => {
  const stats = wechatProgramPublicStats(program);
  const admission = stats.admission;
  const classSize = stats.classSize;
  const applicationCount = Number(admission?.a) || 0;
  const offerCount = Number(admission?.o) || 0;
  const offerRate = applicationCount && offerCount ? Math.round((offerCount / applicationCount) * 100) : null;
  return `
  <div class="admission-threshold-grid">
    <div><span>985 院校</span><b>${escapeHtml(program.gpaA || "待核验")}</b></div>
    <div><span>211 院校</span><b>${escapeHtml(program.gpaB || "待核验")}</b></div>
    <div><span>双非院校</span><b>${escapeHtml(program.gpaC || "待核验")}</b></div>
    <div><span>海外本科</span><b>个案评估</b></div>
  </div>
  ${(admission && (applicationCount || offerCount)) || Number(classSize?.n) ? `<div class="admission-public-grid">
    ${admission && (applicationCount || offerCount) ? `<div class="admission-public-stat"><span>公开申请 / 录取</span><b>${applicationCount || "—"} / ${offerCount || "—"}</b><small>${escapeHtml(stats.admissionLabel || "小程序公开数据")}</small>${offerRate != null ? `<em>${offerRate}%</em>` : ""}</div>` : ""}
    ${Number(classSize?.n) ? `<div class="admission-public-stat"><span>公开班级规模</span><b>${Number(classSize.n)} 人</b><small>${escapeHtml(stats.classLabel || "小程序公开数据")}</small></div>` : ""}
  </div>` : ""}
  <p class="admission-profile-empty-note">${loading ? "正在匹配往届分层样本；当前先展示已收录的竞争性参考线与公开统计。" : "该项目暂无分层录取样本，以上为竞争性参考线与公开统计，不代表录取概率。"}</p>`;
};
const renderAdmissionPortrait = (profile, program) => {
  if (!profile || !profile.n) return renderAdmissionFallback(program);
  const tiers = [
    { key: "985", label: "985 院校", fallback: program.gpaA },
    { key: "211", label: "211 院校", fallback: program.gpaB },
    { key: "双非", label: "双非院校", fallback: program.gpaC }
  ];
  const ownCase = WECHAT_CASES.find((item) => item.programId === program.id && (item.outcome === "offer" || item.outcome === "conditional_offer"));
  const rows = tiers.map(({ key, label, fallback }, index) => {
    const tier = profile.t?.[key] || {};
    const count = Number(tier.n) || 0;
    const share = Number(profile.r?.[index]) || 0;
    const minimum = tier.l || fallback || "待核验";
    const range = Array.isArray(tier.q) && tier.q.length === 3 ? tier.q.map(Number) : null;
    const median = range ? range[1] : Number(tier.m);
    const bandLeft = range ? admissionPosition(range[0]) : 0;
    const bandRight = range ? admissionPosition(range[2]) : 0;
    const bandWidth = Math.max(6, bandRight - bandLeft);
    const distribution = range
      ? `<div class="admission-range-track" aria-hidden="true">
          <span class="admission-range-band" style="left:${bandLeft}%;width:${Math.min(bandWidth, 100 - bandLeft)}%"></span>
          <i class="admission-range-median" style="left:${admissionPosition(median)}%"></i>
        </div>
        <div class="admission-range-meta">
          <span>主力 <b>${range[0].toFixed(1)} – ${range[2].toFixed(1)}</b></span>
          <span>中位数 <b>${median.toFixed(1)}</b></span>
          ${tier.mx != null ? `<span>最高 <b>${Math.round(Number(tier.mx))}</b></span>` : ""}
        </div>`
      : `<p class="admission-tier-plain">${Number.isFinite(median) && median > 0 ? `中位数 <b>${median.toFixed(1)}</b> 分` : "案例较少，暂不展示分布"}</p>`;
    return `<article class="admission-tier-card ${count ? "" : "is-empty"}">
      <div class="admission-tier-head">
        <span>${escapeHtml(label)}</span>
        <div class="admission-tier-sample"><b>${count ? `${count} 例` : "暂无案例"}</b>${count ? `<em>${admissionShare(share)}</em><i><span style="width:${Math.max(2, Math.min(100, share))}%"></span></i>` : ""}</div>
      </div>
      <div class="admission-tier-body">
        <div class="admission-tier-score"><strong>${escapeHtml(minimum)}</strong><span>建议最低线</span></div>
        <div class="admission-tier-distribution">${distribution}</div>
      </div>
    </article>`;
  }).join("");
  const overseasCount = Number(profile.h) || 0;
  const overseasShare = Number(profile.r?.[3]) || 0;
  return `<div class="admission-portrait">
    <div class="admission-portrait-meta"><span>基于 ${Number(profile.n).toLocaleString("zh-CN")} 例往届录取样本</span><em>统计不按入学季拆分</em></div>
    ${rows}
    <article class="admission-tier-card admission-tier-overseas">
      <div class="admission-tier-head"><span>海外本科</span><div class="admission-tier-sample"><b>${overseasCount ? `${overseasCount} 例` : "暂无案例"}</b>${overseasCount ? `<em>${admissionShare(overseasShare)}</em><i><span style="width:${Math.max(2, Math.min(100, overseasShare))}%"></span></i>` : ""}</div></div>
      <p>跨校、跨学制不具统一分数参考性，按本科院校背景与学位等级个案评估。</p>
    </article>
    ${ownCase ? `<div class="admission-case-sample"><span>真实录取案例</span><b>${escapeHtml(ownCase.undergradSchoolTag || "背景未披露")}</b><em>录取</em></div>` : profile.o ? `<div class="admission-case-sample"><span>真实录取案例</span><b>含 ${Number(profile.o)} 例平台学员案例</b><em>已收录</em></div>` : ""}
  </div>`;
};
const catalogProgramDetailMarkup = (program, university, options = {}) => {
  const verifiedId = options.verifiedId || "";
  const cost = programCostEstimate(program);
  const daysLeft = deadlineDaysLeft(program.deadline);
  const ieltsText = /^IELTS/i.test(program.ieltsDetail || "") ? program.ieltsDetail : `IELTS ${program.ieltsDetail || program.ielts || "待核验"}`;
  const scoreNote = SCHOOL_SCORE_NOTES[program.catalogSchoolId];
  const rollingTip = SCHOOL_ROLLING_TIPS[program.catalogSchoolId];
  const depositPolicy = SCHOOL_DEPOSIT_POLICIES[program.catalogSchoolId];
  const depositRange = SCHOOL_DEPOSIT_RANGES[program.catalogSchoolId];
  const crest = UNIVERSITY_CRESTS[university?.nameZh];
  const feeSource = cost?.applicationFeeSource.replace(/\s/g, "") !== cost?.applicationFeeLabel.replace(/\s/g, "")
    ? cost.applicationFeeSource
    : "";
  const intakeText = (program.intakes || []).map((item) => item === "fall" ? "秋季入学" : item === "spring" ? "春季入学" : item).join(" / ");
  const materialItems = [
    ["背景要求", program.backgroundRequirement],
    ["推荐信", program.recommendationLetters],
    ["授课语言", program.mediumOfInstruction],
    ["学制延长", program.extensionConditions]
  ].filter(([, value]) => value);
  return `
    <div class="program-profile-head">
      <span class="program-profile-mark">${crest ? `<img src="${crest}" alt="${escapeHtml(university?.nameZh || "")}">` : `<b>${escapeHtml((university?.nameZh || "项").slice(0, 1))}</b>`}</span>
      <div class="program-profile-title">
        <span>${escapeHtml(university?.nameZh || "学校待补充")} · ${escapeHtml(program.facultyName || "院系待核验")}</span>
        <h2>${escapeHtml(program.titleZh || program.titleEn)}</h2>
        <p>${escapeHtml(program.titleEn)}</p>
      </div>
      <em>项目</em>
    </div>
    <div class="program-chip-row">
      <span><i data-lucide="map-pin" aria-hidden="true"></i>${escapeHtml(program.country)}</span>
      <span><i data-lucide="clock-3" aria-hidden="true"></i>${escapeHtml(program.duration || "学制待核验")}</span>
      ${intakeText ? `<span><i data-lucide="calendar-days" aria-hidden="true"></i>${escapeHtml(intakeText)}</span>` : ""}
      <span class="${/暂停|停办|停招|待批准/.test(program.status || "") ? "status-caution" : "status-ok"}">${escapeHtml(program.status || "状态待核验")}</span>
    </div>
    <div class="program-keyfacts">
      <div><span>学院</span><b>${escapeHtml(program.facultyName || "待核验")}</b></div>
      <div><span>语言要求</span><b>${escapeHtml(ieltsText)}</b></div>
      <div><span>最近截止</span><b>${escapeHtml(program.deadline || "待核验")}</b></div>
      <div><span>申请状态</span><b>${escapeHtml(program.status || "状态待核验")}</b></div>
    </div>

    <section class="program-section program-objective">
      ${programSectionHead("target", "培养目标", "PROGRAM OBJECTIVE")}
      <p>${escapeHtml(program.overview || "该项目培养目标暂未收录，可打开学校官网查看院系说明。")}</p>
    </section>

    <section class="program-section">
      ${programSectionHead("users-round", "往届录取画像", "ADMISSION COHORT")}
      <div class="admission-profile-container" data-program-admission-profile aria-live="polite">
        ${renderAdmissionFallback(program, true)}
      </div>
      ${program.gpaNote || scoreNote ? `<details class="program-disclosure"><summary>查看均分口径与校级门槛</summary>${program.gpaNote ? `<p>${escapeHtml(program.gpaNote)}</p>` : ""}${scoreNote ? `<p><b>${escapeHtml(scoreNote.title)}</b>${escapeHtml(scoreNote.text)}</p>` : ""}</details>` : ""}
    </section>

    ${nativeAbroadAdvancedMarkup(program)}

    <section class="program-section">
      ${programSectionHead("calendar-clock", "申请节奏与放榜雷达", "APPLICATION TIMELINE")}
      <div class="application-timeline">
        <div class="timeline-status"><span class="timeline-dot"></span><span>申请期</span><b>${daysLeft != null ? `距截止还剩 ${daysLeft} 天` : "以官网公布为准"}</b></div>
        <p>${escapeHtml(program.deadline || "暂未公布申请时间")}</p>
      </div>
      ${rollingTip ? `<div class="detail-warning"><b>${escapeHtml(rollingTip.title)}</b><p>${escapeHtml(rollingTip.text)}</p></div>` : ""}
    </section>

    <section class="program-section">
      ${programSectionHead("book-open", "课程结构与培养方案", "CURRICULUM")}
      <div class="course-container" data-program-course-section>
        ${programCourseLoadingMarkup(program)}
      </div>
    </section>

    <section class="program-section">
      ${programSectionHead("wallet-cards", "就读成本预估", "COST ESTIMATE")}
      ${cost ? `<div class="cost-estimate-card">
        <div class="cost-estimate-head"><span>预计总成本</span><strong>≈ ${cost.totalMin} - ${cost.totalMax} 万 RMB</strong><small>按 ${cost.livingMonths} 个月生活费、学费与申请费估算</small></div>
        <div class="cost-detail-list">
          <div class="cost-detail-row"><span>学费</span><div><b>HK$ ${cost.tuition.toLocaleString("zh-CN")}</b><small>≈ ${(cost.tuition * .86 / 10000).toFixed(1)} 万 RMB</small></div></div>
          <div class="cost-detail-row"><span>生活费</span><div><b>HK$ 8,000 – 12,000 / 月</b><small>含住宿，共 ${cost.livingMonths} 个月</small></div></div>
          ${cost.applicationFeeLabel ? `<div class="cost-detail-row"><span>申请费</span><div><b>${escapeHtml(cost.applicationFeeLabel)}</b>${cost.applicationFeeRmb != null && cost.applicationFee ? `<small>≈ ${cost.applicationFeeRmb.toLocaleString("zh-CN", { maximumFractionDigits: 0 })} 元 RMB</small>` : ""}</div></div>` : ""}
        </div>
      </div>` : `<p class="program-muted">${escapeHtml(program.tuition || "学费待核验")}${program.applicationFee ? ` · 申请费 ${escapeHtml(program.applicationFee)}` : ""}</p>`}
      <div class="deposit-panel">
        <span>留位费</span>
        <b>${escapeHtml(program.deposit || "官网未公布")}</b>
        ${program.depositTerm ? `<small>${escapeHtml(program.depositTerm)}</small>` : ""}
      </div>
      ${depositPolicy || depositRange || program.tuitionNote || feeSource ? `<details class="program-disclosure"><summary>查看费用口径</summary>${feeSource ? `<p><b>申请费：</b>${escapeHtml(feeSource)}</p>` : ""}${depositPolicy ? `<p><b>转移政策：</b>${escapeHtml(depositPolicy)}</p>` : ""}${depositRange ? `<p><b>同校参考：</b>${escapeHtml(depositRange.range)}${depositRange.note ? `（${escapeHtml(depositRange.note)}）` : ""}</p>` : ""}${program.tuitionNote ? `<p>${escapeHtml(program.tuitionNote)}</p>` : ""}</details>` : ""}
    </section>

    <section class="program-section">
      ${programSectionHead("file-text", "申请要求与材料", "REQUIREMENTS")}
      ${materialItems.length ? `<div class="requirement-list">${materialItems.map(([label, value], index) => `<details class="requirement-item" ${index === 0 ? "open" : ""}><summary><span>${escapeHtml(label)}</span><i data-lucide="chevron-down" aria-hidden="true"></i></summary><p>${escapeHtml(value)}</p></details>`).join("")}</div>` : `<p class="program-muted">暂无额外材料要求。</p>`}
    </section>

    ${program.cscseMajor ? `<div class="program-info-strip single"><div><span><i data-lucide="shield-check" aria-hidden="true"></i>留服认证参考</span><b>${escapeHtml(program.cscseMajor)}</b></div></div>` : ""}
    <div class="drawer-actions">
      ${program.officialUrl ? `<a class="button primary drawer-primary" href="${escapeHtml(program.officialUrl)}" target="_blank" rel="noopener">打开学校官网</a>` : ""}
      ${verifiedId ? `<button class="button" type="button" data-program-compare="${escapeHtml(verifiedId)}" aria-pressed="${catalogState.abroad.compare.has(verifiedId)}">${catalogState.abroad.compare.has(verifiedId) ? "移出对比" : "加入对比"}</button>
      <button class="button" type="button" data-program-save="${escapeHtml(verifiedId)}" aria-pressed="${catalogState.abroad.saved.has(verifiedId)}">${catalogState.abroad.saved.has(verifiedId) ? "移出清单" : "加入清单"}</button>` : ""}
      <button class="button" type="button" data-close-drawer>关闭</button>
    </div>`;
};
const WECHAT_SCHOOL_BY_ID = new Map((WECHAT_RAW.schools || []).map((school) => [school.id, school]));
const WECHAT_FACULTY_BY_ID = new Map((WECHAT_RAW.schools || []).flatMap((school) => (school.faculties || []).map((faculty) => [`${school.id}:${faculty.id}`, faculty.name])));
const cscseCode = (value) => String(value || "").match(/\[(\d+)\]/)?.[1] || "";
const disciplineFromCscse = (code) => {
  if (/^(02)/.test(code)) return "econ_fin";
  if (/^(03)/.test(code)) return "law_policy";
  if (/^(04|05|06|01)/.test(code)) return code === "0503" ? "media_art_design" : "edu_hum_soc";
  if (/^(09|10)/.test(code)) return "med_ph_pharm";
  if (/^13/.test(code)) return "media_art_design";
  if (/^(1204|1252)/.test(code)) return "law_policy";
  if (/^(1253)/.test(code)) return "econ_fin";
  if (/^(1201)/.test(code)) return "data_ba";
  if (/^(12)/.test(code)) return "mgmt_mkt";
  if (/^(0710|0701)/.test(code)) return "data_ba";
  if (/^(0702|0703|0706|0707|0709|0714|0817|0821|0805|0830|0831|0856)/.test(code)) return "mat_chem_bio";
  if (/^(0705|0803|0813|0814|0816|0823|0825|0833|0837|0858)/.test(code)) return "civil_arch_env";
  if (/^(0802|0811|0855)/.test(code)) return "mech_robo";
  if (/^(0808|0809|0810|0854)/.test(code)) return "ee_info";
  if (/^(0812|0839)/.test(code)) return "cs_ai";
  if (/^(0832|0862)/.test(code)) return "med_ph_pharm";
  return code.startsWith("14") ? "media_art_design" : "";
};
const WECHAT_DISCIPLINE_RULES = [
  ["med_ph_pharm", /医学|临床|护理|牙医|药学|药理|公共卫生|生物医学|康复|物理治疗|职业治疗|言语治疗|医学影像|检验|nursing|medical|medicine|dentist|dental|pharmac|public health|biomedical|physiotherapy|occupational therapy|speech therapy|radiography/],
  ["law_policy", /法学|法律|公共政策|公共管理|国际关系|外交|政治|社会政策|知识产权|仲裁|law|legal|public policy|public administration|international relations|diplomacy|politics|arbitration|intellectual property/],
  ["econ_fin", /金融|会计|经济|财政|精算|投资|财富管理|税务|审计|finance|financial|account|econom|actuar|invest|wealth|tax|audit/],
  ["data_ba", /数据|商业分析|统计|运筹|分析学|data|analytic|statistic|operation research|business intelligence/],
  ["cs_ai", /计算机|人工智能|软件|网络安全|信息技术|computer|artificial intelligence|software|cyber|information technology|machine learning/],
  ["ee_info", /电子|电气|通信|信息工程|光电|微电子|electronic|electrical|telecommunication|communication engineering|photon|microelectronic/],
  ["mech_robo", /机械|机器人|制造|工业工程|航空|汽车|mechanical|robotic|manufactur|industrial engineering|aeronaut|automotive/],
  ["civil_arch_env", /土木|建筑|景观|城市规划|城市设计|建造|环境|能源|交通|测量|civil|architect|landscape|urban|construction|environment|energy|transport|survey/],
  ["mat_chem_bio", /材料|化学|化工|生物|食品|生命科学|material|chem|biolog|biotech|food/],
  ["media_art_design", /传播|传媒|媒体|新闻|广告|艺术|设计|视觉|音乐|电影|创意|communication|media|journalism|advertis|art|design|visual|music|film|creative/],
  ["mgmt_mkt", /管理|市场|营销|商业|工商管理|人力资源|旅游|酒店|供应链|物流|创业|management|marketing|business|mba|human resource|tourism|hospitality|supply chain|logistics|entrepreneur/],
  ["edu_hum_soc", /教育|语言|翻译|文学|文化|历史|哲学|心理|社会|佛学|国学|中文|英文|teaching|education|language|translation|literature|cultural|history|philosoph|psycholog|sociolog|buddh|chinese|english/]
];
const inferWechatDiscipline = (titleZh, titleEn, code) => {
  const text = `${titleZh} ${titleEn}`.toLowerCase();
  return WECHAT_DISCIPLINE_RULES.find(([, pattern]) => pattern.test(text))?.[0] || disciplineFromCscse(code) || "edu_hum_soc";
};
const catalogPrice = (value) => String(value || "").replace(/\[[^\]]+\]/g, "").trim();
const WECHAT_PROGRAMS = (WECHAT_RAW.rows || []).map((row) => {
  const schoolId = WECHAT_RAW.schoolIds[row[1]];
  const school = WECHAT_SCHOOL_BY_ID.get(schoolId);
  if (!school) return null;
  const titleZh = String(row[3] || "").trim();
  const titleEn = String(row[4] || "").trim();
  const code = cscseCode(row[14]);
  const detail = WECHAT_PROGRAM_DETAILS[`${schoolId}:${row[0]}`] || {};
  return {
    id: `cat_wx_${schoolId}_${row[0]}`,
    universityId: school.universityId,
    catalogSchoolId: schoolId,
    catalogProgramId: row[0],
    schoolZh: school.nameZh,
    schoolEn: school.nameEn,
    region: school.region,
    regionLabel: school.regionLabel,
    country: school.country,
    countryCode: school.countryCode,
    titleZh,
    titleEn,
    officialUrl: school.officialUrl,
    degreeType: /doctor|博士/i.test(`${titleZh} ${titleEn}`) ? "phd" : "msc_taught",
    discipline: inferWechatDiscipline(titleZh, titleEn, code),
    facultyId: WECHAT_RAW.facultyIds[row[2]] || "",
    facultyName: WECHAT_FACULTY_BY_ID.get(`${schoolId}:${WECHAT_RAW.facultyIds[row[2]]}`) || "",
    sourceType: "wechat_public_catalog",
    tuition: catalogPrice(row[5]),
    duration: String(row[6] || ""),
    gpaA: String(row[7] || ""),
    gpaB: String(row[8] || ""),
    gpaC: String(row[9] || ""),
    ielts: String(row[10] || ""),
    ieltsDetail: detail.ielts || "",
    overview: detail.overview || "",
    extendable: Boolean(detail.extendable),
    extensionConditions: detail.extensionConditions || "",
    deposit: detail.deposit || "",
    depositTerm: detail.depositTerm || "",
    recommendationLetters: detail.recLetter || "",
    tuitionNote: detail.tuitionNote || "",
    intakes: detail.intakes || [],
    directions: detail.dirs || [],
    mediumOfInstruction: detail.moiCn || detail.moi || "",
    isSuspended: Boolean(detail.isSuspended),
    renamedToId: detail.renamedToId || null,
    dataVerifiedAt: detail.dataVerifiedAt || "",
    offerTimeline: detail.offerTimeline || "",
    oldOfficialLink: detail.oldOfficialLink || "",
    status: String(row[11] || ""),
    intake: String(row[12] || ""),
    cscseMajor: String(row[14] || ""),
    isVerified27Fall: Boolean(row[15]),
    applicationFee: String(row[16] || ""),
    backgroundRequirement: WECHAT_RAW.dictBgReq?.[row[17]] || "",
    gpaNote: WECHAT_RAW.dictGpaNote?.[row[18]] || "",
    deadline: WECHAT_RAW.dictDeadlines?.[row[19]] || "",
    verifiedAt: WECHAT_RAW.sourceBuiltAt?.slice(0, 10) || "2026-11-12"
  };
}).filter(Boolean);
const WECHAT_PROGRAM_BY_ID = new Map(WECHAT_PROGRAMS.map((program) => [program.id, program]));
const wechatTier = (background = "") => /985/.test(background) ? "985" : /211/.test(background) ? "211" : /双非/.test(background) ? "non_double_first_class" : /海本|海外/.test(background) ? "overseas" : /中外|合办/.test(background) ? "sino_foreign" : "unknown";
const WECHAT_CASES = (WECHAT_RAW.cases || []).map((item) => {
  const school = WECHAT_SCHOOL_BY_ID.get(item.schoolKey);
  const programId = `cat_wx_${item.schoolKey}_${item.programId}`;
  const program = WECHAT_PROGRAM_BY_ID.get(programId);
  const background = String(item.background || "");
  const gpaMatch = background.match(/GPA\s*([0-9.]+)/i);
  const gpaValue = gpaMatch ? Number(gpaMatch[1]) : null;
  return {
    id: `cat_wx_case_${item.id}`,
    programId,
    catalogCaseId: item.id,
    outcome: item.status === "录取" ? "offer" : item.status === "有条件录取" ? "conditional_offer" : /候补|等待/.test(item.status) ? "waitlist" : "reject",
    intakeTerm: item.date ? `${String(item.date).slice(0, 4)}Fall` : "",
    undergradTier: wechatTier(background),
    undergradSchoolTag: background || "背景未披露",
    undergradMajor: "",
    majorFamily: program?.discipline || "",
    gpaPercent: gpaValue != null && gpaValue > 20 ? gpaValue : null,
    gpaRawText: gpaMatch?.[0] || "",
    rankBucket: "",
    langText: background.split("·").map((part) => part.trim()).find((part) => /雅思|托福|PTE|无语言|六级/.test(part)) || "",
    greGmatText: null,
    highlights: [],
    submittedMonth: "",
    decisionMonth: item.date || "",
    keyTakeaway: "",
    sourceChannel: "wechat_public_cases",
    sourceLabel: "微信小程序 · 留学情报箱",
    sourceUrl: "",
    verifiedAt: "2026-11-12",
    rawProgramTitle: item.programEn || item.program || "",
    schoolZh: item.school || school?.nameZh || "",
    schoolEn: item.schoolEn || school?.nameEn || "",
    titleZh: item.program || program?.titleZh || "",
    titleEn: item.programEn || program?.titleEn || "",
    region: item.region || school?.regionLabel || "",
    regionKey: school?.region || "",
    timeline: item.timeline || [],
    detail: item.detail || "",
    deposit: item.deposit || ""
  };
});
const WECHAT_CATALOGUE = {
  ...WECHAT_RAW,
  programs: WECHAT_PROGRAMS,
  cases: WECHAT_CASES
};

const CATALOG = window.CC_CATALOG || { skills: [], jobs: [], campusCalendar: [], universities: [], programs: [], cases: [] };
const CATALOGUE_PROGRAMS = WECHAT_CATALOGUE.programs || [];
CATALOG.universities = (CATALOG.universities || []).filter((university) => university.id !== "univ_umac");
for (const school of WECHAT_CATALOGUE.schools || []) {
  if (CATALOG.universities.some((university) => university.id === school.universityId)) continue;
  CATALOG.universities.push({
    id: school.universityId,
    nameZh: school.nameZh,
    nameEn: school.nameEn,
    countryCode: school.countryCode,
    region: school.region
  });
}
const allowedUniversityIds = new Set(CATALOG.universities.map((university) => university.id));
CATALOG.programs = (CATALOG.programs || []).filter((program) => allowedUniversityIds.has(program.universityId));
const allowedProgramIds = new Set(CATALOG.programs.map((program) => program.id));
CATALOG.cases = [
  ...(CATALOG.cases || []).filter((item) => allowedProgramIds.has(item.programId)),
  ...WECHAT_CATALOGUE.cases
];
const CATALOG_PAGE_SIZE = 12;
const catalogState = {
  jobs: {
    page: 1, view: "list", q: "", category: "all", type: "all", city: "all", company: "all",
    degree: "all", industry: "all", source: "all", salary: "all", graduation: "all",
    status: "all", companyType: "all", direction: "all", sort: "latest", advancedOpen: false,
    filtersOpen: false, saved: new Set(), compare: new Set()
  },
  abroad: {
    page: 1, cataloguePage: 1, tab: "programs", q: "", region: [], university: [], discipline: "all", budget: "all",
    language: "all", prerequisite: "all", ielts: "all", deadline: "all",
    casePage: 1, caseOutcome: "all", caseRegion: "all", caseTier: "all", caseMajor: "all", caseGpaMin: "",
    filtersOpen: false, compare: new Set(), saved: new Set(), selected: ""
  }
};
const competitionState = { q: "", category: "all", major: "all", path: "all" };
const SKILL_NAME_BY_ID = new Map((CATALOG.skills || []).map((skill) => [skill.id, skill.name]));
const UNIVERSITY_BY_ID = new Map((CATALOG.universities || []).map((university) => [university.id, university]));
const PROGRAM_BY_ID = new Map((CATALOG.programs || []).map((program) => [program.id, program]));
const ALL_PROGRAM_BY_ID = new Map([...CATALOG.programs, ...CATALOGUE_PROGRAMS].map((program) => [program.id, program]));
const CASE_BY_ID = new Map((CATALOG.cases || []).map((item) => [item.id, item]));
let currentProfileFormValues = null;
const readStoredJson = (key) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};
const writeStoredJson = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
};
const readVisualHistory = () => {
  const history = readStoredJson(VISUAL_HISTORY_KEY);
  return Array.isArray(history) ? history : [];
};
const pushVisualHistory = (label = "确认归档") => {
  const history = readVisualHistory();
  history.unshift({
    at: new Date().toISOString(),
    label,
    state: collectVisualState()
  });
  writeStoredJson(VISUAL_HISTORY_KEY, history.slice(0, 10));
};
const readProfileFormSnapshot = () => {
  const form = document.querySelector("[data-profile-form]");
  if (!form) return currentProfileFormValues ? { ...currentProfileFormValues } : null;
  return Object.fromEntries([...form.querySelectorAll("input, select")].map((control) => [control.name, control.value.trim()]));
};
const degreeLabelFromLegacy = (value) => ({ bachelor: "本科", master: "硕士", phd: "博士", associate: "大专" }[value] || "");
const legacyDegreeId = (value) => ({ 本科: "bachelor", 硕士: "master", 博士: "phd", 大专: "associate" }[value] || "");
const visualSkillRecord = (item = {}) => {
  const byId = PROFILE_SKILL_BY_ID.get(item.id);
  if (byId) return byId;
  const name = item.name || SKILL_NAME_BY_ID.get(item.id) || item.id || "";
  if (!name) return null;
  const catalogSkill = (CATALOG.skills || []).find((skill) => skill.id === item.id || profileCourseKey(skill.name) === profileCourseKey(name));
  return {
    id: item.id || catalogSkill?.id || `custom:${profileCourseKey(name)}`,
    name: catalogSkill?.name || name,
    category: item.category || catalogSkill?.category || "其他",
    teaches: item.teaches || []
  };
};
const visualCourseRecord = (item = {}) => {
  const name = String(item.name || item.n || "").trim();
  if (!name) return null;
  const byId = item.id ? PROFILE_COURSE_BY_ID.get(item.id) : null;
  const byName = [...PROFILE_COURSE_BY_ID.values()].find((course) => profileCourseKey(course.name) === profileCourseKey(name));
  const base = byId || byName || {
    id: item.id || `restored:${profileCourseKey(name)}`,
    name,
    credits: item.credits ?? item.cr ?? null,
    teaches: item.teaches || [],
    family: item.family || ""
  };
  return { ...base, ...item, name: base.name || name, status: item.status || "已通过", source: item.source || "档案恢复" };
};
const collectVisualState = () => {
  if (document.querySelector("[data-profile-form]")) currentProfileFormValues = readProfileFormSnapshot();
  const draftCourses = [...selectedProfileCourses.values()].map((course) => `${course.name}（${course.status === "已修" ? "已通过" : course.status || "已通过"}）`);
  const draftSkills = [...selectedProfileSkills.values()].map((skill) => skill.name);
  return {
    version: 1,
    savedAt: new Date().toISOString(),
    formValues: currentProfileFormValues ? { ...currentProfileFormValues } : null,
    basics: profileBasics ? { ...profileBasics } : null,
    draft: profileDraft ? { ...profileDraft, courses: draftCourses, skills: draftSkills } : null,
    profileIsReset,
    profileDirty,
    profileConfirmed,
    evidenceSaved,
    evidence: evidenceItems.map((item) => ({ ...item })),
    courses: [...selectedProfileCourses.values()].map((course) => ({ ...course })),
    skills: [...selectedProfileSkills.values()].map((skill) => ({ ...skill })),
    selectedPaths: [...selectedPaths],
    primaryPath,
    examTargets: [...examTargets],
    roadmapDone: [...roadmapDone],
    targetJobId: selectedTargetJobId,
    jobsSaved: [...catalogState.jobs.saved],
    jobsCompare: [...catalogState.jobs.compare],
    abroadSaved: [...catalogState.abroad.saved],
    abroadCompare: [...catalogState.abroad.compare],
    resumeProfileHints: resumeProfileHints ? { ...resumeProfileHints } : null,
    resumeFormPending
  };
};
const applyVisualSnapshot = (snapshot = {}) => {
  if (!snapshot || typeof snapshot !== "object") return false;
  profileBasics = snapshot.basics && typeof snapshot.basics === "object" ? { ...snapshot.basics } : null;
  profileDraft = snapshot.draft && typeof snapshot.draft === "object" ? { ...snapshot.draft } : null;
  profileIsReset = snapshot.profileIsReset !== false;
  profileDirty = Boolean(snapshot.profileDirty);
  profileConfirmed = Boolean(snapshot.profileConfirmed);
  evidenceSaved = Boolean(snapshot.evidenceSaved);
  currentProfileFormValues = snapshot.formValues && typeof snapshot.formValues === "object" ? { ...snapshot.formValues } : null;
  if (currentProfileFormValues && !profileBasics) {
    resumeProfileHints = { ...currentProfileFormValues, __savedDraft: true };
    resumeFormPending = true;
  } else if (snapshot.resumeProfileHints) {
    resumeProfileHints = { ...snapshot.resumeProfileHints };
    resumeFormPending = Boolean(snapshot.resumeFormPending);
  } else {
    resumeProfileHints = null;
    resumeFormPending = false;
  }
  selectedProfileCourses.clear();
  (snapshot.courses || []).forEach((entry) => {
    const course = visualCourseRecord(entry);
    if (course) selectedProfileCourses.set(course.id || `restored:${profileCourseKey(course.name)}`, course);
  });
  selectedProfileSkills.clear();
  (snapshot.skills || []).forEach((entry) => {
    const skill = visualSkillRecord(entry);
    if (skill) selectedProfileSkills.set(skill.id, skill);
  });
  evidenceItems.length = 0;
  (snapshot.evidence || []).forEach((item) => {
    if (item?.title) evidenceItems.push({ ...item });
  });
  selectedPaths.clear();
  (snapshot.selectedPaths || []).filter((key) => Object.hasOwn(PATH_DIAGNOSIS, key)).forEach((key) => selectedPaths.add(key));
  primaryPath = selectedPaths.has(snapshot.primaryPath) ? snapshot.primaryPath : ([...selectedPaths][0] || "abroad");
  (snapshot.examTargets || []).slice(0, 3).forEach((value, index) => { examTargets[index] = String(value || ""); });
  roadmapDone.clear();
  (snapshot.roadmapDone || []).forEach((id) => roadmapDone.add(id));
  selectedTargetJobId = snapshot.targetJobId && CATALOG.jobs.some((job) => job.id === snapshot.targetJobId) ? snapshot.targetJobId : "";
  catalogState.jobs.saved = new Set((snapshot.jobsSaved || []).filter((id) => CATALOG.jobs.some((job) => job.id === id)));
  catalogState.jobs.compare = new Set((snapshot.jobsCompare || []).filter((id) => CATALOG.jobs.some((job) => job.id === id)));
  const abroadIds = new Set([...PROGRAM_BY_ID.keys(), ...CATALOGUE_PROGRAMS.map((program) => program.id)]);
  catalogState.abroad.saved = new Set((snapshot.abroadSaved || []).filter((id) => abroadIds.has(id)));
  catalogState.abroad.compare = new Set((snapshot.abroadCompare || []).filter((id) => abroadIds.has(id)));
  return true;
};
const visualSnapshotFromLegacy = (legacy = {}) => {
  const p = legacy.profile || {};
  const formValues = {
    school: p.school || "",
    major: p.major || "",
    grade: p.grade || "",
    birthday: "",
    graduation: p.graduationDate || "",
    degree: degreeLabelFromLegacy(p.degree),
    hours: Number.isFinite(Number(p.weeklyHours)) ? `${Number(p.weeklyHours)} 小时` : ""
  };
  const basics = p.saved ? { ...formValues } : null;
  const draft = p.saved ? {
    ...formValues,
    courses: (p.courses || []).map((course) => `${course.name}（${course.status || "已通过"}）`),
    skills: (p.selfSkills || []).map((id) => SKILL_NAME_BY_ID.get(id) || id)
  } : null;
  const evidence = [];
  const seen = new Set();
  [...(p.achievements || []), ...(p.evidences || [])].forEach((item, index) => {
    const title = String(item.title || item.project?.name || "").trim();
    if (!title) return;
    const key = item.id || `${item.type || "其他"}:${profileCourseKey(title)}`;
    if (seen.has(key)) return;
    seen.add(key);
    const verified = Boolean(item.verified) || ["user_confirmed", "system_verified", "reviewer_verified"].includes(item.verificationStatus);
    const materials = Array.isArray(item.materials) ? item.materials : [];
    const action = String(item.desc || item.description || item.action || item.originalText || "").trim();
    evidence.push({
      id: item.id || `legacy-${index}`,
      type: String(item.type || "其他").replace("课设", "课程作业"),
      title,
      role: String(item.role || "").trim(),
      action,
      materialsText: materials.length ? materials.join("\n") : String(item.artifactUrl || ""),
      rawText: String(item.originalText || `${title}\n${action}`).slice(0, 3000),
      artifactUrl: item.artifactUrl || "",
      verified,
      source: "历史档案迁移",
      suggestedSkills: Array.isArray(item.suggestedSkills) ? item.suggestedSkills : [],
      updatedAt: item.updatedAt || new Date().toISOString()
    });
  });
  const pathMap = { baoyan: "baoyan", kaoyan: "exam", liuxue: "abroad", jiuye: "job" };
  const selectedPathsFromLegacy = (legacy.paths || []).map((key) => pathMap[key]).filter(Boolean);
  const primaryPathFromLegacy = pathMap[legacy.primaryPath] || selectedPathsFromLegacy[0] || "abroad";
  return {
    version: 1,
    savedAt: new Date().toISOString(),
    formValues,
    basics,
    draft,
    profileIsReset: !p.saved,
    profileDirty: false,
    profileConfirmed: Boolean(legacy.confirmed),
    evidenceSaved: evidence.some((item) => item.verified),
    evidence,
    courses: (p.courses || []).map((course) => ({ ...course, status: course.status || "已通过", source: "历史档案迁移" })),
    skills: (p.selfSkills || []).map((id) => ({ id, name: SKILL_NAME_BY_ID.get(id) || id })).filter((item) => item.id),
    selectedPaths: selectedPathsFromLegacy,
    primaryPath: primaryPathFromLegacy,
    examTargets: [],
    roadmapDone: (legacy.actionPlan || []).filter((item) => item.done && item.id).map((item) => item.id),
    targetJobId: Array.isArray(legacy.jobs?.targetReqIds) ? legacy.jobs.targetReqIds[0] || "" : "",
    jobsSaved: Array.isArray(legacy.jobs?.savedIds) ? legacy.jobs.savedIds : [],
    jobsCompare: Array.isArray(legacy.jobs?.compareIds) ? legacy.jobs.compareIds : [],
    abroadSaved: Array.isArray(legacy.abroadPrefs?.savedIds) ? legacy.abroadPrefs.savedIds : [],
    abroadCompare: Array.isArray(legacy.abroadCompare) ? legacy.abroadCompare : [],
    resumeProfileHints: null,
    resumeFormPending: false
  };
};
const hydrateVisualState = () => {
  const stored = readStoredJson(VISUAL_STATE_KEY);
  if (stored) return applyVisualSnapshot(stored);
  const legacy = readStoredJson(LEGACY_STATE_KEY);
  if (legacy) return applyVisualSnapshot(visualSnapshotFromLegacy(legacy));
  return false;
};
const saveVisualState = () => {
  if (typeof localStorage === "undefined") return false;
  if (nativeVault?.id && nativeVault?.cryptoKey) {
    persistNativeVault();
    return true;
  }
  return writeStoredJson(VISUAL_STATE_KEY, collectVisualState());
};
const encodeNativeBytes = (bytes) => {
  let text = "";
  for (let index = 0; index < bytes.length; index += 16384) text += String.fromCharCode(...bytes.subarray(index, index + 16384));
  return btoa(text);
};
const decodeNativeBytes = (value) => Uint8Array.from(atob(value), (char) => char.charCodeAt(0));
const persistNativeVault = () => {
  if (!nativeVault?.id || !nativeVault?.cryptoKey) return Promise.resolve();
  const text = JSON.stringify(collectVisualState());
  nativeVaultWrite = nativeVaultWrite.then(async () => {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, nativeVault.cryptoKey, new TextEncoder().encode(text));
    localStorage.setItem(`cc.profile.${nativeVault.id}`, JSON.stringify({
      generation: nativeVault.generation,
      iv: encodeNativeBytes(iv),
      data: encodeNativeBytes(new Uint8Array(encrypted))
    }));
  }).catch(() => {});
  return nativeVaultWrite;
};
const writeLegacyStateFromVisual = () => {
  const snapshot = collectVisualState();
  const existing = readStoredJson(LEGACY_STATE_KEY) || {};
  const existingProfile = existing.profile && typeof existing.profile === "object" ? existing.profile : {};
  const form = snapshot.formValues || snapshot.basics || {};
  const hours = Number(String(form.hours || existingProfile.weeklyHours || 8).match(/\d+(?:\.\d+)?/)?.[0] || 8);
  const profileCourses = snapshot.courses.map((course) => ({
    ...course,
    name: course.name,
    status: course.status || "已通过",
    cr: course.credits ?? course.cr ?? undefined
  }));
  const profileAchievements = snapshot.evidence.map((item) => ({
    id: item.id || `ev-${Date.now().toString(36)}`,
    title: item.title,
    type: item.type === "课程作业" ? "课程作业" : item.type || "其他",
    role: item.role || "",
    desc: item.action || item.rawText || "",
    description: item.action || item.rawText || "",
    materials: String(item.materialsText || "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean),
    artifactUrl: item.artifactUrl || "",
    verificationStatus: item.verified ? "user_confirmed" : "unverified",
    verified: Boolean(item.verified),
    originalText: item.rawText || "",
    suggestedSkills: item.suggestedSkills || []
  }));
  const pathMap = { abroad: "liuxue", job: "jiuye", exam: "kaoyan", baoyan: "baoyan" };
  const legacyPaths = snapshot.selectedPaths.map((key) => pathMap[key]).filter(Boolean);
  const next = {
    ...existing,
    profile: {
      ...existingProfile,
      school: form.school || "",
      major: form.major || "",
      majorConfirmed: Boolean(form.major),
      grade: form.grade || existingProfile.grade || "大三",
      graduationDate: form.graduation || "",
      degree: legacyDegreeId(form.degree) || existingProfile.degree || "",
      weeklyHours: Number.isFinite(hours) ? hours : 8,
      schedules: existingProfile.schedules || [],
      availableSlots: existingProfile.availableSlots || ["工作日晚上", "周六白天"],
      deferredFields: existingProfile.deferredFields || [],
      courses: profileCourses,
      achievements: profileAchievements,
      selfSkills: snapshot.skills.map((skill) => skill.id).filter(Boolean),
      saved: Boolean(form.school && form.major) || snapshot.profileConfirmed || (!snapshot.profileIsReset && Boolean(snapshot.draft || snapshot.basics))
    },
    paths: legacyPaths,
    primaryPath: pathMap[snapshot.primaryPath] || legacyPaths[0] || null,
    jobs: {
      ...(existing.jobs || {}),
      savedIds: snapshot.jobsSaved,
      compareIds: snapshot.jobsCompare,
      targetReqIds: snapshot.targetJobId ? [snapshot.targetJobId] : (existing.jobs?.targetReqIds || [])
    },
    abroadPrefs: {
      ...(existing.abroadPrefs || {}),
      savedIds: snapshot.abroadSaved
    }
  };
  if (nativeVault?.id) {
    nativeEngineStateShadow = next;
    return true;
  }
  return writeStoredJson(LEGACY_STATE_KEY, next);
};
const mergeLegacyStateIntoVisual = () => {
  const legacy = readStoredJson(LEGACY_STATE_KEY);
  if (!legacy) return false;
  const current = collectVisualState();
  const next = visualSnapshotFromLegacy(legacy);
  const keepFilled = (base = {}, incoming = {}) => {
    const merged = { ...base };
    Object.entries(incoming).forEach(([key, value]) => {
      if (value !== "" && value != null) merged[key] = value;
    });
    return merged;
  };
  if (current.formValues) next.formValues = keepFilled(current.formValues, next.formValues);
  if (current.basics && next.basics) next.basics = keepFilled(current.basics, next.basics);
  if (current.draft && next.draft) next.draft = { ...keepFilled(current.draft, next.draft), courses: next.draft.courses, skills: next.draft.skills };
  next.examTargets = current.examTargets;
  next.roadmapDone = [...new Set([...(current.roadmapDone || []), ...(next.roadmapDone || [])])];
  next.abroadCompare = current.abroadCompare;
  if (!next.resumeProfileHints && current.resumeProfileHints) {
    next.resumeProfileHints = current.resumeProfileHints;
    next.resumeFormPending = current.resumeFormPending;
  }
  applyVisualSnapshot(next);
  saveVisualState();
  return true;
};
const engineStateFromVisual = () => {
  if (nativeVault?.id && nativeEngineStateShadow) return nativeEngineStateShadow;
  writeLegacyStateFromVisual();
  return readStoredJson(LEGACY_STATE_KEY) || {};
};
const engineProfileFromVisual = () => {
  if (!window.CC?.ccProfileFromState) return null;
  const state = engineStateFromVisual();
  return window.CC.ccProfileFromState(state);
};
const engineJobMatch = (jobId) => {
  if (!window.CC || !jobId) return null;
  const req = window.CC.REQ_BY_ID?.get?.(jobId);
  const profile = engineProfileFromVisual();
  if (!req || !profile) return null;
  const match = window.CC.forwardMatch(profile, [req]).all[0] || null;
  return match ? { req, profile, match, field: window.CC.fieldMatchOf(profile, req, match) } : null;
};
const engineAbroadMatch = (programId) => {
  if (!window.CC || !programId) return null;
  const program = (window.CC.DATA?.studyAbroad?.programs || []).find((item) => item.id === programId);
  if (!program || !window.CC.evaluateAbroadProgram) return null;
  const legacy = engineStateFromVisual();
  const profile = engineProfileFromVisual();
  const evidence = profile?.evidences || [];
  const effectiveProfile = {
    ...(legacy.profile || {}),
    completedCourseIds: profile?.completedCourseIds || [],
    evidences: evidence
  };
  const cases = window.CC.DATA?.studyAbroad?.cases || [];
  const result = window.CC.evaluateAbroadProgram(effectiveProfile, legacy.abroadPrefs || {}, program, new Date(), cases);
  return { program, result, profile: effectiveProfile };
};
const streamEngineLlm = async (endpoint, payload) => {
  const response = await fetch(apiUrl(endpoint), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...payload, stream: true }),
    signal: AbortSignal.timeout(95000)
  });
  if (!response.ok) throw new Error(`HTTP_${response.status}`);
  const reader = response.body?.getReader();
  if (!reader) return response.json();
  const decoder = new TextDecoder();
  let buffer = "";
  let donePayload = null;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";
    for (const line of lines) {
      if (!line.trim()) continue;
      const event = JSON.parse(line);
      if (event.type === "done") donePayload = event;
      else if (event.type === "error") throw new Error(event.error || "STREAM_ERROR");
    }
  }
  if (!donePayload) throw new Error("INCOMPLETE_STREAM");
  return donePayload;
};
const plainAiText = (value = "") => String(value || "")
  .replace(/```[a-z]*|```/gi, "")
  .replace(/\*\*([^*]+)\*\*/g, "$1")
  .replace(/`([^`]+)`/g, "$1")
  .replace(/^\s{0,3}#{1,6}\s+/gm, "")
  .replace(/^\s*[-*•]\s+/gm, "")
  .replace(/\s+[-*•]\s+/g, "\n")
  .replace(/^\s*\d+[.)、]\s+/gm, "")
  .trim();
const universityOptionsForRegion = (regions = []) => {
  const selectedRegions = new Set(Array.isArray(regions) ? regions : regions && regions !== "all" ? [regions] : []);
  const options = new Map();
  for (const program of CATALOG.programs) {
    const university = UNIVERSITY_BY_ID.get(program.universityId);
    if (!university || (selectedRegions.size && !selectedRegions.has(university.region))) continue;
    options.set(university.id, university.nameZh);
  }
  for (const program of CATALOGUE_PROGRAMS) {
    if (selectedRegions.size && !selectedRegions.has(program.region)) continue;
    options.set(program.universityId, program.schoolZh);
  }
  return [...options].sort((a, b) => a[1].localeCompare(b[1], "zh-CN"));
};
const COUNTRY_LABELS = {
  AU: "澳大利亚", CA: "加拿大", CN: "中国大陆", DE: "德国", FI: "芬兰", FR: "法国",
  GB: "英国", HK: "中国香港", IE: "爱尔兰", IT: "意大利", JP: "日本", KR: "韩国",
  MO: "中国澳门", MY: "马来西亚", NL: "荷兰", NZ: "新西兰", SE: "瑞典", SG: "新加坡", US: "美国"
};
const JOB_LOGOS = {
  美团: "assets/meituan.svg",
  腾讯: "assets/qq.svg",
  小红书: "assets/xiaohongshu.svg",
  字节跳动: "assets/bytedance.svg"
};
const JOB_DIRECTION_META = {
  技术: { label: "技术研发", icon: "code-2", tone: "blue", description: "软件、算法、数据与基础技术" },
  职能: { label: "职能支持", icon: "users-round", tone: "sage", description: "人力、行政、财务与法务支持" },
  运营: { label: "运营", icon: "workflow", tone: "amber", description: "内容、用户、活动与流程运营" },
  教育培训: { label: "教育培训", icon: "graduation-cap", tone: "violet", description: "教学、教研与课程服务" },
  其他: { label: "其他岗位", icon: "layout-grid", tone: "neutral", description: "暂未归入主要职能的岗位" },
  Other: { label: "其他岗位", icon: "layout-grid", tone: "neutral", description: "暂未归入主要职能的岗位" },
  市场销售: { label: "市场与销售", icon: "megaphone", tone: "rose", description: "品牌、渠道、客户与增长" },
  产品: { label: "产品", icon: "boxes", tone: "teal", description: "产品规划、设计与迭代" },
  工程制造: { label: "工程制造", icon: "factory", tone: "steel", description: "生产、工艺、质量与设备" },
  Production: { label: "工程制造", icon: "factory", tone: "steel", description: "生产、工艺、质量与设备" },
  设计: { label: "设计与创意", icon: "palette", tone: "rose", description: "视觉、交互与内容设计" },
  管培: { label: "管培生", icon: "badge-check", tone: "teal", description: "轮岗培养与综合管理" },
  金融: { label: "金融", icon: "landmark", tone: "green", description: "投研、风控、审计与财务" },
  "生科·农林·动医·食品": { label: "生物农林食品", icon: "sprout", tone: "green", description: "生科、农林、动医与食品" },
  "能动·环境·双碳": { label: "能源环境", icon: "leaf", tone: "green", description: "能动、环保与双碳" },
  "土建·城规·测绘地矿": { label: "土木建筑", icon: "building-2", tone: "steel", description: "土建、城规、测绘与地矿" },
  医药: { label: "医药健康", icon: "stethoscope", tone: "violet", description: "医疗、药学与公共卫生" },
  市场: { label: "市场", icon: "chart-no-axes-combined", tone: "amber", description: "市场研究、品牌与策略" },
  项目管理: { label: "项目管理", icon: "list-checks", tone: "teal", description: "项目交付与跨团队协作" },
  科研: { label: "科研", icon: "flask-conical", tone: "violet", description: "科研、实验与研究支持" },
  Research: { label: "科研", icon: "flask-conical", tone: "violet", description: "科研、实验与研究支持" },
  酒店物业: { label: "酒店与物业", icon: "hotel", tone: "amber", description: "酒店、物业与客户服务" },
  "法学·知产·公管·政社": { label: "法学与公共治理", icon: "scale", tone: "steel", description: "法学、知产、公管与政社" },
  门店零售: { label: "门店零售", icon: "store", tone: "rose", description: "门店、零售与一线运营" },
  Purchasing: { label: "采购供应链", icon: "truck", tone: "amber", description: "采购、供应链与计划" }
};
const jobDirectionGroups = () => {
  const groups = new Map();
  CATALOG.jobs.forEach((job) => {
    const meta = JOB_DIRECTION_META[job.category] || {
      label: job.category || "其他岗位",
      icon: "briefcase-business",
      tone: "neutral",
      description: "岗位方向待补充"
    };
    if (!groups.has(meta.label)) groups.set(meta.label, { ...meta, id: meta.label, raw: new Set(), count: 0 });
    const group = groups.get(meta.label);
    group.raw.add(job.category);
    group.count += 1;
  });
  return [...groups.values()].sort((left, right) => right.count - left.count || left.label.localeCompare(right.label, "zh-CN"));
};
const UNIVERSITY_CRESTS = {
  布里斯托大学: "assets/bristol-preview.png",
  查尔姆斯理工大学: "assets/chalmers-preview.png",
  香港中文大学: "assets/cuhk-preview.png"
};
const ABROAD_REGION_LABELS = {
  hk: "中国香港", sg: "新加坡", uk: "英国", eu: "欧洲大陆",
  us_ca: "美国与加拿大", au_nz: "澳大利亚与新西兰", jp_kr: "日本与韩国",
  cn: "中国大陆", my: "马来西亚", mo: "中国澳门"
};
const catalogMultiSelectOptionsMarkup = (name, options = [], selected = []) => {
  const chosen = new Set(selected);
  return options.map(([value, label]) => `<label class="catalog-multiselect-option"><input type="checkbox" name="${escapeHtml(name)}" value="${escapeHtml(value)}" ${chosen.has(value) ? "checked" : ""} ${name === "region" ? "data-abroad-region" : ""}><span>${escapeHtml(label)}</span><i data-lucide="check"></i></label>`).join("");
};
const catalogMultiSelectSummary = (options = [], selected = [], emptyLabel = "全部", label = "") => {
  const chosen = new Set(selected);
  if (!chosen.size) return emptyLabel;
  if (chosen.size > 1) return `已选 ${chosen.size} 项`;
  const only = options.find(([value]) => chosen.has(value));
  return only ? only[1] : `已选 1 项`;
};
const catalogMultiSelectMarkup = ({ name, label, options = [], selected = [], emptyLabel, searchable = false }) => `
  <div class="catalog-filter-field">
    <span class="catalog-filter-label">${escapeHtml(label)}</span>
    <details class="catalog-multiselect" data-catalog-multiselect="${escapeHtml(name)}" data-empty-label="${escapeHtml(emptyLabel)}">
      <summary aria-label="筛选${escapeHtml(label)}"><span data-multiselect-summary>${escapeHtml(catalogMultiSelectSummary(options, selected, emptyLabel, label))}</span><i data-lucide="chevron-down"></i></summary>
      <div class="catalog-multiselect-panel">
        ${searchable ? `<label class="catalog-multiselect-search"><input type="search" data-multiselect-search="${escapeHtml(name)}" placeholder="搜索${escapeHtml(label)}" autocomplete="off"></label>` : ""}
        <div class="catalog-multiselect-options" data-multiselect-options="${escapeHtml(name)}" aria-label="${escapeHtml(label)}选项">${catalogMultiSelectOptionsMarkup(name, options, selected)}</div>
      </div>
    </details>
  </div>`;
const updateCatalogMultiSelectSummary = (details) => {
  if (!details) return;
  const checked = [...details.querySelectorAll('input[type="checkbox"]:checked')];
  const summary = details.querySelector("[data-multiselect-summary]");
  if (!summary) return;
  if (!checked.length) summary.textContent = details.dataset.emptyLabel || "全部";
  else if (checked.length > 1) summary.textContent = `已选 ${checked.length} 项`;
  else summary.textContent = checked[0].closest("label")?.querySelector("span")?.textContent.trim() || "已选 1 项";
};
const filterCatalogMultiSelectOptions = (details) => {
  if (!details) return;
  const query = details.querySelector("[data-multiselect-search]")?.value.trim().toLowerCase() || "";
  details.querySelectorAll(".catalog-multiselect-option").forEach((option) => {
    option.hidden = Boolean(query) && !option.textContent.toLowerCase().includes(query);
  });
};
const syncAbroadUniversityChoices = (form) => {
  const regionDetails = form?.querySelector('[data-catalog-multiselect="region"]');
  const universityDetails = form?.querySelector('[data-catalog-multiselect="university"]');
  if (!regionDetails || !universityDetails) return;
  const regions = [...regionDetails.querySelectorAll('input[name="region"]:checked')].map((input) => input.value);
  const selected = [...universityDetails.querySelectorAll('input[name="university"]:checked')].map((input) => input.value);
  const options = universityOptionsForRegion(regions);
  const allowed = new Set(options.map(([value]) => value));
  const retained = selected.filter((value) => allowed.has(value));
  const host = universityDetails.querySelector('[data-multiselect-options="university"]');
  if (host) host.innerHTML = catalogMultiSelectOptionsMarkup("university", options, retained);
  filterCatalogMultiSelectOptions(universityDetails);
  updateCatalogMultiSelectSummary(universityDetails);
  if (window.lucide) window.lucide.createIcons();
  document.querySelectorAll("svg.lucide").forEach((icon) => icon.setAttribute("aria-hidden", "true"));
};
const ABROAD_DISCIPLINE_LABELS = {
  cs_ai: "计算机与人工智能", data_ba: "数据与商业分析", media_art_design: "传媒、艺术与设计",
  civil_arch_env: "土木、建筑与环境", econ_fin: "经济与金融", edu_hum_soc: "教育、人文与社科",
  ee_info: "电子信息与通信", law_policy: "法学与公共政策", mat_chem_bio: "材料、化学与生物",
  mech_robo: "机械、机器人与制造", med_ph_pharm: "医学、公卫与药学", mgmt_mkt: "管理与市场营销"
};
const ABROAD_PREREQ_LABELS = {
  strict_ects: "严格先修/ECTS", core_required: "核心先修要求", cross_major_friendly: "跨专业友好"
};
const ABROAD_LANGUAGE_LABELS = {
  required_at_submit: "申请时须提交语言", conditional_allowed: "可后补语言/先拿 Con-Offer",
  cet6_accepted: "接受六级直申", unknown: "语言政策待核验"
};
const VERIFIED_EN_STOPWORDS = new Set(["master", "masters", "msc", "ma", "mba", "mphil", "ms", "mres", "in", "of", "and", "the", "program", "programme", "degree", "science", "sciences", "arts", "art", "studies", "study", "for", "with"]);
const compactVerifiedZhTitle = (value = "") => String(value)
  .replace(/\([^)]*\)|（[^）]*）|\[[^\]]*\]/g, "")
  .replace(/硕士|理学|文学|研究生|学位|专业|授课型|研究型/g, "")
  .replace(/[^\u4e00-\u9fff]/g, "");
const verifiedEnglishTokens = (value = "") => new Set(
  (String(value).toLowerCase().match(/[a-z]{2,}/g) || []).filter((word) => !VERIFIED_EN_STOPWORDS.has(word))
);
const sameVerifiedTokenSet = (left, right) => left.size > 0 && left.size === right.size && [...left].every((token) => right.has(token));
CATALOG.programs.forEach((program) => {
  const university = UNIVERSITY_BY_ID.get(program.universityId);
  const candidates = WECHAT_PROGRAMS.filter((item) => item.universityId === program.universityId);
  const zhKey = compactVerifiedZhTitle(program.titleZh);
  const enKey = verifiedEnglishTokens(program.titleEn);
  const match = candidates.find((item) => zhKey && compactVerifiedZhTitle(item.titleZh) === zhKey)
    || candidates.find((item) => sameVerifiedTokenSet(enKey, verifiedEnglishTokens(item.titleEn)));
  if (match) {
    program.wechatKey = `${match.catalogSchoolId}:${match.catalogProgramId}`;
    match.verifiedId = program.id;
    match.verifiedProgramId = program.id;
    if (program.coreModules?.length) match.coreModules = [...program.coreModules];
    for (const field of ["catalogSchoolId", "catalogProgramId", "country", "tuition", "duration", "ielts", "ieltsDetail", "overview", "deadline", "status", "gpaA", "gpaB", "gpaC", "cscseMajor", "facultyName", "backgroundRequirement", "gpaNote", "applicationFee", "deposit", "depositTerm", "recommendationLetters", "mediumOfInstruction", "extensionConditions", "offerTimeline", "directions", "intakes", "dataVerifiedAt", "verifiedAt"]) {
      if ((program[field] == null || program[field] === "") && match[field] != null) program[field] = match[field];
    }
    return;
  }
  const rules = program.tierGpaRules || {};
  const deadlines = (program.rounds || []).map((round) => round.deadline).filter(Boolean).sort();
  const tuitionText = program.tuitionCurrency && program.tuitionAmount
    ? `${program.tuitionCurrency} ${Number(program.tuitionAmount).toLocaleString("en-US")}`
    : "";
  const ieltsText = program.ieltsOverall
    ? `${program.ieltsOverall}${program.ieltsSubMin ? `（单项不低于 ${program.ieltsSubMin}）` : ""}`
    : "";
  program.country = program.country || COUNTRY_LABELS[university?.countryCode] || university?.countryCode || "";
  program.facultyName = program.facultyName || university?.nameZh || "";
  program.duration = program.duration || (program.durationMonths ? `${program.durationMonths} 个月` : "");
  program.ielts = program.ielts || (program.ieltsOverall ? String(program.ieltsOverall) : "");
  program.ieltsDetail = program.ieltsDetail || ieltsText;
  program.tuition = program.tuition || tuitionText;
  program.deadline = program.deadline || deadlines[0] || "";
  program.status = program.status || (/active/i.test(program.livenessStatus || "") ? "正常招生" : "状态待核验");
  program.gpaA = program.gpaA || (rules["985"] ? `${rules["985"]}+` : "");
  program.gpaB = program.gpaB || (rules["211"] ? `${rules["211"]}+` : "");
  program.gpaC = program.gpaC || (rules.non_double_first_class ? `${rules.non_double_first_class}+` : "");
  program.overview = program.overview || (program.requirementQuote ? `申请侧重点：${program.requirementQuote}` : "");
  program.backgroundRequirement = program.backgroundRequirement || program.requirementQuote || "";
  program.dataVerifiedAt = program.dataVerifiedAt || program.verifiedAt || "";
});
const UNIFIED_PROGRAM_COUNT = CATALOGUE_PROGRAMS.length + CATALOG.programs.filter((program) => !program.wechatKey).length;
const UNIFIED_PROGRAM_UNIVERSITY_COUNT = new Set([
  ...CATALOGUE_PROGRAMS.map((program) => program.universityId),
  ...CATALOG.programs.filter((program) => !program.wechatKey).map((program) => program.universityId)
]).size;
const CASE_OUTCOME_LABELS = {
  offer: "录取 Offer", conditional_offer: "有条件录取", waitlist: "候补 Waitlist", reject: "拒信 Reject"
};
const CASE_TIER_LABELS = {
  "985": "985", "211": "211", non_double_first_class: "双非", overseas: "海外本科",
  sino_foreign: "中外合办", double_first_class: "双一流", qingbei: "清北", unknown: "未披露"
};

const escapeHtml = (value = "") => String(value).replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
})[char]);
const normalizeAutocompleteText = (value = "") => String(value).normalize("NFKC").toLowerCase().replace(/\s+/g, "");
const PROFILE_AUTOCOMPLETE_DEFAULTS = {
  universities: ["北京大学", "清华大学", "中国人民大学", "复旦大学", "上海交通大学", "浙江大学", "南京大学", "武汉大学"],
  majors: ["计算机科学与技术", "软件工程", "汉语言文学", "会计学", "金融学", "法学", "临床医学", "英语"]
};
const PROFILE_AUTOCOMPLETE_INDEX = {
  universities: (PROFILE_AUTOCOMPLETE.universities || []).map((item, index) => ({
    ...item,
    sourceIndex: index,
    searchText: normalizeAutocompleteText(`${item.name} ${item.region || ""} ${item.city || ""}`)
  })),
  majors: (PROFILE_AUTOCOMPLETE.majors || []).map((item, index) => ({
    ...item,
    sourceIndex: index,
    searchText: normalizeAutocompleteText(`${item.name} ${item.category || ""} ${(item.aliases || []).join(" ")}`)
  }))
};
const PROFILE_KNOWN_UNIVERSITIES = [...new Set((PROFILE_AUTOCOMPLETE.universities || []).map((item) => item.name).filter(Boolean))].sort((a, b) => b.length - a.length);
const PROFILE_KNOWN_MAJORS = [...new Set((PROFILE_AUTOCOMPLETE.majors || []).map((item) => item.name).filter(Boolean))].sort((a, b) => b.length - a.length);
const RESUME_MONTH_MAP = {
  jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3, apr: 4, april: 4,
  may: 5, jun: 6, june: 6, jul: 7, july: 7, aug: 8, august: 8,
  sep: 9, sept: 9, september: 9, oct: 10, october: 10, nov: 11, november: 11, dec: 12, december: 12
};
const cleanupResumeText = (value = "") => String(value)
  .normalize("NFKC")
  .replace(/\r\n?/g, "\n")
  .replace(/[\u200b-\u200f\u202a-\u202e\u2060\ufeff]/gi, "")
  .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
  .replace(/\u00a0/g, " ")
  .replace(/[ \t]+/g, " ")
  .replace(/\n{3,}/g, "\n\n")
  .trim();
const decodeResumeTextBuffer = (buffer) => {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {}
  try {
    return new TextDecoder("gbk").decode(bytes);
  } catch {
    return new TextDecoder("utf-8").decode(bytes);
  }
};
const isGarbledResumeText = (value = "") => {
  const text = String(value || "");
  const compact = text.replace(/\s/g, "");
  if (!compact) return true;
  const bad = (text.match(/[\ufffd\ue000-\uf8ff]/g) || []).length;
  const meaningful = (text.match(/[\u4e00-\u9fffA-Za-z0-9]/g) || []).length;
  return bad >= 4 || bad / compact.length > 0.06 || (compact.length >= 80 && meaningful / compact.length < 0.3);
};
const padDateNumber = (value) => String(value).padStart(2, "0");
const parseResumeDate = (value = "", options = {}) => {
  const text = cleanupResumeText(value);
  const allowYearMonth = Boolean(options.allowYearMonth);
  const yearMonthDay = text.match(/(19[4-9]\d|20\d{2})\s*(?:年|[./-])\s*(\d{1,2})\s*(?:月|[./-])?\s*(\d{1,2})?\s*日?/);
  let year = null;
  let month = null;
  let day = null;
  if (yearMonthDay) {
    year = Number(yearMonthDay[1]);
    month = Number(yearMonthDay[2]);
    day = yearMonthDay[3] ? Number(yearMonthDay[3]) : null;
  } else {
    const named = text.match(/(\d{1,2})?\s*(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\.?,?\s*(\d{4})/i);
    if (named) {
      year = Number(named[3]);
      month = RESUME_MONTH_MAP[named[2].toLowerCase()] || null;
      day = named[1] ? Number(named[1]) : null;
    }
  }
  if (!year || !month || year < 1940 || year > 2035 || month < 1 || month > 12) return "";
  if (day != null) {
    if (day < 1 || day > 31) return "";
    const date = new Date(year, month - 1, day);
    if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return "";
    if (options.notFuture && date > new Date()) return "";
    return `${year}-${padDateNumber(month)}-${padDateNumber(day)}`;
  }
  if (options.notFuture) return "";
  return allowYearMonth ? `${year}-${padDateNumber(month)}` : "";
};
const extractResumeMonthRangeEnd = (value = "") => {
  const text = cleanupResumeText(value);
  const numeric = text.match(/(?:19|20)\d{2}\s*[年./-]\s*\d{1,2}\s*月?[\s—–~\-至到]+((?:19|20)\d{2})\s*[年./-]\s*(\d{1,2})\s*月?/);
  if (numeric) return parseResumeDate(`${numeric[1]}-${numeric[2]}`, { allowYearMonth: true });
  const named = text.match(/(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)[a-z.]*\s+(?:19|20)\d{2}\s*[—–~\-至到]+\s*(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)[a-z.]*\s+((?:19|20)\d{2})/i);
  if (!named) return "";
  return parseResumeDate(`${named[1]} ${named[2]}`, { allowYearMonth: true });
};
const cleanResumeField = (value = "", maxLength = 80) => cleanupResumeText(value)
  .replace(/\n+/g, " ")
  .replace(/^[\s:：|｜\-–—]+/, "")
  .split(/\s+(?=(?:学历|学位|毕业(?:时间|年月)?|学校|院校|专业|出生(?:日期|年月)?|电话|手机|邮箱|求职意向|意向岗位|现居|籍贯)\s*[：:])/i)[0]
  .split(/[｜|]/)[0]
  .replace(/[；;，,]\s*(?=(?:学历|学位|毕业|学校|院校|专业|出生|电话|手机|邮箱|求职意向|意向岗位))/g, " ")
  .replace(/\s+/g, " ")
  .trim()
  .slice(0, maxLength);
const extractResumeLabeledValue = (lines, labels, maxLength = 80) => {
  const pattern = new RegExp(`(?:^|[\\s｜|])(${labels})\\s*[：:|｜\\-]?\\s*(.*)$`, "i");
  for (let index = 0; index < lines.length; index += 1) {
    const match = lines[index].match(pattern);
    if (!match) continue;
    let value = cleanResumeField(match[2] || "", maxLength);
    if (!value && lines[index + 1]) value = cleanResumeField(lines[index + 1], maxLength);
    if (value) return value;
  }
  return "";
};
const extractResumeEducationBlock = (lines = []) => {
  const start = lines.findIndex((line) => /^(?:教育背景|教育经历|学习经历|education(?:\s+background)?|academic\s+background)$/i.test(line.trim()));
  if (start < 0) return "";
  const collected = [];
  for (let index = start + 1; index < Math.min(lines.length, start + 16); index += 1) {
    const line = lines[index].trim();
    if (/^(?:实习经历|工作经历|项目经历|校园经历|科研经历|技能|证书|获奖|experience|projects?|skills?|honors?)$/i.test(line)) break;
    collected.push(line);
  }
  return collected.join("\n");
};
const RESUME_SECTION_RULES = [
  ["education", /^(?:教育背景|教育经历|学历背景|教育\/学历背景|学历信息|教育信息|基本信息|基本资料|education(?:al)?(?:\s+background)?)$/i],
  ["skills", /^(?:专业技能|个人技能|技术栈|技能清单|技能特长|skills?|technical\s+skills)$/i],
  ["summary", /^(?:自我评价|个人总结|个人优势|求职意向|summary|objective|profile)$/i],
  ["实习实践", /^(?:实习经历|工作经历|实习与工作经历|实习\/工作经历|工作\/实习经历|实习与实践(?:经历)?|实习实践|企业实习|专业实习|工作实习经历|实习与项目经历|实习\/项目经历|项目\/实习经历|社会实践|(?:work|professional|internship)\s+experience|experience|internships?)$/i],
  ["科研", /^(?:科研经历|研究经历|学术经历|课题经历|科研项目|科研与项目(?:经历)?|科研\/项目经历|研究与项目(?:经历)?|项目\/科研经历|学术与科研(?:经历)?|学术论文|发表论文|论文与专利|学术成果|research(?:\s+experience)?|publications?|papers?)$/i],
  ["项目", /^(?:项目经历|项目经验|代表项目|核心项目|工程项目|技术项目|实践经历|项目与科研(?:经历)?|项目\/科研经历|项目与竞赛(?:经历)?|竞赛\/项目经历|项目与实践(?:经历)?|课程设计(?:与项目)?(?:经历)?|projects?|project\s+experience|selected\s+projects)$/i],
  ["竞赛", /^(?:竞赛经历|竞赛获奖|竞赛成果|竞赛荣誉|学科竞赛|学术竞赛|科技竞赛|科技创新竞赛|获奖经历|获奖情况|获奖记录|获奖荣誉|获奖成果|获奖项目|荣誉成果|荣誉情况|荣誉表彰|荣誉奖项|荣誉奖励|荣誉与获奖|获奖与荣誉|获奖及荣誉|奖项与荣誉|奖项荣誉|奖项及荣誉|荣誉及奖项|所获荣誉|个人荣誉|竞赛与奖项|竞赛与荣誉|竞赛与获奖(?:经历)?|竞赛\/获奖经历|获奖\/竞赛经历|学科与科技竞赛|比赛获奖|证书与奖项|奖项与证书|awards?|honors?|competitions?|achievements?)$/i],
  ["其他", /^(?:校园经历|社团经历|学生工作|社会实践|校园实践|leadership|activities)$/i]
];
const RESUME_ORG_RE = /(?:有限责任公司|股份有限公司|有限公司|分公司|公司|集团|银行|医院|研究院|研究所|实验室|工作室|事业部|事务所)/;
const RESUME_ROLE_RE = /(?:实习生|工程师|研究员|分析师|产品经理|项目经理|设计师|专员|顾问|经理|主管|总监|助理|负责人|组长|队长|主席|部长|干事|教师|讲师|助教|律师|会计师|审计师|咨询师|科研助理|成员)/;
const RESUME_AWARD_RE = /(?:特等奖|一等奖|二等奖|三等奖|金奖|银奖|铜奖|优胜奖|优秀奖|国家级|省级|市级|校级|省一|省二|省三|国一|国二|国三|冠军|亚军|季军)/;
const RESUME_AWARD_STRONG_RE = /(?:特等奖|一等奖|二等奖|三等奖|金奖|银奖|铜奖|金牌|银牌|铜牌|优胜奖|优秀奖|冠军|亚军|季军|省一|省二|省三|国一|国二|国三|meritorious|winner|award)/i;
const RESUME_HONOR_RE = /(?:奖学金|三好学生|优秀学生|优秀团员|优秀毕业生|优秀个人|先进个人|标兵|十佳)/;
const RESUME_COMPETITION_RE = /(?:竞赛|大赛|比赛|挑战赛|锦标赛|奥林匹克|美赛|国赛|省赛|天梯赛|三创赛|MCM|ICPC|CCPC|ACM|RoboMaster|RoboCon|Kaggle|蓝桥杯|挑战杯|互联网\+|互联网加|国才杯|外研社|西门子杯|工行杯)/i;
const RESUME_DATE_POINT_RE = /(?:19|20)\d{2}(?:\s*[./\-年]\s*(?:0?[1-9]|1[0-2])\s*月?)?/i;
const RESUME_DATE_RANGE_RE = /(?:19|20)\d{2}(?:\s*[./\-年]\s*(?:0?[1-9]|1[0-2])\s*月?)?\s*(?:-{1,2}|[–—~～至到]|to)\s*(?:(?:19|20)\d{2}(?:\s*[./\-年]\s*(?:0?[1-9]|1[0-2])\s*月?)?|至今|现在|present|now)/i;
const RESUME_DATE_LEAD_RE = new RegExp(`^(${RESUME_DATE_RANGE_RE.source}|${RESUME_DATE_POINT_RE.source})(?:\\s*[·｜|,，;；:：]\\s*)?`, "i");
const RESUME_DATE_TAIL_RE = new RegExp(`(?:\\s*[·｜|,，;；:：]\\s*)?(${RESUME_DATE_RANGE_RE.source}|${RESUME_DATE_POINT_RE.source})$`, "i");
const isResumeBulletLine = (line = "") => /^(?:[-•●▪◆➢*·]|\d{1,2}[.、)]|[（(]\d{1,2}[)）])\s*/.test(line);
const classifyResumeSection = (line = "") => {
  const clean = String(line || "")
    .replace(/^[#*>\-\s【\[（(]+|[】\]）):：\s*_#]+$/g, "")
    .replace(/^[一二三四五六七八九十\d]+[、.．\s]+/, "")
    .replace(/\s+/g, "")
    .trim();
  if (!clean || clean.length > 32) return "";
  return RESUME_SECTION_RULES.find(([, pattern]) => pattern.test(clean))?.[0] || "";
};
const parseResumeSectionLine = (line = "") => {
  const direct = classifyResumeSection(line);
  if (direct) return { type: direct, content: "" };
  const normalized = String(line || "")
    .replace(/^[#*>\-\s【\[（(]+|[】\]）):：\s*_#]+$/g, "")
    .replace(/^[一二三四五六七八九十\d]+[、.．\s]+/, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!normalized || normalized.length > 100) return null;
  const colon = normalized.match(/^([^:：]{2,18})[:：]\s*(.*)$/);
  if (colon) {
    const type = classifyResumeSection(colon[1]);
    if (!type) return null;
    const content = colon[2].trim();
    return { type, content: /^[A-Za-z][A-Za-z\s&/_-]*$/.test(content) && /^[A-Z\s&/_-]+$/.test(content) ? "" : content };
  }
  const spaced = normalized.match(/^([\u4e00-\u9fa5A-Za-z/&]{2,18})\s+(.+)$/);
  if (!spaced) return null;
  const type = classifyResumeSection(spaced[1]);
  if (!type) return null;
  const content = spaced[2].trim();
  return { type, content: /^[A-Za-z][A-Za-z\s&/_-]*$/.test(content) && /^[A-Z\s&/_-]+$/.test(content) ? "" : content };
};
const repairResumeEntryLines = (text = "") => {
  const rawLines = String(text || "").split(/\r?\n/).map((line) => line.replace(/\s+/g, " ").trim());
  const output = [];
  let fragments = "";
  rawLines.forEach((line) => {
    if (!line) {
      if (fragments) {
        output.push(fragments);
        fragments = "";
      }
      output.push("");
      return;
    }
    const structural = isResumeBulletLine(line) || RESUME_DATE_RANGE_RE.test(line) || Boolean(parseResumeSectionLine(line));
    if (!structural && [...line].length <= 3 && !/[。！？；：]$/.test(line)) {
      fragments += line;
      return;
    }
    if (fragments) {
      output.push(fragments + line);
      fragments = "";
      return;
    }
    output.push(line);
  });
  if (fragments) output.push(fragments);
  return output;
};
const stripResumeEntryPeriod = (line = "") => {
  const clean = String(line || "").replace(/^(?:[-•●▪◆➢*·]|\d{1,2}[.、)]|[（(]\d{1,2}[)）])\s*/, "").trim();
  let period = "";
  let rest = clean;
  const range = rest.match(RESUME_DATE_RANGE_RE);
  if (range) {
    period = range[0].replace(/\s+/g, "");
    rest = rest.replace(range[0], " ");
  } else {
    const lead = rest.match(RESUME_DATE_LEAD_RE);
    const tail = rest.match(RESUME_DATE_TAIL_RE);
    if (lead && (lead[0].length >= rest.length * 0.45 || lead.index === 0)) {
      period = lead[0].trim();
      rest = rest.slice(lead[0].length);
    } else if (tail && (tail[0].length >= rest.length * 0.45 || tail.index + tail[0].length === rest.length)) {
      period = tail[0].trim();
      rest = rest.slice(0, tail.index);
    }
  }
  return {
    period,
    rest: rest
      .replace(/^[\s·｜|,，;；:：\-–—]+|[\s·｜|,，;；:：\-–—]+$/g, "")
      .replace(/\s*[·｜|]\s*/g, " · ")
      .replace(/\s+/g, " ")
      .trim()
  };
};
const cleanResumeEntryLine = (line = "") => String(line || "")
  .replace(/^(?:[-•●▪◆➢*·]|\d{1,2}[.、)]|[（(]\d{1,2}[)）])\s*/, "")
  .replace(/^(?:公司名称|企业名称|单位名称|项目名称|课题名称|岗位名称|职位|角色|工作内容|主要职责|职责描述|项目内容|项目简介|实习内容|研究内容|课题内容)\s*[:：]\s*/, "")
  .replace(/^[#>*【\[（(\s]+|[】\]）):：\s*_#]+$/g, "")
  .replace(/\s+/g, " ")
  .trim();
const completeResumeCompanyName = (title = "", rawText = "") => {
  const name = String(title || "").trim();
  if (!name || !RESUME_ORG_RE.test(name)) return name;
  const province = rawText.match(/(?:北京|上海|天津|重庆|河北|山西|辽宁|吉林|黑龙江|江苏|浙江|安徽|福建|江西|山东|河南|湖北|湖南|广东|海南|四川|贵州|云南|陕西|甘肃|青海|台湾|内蒙古|广西|西藏|宁夏|新疆|香港|澳门)\s*[·｜|\-–—]?\s*([\u4e00-\u9fa5A-Za-z0-9（）()]{3,40}(?:有限责任公司|股份有限公司|有限公司|分公司|公司|集团|银行|研究院|研究所|医院))/);
  if (province && province[1].includes(name) && province[1].length > name.length) return province[1];
  const candidates = [...String(rawText || "").matchAll(/[\u4e00-\u9fa5A-Za-z0-9（）()]{2,40}(?:有限责任公司|股份有限公司|有限公司|分公司|公司|集团|银行|研究院|研究所|医院)/g)]
    .map((match) => match[0])
    .filter((candidate) => candidate.includes(name) && candidate.length > name.length && candidate.length <= name.length + 16)
    .sort((a, b) => a.length - b.length);
  return candidates[0] || name;
};
const normalizeResumeEntryHeading = (rawTitle = "", bodyLines = [], type = "项目") => {
  let title = cleanResumeEntryLine(rawTitle);
  let role = "";
  let lines = bodyLines.map(cleanResumeEntryLine).filter(Boolean);
  if (type !== "竞赛") {
    const structured = title.match(/^(.+?(?:有限责任公司|股份有限公司|有限公司|分公司|公司|集团|银行|医院|大学|学院|研究院|研究所|实验室|中心|工作室|事业部))\s*(?:[·｜|\-–—]\s*|\s+)([\u4e00-\u9fa5A-Za-z0-9/+· ]{2,28}(?:实习生|工程师|研究员|分析师|产品经理|项目经理|设计师|专员|顾问|经理|主管|总监|助理|负责人|组长|队长|成员))$/);
    if (structured) {
      title = structured[1].trim();
      role = structured[2].trim();
    } else {
      const parts = title.split(/\s*[·｜|]\s*/).map((part) => part.trim()).filter(Boolean);
      if (parts.length > 1) {
        const orgIndex = parts.findIndex((part) => RESUME_ORG_RE.test(part));
        const rolePart = parts.find((part) => RESUME_ROLE_RE.test(part) && !RESUME_ORG_RE.test(part));
        if (orgIndex >= 0) title = parts[orgIndex];
        if (rolePart) {
          role = rolePart;
          if (parts.length === 2 && orgIndex < 0) title = parts.find((part) => part !== rolePart) || title;
        }
      }
    }
    if (RESUME_ROLE_RE.test(title) && !RESUME_ORG_RE.test(title) && lines[0] && RESUME_ORG_RE.test(lines[0]) && lines[0].length <= 60) {
      role = role || title;
      title = lines.shift();
    }
    if (RESUME_ORG_RE.test(title) && !role && lines[0] && RESUME_ROLE_RE.test(lines[0]) && !RESUME_ORG_RE.test(lines[0]) && lines[0].length <= 28) {
      role = lines.shift();
    }
    title = completeResumeCompanyName(title, lines.join("\n"));
  } else if (title && !RESUME_AWARD_RE.test(title)) {
    const award = lines.find((line) => line.length <= 30 && RESUME_AWARD_RE.test(line));
    if (award) {
      title = `${title} · ${award}`;
      lines = lines.filter((line) => line !== award);
    }
  }
  return { title, role, lines };
};
const inferResumeEntryType = (sectionType, text = "") => {
  if (RESUME_COMPETITION_RE.test(text) || RESUME_AWARD_STRONG_RE.test(text)) return "竞赛";
  if (/实习|兼职|任职|工作经历|家教|助教|支教|有限公司|集团|银行|医院|事务所/.test(text)) return "实习实践";
  if (/科研|论文|文献|课题|实验报告|导师|研究/.test(text)) return "科研";
  if (sectionType === "竞赛" && RESUME_HONOR_RE.test(text)) return "其他";
  if (sectionType && sectionType !== "其他") return sectionType;
  if (/项目|开发|系统|小程序|网站|应用|自研|课程设计/.test(text)) return "项目";
  return sectionType || "其他";
};
const resumeEntryIdentity = (value = "") => String(value || "")
  .normalize("NFKC")
  .toLowerCase()
  .replace(/[^a-z0-9\u4e00-\u9fff]/g, "");
const resumeCompetitionCore = (value = "") => resumeEntryIdentity(value)
  .replace(/(?:19|20)\d{2}/g, "");
const resumeAwardLike = (value = "") => RESUME_AWARD_RE.test(value) || RESUME_HONOR_RE.test(value) || /(?:入围|决赛|获奖|奖项|优秀|冠军|亚军|季军)/.test(value);
const extractResumeEntries = (text = "") => {
  const lines = repairResumeEntryLines(text);
  const sections = [];
  let currentSection = "";
  let sectionLines = [];
  const pushSection = () => {
    if (currentSection) sections.push({ type: currentSection, lines: sectionLines });
    sectionLines = [];
  };
  lines.forEach((line) => {
    const heading = parseResumeSectionLine(line);
    if (heading?.type) {
      pushSection();
      currentSection = heading.type;
      if (heading.content) sectionLines.push(heading.content);
      return;
    }
    if (currentSection) sectionLines.push(line);
  });
  pushSection();

  const entries = [];
  const seen = new Set();
  sections.forEach((section) => {
    if (["education", "skills", "summary"].includes(section.type)) return;
    const sectionInput = section.type === "竞赛"
      ? section.lines.flatMap((line) => {
        if (!line || !/[；;]/.test(line)) return [line];
        const parts = line.split(/[；;]+/).map((part) => part.trim()).filter(Boolean);
        const looksLikeList = parts.filter((part) => RESUME_COMPETITION_RE.test(part) || RESUME_HONOR_RE.test(part) || resumeAwardLike(part)).length >= 2;
        return looksLikeList ? parts : [line];
      })
      : section.lines;
    const blocks = [];
    let current = null;
    let sawBlank = false;
    const flush = () => {
      if (!current) return;
      const rawCombined = [current.rawTitle, ...current.bodyLines].filter(Boolean).join("\n");
      let headingData = normalizeResumeEntryHeading(current.rawTitle, current.bodyLines, current.type);
      if (!headingData.title && headingData.lines.length) {
        headingData = normalizeResumeEntryHeading(headingData.lines[0], headingData.lines.slice(1), current.type);
      }
      let title = completeResumeCompanyName(headingData.title || headingData.lines.shift() || "", text);
      const body = headingData.lines;
      const action = body
        .map((line) => line.replace(/^(?:时间|项目时间|实习时间)\s*[:：]\s*/, "").trim())
        .filter(Boolean)
        .join("\n")
        .trim();
      const combined = `${title}\n${action}`;
      const type = inferResumeEntryType(current.type, combined);
      title = cleanResumeEntryLine(title).slice(0, 140);
      const noise = /^(?:姓名|电话|手机|邮箱|微信|联系方式|求职意向|意向岗位|期望岗位)$/.test(title.replace(/\s+/g, ""));
      const thinTitle = /^[\u4e00-\u9fa5]{2,4}$/.test(title.replace(/\s+/g, "")) && !current.period && !action;
      if (title.length >= 2 && !noise && !thinTitle) {
        const roleWithPeriod = [headingData.role, current.period].filter(Boolean).join(" · ");
        blocks.push({
          type,
          title,
          role: roleWithPeriod || (current.period ? `时间：${current.period}` : ""),
          action,
          rawText: rawCombined,
          artifactUrl: rawCombined.match(/https?:\/\/[^\s)）\]>"']+/i)?.[0] || ""
        });
      }
      current = null;
    };
    sectionInput.forEach((line) => {
      if (!line) {
        sawBlank = true;
        return;
      }
      const bullet = isResumeBulletLine(line);
      const periodInfo = stripResumeEntryPeriod(line);
      const cleanLine = cleanResumeEntryLine(periodInfo.rest);
      if (!current) {
        current = { type: section.type, rawTitle: cleanLine, period: periodInfo.period, bodyLines: [] };
        sawBlank = false;
        return;
      }
      if (!current.rawTitle && !current.bodyLines.length && cleanLine) {
        current.rawTitle = cleanLine;
        sawBlank = false;
        return;
      }
      const currentLooksOrg = RESUME_ORG_RE.test(current.rawTitle);
      const nextLooksRole = RESUME_ROLE_RE.test(cleanLine) && !RESUME_ORG_RE.test(cleanLine);
      if (currentLooksOrg && nextLooksRole && !current.period) {
        current.bodyLines.push(cleanLine);
        sawBlank = false;
        return;
      }
      const notDescriptionVerb = !/^(?:负责|参与|完成|主导|协助|独立|撰写|开发|搭建|基于|使用|主要|项目描述|工作内容|职责|成果|结果|重点|分析|设计|实现|输出|整理|推进)/.test(cleanLine);
      const entryLike = cleanLine.length >= 2
        && cleanLine.length <= 80
        && !/[。；！？]$/.test(cleanLine)
        && notDescriptionVerb;
      const dateStartsEntry = !bullet && periodInfo.period && entryLike;
      const titleLike = !bullet && entryLike;
      const blankStartsEntry = sawBlank && titleLike;
      const competitionStartsEntry = section.type === "竞赛" && titleLike && (RESUME_COMPETITION_RE.test(cleanLine) || RESUME_HONOR_RE.test(cleanLine));
      const companyStartsEntry = titleLike && RESUME_ORG_RE.test(cleanLine) && Boolean(current.rawTitle) && (current.bodyLines.length > 0 || Boolean(current.period));
      const bulletStartsEntry = current.bodyLines.some(isResumeBulletLine)
        && titleLike
        && (RESUME_ORG_RE.test(cleanLine) || RESUME_ROLE_RE.test(cleanLine) || RESUME_AWARD_RE.test(cleanLine) || RESUME_HONOR_RE.test(cleanLine));
      const bulletDatedEntry = bullet
        && periodInfo.period
        && entryLike
        && Boolean(current.rawTitle)
        && (RESUME_ORG_RE.test(cleanLine) || RESUME_ROLE_RE.test(cleanLine) || (section.type === "竞赛" && (RESUME_COMPETITION_RE.test(cleanLine) || RESUME_AWARD_RE.test(cleanLine) || RESUME_HONOR_RE.test(cleanLine))));
      const bulletCompetitionEntry = section.type === "竞赛"
        && bullet
        && entryLike
        && Boolean(current.rawTitle)
        && (RESUME_COMPETITION_RE.test(cleanLine) || RESUME_HONOR_RE.test(cleanLine));
      if (dateStartsEntry || blankStartsEntry || competitionStartsEntry || companyStartsEntry || bulletStartsEntry || bulletDatedEntry || bulletCompetitionEntry) {
        flush();
        current = { type: section.type, rawTitle: cleanLine, period: periodInfo.period, bodyLines: [] };
      } else if (!bullet && periodInfo.period && !periodInfo.rest && !current.period) {
        current.period = periodInfo.period;
      } else {
        current.bodyLines.push(cleanLine);
      }
      sawBlank = false;
    });
    flush();
    blocks.forEach((entry) => {
      const key = entry.type === "竞赛"
        ? `竞赛:${resumeCompetitionCore(entry.title)}:${resumeEntryIdentity(entry.role)}`
        : `${entry.type}:${profileCourseKey(entry.title)}`;
      if (seen.has(key)) return;
      seen.add(key);
      entries.push(entry);
    });
  });

  const scanLines = lines.flatMap((line) => {
    if (!line || !/[；;]/.test(line)) return [line];
    const parts = line.split(/[；;]+/).map((part) => part.trim()).filter(Boolean);
    return parts.length >= 2 && parts.some((part) => RESUME_COMPETITION_RE.test(part)) ? parts : [line];
  }).map((line) => line.trim()).filter(Boolean);
  scanLines.forEach((rawLine, index) => {
    if (!RESUME_COMPETITION_RE.test(rawLine) || rawLine.length > 180) return;
    const bulletStripped = cleanResumeEntryLine(rawLine);
    if (!bulletStripped || /^(?:负责|参与完成|完成|协助|主导)/.test(bulletStripped)) return;
    const periodInfo = stripResumeEntryPeriod(rawLine);
    let title = cleanResumeEntryLine(periodInfo.rest || bulletStripped).replace(/^(?:参加|参与|获得|荣获|获)\s*/, "").trim();
    if (title.length < 4 || title.length > 120) return;
    const collected = [title];
    let period = periodInfo.period;
    for (let offset = 1; offset <= 2 && index + offset < scanLines.length; offset += 1) {
      const next = cleanResumeEntryLine(scanLines[index + offset]);
      if (!next || RESUME_COMPETITION_RE.test(next)) break;
      if (resumeAwardLike(next) && next.length <= 42) {
        collected.push(next);
        continue;
      }
      if (/^(?:19|20)\d{2}$/.test(next) && !period) {
        period = next;
        continue;
      }
      break;
    }
    title = [...new Set(collected)].join(" · ");
    if (!resumeAwardLike(title)) return;
    const core = resumeCompetitionCore(title);
    if (!core) return;
    const duplicate = entries.some((entry) => entry.type === "竞赛" && (
      resumeCompetitionCore(entry.title) === core ||
      (core.length >= 4 && resumeCompetitionCore(entry.title).includes(core)) ||
      (resumeCompetitionCore(entry.title).length >= 4 && core.includes(resumeCompetitionCore(entry.title)))
    ));
    if (duplicate) return;
    entries.push({
      type: RESUME_AWARD_STRONG_RE.test(title) || RESUME_COMPETITION_RE.test(title) ? "竞赛" : "其他",
      title,
      role: period || "",
      action: "",
      rawText: scanLines.slice(index, Math.min(scanLines.length, index + 3)).join("\n"),
      artifactUrl: ""
    });
  });
  return entries.slice(0, 36);
};
const collectResumeTargetRoles = (text = "", entries = []) => {
  const roles = [];
  const addRole = (raw = "") => {
    String(raw || "").split(/[、,，;；/｜|]+/).forEach((part) => {
      const value = part
        .replace(/\([^)]*\)|（[^）]*）/g, "")
        .replace(/\s*(?:20\d{2}|19\d{2})(?:[./\-年].*)?$/, "")
        .replace(/\s*[·｜|].*$/, "")
        .replace(/\s+/g, " ")
        .trim();
      if (value.length < 2 || value.length > 30) return;
      if (/^(?:本科|硕士|博士|大一|大二|大三|大四|立即到岗|随时到岗|面议|不限)$/.test(value)) return;
      if (!roles.includes(value)) roles.push(value);
    });
  };
  const labeled = String(text || "").match(/(?:求职意向|目标岗位|应聘岗位|意向岗位|期望岗位|应聘职位|target\s*role|career\s*goal)\s*[：:]\s*([^\n]{2,80})/i);
  if (labeled) addRole(labeled[1]);
  entries.forEach((entry) => {
    if (entry.type === "实习实践") {
      addRole(entry.role);
      if (RESUME_ROLE_RE.test(entry.title) && !RESUME_ORG_RE.test(entry.title)) addRole(entry.title);
    }
  });
  if (roles.length < 3) {
    const pattern = /(?:AI|算法|数据|商业|产品|运营|市场|内容|用户|增长|软件|后端|前端|全栈|测试|嵌入式|硬件|机械|电气|自动化|金融|投研|审计|财务|会计|法务|合规|人力|招聘|教师|教研|临床|医药|新媒体|品牌|公关|销售)[\u4e00-\u9fa5A-Za-z0-9/+]{0,12}(?:实习生|工程师|研究员|分析师|经理|专员|顾问|助理|设计师|运营|管培生|教师|助教|审计师)/g;
    [...String(text || "").matchAll(pattern)].forEach((match) => addRole(match[0]));
  }
  return roles.slice(0, 8);
};
const extractResumeProfile = (rawText = "") => {
  const text = cleanupResumeText(rawText);
  const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
  const educationBlock = extractResumeEducationBlock(lines);
  const educationLines = (educationBlock || lines.slice(0, 28).join("\n")).split("\n").map((line) => line.trim()).filter(Boolean);
  let school = extractResumeLabeledValue(lines, "毕业院校|就读院校|所在院校|学校名称|学校|院校|school|institution", 64);
  if (!school) {
    school = PROFILE_KNOWN_UNIVERSITIES.find((name) => lines.slice(0, 30).some((line) => line.includes(name))) || "";
  }
  if (!school) {
    const line = lines.slice(0, 35).find((item) => /(?:大学(?!生)|学院(?!生)|university|college|institute)/i.test(item) && !/实习|工作|公司|项目经历|求职意向|期望岗位|竞赛|比赛|大赛|获奖|一等奖|二等奖|三等奖/i.test(item) && item.length <= 80);
    if (line) {
      const cleaned = cleanResumeField(line, 72);
      school = cleaned.match(/([\u4e00-\u9fffA-Za-z·&]{2,30}(?:大学(?!生)|学院(?!生)|University|College|Institute))/i)?.[1] || cleaned;
    }
  }
  let major = extractResumeLabeledValue(lines, "所学专业|本科专业|主修专业|专业|major", 48);
  if (!major) {
    const scope = text.slice(0, 12000);
    major = PROFILE_KNOWN_MAJORS.find((name) => scope.includes(name)) || "";
  }
  let degree = extractResumeLabeledValue(lines, "最高学历|学历|学位|degree", 12);
  const degreeScope = educationBlock || lines.slice(0, 24).join("\n");
  degree = /博士|ph\.?d|doctor/i.test(degree || degreeScope) ? "博士"
    : /硕士|研究生|master|msc|mba/i.test(degree || degreeScope) ? "硕士"
      : /本科|学士|bachelor|undergraduate/i.test(degree || degreeScope) ? "本科"
        : "";
  let graduation = "";
  const graduationLabel = text.match(/(?:预计毕业(?:时间|年月|日期)?|毕业(?:时间|年月|日期)|graduation(?:\s*date)?|expected\s+graduation)\s*[：:|\-]?\s*([^\n]{4,36})/i);
  if (graduationLabel) graduation = parseResumeDate(graduationLabel[1], { allowYearMonth: true });
  if (!graduation) {
    const dateScope = educationLines.filter((line) => /大学|学院|本科|硕士|bachelor|master|university|college|教育/i.test(line)).join("\n");
    graduation = extractResumeMonthRangeEnd(dateScope);
  }
  let grade = "";
  const gradeMatch = text.match(/(?:^|[\s｜|])(大一|大二|大三|大四|freshman|sophomore|junior|senior)(?:$|[\s｜|])/i);
  if (gradeMatch) {
    const map = { freshman: "大一", sophomore: "大二", junior: "大三", senior: "大四" };
    grade = map[gradeMatch[1].toLowerCase()] || gradeMatch[1];
  } else if (graduation && degree === "本科") {
    const current = new Date();
    const currentYear = current.getFullYear();
    const graduationYear = Number(graduation.slice(0, 4));
    const diff = graduationYear - currentYear;
    grade = diff >= 4 ? "大一" : diff === 3 ? "大二" : diff === 2 ? "大三" : diff >= 0 ? "大四" : "";
  }
  const birthdayMatch = text.match(/(?:出生日期|出生年月日|出生年月|生日|date\s+of\s+birth|dob|birthday)\s*[：:|\-]?\s*((?:19|20)\d{2}\s*[年./\-]\s*\d{1,2}\s*月?\s*[./\-]?\s*\d{1,2}\s*日?)/i);
  const birthday = birthdayMatch ? parseResumeDate(birthdayMatch[1], { notFuture: true }) : "";
  const birthdayPartial = Boolean(birthdayMatch) && !birthday;
  const hours = text.match(/(?:每周可投入|每周投入|周可投入|weekly\s+hours(?:\s+available)?|hours\s+per\s+week)\s*[：:|\-]?\s*(\d+(?:\.\d+)?)\s*(?:小时|h|hrs?)/i)?.[1];
  const entries = extractResumeEntries(text);
  return {
    text,
    school: school || "",
    major: major || "",
    grade: grade || "",
    graduation: graduation || "",
    degree: degree || "",
    birthday: birthday || "",
    birthdayPartial,
    hours: hours ? `${hours} 小时` : "",
    entries,
    targetRoles: collectResumeTargetRoles(text, entries)
  };
};
const searchProfileAutocomplete = (kind, query, allowEmpty = false) => {
  const source = PROFILE_AUTOCOMPLETE_INDEX[kind] || [];
  const normalized = normalizeAutocompleteText(query);
  if (!normalized) {
    if (!allowEmpty) return [];
    return PROFILE_AUTOCOMPLETE_DEFAULTS[kind]
      .map((name) => source.find((item) => item.name === name))
      .filter(Boolean);
  }
  return source
    .map((item) => {
      const nameIndex = normalizeAutocompleteText(item.name).indexOf(normalized);
      const searchIndex = item.searchText.indexOf(normalized);
      if (nameIndex < 0 && searchIndex < 0) return null;
      return {
        item,
        score: nameIndex === 0 ? 0 : nameIndex > 0 ? 10 + nameIndex : 30 + searchIndex
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.score - b.score || a.item.sourceIndex - b.item.sourceIndex)
    .slice(0, 8)
    .map(({ item }) => item);
};
const closeProfileAutocomplete = (input) => {
  const menu = input?.closest("[data-autocomplete-field]")?.querySelector("[data-autocomplete-menu]");
  if (!menu) return;
  menu.hidden = true;
  menu.innerHTML = "";
  menu._items = [];
  menu.dataset.active = "-1";
  input.setAttribute("aria-expanded", "false");
  input.removeAttribute("aria-activedescendant");
};
const renderProfileAutocomplete = (input, allowEmpty = false) => {
  const field = input?.closest("[data-autocomplete-field]");
  const menu = field?.querySelector("[data-autocomplete-menu]");
  if (!menu) return;
  const query = input.value.trim();
  if (!query && !allowEmpty) {
    closeProfileAutocomplete(input);
    return;
  }
  const kind = input.dataset.autocompleteType;
  const items = searchProfileAutocomplete(kind, query, allowEmpty);
  menu._items = items;
  menu.dataset.active = "-1";
  input.removeAttribute("aria-activedescendant");
  if (!items.length) {
    menu.innerHTML = query.length > 1 ? `<div class="autocomplete-empty">没有匹配项，可直接使用当前输入</div>` : "";
    menu.hidden = !menu.innerHTML;
    input.setAttribute("aria-expanded", String(!menu.hidden));
    return;
  }
  menu.innerHTML = items.map((item, index) => {
    const meta = kind === "universities"
      ? [item.city || item.region || "地区待补充", "本科"].join(" · ")
      : [item.category, item.code].filter(Boolean).join(" · ");
    return `<button class="autocomplete-option" id="${menu.id}-option-${index}" type="button" role="option" aria-selected="false" data-autocomplete-value="${escapeHtml(item.name)}"><span><b>${escapeHtml(item.name)}</b><small>${escapeHtml(meta)}</small></span></button>`;
  }).join("");
  menu.hidden = false;
  input.setAttribute("aria-expanded", "true");
};
const chooseProfileAutocomplete = (input, option) => {
  if (!input || !option) return;
  input.value = option.dataset.autocompleteValue || "";
  input.dispatchEvent(new Event("input", { bubbles: true }));
  closeProfileAutocomplete(input);
  input.focus();
};
const setProfileAutocompleteActive = (input, nextIndex) => {
  const menu = input?.closest("[data-autocomplete-field]")?.querySelector("[data-autocomplete-menu]");
  const options = menu ? [...menu.querySelectorAll("[data-autocomplete-value]")] : [];
  if (!options.length) return false;
  const bounded = (nextIndex + options.length) % options.length;
  options.forEach((option, index) => option.setAttribute("aria-selected", String(index === bounded)));
  menu.dataset.active = String(bounded);
  input.setAttribute("aria-activedescendant", options[bounded].id);
  options[bounded].scrollIntoView({ block: "nearest" });
  return true;
};
const selectOptions = (values, current, allLabel = "全部") => [
  `<option value="all" ${current === "all" ? "selected" : ""}>${allLabel}</option>`,
  ...values.map((value) => {
    const [key, label] = Array.isArray(value) ? value : [value, value];
    return `<option value="${escapeHtml(key)}" ${current === key ? "selected" : ""}>${escapeHtml(label)}</option>`;
  })
].join("");

const moduleHeader = (kicker, title, sub, extra = "") => `
  <header class="module-header">
    <div><span>${kicker}</span><h1>${title}</h1><p>${sub}</p></div>
    ${extra ? `<div class="module-header-actions">${extra}</div>` : ""}
  </header>`;
const libraryCategoryTabs = (active) => `
  <div class="catalog-tabs library-category-tabs">
    <a href="#jobs" data-page="jobs" class="${active === "jobs" ? "active" : ""}" ${active === "jobs" ? 'aria-current="page"' : ""}>岗位库</a>
    <a href="#abroad" data-page="abroad" class="${active === "abroad" ? "active" : ""}" ${active === "abroad" ? 'aria-current="page"' : ""}>留学库</a>
    <a href="#comps" data-page="comps" class="${active === "comps" ? "active" : ""}" ${active === "comps" ? 'aria-current="page"' : ""}>竞赛库</a>
  </div>`;
const profileCourseSectionMarkup = () => `
  <section class="profile-choice-section" data-profile-course-section>
    <div class="profile-choice-head">
      <div><span>STEP 02 · COURSES</span><h3>选择已修或正在修的课程</h3><p>从专业推荐中选择，也可以搜索全部课程或手动添加。</p></div>
      <em data-profile-course-count>0 门</em>
    </div>
    <div class="profile-choice-recommended"><span>专业培养方案</span><div data-profile-course-recommendations></div></div>
    <details class="profile-choice-catalog">
      <summary><span><b>从课程库中补充</b><small>搜索全部课程，或手动补录后进入核对</small></span><i data-lucide="chevron-down"></i></summary>
      <label class="profile-choice-search">搜索课程<input type="search" data-profile-course-search placeholder="输入课程名称"></label>
      <div class="profile-choice-groups" data-profile-course-catalog></div>
      <div class="profile-choice-custom"><input type="text" data-profile-custom-course placeholder="没有找到？手动输入课程名称"><button class="button" type="button" data-add-profile-course>添加课程</button></div>
    </details>
    <div class="profile-course-import">
      <div class="profile-course-import-head"><div><span>批量导入</span><b>从培养方案导入课程</b></div><button class="button" type="button" data-action="import-course-plan"><i data-lucide="file-up"></i>选择培养方案文件</button><input type="file" accept=".pdf,.doc,.docx,.csv,.txt,.md" data-course-import-file hidden></div>
      <textarea class="profile-course-import-text" data-course-import-text placeholder="也可以粘贴培养方案里的课程列表，每行一门课程。"></textarea>
      <div class="profile-course-import-foot"><small data-course-import-status>支持 PDF / Word / TXT / MD / CSV，识别后进入核对。</small><button class="button primary" type="button" data-action="parse-course-import">解析并核对</button></div>
    </div>
    <div class="profile-choice-selected"><span>已录入课程</span><div data-profile-course-selected></div></div>
    <div class="profile-choice-tools"><button class="button" type="button" data-action="clear-profile-courses">清空已录入课程</button></div>
  </section>`;
const profileSkillCategoryOptions = () => {
  const counts = new Map();
  [...PROFILE_SKILL_BY_ID.values()].forEach((skill) => {
    const category = skill.category || "其他";
    counts.set(category, (counts.get(category) || 0) + 1);
  });
  const total = [...counts.values()].reduce((sum, count) => sum + count, 0);
  return `<option value="all" ${profileSkillCategory === "all" ? "selected" : ""}>全部分类（${total}）</option>`
    + [...counts.entries()].map(([category, count]) => `<option value="${escapeHtml(category)}" ${profileSkillCategory === category ? "selected" : ""}>${escapeHtml(category)}（${count}）</option>`).join("");
};
const profileSkillSectionMarkup = () => `
  <section class="profile-choice-section" data-profile-skill-section>
    <div class="profile-choice-head">
      <div><span>STEP 03 · SKILLS</span><h3>选择你已经掌握或正在学习的技能</h3><p>技能独立于课程，可多选；有课程依据的技能会自动优先出现。</p></div>
      <em data-profile-skill-count>0 项</em>
    </div>
    <div class="profile-choice-recommended"><span>推荐技能</span><div data-profile-skill-recommendations></div></div>
    <section class="profile-skill-library" data-profile-skill-library>
      <div class="profile-skill-library-head">
        <div><b>全部技能</b></div>
        <em data-profile-skill-catalog-count aria-live="polite">${PROFILE_SKILL_BY_ID.size} 项</em>
      </div>
      <div class="profile-skill-toolbar">
        <label class="profile-choice-search">搜索技能<input type="search" data-profile-skill-search placeholder="输入技能名称或方向"></label>
        <label class="profile-skill-category">分类筛选<select data-profile-skill-category>${profileSkillCategoryOptions()}</select></label>
      </div>
      <div class="profile-skill-catalog" data-profile-skill-catalog></div>
    </section>
    <div class="profile-choice-selected"><span>已选技能</span><div data-profile-skill-selected></div></div>
    <div class="profile-choice-tools"><button class="button" type="button" data-action="clear-profile-skills">清空已选技能</button></div>
  </section>`;

const statTile = (value, label, note, tone = "") => `
  <div class="stat-tile ${tone}"><b>${value}</b><span>${label}</span>${note ? `<small>${note}</small>` : ""}</div>`;

const maskEvidenceText = (value = "") => String(value)
  .replace(/1[3-9]\d{9}/g, "手机号已隐藏")
  .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "邮箱已隐藏")
  .replace(/\b\d{17}[\dXx]\b/g, "证件号已隐藏");

const allEvidenceRecords = () => {
  const records = new Map();
  evidenceItems.forEach((item) => records.set(item.id, item));
  return [...records.values()];
};

const detectEvidenceType = (text = "") => {
  const value = String(text);
  const scores = [
    ["竞赛", /竞赛|比赛|获奖|一等奖|二等奖|三等奖|铜奖|决赛|金奖|银奖/],
    ["科研", /科研|论文|文献|课题|实验报告|课题组|导师|研究/],
    ["实习实践", /实习|兼职|任职|工作经历|教育机构|家教|助教|支教|公司/],
    ["项目", /项目|开发|系统|小程序|网站|应用|自研|课程设计|课设/],
    ["课程作业", /课程作业|期末作业|课程论文|实验报告|报告|课堂|作业/]
  ].map(([type, pattern]) => ({
    type,
    score: (value.match(new RegExp(pattern.source, "g")) || []).length
  })).sort((a, b) => b.score - a.score);
  return scores[0].score ? scores[0].type : "其他";
};

const detectEvidenceSkills = (text = "") => {
  const value = String(text);
  const hints = [
    [/竞品分析|竞品调研/, "竞品分析"],
    [/市场调研|用户调研|问卷|访谈|走访/, "市场/用户调研"],
    [/营销|推广|投放/, "市场营销"],
    [/数据分析|数据清洗|统计|趋势图|pandas|excel/i, "数据分析"],
    [/Java|Python|JavaScript|前端|后端|代码|编程/i, "程序设计基础"],
    [/MySQL|SQL|数据库/i, "关系型数据库与SQL"],
    [/接口|API|联调/i, "API设计与联调"],
    [/论文|文献|综述|学术写作/, "学术写作与文献综述"],
    [/公众号|排版|栏目|新媒体/, "新媒体运营"],
    [/文案|写作|编辑/, "文案写作"],
    [/课程设计|课设|项目/, "项目管理"],
    [/教学|教案|讲课|授课|课程/, "教学设计"],
    [/报告|汇报|答辩|展示/, "逻辑表达与演讲"],
    [/团队|小组|协作|沟通/, "团队协作与沟通"],
    [/公众号|文档|表格|办公/, "办公自动化"]
  ];
  return hints.filter(([pattern]) => pattern.test(value)).map(([, skill]) => skill);
};

const extractEvidenceRole = (text = "") => {
  const value = String(text);
  const direct = value.match(/(?:我|本人)(?:主要)?(?:负责|承担|担任)([^，。；;\n]{2,40})/);
  if (direct) return `${direct[0].startsWith("本人") ? "本人负责" : "负责"}${direct[1].trim()}`;
  const independent = value.match(/独立完成([^，。；;\n]{2,40})/);
  if (independent) return `独立完成${independent[1].trim()}`;
  const leader = value.match(/作为([^，。；;\n]{2,24})/);
  return leader ? `作为${leader[1].trim()}` : "";
};

const extractEvidenceBullets = (text = "") => {
  const lines = String(text)
    .split(/[。！？\n]+/)
    .map((line) => line.trim().replace(/^(?:我|本人)(?:主要)?/, "").trim())
    .filter((line) => line.length >= 8)
    .slice(0, 3);
  const bullets = [...lines];
  while (bullets.length < 2) bullets.push("[待补充] 请写清你承担的角色与关键动作");
  return bullets;
};

const buildEvidenceAnalysis = (text = "", options = {}) => {
  const source = maskEvidenceText(text);
  const existing = options.existing || null;
  const manualType = options.type || "";
  const scenarioMatch = EVIDENCE_SCENARIOS
    .map((scenario) => ({
      scenario,
      score: scenario.kw.filter((keyword) => source.toLowerCase().includes(keyword.toLowerCase())).length
    }))
    .sort((a, b) => b.score - a.score)[0];
  const scenario = scenarioMatch?.score ? scenarioMatch.scenario : null;
  const detectedType = existing?.type || manualType || scenario?.detectedType || detectEvidenceType(source);
  const named = source.match(/《([^》]+)》/)?.[1];
  const firstClause = source.split(/[。！？\n]/)[0].replace(/^(?:我|本人)(?:主要)?/, "").trim().slice(0, 24);
  const fallbackTitle = named ? `${named}成果整理` : firstClause || `${detectedType}成果草稿`;
  const project = scenario?.project || {};
  const bullets = existing?.action
    ? existing.action.split(/\r?\n/).filter(Boolean)
    : scenario?.bullets?.length
      ? scenario.bullets
      : extractEvidenceBullets(source);
  const skills = [...new Set([
    ...(existing?.suggestedSkills || []),
    ...(project.skills || []),
    ...detectEvidenceSkills(source)
  ])].slice(0, 6);
  const roleHint = existing?.role
    || extractEvidenceRole(source)
    || scenario?.bullets?.find((line) => /负责|独立|作为/.test(line))
    || "";
  return {
    source,
    title: existing?.title || project.name || fallbackTitle,
    detectedType,
    skills,
    roles: existing?.roles || project.roles || "通用能力证明 · 可用于简历、面试与申请材料",
    bullets,
    gaps: scenario?.gaps || [
      "补充个人角色与具体动作",
      "如有真实数据，请补充规模、数量或结果；未实测请保留待补充",
      "添加一项可核验材料：链接、截图、报告或证书编号"
    ],
    hidden: scenario?.hidden || "把经历整理成“角色 + 动作 + 成果”后，可复用到简历、面试和申请材料。没有实测的数据请保留待补充，不要编造。",
    roleHint,
    matched: scenario?.kw.filter((keyword) => source.toLowerCase().includes(keyword.toLowerCase())) || []
  };
};

const buildEvidenceDraft = (result, existing = null) => ({
  title: existing?.title || result.title,
  type: existing?.type || result.detectedType,
  role: existing?.role || result.roleHint || "",
  action: existing?.action || result.bullets.join("\n"),
  materialsText: existing?.materialsText || (evidenceAttachedFile ? `已附加材料：${evidenceAttachedFile}` : ""),
  truthConfirmed: Boolean(existing?.verified)
});

const evidenceTypeSelection = () => evidenceDraft?.type
  || (evidenceTypeOverride ? evidenceSelectedType : detectEvidenceType(evidenceRawText));

const evidenceStatusState = () => {
  if (evidenceBusy) return { text: "正在识别", className: "status-pill blue" };
  if (evidenceResult) {
    return evidenceResultSaved
      ? { text: "已写入档案", className: "status-pill green" }
      : { text: "草稿待确认", className: "status-pill amber" };
  }
  return { text: "等待生成", className: "status-pill" };
};

const evidenceStepsMarkup = () => {
  const steps = [
    ["原始采集", "粘贴或上传课程、项目、竞赛与实习材料"],
    ["识别归类", "建议经历类型、能力与适用方向"],
    ["包装草稿", "拆成角色、动作与成果，不直接改库"],
    ["确认入库", "核对草稿、补证据并本人确认"]
  ];
  const activeStep = evidenceBusy ? 2 : evidenceResult ? (evidenceResultSaved ? 0 : 4) : 1;
  return `<ol class="evidence-steps" data-evidence-steps aria-label="经历工坊四步流程">${steps.map(([title, note], index) => {
    const step = index + 1;
    const done = evidenceBusy
      ? step < 2
      : Boolean(evidenceResult) && (step < 4 || (step === 4 && evidenceResultSaved));
    const active = activeStep === step;
    return `<li class="evidence-step ${done ? "done" : ""} ${active ? "active" : ""}" ${active ? 'aria-current="step"' : ""}>
      <span>${done ? "✓" : step}</span>
      <div><b>${title}</b><small>${note}</small></div>
    </li>`;
  }).join("")}</ol>`;
};

const evidenceInsightMarkup = () => {
  if (evidenceBusy) {
    return `<div class="evidence-thinking" role="status" aria-live="polite">
      <span><i data-lucide="sparkles"></i></span>
      <b>正在识别经历类型与适用方向</b>
      <p>读取原文，拆出角色、动作与成果，再生成可编辑草稿。</p>
      <div class="evidence-thinking-bar"><i></i></div>
    </div>`;
  }
  if (!evidenceResult || !evidenceDraft) {
    return `<div class="evidence-stage-empty" data-evidence-empty>
      <span><i data-lucide="wand-sparkles"></i></span>
      <b>从一段真实经历开始</b>
      <p>粘贴原始材料，或从左侧选择一个示例。生成后先看建议，再决定是否写入档案。</p>
    </div>`;
  }
  const result = evidenceResult;
  const draft = evidenceDraft;
  const skills = result.skills?.length ? result.skills : ["待识别能力"];
  const bullets = result.bullets?.length ? result.bullets : [draft.action || "[待补充] 请写清角色、动作与真实结果"];
  return `<div class="evidence-suggestion" data-evidence-result>
    <div class="evidence-suggestion-meta">
      <span>${escapeHtml(result.detectedType)}</span>
      <em class="${evidenceResultSaved ? "is-saved" : ""}">${evidenceResultSaved ? "已写入档案" : "尚未写入档案"}</em>
    </div>
    <h3>${escapeHtml(draft.title || result.title)}</h3>
    ${result.aiFraming ? `<p class="evidence-ai-framing">${escapeHtml(result.aiFraming)}</p>` : ""}
    <div class="evidence-insight-facts">
      <div><span>适用方向</span><b>${escapeHtml(result.roles)}</b></div>
      <div><span>识别能力</span><div class="evidence-skill-list">${skills.map((skill) => `<span class="skill-chip">${escapeHtml(skill)}</span>`).join("")}</div></div>
    </div>
    <section class="evidence-insight-section">
      <h4>角色 + 动作 + 成果</h4>
      <ul>${bullets.map((line) => `<li>${escapeHtml(line)}</li>`).join("")}</ul>
    </section>
    <section class="evidence-insight-section evidence-gap-section">
      <h4>建议补强</h4>
      <ul>${result.gaps.map((gap) => `<li>${escapeHtml(gap)}</li>`).join("")}</ul>
    </section>
    ${result.matched?.length ? `<details class="evidence-reason"><summary>查看识别依据</summary><p>命中关键词：${escapeHtml(result.matched.join("、"))}</p></details>` : ""}
    <details class="evidence-reason"><summary>这条经历可以怎么用</summary><p>${escapeHtml(result.hidden)}</p></details>
  </div>`;
};

const evidenceEditorMarkup = () => {
  if (!evidenceResult || !evidenceDraft) return "";
  const currentType = evidenceDraft.type || evidenceResult.detectedType;
  return `<section class="evidence-editor" id="evidence-editor" aria-labelledby="evidence-editor-title">
    <div class="evidence-editor-head">
      <div><span>04 · CONFIRM</span><h2 id="evidence-editor-title">确认入库</h2><p>核对名称、角色与成果；把占位内容换成真实数据后再保存。</p></div>
      <span class="${evidenceStatusState().className}">${evidenceStatusState().text}</span>
    </div>
    <form class="evidence-editor-form" data-evidence-editor-form novalidate>
      <label>经历名称<input data-evidence-draft="title" value="${escapeHtml(evidenceDraft.title || "")}" placeholder="例如：本地奶茶品牌竞品分析与渠道策略"></label>
      <label>经历类型<select data-evidence-draft="type">${EVIDENCE_TYPES.map((type) => `<option value="${type}" ${currentType === type ? "selected" : ""}>${type}</option>`).join("")}</select></label>
      <label class="evidence-span-2">个人角色<input data-evidence-draft="role" value="${escapeHtml(evidenceDraft.role || "")}" placeholder="例如：4 人小组调研负责人 / 独立完成后端接口与数据库设计"></label>
      <label class="evidence-span-2">动作与成果<textarea data-evidence-draft="action" rows="5" placeholder="一条一行，写清你做了什么、交付了什么、真实结果是什么。">${escapeHtml(evidenceDraft.action || "")}</textarea></label>
      <label class="evidence-span-2">补充证据材料 <small>选填，每行一项</small><textarea data-evidence-draft="materialsText" rows="2" placeholder="GitHub 仓库链接、在线演示地址、报告名称、获奖证书编号或证明材料说明">${escapeHtml(evidenceDraft.materialsText || "")}</textarea></label>
      <label class="evidence-truth evidence-span-2"><input type="checkbox" data-evidence-draft="truthConfirmed" ${evidenceDraft.truthConfirmed ? "checked" : ""}><span>我已核对上述内容，确认本人角色与经历真实；未实测的数据已保留为待补充。</span></label>
      <p class="evidence-form-error evidence-span-2" data-evidence-form-error role="alert" hidden></p>
      <div class="evidence-editor-actions evidence-span-2">
        <button class="button primary" type="submit" data-action="evidence-save">${evidenceResultSaved ? "已写入档案，修改后可更新" : evidenceTargetId ? "确认修改并更新" : "确认并写入档案"} <i data-lucide="check"></i></button>
        <button class="button" type="button" data-evidence-view-saved>查看已存经历 <i data-lucide="arrow-right"></i></button>
      </div>
    </form>
  </section>`;
};

const evidenceLibraryMarkup = () => {
  const records = allEvidenceRecords();
  const targetAction = profileIsReset
    ? `<button class="button" type="button" data-page="profile"><i data-lucide="user-round-pen"></i>完善基础档案</button>`
    : `<button class="button" type="button" data-page="preview"><i data-lucide="file-check-2"></i>查看档案预览</button>`;
  return `<div class="evidence-library-head">
      <div><span>EVIDENCE ARCHIVE</span><h2>已存入档案的经历</h2><p>${records.length ? `已收录 ${records.length} 段，其中 ${records.filter((item) => item.verified).length} 段已由本人核验。` : "还没有确认入库的经历，完成上方草稿核对后会出现在这里。"}</p></div>
      ${targetAction}
    </div>
    ${records.length ? `<div class="evidence-saved-list">${records.map((item) => `
      <article class="evidence-saved-row">
        <span class="evidence-saved-type">${escapeHtml(item.type || "其他")}</span>
        <div><b>${escapeHtml(item.title)}</b><small>${escapeHtml(item.role || item.action || item.source || (item.verified ? "已写入档案" : "待核对"))}</small></div>
        <em><i data-lucide="badge-check"></i>${item.verified ? "已核验" : "待核验"}</em>
        <button class="evidence-edit-button" type="button" data-evidence-edit="${escapeHtml(item.id)}" aria-label="编辑 ${escapeHtml(item.title)}"><i data-lucide="pencil"></i></button>
      </article>`).join("")}</div>` : ""}`;
};

const evidenceWorkshopMarkup = () => {
  const records = allEvidenceRecords();
  const status = evidenceStatusState();
  const activeType = evidenceTypeSelection();
  const rawValue = evidenceRawText;
  return `
    ${evidenceStepsMarkup()}
    <div class="evidence-workbench">
      <section class="evidence-pane evidence-source-pane" aria-labelledby="evidence-source-title">
        <div class="evidence-pane-head">
          <div><span>01 · RAW MATERIAL</span><h2 id="evidence-source-title">原始材料</h2></div>
          <span class="status-pill">保存时脱敏</span>
        </div>
        <label class="evidence-field">关联已有经历
          <select data-evidence-target>
            <option value="">另起一份新经历（确认后入库）</option>
            ${records.map((item) => `<option value="${escapeHtml(item.id)}" ${item.id === evidenceTargetId ? "selected" : ""}>${escapeHtml(item.title)} · ${escapeHtml(item.type || "其他")}</option>`).join("")}
          </select>
        </label>
        <label class="evidence-field">
          <span>原始经历 <em data-evidence-char-count>${rawValue.trim().length} 字</em></span>
          <textarea class="prototype-textarea" data-evidence-raw maxlength="4000" aria-invalid="false" placeholder="贴上你的自研项目、竞赛获奖、实习复盘、课程设计或实验报告内容…">${escapeHtml(rawValue)}</textarea>
        </label>
        <div class="evidence-type-field">
          <span>经历类型 <small>可自动识别，也可手动指定</small></span>
          <div class="chip-row">${EVIDENCE_TYPES.map((type) => `<button class="filter-chip ${activeType === type ? "active" : ""}" type="button" data-evidence-type="${type}" aria-pressed="${activeType === type}">${type}</button>`).join("")}</div>
        </div>
        <div class="upload-strip evidence-upload">
          <i data-lucide="paperclip"></i>
          <span data-evidence-file-label>${escapeHtml(evidenceAttachedFile || "上传报告、作品截图或项目材料")}</span>
          <button class="text-button" type="button" data-action="upload-evidence" aria-label="上传报告、作品截图或项目材料">选择文件</button>
        </div>
        <input type="file" accept=".pdf,.doc,.docx,.txt,.md,.png,.jpg,.jpeg" data-evidence-file hidden>
        <div class="evidence-examples">
          <div class="evidence-examples-head"><span>快速示例</span><small>点选后可继续修改原文</small></div>
          <div class="evidence-example-list">
            ${EVIDENCE_SCENARIOS.map((scenario) => `<button class="evidence-scenario-chip ${evidenceScenarioId === scenario.id ? "active" : ""}" type="button" data-evidence-scenario="${scenario.id}" aria-pressed="${evidenceScenarioId === scenario.id}">${escapeHtml(scenario.chip)}</button>`).join("")}
          </div>
        </div>
        <div class="evidence-engine-options" role="radiogroup" aria-label="经历分析方式">
          <span>分析方式</span>
          <label><input type="radio" name="evidence-engine" value="rule" data-evidence-engine ${evidenceEngine === "rule" ? "checked" : ""}><b>规则识别</b><small>本地即时</small></label>
          <label><input type="radio" name="evidence-engine" value="qwen" data-evidence-engine ${evidenceEngine === "qwen" ? "checked" : ""}><b>AI 深度整理</b><small>本机服务可用时</small></label>
        </div>
        <button class="button primary full evidence-generate-button" type="button" data-action="evidence-generate" ${evidenceBusy ? "disabled" : ""}>
          ${evidenceBusy ? "正在识别与整理…" : "识别并生成包装草稿"} <i data-lucide="${evidenceBusy ? "sparkles" : "wand-sparkles"}"></i>
        </button>
        <p class="evidence-source-note">生成阶段只产出建议草稿，不会自动写入档案。</p>
      </section>
      <section class="evidence-pane evidence-insight-pane" aria-labelledby="evidence-insight-title">
        <div class="evidence-pane-head">
          <div><span>02 — 03 · RECOGNIZE & DRAFT</span><h2 id="evidence-insight-title">建议草稿</h2></div>
          <span class="${status.className}" data-evidence-status>${status.text}</span>
        </div>
        <div data-evidence-insight>${evidenceInsightMarkup()}</div>
      </section>
    </div>
    <div data-evidence-editor-host>${evidenceEditorMarkup()}</div>
    <section class="evidence-library" id="evidence-library" data-evidence-library aria-live="polite">${evidenceLibraryMarkup()}</section>`;
};

const countryLabel = (code) => COUNTRY_LABELS[code] || code || "地区待定";
const jobDegree = (job) => {
  const labels = { bachelor: "本科", master: "硕士", doctor: "博士" };
  return labels[job.degree] || job.degree || "学历待核验";
};
const jobTypeBucket = (job) => {
  const type = String(job.recruitmentType || "");
  if (type.includes("实习")) return "intern";
  if (type.includes("社招")) return "social";
  if (type.includes("校招") || type.includes("应届")) return "campus";
  return "other";
};
const jobSalary = (job) => job.salary?.raw || "薪资未公开";
const jobSkillNames = (job) => (job.skills || []).map((skill) => SKILL_NAME_BY_ID.get(skill.skillId) || skill.skillId);
const jobSearchText = (job) => [
  job.title, job.org, job.orgLabel, job.category, job.subCategory, job.industry,
  ...(job.locations || []), ...jobSkillNames(job), ...(job.majors || [])
].filter(Boolean).join(" ").toLowerCase();
const programSearchText = (program, university) => [
  program.titleZh, program.titleEn, university?.nameZh, university?.nameEn,
  ABROAD_DISCIPLINE_LABELS[program.discipline], ...(program.coreModules || [])
].filter(Boolean).join(" ").toLowerCase();
const catalogueSourceLabel = (program) => String(program.sourceType || "").startsWith("wechat") ? "小程序公开目录 · 要求以官网为准" : "官方目录收录 · 要求待核验";
const catalogueIelts = (program) => String(program.ieltsDetail || program.ielts || "").split("|")[0].match(/\d+(?:\.\d+)?/)?.[0] || "";
const catalogueStatus = (program) => /暂停|停办|停招|已关闭|无招生/.test(program.status || "") ? "暂停招生" : /正常|在招|开放/.test(program.status || "") ? "正常招生" : program.status ? String(program.status).slice(0, 6) : "正常招生";
const programDeadline = (program) => (program.rounds || []).map((round) => round.deadline).filter(Boolean).sort()[0] || "";
const programBudgetWan = (program) => program.estTotalRmbPerYear == null ? null : program.estTotalRmbPerYear / 10000;
const CATALOG_TODAY = new Date("2026-12-08T00:00:00+08:00").getTime();
const jobSalaryBand = (job) => {
  const monthly = job.salary?.monthlyMax ?? job.salary?.monthlyMin;
  if (monthly == null) return "unknown";
  if (monthly < 5000) return "lt5k";
  if (monthly < 10000) return "5to10k";
  if (monthly < 20000) return "10to20k";
  return "ge20k";
};

const filteredJobCatalog = () => {
  const state = catalogState.jobs;
  const query = state.q.trim().toLowerCase();
  const selectedDirection = state.category === "all" ? null : jobDirectionGroups().find((group) => group.id === state.category) || null;
  const rows = CATALOG.jobs.filter((job) => {
    if (state.category !== "all" && (!selectedDirection || !selectedDirection.raw.has(job.category))) return false;
    if (state.direction !== "all" && window.CC?.jobFamilyOf?.(job)?.directionId !== state.direction) return false;
    if (state.type !== "all" && jobTypeBucket(job) !== state.type) return false;
    if (state.city !== "all" && !(job.locations || []).includes(state.city)) return false;
    if (state.company !== "all" && job.org !== state.company) return false;
    if (state.degree !== "all" && (job.degree || "unknown") !== state.degree) return false;
    if (state.industry !== "all" && (job.industry || "unknown") !== state.industry) return false;
    if (state.source !== "all" && (job.citation?.trustTier || "unknown") !== state.source) return false;
    if (state.salary !== "all" && jobSalaryBand(job) !== state.salary) return false;
    if (state.graduation !== "all" && !(job.hardGate?.graduationYears || []).map(String).includes(state.graduation)) return false;
    if (state.status !== "all" && (job.sourceSnapshot?.status || "unknown") !== state.status) return false;
    if (state.companyType !== "all" && (job.companyType || "unknown") !== state.companyType) return false;
    return !query || jobSearchText(job).includes(query);
  });
  return rows.sort((a, b) => {
    if (state.sort === "salary") return (b.salary?.monthlyMax || 0) - (a.salary?.monthlyMax || 0);
    if (state.sort === "company") return String(a.org || "").localeCompare(String(b.org || ""), "zh-CN");
    return String(b.sourceSnapshot?.snapshotAt || b.snapshotDate || "").localeCompare(String(a.sourceSnapshot?.snapshotAt || a.snapshotDate || ""));
  });
};

const filteredProgramCatalog = () => {
  const state = catalogState.abroad;
  const query = state.q.trim().toLowerCase();
  return CATALOG.programs.filter((program) => !program.wechatKey).map((program) => ({
    program,
    university: UNIVERSITY_BY_ID.get(program.universityId)
  })).filter(({ program, university }) => {
    if (state.region.length && !state.region.includes(university?.region)) return false;
    if (state.university.length && !state.university.includes(program.universityId)) return false;
    if (state.discipline !== "all" && program.discipline !== state.discipline) return false;
    if (state.budget !== "all" && (program.estTotalRmbPerYear || Infinity) > Number(state.budget)) return false;
    if (state.language !== "all" && program.langPolicy !== state.language) return false;
    if (state.prerequisite !== "all" && program.prereqMode !== state.prerequisite) return false;
    if (state.ielts !== "all") {
      const limit = Number(state.ielts);
      if (program.langPolicy === "required_at_submit" && (program.ieltsOverall || Infinity) > limit) return false;
    }
    if (state.deadline !== "all") {
      const deadline = programDeadline(program);
      if (!deadline) return false;
      const days = Math.ceil((new Date(`${deadline}T23:59:59+08:00`).getTime() - CATALOG_TODAY) / 86400000);
      if (days < 0 || days > Number(state.deadline)) return false;
    }
    return !query || programSearchText(program, university).includes(query);
  });
};

const catalogPager = (kind, page, totalPages, start, end, total) => `
  <div class="catalog-pager">
    <span>${total ? `${start + 1}–${end}` : "0–0"} / ${total}</span>
    <div>
      <button type="button" data-catalog-step="prev" data-catalog-kind="${kind}" aria-label="上一页" ${page <= 1 ? "disabled" : ""}><i data-lucide="chevron-left"></i></button>
      <button type="button" data-catalog-step="next" data-catalog-kind="${kind}" aria-label="下一页" ${page >= totalPages ? "disabled" : ""}><i data-lucide="chevron-right"></i></button>
    </div>
  </div>`;

const jobCatalogRow = (job, matchNote = "") => {
  const logo = JOB_LOGOS[job.org];
  const location = job.locations?.[0] || "地点待定";
  const skills = jobSkillNames(job).slice(0, 4);
  const computedNote = matchNote || (!profileIsReset ? (() => {
    const result = engineJobMatch(job.id);
    return result ? `匹配 ${Math.round(Number(result.match.matchScore) || 0)}` : "";
  })() : "");
  return `<button class="module-row job-card" type="button" aria-haspopup="dialog" data-job-id="${escapeHtml(job.id)}" aria-label="查看 ${escapeHtml(job.org)} ${escapeHtml(job.title)}">
    <span class="entity-logo ${logo ? "" : "monogram"}">${logo ? `<img src="${logo}" alt="${escapeHtml(job.org)}">` : `<b>${escapeHtml(job.org.slice(0, 1))}</b>`}</span>
    <div class="module-row-main"><b>${escapeHtml(job.title)}</b><span>${escapeHtml(job.org)} · ${escapeHtml(location)} · ${escapeHtml(job.recruitmentType || "招聘")} · ${escapeHtml(jobSalary(job))}</span><small>${escapeHtml(job.industry || job.category || "行业待核验")} · ${jobDegree(job)}${skills.length ? ` · ${escapeHtml(skills.join(" / "))}` : ""}</small></div>
    <em>${escapeHtml(computedNote || (profileIsReset ? "待匹配" : "查看"))}</em><span class="row-action" aria-hidden="true"><i data-lucide="arrow-up-right"></i></span>
  </button>`;
};

const programCatalogRow = (program, university) => {
  const crest = UNIVERSITY_CRESTS[university?.nameZh];
  return `<button class="module-row program-card" type="button" aria-haspopup="dialog" data-program-id="${escapeHtml(program.id)}" aria-label="查看 ${escapeHtml(university?.nameZh || "学校")} ${escapeHtml(program.titleZh || program.titleEn)}">
    <span class="entity-logo crest ${crest ? "" : "monogram"}">${crest ? `<img src="${crest}" alt="${escapeHtml(university?.nameZh || "")}">` : `<b>${escapeHtml((university?.nameZh || "项").slice(0, 1))}</b>`}</span>
    <div class="module-row-main"><b>${escapeHtml(program.titleZh || program.titleEn)}</b><span>${escapeHtml(university?.nameZh || "学校待补充")} · ${escapeHtml(ABROAD_DISCIPLINE_LABELS[program.discipline] || program.discipline || "方向待核验")}</span><small>${countryLabel(university?.countryCode)} · ${program.durationMonths || "—"} 个月 · ${programBudgetWan(program) == null ? "预算待核验" : `约 ¥${programBudgetWan(program).toFixed(1)}万/年`}${programDeadline(program) ? ` · 截止 ${escapeHtml(programDeadline(program))}` : ""} · ${escapeHtml(ABROAD_PREREQ_LABELS[program.prereqMode] || program.prereqMode || "先修待核验")}</small></div>
    <em>${program.ieltsOverall ? `IELTS ${program.ieltsOverall}` : "语言待核验"}</em><span class="row-action" aria-hidden="true"><i data-lucide="arrow-up-right"></i></span>
  </button>`;
};
const unifiedProgramRow = (program, university, matchNote = "") => {
  const school = university?.nameZh || program.schoolZh || "学校待补充";
  const ielts = catalogueIelts(program);
  const discipline = ABROAD_DISCIPLINE_LABELS[program.discipline] || program.discipline || "方向待核验";
  const duration = program.duration || (program.durationMonths ? `${program.durationMonths} 个月` : "学制待核验");
  const tuition = program.tuition || (program.tuitionCurrency && program.tuitionAmount ? `${program.tuitionCurrency} ${Number(program.tuitionAmount).toLocaleString("en-US")}` : "学费待核验");
  return `<button class="module-row program-card catalogue-program-card" type="button" aria-haspopup="dialog" data-program-id="${escapeHtml(program.id)}" aria-label="查看 ${escapeHtml(school)} ${escapeHtml(program.titleZh || program.titleEn)}">
    <span class="entity-logo monogram"><b>${escapeHtml(school.slice(0, 1))}</b></span>
    <div class="module-row-main"><b>${escapeHtml(program.titleZh || program.titleEn)}</b><span>${escapeHtml(school)} · ${escapeHtml(discipline)}</span><small>${escapeHtml(program.country || countryLabel(university?.countryCode))} · ${escapeHtml(tuition)} · ${escapeHtml(duration)}${ielts ? ` · IELTS ${escapeHtml(ielts)}` : ""}</small></div>
    <em>${escapeHtml(matchNote || catalogueStatus(program))}</em><span class="row-action" aria-hidden="true"><i data-lucide="arrow-up-right"></i></span>
  </button>`;
};

const universityCatalogRow = (university) => {
  const crest = UNIVERSITY_CRESTS[university.nameZh];
  return `<button class="module-row program-card" type="button" aria-haspopup="dialog" data-university-id="${escapeHtml(university.id)}" aria-label="查看 ${escapeHtml(university.nameZh)}">
    <span class="entity-logo crest ${crest ? "" : "monogram"}">${crest ? `<img src="${crest}" alt="${escapeHtml(university.nameZh)}">` : `<b>${escapeHtml(university.nameZh.slice(0, 1))}</b>`}</span>
    <div class="module-row-main"><b>${escapeHtml(university.nameZh)}</b><span>${escapeHtml(university.nameEn)}</span><small>${countryLabel(university.countryCode)} · ${escapeHtml(university.city || "")} · ${escapeHtml(university.qsBand || "QS 待核验")}</small></div>
    <em>学校</em><span class="row-action" aria-hidden="true"><i data-lucide="arrow-up-right"></i></span>
  </button>`;
};

const recommendationTokens = (value = "") => {
  const text = String(value || "").normalize("NFKC").toLowerCase();
  const tokens = new Set((text.match(/[a-z][a-z0-9+#.-]{1,}/g) || []).filter((token) => token.length >= 2));
  (text.match(/[\u4e00-\u9fff]{2,}/g) || []).forEach((chunk) => {
    if (chunk.length <= 6) tokens.add(chunk);
    for (let index = 0; index < chunk.length - 1; index += 1) tokens.add(chunk.slice(index, index + 2));
  });
  return tokens;
};
const recommendationTokenOverlap = (left, right) => {
  let count = 0;
  left.forEach((token) => {
    if (token.length >= 2 && right.has(token)) count += 1;
  });
  return count;
};
const recommendationRoleName = (value = "") => String(value || "")
  .replace(/\s*·\s*(?:19|20)\d{2}.*$/, "")
  .replace(/^(?:时间|角色)\s*[:：]\s*/, "")
  .trim();
const recommendationContext = () => {
  const source = profileDraft || profileBasics || resumeProfileHints || {};
  const evidence = typeof allEvidenceRecords === "function" ? allEvidenceRecords() : [];
  const evidenceRoles = evidence
    .filter((item) => item.type === "实习实践" || item.type === "项目")
    .map((item) => recommendationRoleName(item.role))
    .filter(Boolean);
  const targetRoles = [...new Set([...(resumeProfileHints?.targetRoles || []), ...evidenceRoles])].filter(Boolean).slice(0, 10);
  const selectedSkills = [...selectedProfileSkills.values()].map((skill) => skill.name);
  const evidenceSkills = evidence.flatMap((item) => item.suggestedSkills || []);
  const skills = [...new Set([
    ...(profileDraft?.skills || []),
    ...selectedSkills,
    ...(resumeProfileHints?.skills || []),
    ...evidenceSkills
  ].filter(Boolean))];
  const evidenceText = [
    resumeProfileHints?.evidenceText || "",
    ...evidence.map((item) => `${item.type || ""} ${item.title || ""} ${item.role || ""} ${item.action || ""}`)
  ].join("\n").slice(0, 6000);
  const major = source.major || "";
  const majorInfo = profileMajorInfo(major);
  return {
    major,
    majorInfo,
    family: majorInfo?.family || "",
    grade: source.grade || "",
    graduation: source.graduation || "",
    degree: source.degree || "",
    targetRoles,
    skills,
    evidence,
    evidenceText,
    hasData: Boolean(major || targetRoles.length || skills.length || evidence.length)
  };
};
const recommendationContextKey = (context, scope) => JSON.stringify([
  scope,
  context.major,
  context.family,
  context.targetRoles,
  context.skills,
  context.evidenceText.slice(0, 800)
]);
const jobRecommendationCache = new Map();
const recommendJobs = (limit = 4) => {
  const context = recommendationContext();
  const key = recommendationContextKey(context, "jobs");
  let result = jobRecommendationCache.get(key);
  if (!result) {
    const profileSkillNames = new Set(context.skills.map((skill) => profileCourseKey(skill)));
    const majorTokens = recommendationTokens(`${context.major} ${context.majorInfo?.category || ""}`);
    const roleSignals = context.targetRoles.map((role) => ({ role, tokens: recommendationTokens(role) }));
    const rows = CATALOG.jobs.map((job) => {
      const title = String(job.title || "");
      const titleKey = profileCourseKey(title);
      const titleTokens = recommendationTokens(title);
      let score = 0;
      const reasons = [];
      let roleHit = "";
      roleSignals.forEach(({ role, tokens }) => {
        const roleKey = profileCourseKey(role);
        const overlap = recommendationTokenOverlap(tokens, titleTokens);
        if ((roleKey && (titleKey.includes(roleKey) || roleKey.includes(titleKey))) || overlap >= 2) {
          score = Math.max(score, 38 + Math.min(12, overlap * 4));
          roleHit = roleHit || role;
        }
      });
      if (roleHit) reasons.push(`简历岗位：${roleHit}`);
      const skills = jobSkillNames(job);
      const skillHits = skills.filter((skill) => profileSkillNames.has(profileCourseKey(skill)));
      if (skillHits.length) {
        score += Math.min(24, skillHits.length * 8);
        reasons.push(`技能命中：${skillHits.slice(0, 2).join(" / ")}`);
      }
      if (context.family && (job.majors || []).includes(context.family)) {
        score += 16;
        reasons.push("专业方向匹配");
      }
      const jobTokens = recommendationTokens(`${job.title} ${job.category || ""} ${job.subCategory || ""} ${jobSearchText(job)}`);
      const majorOverlap = recommendationTokenOverlap(majorTokens, jobTokens);
      if (majorOverlap >= 2) score += Math.min(12, majorOverlap * 2);
      return { job, score: Math.min(98, score), reasons };
    });
    const personalized = context.hasData && rows.some((item) => item.score > 0);
    rows.sort((left, right) => right.score - left.score || Number(right.job.salary?.monthlyMax || 0) - Number(left.job.salary?.monthlyMax || 0));
    result = {
      context,
      personalized,
      items: rows.slice(0, Math.max(limit, 4))
    };
    jobRecommendationCache.set(key, result);
  }
  return { ...result, items: result.items.slice(0, limit) };
};
const selectedTargetJob = () => selectedTargetJobId ? CATALOG.jobs.find((job) => job.id === selectedTargetJobId) || null : null;
const ABROAD_FAMILY_DISCIPLINES = {
  cs: ["cs_ai", "data_ba", "ee_info"],
  math_phys: ["data_ba", "cs_ai", "econ_fin"],
  chinese_hist: ["edu_hum_soc", "media_art_design"],
  econ_fin: ["econ_fin", "data_ba", "mgmt_mkt"],
  mgmt_acct: ["mgmt_mkt", "data_ba", "econ_fin"],
  law_pub: ["law_policy"],
  med_pharm: ["med_ph_pharm"],
  mech_aero: ["mech_robo", "ee_info"],
  mat_chem: ["mat_chem_bio"],
  env_energy: ["civil_arch_env", "mat_chem_bio"],
  civil_geo: ["civil_arch_env"],
  bio_agri: ["mat_chem_bio"],
  fl_trans: ["edu_hum_soc"],
  media_art: ["media_art_design"],
  edu_psych: ["edu_hum_soc"],
  ee_auto: ["ee_info", "mech_robo"]
};
const ABROAD_INTEREST_RULES = [
  ["cs_ai", /人工智能|机器学习|深度学习|大模型|算法|计算机|编程|python|pytorch/i],
  ["data_ba", /数学建模|统计|数据分析|商业分析|量化|运筹|数据库|sql|数据科学/i],
  ["econ_fin", /金融|投资|证券|基金|会计|审计|经济|税务|保险/i],
  ["mgmt_mkt", /市场|营销|运营|品牌|管理|供应链|电商|用户增长/i],
  ["law_policy", /法学|法律|合规|公共政策|知识产权|国际关系/i],
  ["med_ph_pharm", /医学|临床|药学|护理|公共卫生|康复/i],
  ["mech_robo", /机械|机器人|自动化|车辆|模具|智能制造/i],
  ["ee_info", /电子|电气|通信|信号|微电子|嵌入式|硬件/i],
  ["civil_arch_env", /土木|建筑|城乡规划|环境|能源|双碳|交通/i],
  ["mat_chem_bio", /材料|化学|化工|生物|食品|生命科学/i],
  ["media_art_design", /传媒|新闻|传播|设计|视觉|广告|影视|艺术/i],
  ["edu_hum_soc", /教育|心理|文学|语言|翻译|历史|哲学|文化/i]
];
let unifiedAdviceProgramsCache = null;
const unifiedAdvicePrograms = () => {
  if (unifiedAdviceProgramsCache) return unifiedAdviceProgramsCache;
  const byId = new Map();
  CATALOG.programs.filter((program) => !program.wechatKey).forEach((program) => {
    byId.set(program.id, { program, university: UNIVERSITY_BY_ID.get(program.universityId) });
  });
  CATALOGUE_PROGRAMS.forEach((program) => {
    if (byId.has(program.id)) return;
    byId.set(program.id, {
      program,
      university: UNIVERSITY_BY_ID.get(program.universityId) || {
        nameZh: program.schoolZh || "学校待补充",
        nameEn: program.schoolEn || "",
        countryCode: program.countryCode || "",
        region: program.region || ""
      }
    });
  });
  unifiedAdviceProgramsCache = [...byId.values()];
  return unifiedAdviceProgramsCache;
};
const inferAbroadInterests = (text = "") => {
  const value = String(text || "");
  return new Set(ABROAD_INTEREST_RULES.filter(([, pattern]) => pattern.test(value)).map(([discipline]) => discipline));
};
const abroadRecommendationCache = new Map();
const recommendAbroadPrograms = (limit = 4) => {
  const context = recommendationContext();
  const key = recommendationContextKey(context, "abroad");
  let result = abroadRecommendationCache.get(key);
  if (!result) {
    const preferred = new Set(ABROAD_FAMILY_DISCIPLINES[context.family] || []);
    const interests = inferAbroadInterests(`${context.major} ${context.evidenceText} ${context.skills.join(" ")}`);
    const majorTokens = recommendationTokens(`${context.major} ${context.majorInfo?.category || ""}`);
    const rows = unifiedAdvicePrograms().map(({ program, university }) => {
      const text = [
        program.titleZh, program.titleEn, program.schoolZh, university?.nameZh,
        ABROAD_DISCIPLINE_LABELS[program.discipline], program.overview, program.cscseMajor,
        ...(program.coreModules || [])
      ].filter(Boolean).join(" ");
      let score = 0;
      const reasons = [];
      if (preferred.has(program.discipline)) {
        score += 38;
        reasons.push("专业方向匹配");
      }
      if (interests.has(program.discipline)) {
        score += 24;
        reasons.push("经历/竞赛相关");
      }
      const overlap = recommendationTokenOverlap(majorTokens, recommendationTokens(text));
      if (overlap >= 2) {
        score += Math.min(18, overlap * 2);
        reasons.push("课程背景吻合");
      }
      if (!program.isSuspended && !/暂停|停办|停招/.test(program.status || "")) score += 8;
      const deadline = programDeadline(program) || program.deadline || "";
      const deadlineTime = Date.parse(`${deadline}T23:59:59+08:00`);
      if (Number.isFinite(deadlineTime) && deadlineTime >= Date.now()) score += 4;
      return { program, university, score: Math.min(98, score), reasons };
    });
    const activeRows = rows.filter((item) => !item.program.isSuspended && !/暂停|停办|停招/.test(item.program.status || ""));
    const pool = activeRows.length ? activeRows : rows;
    const personalized = context.hasData && pool.some((item) => item.score > 0);
    pool.sort((left, right) => right.score - left.score || String(programDeadline(right.program) || "").localeCompare(String(programDeadline(left.program) || "")));
    result = {
      context,
      personalized,
      items: pool.slice(0, Math.max(limit, 4))
    };
    abroadRecommendationCache.set(key, result);
  }
  return { ...result, items: result.items.slice(0, limit) };
};
const GROWTH_STUDY_CATALOG = GROWTH_RESOURCE_DATA.selfStudyCatalog || {};
const GROWTH_LEARNING_RESOURCES = GROWTH_RESOURCE_DATA.learningResources || {};
const GROWTH_PRACTICE_PROJECTS = Array.isArray(GROWTH_RESOURCE_DATA.practiceProjects) ? GROWTH_RESOURCE_DATA.practiceProjects : [];
const growthSkillName = (skillId) => SKILL_NAME_BY_ID.get(skillId) || PROFILE_SKILL_BY_ID.get(skillId)?.name || skillId;
const growthSkillIdsForContext = (context) => {
  const ids = new Set();
  selectedProfileCourses.forEach((course) => (course.teaches || []).forEach((id) => ids.add(id)));
  const names = new Set(context.skills.map((skill) => profileCourseKey(skill)));
  SKILL_NAME_BY_ID.forEach((name, id) => {
    if (names.has(profileCourseKey(name))) ids.add(id);
  });
  PROFILE_SKILL_BY_ID.forEach((skill, id) => {
    if (names.has(profileCourseKey(skill.name))) ids.add(id);
  });
  return ids;
};
const growthSelfStudyFor = (skillId) => {
  if (GROWTH_STUDY_CATALOG[skillId]) return GROWTH_STUDY_CATALOG[skillId];
  const name = growthSkillName(skillId);
  const doc = GROWTH_LEARNING_RESOURCES[skillId];
  return {
    bilibili: [{
      title: `B 站体系课检索：${name} 从入门到项目实战`,
      author: "B站公开课",
      hours: "10–20h",
      focus: "核心概念精讲 + 真实案例实操",
      url: `https://search.bilibili.com/all?keyword=${encodeURIComponent(`${name} 教程 实战`)}`
    }],
    officialDoc: doc ? { label: doc[0], url: doc[1] } : {
      label: `GitHub 开源实战检索（${name}）`,
      url: `https://github.com/search?q=${encodeURIComponent(name)}&type=repositories`
    },
    selfProject: {
      title: `独立自研「${name}」可验证实战作品`,
      whyHiringLikes: "用真实输入、边界测试与可复现交付物证明能力，而不是只写“熟悉”。",
      deliverables: ["可公开访问的仓库或作品链接", "实测结果与复现 README"]
    }
  };
};
const growthJobResourcePlan = (context, job) => {
  if (!job) return null;
  const jobSkillIds = [...(job.skills || [])]
    .sort((left, right) => Number(right.weight || 0) - Number(left.weight || 0))
    .map((item) => item.skillId)
    .filter(Boolean);
  const knownSkills = growthSkillIdsForContext(context);
  const missingSkillIds = jobSkillIds.filter((id) => !knownSkills.has(id));
  const focusSkillIds = (missingSkillIds.length ? missingSkillIds : jobSkillIds).slice(0, 3);
  const courseItems = [];
  const officialDocs = [];
  const selfProjects = [];
  const seenCourses = new Set();
  focusSkillIds.forEach((skillId) => {
    const study = growthSelfStudyFor(skillId);
    (study.bilibili || []).slice(0, 1).forEach((course) => {
      if (!course?.title || !course?.url || seenCourses.has(course.url)) return;
      seenCourses.add(course.url);
      courseItems.push({ ...course, skillId, skillName: growthSkillName(skillId) });
    });
    if (study.officialDoc?.url && !officialDocs.some((doc) => doc.url === study.officialDoc.url)) {
      officialDocs.push({ ...study.officialDoc, skillId, skillName: growthSkillName(skillId) });
    }
    if (study.selfProject?.title && !selfProjects.some((project) => project.title === study.selfProject.title)) {
      selfProjects.push({ ...study.selfProject, skillId, skillName: growthSkillName(skillId) });
    }
  });
  const practiceProjects = GROWTH_PRACTICE_PROJECTS
    .map((project) => {
      const matches = (project.skills || []).filter((skillId) => jobSkillIds.includes(skillId));
      if (!matches.length) return null;
      const missingMatches = matches.filter((skillId) => missingSkillIds.includes(skillId));
      return {
        ...project,
        matches,
        score: matches.length * 10 + missingMatches.length * 5,
        url: `https://github.com/${project.repo}`
      };
    })
    .filter(Boolean)
    .sort((left, right) => right.score - left.score || Number(left.hours || 99) - Number(right.hours || 99))
    .slice(0, 2);
  return {
    job,
    missingSkillNames: missingSkillIds.map(growthSkillName).slice(0, 4),
    focusSkillNames: focusSkillIds.map(growthSkillName),
    courseItems: courseItems.slice(0, 3),
    officialDocs: officialDocs.slice(0, 2),
    selfProjects: selfProjects.slice(0, 2),
    practiceProjects
  };
};
const jobGrowthResourcesMarkup = (context) => {
  const jobResult = recommendJobs(1);
  const job = selectedTargetJob() || jobResult.items[0]?.job;
  const plan = growthJobResourcePlan(context, job);
  if (!plan) return "";
  const projectItems = [
    ...plan.selfProjects.map((project) => ({ ...project, kind: "自研项目", url: "" })),
    ...plan.practiceProjects.map((project) => ({
      title: project.repo,
      whyHiringLikes: project.change,
      deliverables: [project.proof],
      kind: `开源实战 · 约 ${project.hours || "?"} 小时`,
      meta: [project.license, project.setup].filter(Boolean).join(" · "),
      url: project.url
    }))
  ].slice(0, 3);
  return `<details class="roadmap-growth-panel" open>
    <summary><span><b>能力提升 · 项目与网课</b><small>围绕 ${escapeHtml(plan.job.org)} · ${escapeHtml(plan.job.title)} 的技能要求</small></span><em>${plan.missingSkillNames.length ? `优先补 ${plan.missingSkillNames.length} 项` : "强化岗位优势"}</em></summary>
    <div class="roadmap-growth-body">
      ${plan.focusSkillNames.length ? `<div class="roadmap-growth-focus"><span>${plan.missingSkillNames.length ? "优先补齐" : "重点强化"}</span><div>${plan.focusSkillNames.map((name) => `<span class="skill-chip">${escapeHtml(name)}</span>`).join("")}</div></div>` : ""}
      <div class="roadmap-growth-columns">
        <section class="roadmap-growth-column">
          <div class="roadmap-growth-column-head"><span>ONLINE COURSES</span><h3>推荐网课</h3></div>
          <div class="roadmap-course-list">
            ${plan.courseItems.map((course) => `<a class="roadmap-course-item" href="${escapeHtml(course.url)}" target="_blank" rel="noopener noreferrer"><span><b>${escapeHtml(course.title)}</b><small>${escapeHtml([course.author, course.hours, course.focus].filter(Boolean).join(" · "))}</small></span><i data-lucide="arrow-up-right" aria-hidden="true"></i></a>`).join("")}
          </div>
          ${plan.officialDocs.length ? `<div class="roadmap-doc-links"><span>官方文档</span>${plan.officialDocs.map((doc) => `<a href="${escapeHtml(doc.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(doc.label)}</a>`).join("")}</div>` : ""}
        </section>
        <section class="roadmap-growth-column">
          <div class="roadmap-growth-column-head"><span>PROJECT PRACTICE</span><h3>实战项目</h3></div>
          <div class="roadmap-project-list">
            ${projectItems.map((project) => `<article class="roadmap-project-item"><span>${escapeHtml(project.kind)}${project.meta ? ` · ${escapeHtml(project.meta)}` : ""}</span><b>${project.url ? `<a href="${escapeHtml(project.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(project.title)}</a>` : escapeHtml(project.title)}</b><p>${escapeHtml(project.whyHiringLikes || "")}</p>${(project.deliverables || []).length ? `<small>交付：${escapeHtml(project.deliverables.filter(Boolean).join(" · "))}</small>` : ""}</article>`).join("")}
          </div>
        </section>
      </div>
    </div>
  </details>`;
};
const recommendationTagsMarkup = (context) => {
  const tags = [
    context.major ? `专业：${context.major}` : "",
    context.targetRoles[0] ? `岗位：${context.targetRoles[0]}` : "",
    ...context.skills.slice(0, 3)
  ].filter(Boolean).slice(0, 6);
  return tags.length ? `<div class="recommendation-tags">${tags.map((tag) => `<span class="skill-chip">${escapeHtml(tag)}</span>`).join("")}</div>` : "";
};
const jobRecommendationMarkup = () => {
  const result = recommendJobs(3);
  return `<section class="module-panel recommendation-panel" data-library-recommendation="jobs">
    <div class="panel-top"><div class="recommendation-heading"><span class="recommendation-icon"><i data-lucide="sparkles" aria-hidden="true"></i></span><div><h2>${result.personalized ? "根据你的简历推荐岗位" : "岗位推荐"}</h2></div></div><span class="status-pill ${result.personalized ? "green" : ""}">${result.personalized ? "已按简历匹配" : "待导入简历"}</span></div>
    <p class="recommendation-copy">${result.personalized ? "已按岗位名称、技能与专业方向排序。" : "导入简历后按岗位、技能与专业匹配；当前展示可浏览岗位。"}</p>
    ${recommendationTagsMarkup(result.context)}
    <div class="recommendation-list">${result.items.map((item) => jobCatalogRow(item.job, item.score ? `匹配 ${item.score}` : "")).join("")}</div>
  </section>`;
};
const abroadRecommendationMarkup = () => {
  const result = recommendAbroadPrograms(3);
  return `<section class="module-panel recommendation-panel" data-library-recommendation="abroad">
    <div class="panel-top"><div class="recommendation-heading"><span class="recommendation-icon"><i data-lucide="graduation-cap" aria-hidden="true"></i></span><div><h2>${result.personalized ? "根据专业与经历推荐项目" : "留学项目推荐"}</h2></div></div><span class="status-pill ${result.personalized ? "green" : ""}">${result.personalized ? "已按档案匹配" : "待导入简历"}</span></div>
    <p class="recommendation-copy">${result.personalized ? "已按专业、课程、竞赛与项目经历排序。" : "导入简历后按专业、竞赛与项目经历匹配；当前展示可浏览项目。"}</p>
    ${recommendationTagsMarkup(result.context)}
    <div class="recommendation-list">${result.items.map((item) => unifiedProgramRow(item.program, item.university, item.score ? `匹配 ${item.score}` : "")).join("")}</div>
  </section>`;
};
const PROFILE_GRADE_NUMBER = { 大一: 1, 大二: 2, 大三: 3, 大四: 4 };
const thirdSaturdayOfDecember = (year) => {
  const first = new Date(year, 11, 1);
  const offset = first.getDay() === 6 ? 0 : 6 - first.getDay();
  return new Date(year, 11, 1 + offset + 14, 23, 59, 59);
};
const profileTimeContext = () => {
  const source = profileDraft || profileBasics || resumeProfileHints || {};
  const now = new Date();
  const academicStartYear = now.getMonth() >= 8 ? now.getFullYear() : now.getFullYear() - 1;
  let grade = source.grade || "";
  let graduationYear = Number(String(source.graduation || "").slice(0, 4)) || 0;
  if (!graduationYear && PROFILE_GRADE_NUMBER[grade]) graduationYear = academicStartYear + (5 - PROFILE_GRADE_NUMBER[grade]);
  if (!grade && graduationYear) {
    const diff = graduationYear - now.getFullYear();
    grade = diff >= 4 ? "大一" : diff === 3 ? "大二" : diff === 2 ? "大三" : diff === 1 ? "大四" : "已毕业";
  }
  return {
    grade: grade || "大三",
    gradeKnown: Boolean(grade || graduationYear),
    graduationYear: graduationYear || academicStartYear + 2
  };
};
const pathDateText = (date) => `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, "0")}.${String(date.getDate()).padStart(2, "0")}`;
const pathMonthText = (date) => `${date.getFullYear()} · ${date.getMonth() + 1} 月`;
const pathDaysLeft = (date) => {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const target = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  return Math.max(0, Math.round((target - today) / 86400000));
};
const pathTiming = (key) => {
  const now = new Date();
  const time = profileTimeContext();
  const grade = time.grade;
  const graduationYear = time.graduationYear;
  if (key === "baoyan") {
    const applicationYear = graduationYear - 1;
    const campStart = new Date(applicationYear, 4, 1, 23, 59, 59);
    const systemStart = new Date(applicationYear, 8, 1, 23, 59, 59);
    const systemEnd = new Date(applicationYear, 9, 25, 23, 59, 59);
    if (now > systemEnd) {
      return {
        closed: true, days: 0, event: "推免主流程已结束", window: `${applicationYear} 推免已结束`,
        stage: "不可行", sourceLabel: "推免服务系统年度窗口",
        copy: `${grade}阶段已错过 ${graduationYear} 届推免主流程，保研不再作为当前可执行路线。建议把精力转向就业、考研或留学。`
      };
    }
    const target = now < campStart ? campStart : now < systemStart ? systemStart : systemEnd;
    const event = now < campStart ? "夏令营报名" : now < systemStart ? "推免资格确认" : "推免服务系统填报";
    return {
      closed: false, days: pathDaysLeft(target), event, window: pathMonthText(target),
      stage: grade, sourceLabel: "推免服务系统年度窗口",
      copy: `当前按 ${grade} / ${graduationYear} 届计算，最近节点是${event}。排名、英语与科研竞赛材料需要提前准备。`
    };
  }
  if (key === "exam") {
    const examYear = graduationYear - 1;
    let examDate = thirdSaturdayOfDecember(examYear);
    if (examYear === 2026) examDate = new Date(2026, 11, 19, 23, 59, 59);
    const examEnd = new Date(examDate.getFullYear(), examDate.getMonth(), examDate.getDate() + 1, 23, 59, 59);
    const reviewEnd = new Date(graduationYear, 3, 30, 23, 59, 59);
    if (now > examEnd && now <= reviewEnd) {
      return {
        closed: false, days: pathDaysLeft(reviewEnd), event: "复试与调剂准备",
        window: `${graduationYear} · 3–4 月`, stage: grade,
        sourceLabel: "2027 研考日程：初试 2026.12.19–20；其他年级按 12 月第三个周六估算",
        copy: `${grade}阶段初试已结束，下一步转向复试、调剂材料与导师沟通。`
      };
    }
    const target = now <= examEnd ? examDate : thirdSaturdayOfDecember(graduationYear);
    const event = now <= examEnd ? "考研初试" : "下一周期初试";
    return {
      closed: false, days: pathDaysLeft(target), event, window: pathMonthText(target), stage: grade,
      sourceLabel: examYear === 2026 ? "研招网 2027 研考日程：2026.12.19–20" : "按近年 12 月第三个周末估算，以当年公告为准",
      copy: `${grade}阶段按 ${graduationYear} 届计算，最近硬节点是${event}。先锁定院校与专业课，再倒排复习节奏。`
    };
  }
  if (key === "abroad") {
    const start = new Date(graduationYear - 1, 8, 1, 23, 59, 59);
    const mainEnd = new Date(graduationYear, 1, 28, 23, 59, 59);
    const finalDate = new Date(graduationYear, 5, 30, 23, 59, 59);
    let target = start;
    let event = "网申主轮开启";
    if (now >= start && now <= mainEnd) {
      target = mainEnd;
      event = "网申主轮截止";
    } else if (now > mainEnd && now <= finalDate) {
      target = finalDate;
      event = "春季补申与滚动录取";
    }
    const closed = now > finalDate;
    return {
      closed, days: closed ? 0 : pathDaysLeft(target), event, window: pathMonthText(target), stage: grade,
      sourceLabel: "按目标入学年份估算，具体轮次以项目官网为准",
      copy: closed
        ? `${grade}阶段对应的 ${graduationYear} 入学申请周期已结束，可准备下一申请季。`
        : `${grade}阶段按 ${graduationYear} 入学季计算，先筛选仍开放且匹配先修要求的项目。`
    };
  }
  let target;
  let event;
  const gradeNumber = PROFILE_GRADE_NUMBER[grade] || 3;
  if (gradeNumber >= 4) {
    const springEnd = new Date(graduationYear, 2, 31, 23, 59, 59);
    const finalDate = new Date(graduationYear, 5, 30, 23, 59, 59);
    if (now <= springEnd) {
      target = springEnd;
      event = "春招补录与补投";
    } else if (now <= finalDate) {
      target = finalDate;
      event = "离校前补投";
    } else {
      return {
        closed: true, days: 0, event: "校招主周期已结束", window: `${graduationYear} 届校招已结束`, stage: grade,
        sourceLabel: "按毕业届别与常规校招节奏估算",
        copy: `${grade}阶段对应的 ${graduationYear} 届校招主周期已经结束，可以准备下一目标或先积累实践经历。`
      };
    }
  } else {
    target = new Date(now.getFullYear(), 2, 31, 23, 59, 59);
    if (target < now) target = new Date(now.getFullYear() + 1, 2, 31, 23, 59, 59);
    event = gradeNumber <= 2 ? "日常/暑期实习投递" : "暑期实习投递";
  }
  return {
    closed: false, days: pathDaysLeft(target), event, window: pathMonthText(target), stage: grade,
    sourceLabel: "按毕业届别与常规校招节奏估算",
    copy: `${grade}阶段先看可展示的项目和实习证据，再把经历按目标岗位 JD 对齐。`
  };
};
const pathRecommendation = (key) => {
  if (key === "abroad") {
    const result = recommendAbroadPrograms(3);
    const top = result.items[0];
    return {
      next: top ? "去留学库挑选 3 个匹配项目" : "去留学库建立冲稳保清单",
      nextNote: top
        ? `优先看 ${top.university?.nameZh || top.program.schoolZh || "匹配院校"} · ${top.program.titleZh || top.program.titleEn || "匹配项目"}，点击加入成长路线`
        : "打开留学库查看项目并加入成长路线"
    };
  }
  if (key === "job") {
    const result = recommendJobs(3);
    const targetJob = selectedTargetJob();
    const top = targetJob ? { job: targetJob, score: "" } : result.items[0];
    return {
      next: top ? `去岗位库匹配 ${top.job.title}` : "去岗位库挑选目标岗位",
      nextNote: top
        ? `首选 ${top.job.org} · ${top.job.title}${top.score ? `（匹配 ${top.score}）` : ""}，点击加入成长路线`
        : "打开岗位库查看岗位并加入成长路线"
    };
  }
  if (key === "exam") {
    return {
      next: "建立 3 所目标院校择校对比",
      nextNote: "冲 / 稳 / 保各 1 所，核对专业目录、复试线与考试科目，点击加入成长路线"
    };
  }
  const evidence = recommendationContext().evidence;
  const competitionCount = evidence.filter((item) => item.type === "竞赛").length;
  return {
    next: "核对排名、推免资格并整理奖项",
    nextNote: `已识别 ${competitionCount} 段竞赛经历；补齐奖项证书、科研证明与排名材料，点击加入成长路线`
  };
};
const getPathScenario = (key) => {
  const base = PATH_DIAGNOSIS[key];
  const timing = pathTiming(key);
  const recommendation = pathRecommendation(key);
  const context = recommendationContext();
  const score = timing.closed || !context.hasData
    ? "—"
    : String(Math.min(96, Number(base.score || 0) + (context.evidence.length ? 4 : 0) + (context.skills.length ? 2 : 0)));
  return {
    ...base,
    ...timing,
    score,
    title: timing.closed ? `${base.label}路线当前不可行` : base.title,
    copy: `${timing.copy}${timing.sourceLabel ? ` 口径：${timing.sourceLabel}。` : ""}`,
    next: recommendation.next,
    nextNote: recommendation.nextNote,
    nextPage: "roadmap",
    deadline: timing.event,
    deadlineNote: timing.closed ? timing.window : `${timing.window} · 剩 ${timing.days} 天`
  };
};
const pathCardMarkup = (key) => {
  const scenario = getPathScenario(key);
  const meta = {
    abroad: ["均分 · 语言 · 背景经历", "violet"],
    job: ["实习 · 项目 · 作品", "blue"],
    baoyan: ["排名 · 绩点 · 科研", "green"],
    exam: ["择校 · 科目 · 复试", "amber"]
  }[key];
  const active = selectedPaths.has(key);
  return `<button class="path-choice ${active ? "active" : ""} ${scenario.closed ? "unavailable" : ""}" type="button" data-path-choice="${key}" data-tone="${meta[1]}" aria-pressed="${active}" ${scenario.closed ? 'disabled aria-disabled="true"' : ""}>
    <span class="path-mark ${meta[1]}"></span><b>${escapeHtml(scenario.label)}</b><em>${scenario.closed ? "不可行" : `${scenario.days} 天`}</em><p>${escapeHtml(meta[0])}</p><small>${escapeHtml(scenario.event)}</small>
  </button>`;
};
const pathTimelineMarkup = (keys) => {
  const dates = keys
    .map((key) => ({ key, scenario: getPathScenario(key) }))
    .sort((left, right) => {
      if (left.scenario.closed !== right.scenario.closed) return left.scenario.closed ? 1 : -1;
      return left.scenario.days - right.scenario.days;
    });
  if (!dates.length) return `<div class="mini-timeline"><div><i></i><span><b>尚未选择路径</b><small>先选择至少一条关注路线</small></span></div></div>`;
  return `<div class="mini-timeline">${dates.map(({ scenario }, index) => `<div class="${index === 0 ? "done" : ""}"><i></i><span><b>${escapeHtml(scenario.label)} · ${escapeHtml(scenario.event)}</b><small>${scenario.closed ? escapeHtml(scenario.window) : `${escapeHtml(scenario.window)} · 剩 ${scenario.days} 天`}</small></span></div>`).join("")}</div>`;
};
const roadmapRouteOrder = () => {
  const available = [...selectedPaths].filter((key) => !getPathScenario(key).closed);
  if (!available.length) return [];
  const focused = roadmapFocusRoute && available.includes(roadmapFocusRoute) ? roadmapFocusRoute : "";
  const primary = available.includes(primaryPath) ? primaryPath : available[0];
  return [...new Set([focused, primary, ...available].filter(Boolean))];
};
const roadmapTasksFor = (key, scenario) => {
  const context = recommendationContext();
  const tasks = [];
  if (key === "job") {
    const result = recommendJobs(3);
    const targetJob = selectedTargetJob();
    const top = targetJob ? { job: targetJob, reasons: ["已在完整岗位工作台设为目标"] } : result.items[0];
    const topSkills = top ? jobSkillNames(top.job).slice(0, 6) : [];
    const missingSkills = topSkills.filter((skill) => !context.skills.some((item) => profileCourseKey(item) === profileCourseKey(skill))).slice(0, 2);
    tasks.push(
      {
        id: "job:target",
        title: top ? `锁定主投岗位：${top.job.org} · ${top.job.title}` : "在岗位库锁定 1 个主投岗位",
        detail: top?.reasons?.join(" · ") || "按岗位名称、技能与专业方向先做定向推荐。",
        tag: "本周"
      },
      {
        id: "job:evidence",
        title: missingSkills.length ? `补齐 ${missingSkills.join("、")} 的作品证据` : "对照 JD 补强 1 项项目或作品证据",
        detail: missingSkills.length ? "把最缺的技能放进一个可展示的小项目里。" : "优先使用已有课程、项目或实习，不重复造材料。",
        tag: "2 周内"
      },
      {
        id: "job:shortlist",
        title: "收藏 3 个梯度岗位并完成简历定向",
        detail: "冲刺 1 / 匹配 1 / 保底 1，按 JD 调整首屏项目与关键词。",
        tag: "本周"
      }
    );
  } else if (key === "abroad") {
    const result = recommendAbroadPrograms(3);
    const names = result.items.map((item) => `${item.university?.nameZh || item.program.schoolZh || "院校"} · ${item.program.titleZh || item.program.titleEn}`).slice(0, 3);
    tasks.push(
      {
        id: "abroad:shortlist",
        title: "在留学库锁定冲、稳、保各 1 个项目",
        detail: names.length ? `优先核对：${names.join("；")}` : "按地区、专业赛道、预算和语言要求筛选。",
        tag: "本周"
      },
      {
        id: "abroad:requirements",
        title: "核对语言、先修课与申请材料清单",
        detail: "先看项目详情中的 IELTS、先修要求、截止日期与留位费政策。",
        tag: "2 周内"
      },
      {
        id: "abroad:evidence",
        title: "把最相关的项目或竞赛整理成文书素材",
        detail: `当前已识别 ${context.evidence.length} 段经历，优先保留能证明专业能力的 2 段。`,
        tag: "本周"
      }
    );
  } else if (key === "exam") {
    tasks.push(
      {
        id: "exam:schools",
        title: "建立 3 所目标院校对比（冲 / 稳 / 保）",
        detail: "在下方填写目标院校，逐一核对专业目录、考试科目、近 3 年复试线与报录比。",
        tag: "本周"
      },
      {
        id: "exam:syllabus",
        title: "确认目标专业考试科目与参考书",
        detail: "以目标院校当年招生简章和研招网目录为准，避免照搬二手经验贴。",
        tag: "2 周内"
      },
      {
        id: "exam:schedule",
        title: `按 ${scenario.days} 天倒排复习节奏`,
        detail: `最近节点：${scenario.event}（${scenario.window}）。先保底一门优势科目，再补短板。`,
        tag: "持续"
      }
    );
  } else if (key === "baoyan") {
    const competitionCount = context.evidence.filter((item) => item.type === "竞赛").length;
    tasks.push(
      {
        id: "baoyan:rank",
        title: "确认专业排名与学院推免资格细则",
        detail: "核对绩点口径、英语门槛、综测加分与挂科限制。",
        tag: "本周"
      },
      {
        id: "baoyan:awards",
        title: "整理竞赛、科研、荣誉与证明材料",
        detail: `当前已识别 ${competitionCount} 段竞赛经历；补齐证书、截图、来源与个人贡献。`,
        tag: "本周"
      },
      {
        id: "baoyan:application",
        title: "按目标学院准备夏令营 / 预推免材料",
        detail: "把排名、科研兴趣、代表项目和推荐信放在同一份材料包里。",
        tag: "2 周内"
      }
    );
  }
  return tasks;
};
const examTargetsMarkup = () => `
  <div class="exam-school-grid" aria-label="考研目标院校">
    ${["冲刺", "稳妥", "保底"].map((label, index) => `<label><span>${label}</span><input type="text" data-exam-target="${index}" list="exam-school-options" value="${escapeHtml(examTargets[index] || "")}" placeholder="输入或选择学校" autocomplete="off"></label>`).join("")}
  </div>
  <datalist id="exam-school-options">${(PROFILE_AUTOCOMPLETE.universities || []).slice(0, 300).map((item) => `<option value="${escapeHtml(item.name)}"></option>`).join("")}</datalist>`;
const roadmapMarkup = () => {
  normalizeSelectedPathsForContext();
  const context = recommendationContext();
  const time = profileTimeContext();
  const routes = roadmapRouteOrder();
  if (!routes.length) {
    return `<div class="module-page">
      ${moduleHeader("GROWTH ROADMAP", "选择一条可执行路线", "当前选择的路线已结束或尚未选择，先回到路径与诊断选择一条现实可行方向。")}
      <section class="module-panel empty-state"><h2>还没有可执行的路线</h2><p>大四阶段保研推免主流程已结束，可以选择就业、考研或留学来生成计划。</p><button class="button primary" data-page="paths">回到路径与诊断</button></section>
    </div>`;
  }
  const routeMarkup = routes.map((key) => {
    const scenario = getPathScenario(key);
    const tasks = roadmapTasksFor(key, scenario);
    if (key === routes[0] && profileIsReset && context.hasData) {
      tasks.unshift({
        id: "shared:save-profile",
        title: "把简历信息保存为完整档案",
        detail: "补齐课程与技能后，岗位、留学与路径诊断会持续更新。",
        tag: "优先"
      });
    }
    const openLabel = key === "job" ? "打开岗位库" : key === "abroad" ? "打开留学库" : key === "exam" ? "填写择校" : "整理经历";
    return `<section class="roadmap-phase roadmap-route-plan ${roadmapFocusRoute === key ? "is-focused" : ""}" data-roadmap-route-plan="${key}" style="--plan-color:${scenario.color || "#205f4d"}">
      <div class="roadmap-route-head">
        <div><span>${escapeHtml(scenario.label)} · ${scenario.closed ? "不可行" : `${scenario.days} 天`}</span><h2>${escapeHtml(scenario.next)}</h2><p>${escapeHtml(scenario.nextNote)}</p></div>
        <button class="button roadmap-route-link" type="button" data-roadmap-open="${key}">${openLabel}</button>
      </div>
      ${tasks.map((task) => {
        const checked = roadmapDone.has(task.id);
        return `<label class="roadmap-task ${checked ? "done" : ""}"><input type="checkbox" data-roadmap-task="${escapeHtml(task.id)}" ${checked ? "checked" : ""}><span><b>${escapeHtml(task.title)}</b><small>${escapeHtml(task.detail)}</small></span><em>${escapeHtml(task.tag)}</em></label>`;
      }).join("")}
      ${key === "exam" ? examTargetsMarkup() : ""}
      ${key === "job" ? jobGrowthResourcesMarkup(context) : ""}
      ${key === "job" ? nativeRoadmapJobPanel() : ""}
    </section>`;
  }).join("");
  const tasks = routes.flatMap((key) => roadmapTasksFor(key, getPathScenario(key)));
  if (profileIsReset && context.hasData) {
    tasks.unshift({ id: "shared:save-profile" });
  }
  const pending = tasks.filter((task) => !roadmapDone.has(task.id)).length;
  const hours = Number(String((profileDraft || profileBasics || resumeProfileHints || {}).hours || "8").match(/\d+(?:\.\d+)?/)?.[0] || 8);
  const planned = Math.min(hours, Math.max(0.75, Math.round(pending * 0.75 * 10) / 10));
  return `<div class="module-page">
    ${moduleHeader("GROWTH ROADMAP", "我的成长路线", `${time.grade}${context.major ? ` · ${context.major}` : ""} · 按当前路线、年级与可用时间生成`, `<span class="status-pill green" data-roadmap-pending>本周 ${pending} 项</span>`)}
    <div class="roadmap-summary-band"><span>当前重点</span><b>${escapeHtml(routes.map((key) => getPathScenario(key).label).join(" / "))}</b><small>${escapeHtml(getPathScenario(routes[0]).next)}</small></div>
    <div class="module-grid roadmap-layout">
      <section class="module-panel roadmap-list">${routeMarkup}</section>
      <aside class="module-aside">
        <span class="aside-kicker">WEEKLY LOAD</span>
        <div class="big-progress"><b>${hours}h</b><span>本周可投入</span></div>
        <div class="info-rows compact"><div><span>已安排</span><b>${planned} 小时</b></div><div><span>建议上限</span><b>${Math.min(hours, 6)} 小时</b></div><div><span>优先路径</span><b>${escapeHtml(routes.map((key) => getPathScenario(key).label).join(" / "))}</b></div></div>
        <button class="button full" data-page="conflict">打开冲突海图 <i data-lucide="arrow-right"></i></button>
      </aside>
    </div>
  </div>`;
};

const normalizeSelectedPathsForContext = () => {
  const available = Object.keys(PATH_DIAGNOSIS).filter((key) => !getPathScenario(key).closed);
  const before = [...selectedPaths];
  [...selectedPaths].forEach((key) => {
    if (!available.includes(key)) selectedPaths.delete(key);
  });
  if (!selectedPaths.size && before.some((key) => !available.includes(key)) && available.length) {
    selectedPaths.add(available[0]);
    primaryPath = available[0];
  }
  if (!available.includes(primaryPath)) primaryPath = [...selectedPaths][0] || available[0] || "";
  return available;
};

const nativeProfileExtrasMarkup = () => {
  const legacy = engineStateFromVisual();
  const profile = legacy.profile || {};
  const slots = ["工作日白天", "工作日晚上", "周六白天", "周日白天", "周末晚上"];
  const selectedSlots = new Set(profile.availableSlots || []);
  const schedules = Array.isArray(profile.schedules) ? profile.schedules : [];
  return `
    <div class="profile-advanced-grid">
      <section class="module-panel profile-academic-card">
        <div class="panel-top"><div><span>ACADEMIC RECORD</span><h2>学业信息</h2></div></div>
        <div class="form-grid profile-academic-grid">
          <label>百分制均分<input type="number" min="0" max="100" step="0.1" data-engine-profile-field="gpa" value="${profile.gpa ?? ""}" placeholder="例如 86.5"></label>
          <label>专业排名<input type="number" min="1" step="1" data-engine-profile-field="rank" value="${profile.rank ?? ""}" placeholder="例如 12"></label>
          <label>专业总人数<input type="number" min="1" step="1" data-engine-profile-field="rankTotal" value="${profile.rankTotal ?? ""}" placeholder="例如 120"></label>
        </div>
        <p class="form-note"><i data-lucide="shield-check"></i><span>均分与排名只用于资格判断、留学梯度和简历匹配，不填时会明确标为待核验。</span></p>
      </section>
      <section class="module-panel profile-schedule-card">
        <div class="panel-top"><div><span>TIME BUDGET</span><h2>时间与日程</h2></div><span class="status-pill">${Number(profile.weeklyHours || 8)}h/周</span></div>
        <div class="profile-time-preferences">
          <label>可实习窗口<select data-engine-profile-field="intern">${["未确定", "寒假", "暑假", "寒暑假均可"].map((item) => `<option ${profile.intern === item ? "selected" : ""}>${item}</option>`).join("")}</select></label>
          <div class="profile-slot-field"><span>可用时段</span><div class="chip-row">${slots.map((slot) => `<label class="slot-choice"><input type="checkbox" data-engine-slot value="${slot}" ${selectedSlots.has(slot) ? "checked" : ""}><span>${slot}</span></label>`).join("")}</div></div>
        </div>
        <div class="profile-schedule-list">
          ${schedules.length ? schedules.map((item, index) => `<div class="profile-schedule-item"><span><b>${escapeHtml(item.category || "固定安排")} · ${escapeHtml(item.title || "")}</b><small>${escapeHtml(item.startDate || "近期")} → ${escapeHtml(item.endDate || "待定")}${item.slots ? ` · ${escapeHtml(item.slots)}` : ""} · ${Number(item.weeklyHours) || 0}h/周</small></span><button type="button" class="icon-button" data-remove-schedule="${index}" aria-label="删除日程"><i data-lucide="x"></i></button></div>`).join("") : `<p class="profile-choice-empty">还没有固定日程，可在下方直接添加课程、考试、实习或竞赛安排。</p>`}
        </div>
        <form class="schedule-add-form" data-schedule-form>
          <div class="schedule-form-head"><b>添加固定日程</b><span>课程、考试、实习或竞赛安排</span></div>
          <label>类型<select name="category"><option>课程</option><option>考试</option><option>实习</option><option>其他固定安排</option></select></label>
          <label class="schedule-title-field">安排名称<input name="title" required placeholder="例如 期末集中考试 / 暑期实习"></label>
          <label>开始<input name="startDate" type="date"></label>
          <label>结束<input name="endDate" type="date"></label>
          <label class="schedule-slots-field">占用时段<input name="slots" placeholder="例如 周一至周四白天"></label>
          <label>每周小时<input name="weeklyHours" type="number" min="0" max="60" value="8"></label>
          <button class="button primary" type="submit"><i data-lucide="plus"></i>添加日程</button>
        </form>
      </section>
    </div>
    <section class="module-panel profile-tools-panel">
      <div><span>PROFILE TOOLS</span><b>档案记录与安全</b></div>
      <div class="profile-tools-row">
        <button class="button" type="button" data-action="profile-history"><i data-lucide="history"></i>历史档案</button>
        <button class="button" type="button" data-action="profile-export"><i data-lucide="download"></i>导出 JSON</button>
        <button class="button" type="button" data-action="profile-import"><i data-lucide="upload"></i>导入恢复</button>
        <input type="file" accept=".json,application/json" data-profile-import hidden>
        <button class="button" type="button" data-action="profile-account"><i data-lucide="lock-keyhole"></i>本机加密账号</button>
      </div>
    </section>`;
};

const nativeJobOverviewMarkup = (groups = []) => {
  if (!window.CC?.careerAtlas) return "";
  const legacy = engineStateFromVisual();
  const preferences = legacy.jobs?.preferences || {};
  const profile = engineProfileFromVisual();
  const jobs = window.CC.allRequirements().filter((job) => job.kind === "job");
  const atlas = window.CC.careerAtlas(profile, jobs, legacy.profile?.courses || [], new Date());
  const groupByLabel = new Map(groups.map((group) => [group.label, group]));
  const otherGroup = groupByLabel.get("其他岗位");
  const categoryCounts = new Map();
  CATALOG.jobs.forEach((job) => {
    const directionId = window.CC.jobFamilyOf?.(job)?.directionId;
    const label = (JOB_DIRECTION_META[job.category] || { label: job.category || "其他岗位" }).label;
    if (!directionId || label === "其他岗位" || !groupByLabel.has(label)) return;
    if (!categoryCounts.has(label)) categoryCounts.set(label, new Map());
    const counts = categoryCounts.get(label);
    counts.set(directionId, (counts.get(directionId) || 0) + 1);
  });
  const relatedByDirection = new Map(atlas.map((item) => [item.id, []]));
  for (const [label, counts] of categoryCounts) {
    const group = groupByLabel.get(label);
    for (const [directionId, count] of counts) {
      if (relatedByDirection.has(directionId)) relatedByDirection.get(directionId).push({ group, count });
    }
  }
  for (const list of relatedByDirection.values()) {
    list.sort((left, right) => right.count - left.count || left.group.label.localeCompare(right.group.label, "zh-CN"));
    list.splice(3);
  }
  const displayedCategoryLabels = new Set([...relatedByDirection.values()].flat().map((entry) => entry.group.label));
  for (const [label, counts] of categoryCounts) {
    if (displayedCategoryLabels.has(label)) continue;
    const winner = [...counts.entries()].sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]))[0]?.[0];
    const group = groupByLabel.get(label);
    const list = relatedByDirection.get(winner);
    if (group && list) {
      list.push({ group, count: counts.get(winner) || group.count });
      displayedCategoryLabels.add(label);
    }
  }
  return `<div class="native-job-overview">
    <section class="module-panel direction-workspace">
      <div class="direction-workspace-head">
        <div><h2>选择岗位方向</h2><p>职业方向已合并对应职能，可直接设置主次偏好或查看岗位。</p></div>
        <label class="direction-search"><span class="sr-only">搜索岗位方向</span><i data-lucide="search" aria-hidden="true"></i><input type="search" data-job-direction-search placeholder="搜索岗位方向" autocomplete="off"></label>
      </div>
      <div class="direction-atlas-head">
        <div><b>按职业方向选择</b><small>${atlas.filter((item) => !item.excluded).length} 个可探索方向</small></div>
        ${otherGroup ? `<button class="direction-other-chip" type="button" data-job-category="${escapeHtml(otherGroup.id)}" data-direction-item data-direction-label="其他岗位 未归入主要方向" aria-label="查看其他岗位 ${otherGroup.count} 个"><i data-lucide="${escapeHtml(otherGroup.icon)}" aria-hidden="true"></i><span>其他岗位</span><em>${otherGroup.count}</em></button>` : ""}
      </div>
      <div class="career-atlas-grid">${atlas.map((item) => {
        const primary = preferences.primaryDirectionId === item.id;
        const secondary = (preferences.secondaryDirectionIds || []).includes(item.id);
        const directionName = escapeHtml(item.name);
        const relatedGroups = relatedByDirection.get(item.id) || [];
        const searchLabel = [item.name, ...(item.families || []).slice(0, 4).map((family) => family.name), ...relatedGroups.map(({ group }) => group.label)].join(" ");
        return `<article class="career-direction-card ${item.excluded ? "is-excluded" : ""} ${primary ? "is-primary" : ""}" data-direction-item data-direction-label="${escapeHtml(searchLabel)}">
          <div><span>${item.related ? "与你相关" : "可探索方向"}</span><b>${escapeHtml(item.name)}</b><small>${Number(item.count || 0)} 个真实岗位${item.score != null ? ` · 路径适配 ${item.score}` : ""}${item.reason ? ` · ${escapeHtml(item.reason)}` : ""}</small></div>
          ${relatedGroups.length ? `<div class="career-category-tags"><span class="career-category-label">相关职能</span>${relatedGroups.map(({ group, count }) => `<button type="button" data-job-category="${escapeHtml(group.id)}" data-direction-scope="${escapeHtml(item.id)}" aria-label="查看「${directionName}」中的${escapeHtml(group.label)}岗位 ${count} 个"><span>${escapeHtml(group.label)}</span><em>${count}</em></button>`).join("")}</div>` : ""}
          <div class="career-direction-actions">
            <button type="button" class="${primary ? "active" : ""}" data-job-direction-role="primary" data-direction-id="${escapeHtml(item.id)}" aria-label="主方向：${directionName}" aria-pressed="${primary}">主方向</button>
            <button type="button" class="${secondary ? "active" : ""}" data-job-direction-role="secondary" data-direction-id="${escapeHtml(item.id)}" aria-label="次方向：${directionName}" aria-pressed="${secondary}">次方向</button>
            <button type="button" class="${item.excluded ? "active" : ""}" data-job-direction-role="excluded" data-direction-id="${escapeHtml(item.id)}" aria-label="暂不考虑：${directionName}" aria-pressed="${item.excluded}">暂不考虑</button>
            <button type="button" data-job-direction-filter="${escapeHtml(item.id)}" aria-label="看岗位：${directionName}" ${item.excluded ? "disabled" : ""}>看岗位</button>
          </div>
          <p>${(item.families || []).slice(0, 4).map((family) => escapeHtml(family.name)).join(" / ")}</p>
        </article>`;
      }).join("")}</div>
      <div class="direction-empty" data-job-direction-empty hidden>没有匹配的岗位方向，请换一个关键词。</div>
    </section>
    <section class="module-panel">
      <div class="panel-top"><div><span>JOB PREFERENCES</span><h2>求职偏好</h2></div></div>
      <form class="native-prefs-form" data-native-job-preferences>
        <label>目标城市<input name="cities" value="${escapeHtml((preferences.cities || []).join("、"))}" placeholder="上海、苏州、杭州"></label>
        <label>期望月薪下限<input name="salaryMin" type="number" min="0" step="500" value="${preferences.salaryMin ?? ""}" placeholder="例如 8000"></label>
        <label>其他意向<input name="otherDirection" value="${escapeHtml(preferences.otherDirection || "")}" placeholder="例如 AI 产品 / 嵌入式"></label>
        <fieldset><legend>招聘方式</legend>${[["campus", "校招"], ["intern", "实习"], ["social", "社招"]].map(([key, label]) => `<label><input type="checkbox" name="jobTypes" value="${key}" ${(preferences.jobTypes || []).includes(key) ? "checked" : ""}>${label}</label>`).join("")}</fieldset>
        <label class="preference-toggle"><input type="checkbox" name="personalized" ${legacy.jobs?.personalized !== false ? "checked" : ""}>使用档案做个性化匹配</label>
        <button class="button primary" type="submit"><i data-lucide="check"></i>保存偏好</button>
      </form>
    </section>
  </div>`;
};

const nativeJobDetailMarkup = (jobRecord) => {
  const result = engineJobMatch(jobRecord.id);
  if (!result || !result.field) return "";
  const { match, field, req } = result;
  const tier = window.CC.TIER_META?.[match.tier] || { label: "匹配待核验" };
  const eligibility = match.eligibility || { status: "UNKNOWN", checks: [] };
  const checked = (eligibility.checks || []).map((check) => `<span class="${check.status === "PASS" ? "ok" : check.status === "FAIL" ? "bad" : "pending"}">${check.status === "PASS" ? "✓" : check.status === "FAIL" ? "✗" : "○"} ${escapeHtml(check.label)}</span>`).join("");
  const fieldLabels = {
    degree: "学历门槛", identity: "类型与届别", direction: "方向与专业", location: "城市与办公",
    coreSkills: "核心硬技能", evidence: "成果与作品", schedule: "排期与投入", compensation: "薪资与福利"
  };
  return `<section class="detail-section native-job-match">
    <div class="panel-top"><div><span>EIGHT-DIMENSION MATCH</span><h3>八维岗位匹配</h3></div><span class="status-pill green">${escapeHtml(tier.label)} · ${Math.round(Number(match.matchScore) || 0)} 分</span></div>
    <p class="native-match-headline">${escapeHtml(field.headline || "")}</p>
    <div class="eight-dim-grid">${field.fields.map((item) => `<div class="eight-dim-item ${escapeHtml(item.status)}"><span>${escapeHtml(fieldLabels[item.key] || item.key)} · ${escapeHtml(window.CC.FIELD_STATUS_META?.[item.status]?.label || "")}</span><b>${escapeHtml(item.jobValue)}</b><small>${escapeHtml(item.profileValue)}</small></div>`).join("")}</div>
    <div class="eligibility-row"><b>资格判断 · ${escapeHtml(window.CC.ELIGIBILITY_LABEL?.[eligibility.status] || "待核验")}</b><div>${checked || "<span>暂无明确硬门槛</span>"}</div></div>
    ${(field.missingCore || []).length ? `<div class="native-gap-row"><b>优先补齐</b>${field.missingCore.slice(0, 6).map((item) => `<span class="skill-chip">${escapeHtml(item.name)}</span>`).join("")}</div>` : `<p class="native-gap-row">核心硬技能没有明显缺口。</p>`}
    <div class="native-job-actions-line">
      <button class="button compact ${selectedTargetJobId === jobRecord.id ? "primary" : ""}" type="button" data-target-job="${escapeHtml(jobRecord.id)}">${selectedTargetJobId === jobRecord.id ? "✓ 当前目标岗位" : "设为反推目标"}</button>
      <button class="button compact" type="button" data-ai-job-explain="${escapeHtml(jobRecord.id)}"><i data-lucide="sparkles"></i>AI 解释匹配</button>
      ${jobRecord.id ? `<button class="button compact" type="button" data-download-practice="${escapeHtml(jobRecord.id)}"><i data-lucide="download"></i>导出练习计划</button>` : ""}
      <button class="button compact" type="button" data-job-compare="${escapeHtml(jobRecord.id)}" aria-pressed="${catalogState.jobs.compare.has(jobRecord.id)}">${catalogState.jobs.compare.has(jobRecord.id) ? "移出对比" : "加入岗位对比"}</button>
      <button class="button compact" type="button" data-job-resume="${escapeHtml(jobRecord.id)}"><i data-lucide="file-text"></i>定向简历预览</button>
    </div>
    <div class="native-ai-result" data-ai-job-result="${escapeHtml(jobRecord.id)}"></div>
  </section>`;
};

const nativePracticeMarkup = (jobRecord) => {
  const result = engineJobMatch(jobRecord.id);
  if (!result) return "";
  const plan = window.CC.jobPracticePlan?.(result.req, result.profile, { mode: "smoke", focus: "any" });
  return `<section class="detail-section native-practice-section">
    <h3>项目与面试准备</h3>
    ${plan?.selected ? `<div class="practice-project-card"><span>${escapeHtml(plan.selected.license || "开源项目")} · ${escapeHtml(plan.mode === "smoke" ? "最小跑通" : plan.mode === "review" ? "只读代码" : "本地改造")}</span><b><a href="${escapeHtml(plan.selected.url)}" target="_blank" rel="noopener">${escapeHtml(plan.selected.title || plan.selected.repo)} ↗</a></b><p>${escapeHtml(plan.selected.baseline || plan.selected.change || "")}</p><small>${escapeHtml(plan.selected.proof || "")}</small></div>` : "<p class=\"muted\">当前岗位暂无合适的实战项目。</p>"}
    ${(plan?.steps || []).length ? `<ol class="practice-steps">${plan.steps.map((step) => `<li>${escapeHtml(step)}</li>`).join("")}</ol>` : ""}
    <form class="practice-path-form" data-practice-path-form>
      <label>检查自己的练习项目目录 <small>每行粘贴一个相对路径</small><textarea name="paths" rows="3" placeholder="README.md&#10;src/main.py&#10;tests/test_app.py"></textarea></label>
      <button class="button compact primary" type="submit"><i data-lucide="folder-search"></i>检查目录结构</button>
      <div data-practice-path-result></div>
    </form>
  </section>`;
};

const nativeJobSourcesMarkup = () => {
  const legacy = engineStateFromVisual();
  const leads = legacy.jobs?.personalLeads || [];
  return `<details class="module-panel native-job-sources">
    <summary><span><b>更多岗位来源与手动线索</b><small>实时企业官网、全量校招仓、全网检索与手动线索</small></span><i data-lucide="chevron-down"></i></summary>
    <div class="native-sources-grid">
      <section><h3>手动岗位线索</h3><form data-job-lead-form class="native-mini-form"><textarea name="leads" rows="3" placeholder="岗位名称　投递网址，每行一条"></textarea><button class="button compact" type="submit">添加到本机</button></form>${leads.length ? `<div class="source-lead-list">${leads.map((lead, index) => `<span><a href="${escapeHtml(lead.url)}" target="_blank" rel="noopener">${escapeHtml(lead.title)} ↗</a><button type="button" data-remove-job-lead="${index}">移除</button></span>`).join("")}</div>` : ""}</section>
      <section><h3>全量校招仓</h3><form data-job-warehouse-form class="native-mini-form"><input name="q" placeholder="岗位 / 技能关键词"><input name="city" placeholder="城市（选填）"><button class="button compact primary" type="submit">检索岗位</button></form><div data-job-warehouse-results class="native-source-results"></div></section>
      <section><h3>全网公开校招</h3><form data-job-web-form class="native-mini-form"><input name="query" required placeholder="例如 嵌入式 实习 / 法务 校招"><button class="button compact primary" type="submit">实时搜岗</button></form><div data-job-web-results class="native-source-results"></div></section>
    </div>
  </details>`;
};

const nativeJobCompareMarkup = () => {
  const jobs = [...catalogState.jobs.compare].map((id) => CATALOG.jobs.find((job) => job.id === id)).filter(Boolean);
  if (!jobs.length) return "";
  const matches = new Map(jobs.map((job) => [job.id, engineJobMatch(job.id)]));
  const rows = [
    ["企业", (job) => job.org],
    ["岗位", (job) => job.title],
    ["匹配分", (job) => {
      const score = matches.get(job.id)?.match.matchScore;
      return score != null ? `${Math.round(score)} 分` : "待核验";
    }],
    ["资格状态", (job) => window.CC.ELIGIBILITY_LABEL?.[matches.get(job.id)?.match.eligibility.status] || "待核验"],
    ["地点", (job) => (job.locations || []).slice(0, 3).join(" / ") || "待核验"],
    ["招聘类型", (job) => job.recruitmentType || "待核验"],
    ["薪资", (job) => jobSalary(job)]
  ];
  return `<section class="module-panel native-job-compare">
    <div class="panel-top"><div><span>JOB COMPARE</span><h2>岗位横向对比</h2></div><span class="status-pill">${jobs.length} 个岗位</span></div>
    <div class="compare-table" style="--compare-count:${jobs.length}">
      <div class="compare-row compare-head"><span>对比项</span>${jobs.map((job) => `<b>${escapeHtml(job.org)}</b>`).join("")}</div>
      ${rows.map(([label, getter]) => `<div class="compare-row"><span>${label}</span>${jobs.map((job) => `<div>${escapeHtml(getter(job) || "待核验")}</div>`).join("")}</div>`).join("")}
      <div class="compare-row"><span>操作</span>${jobs.map((job) => `<div><button type="button" class="button compact" data-job-compare="${escapeHtml(job.id)}">移出对比</button><button type="button" class="button compact" data-open-job-detail="${escapeHtml(job.id)}">查看详情</button></div>`).join("")}</div>
    </div>
  </section>`;
};

const nativeSavedFunnelMarkup = (savedJobs) => {
  const legacy = engineStateFromVisual();
  const applications = legacy.jobs?.applications || {};
  const stages = [
    ["considering", "待准备"], ["applied", "已投递"], ["interview", "笔面试"],
    ["offer", "Offer"], ["rejected", "复盘归档"]
  ];
  const postmortems = legacy.jobs?.postmortems || [];
  return `<section class="module-panel application-funnel-panel">
    <div class="panel-top"><div><span>APPLICATION FUNNEL</span><h2>投递进度与面试复盘</h2></div><span class="status-pill ${savedJobs.length ? "green" : ""}">追踪 ${savedJobs.length} 个岗位</span></div>
    <div class="application-funnel">${stages.map(([key, label]) => {
      const jobs = savedJobs.filter((job) => (applications[job.id]?.status || "considering") === key);
      return `<section class="application-stage"><h3>${label}<span>${jobs.length}</span></h3><div>${jobs.map((job) => `<article class="application-card"><button type="button" data-open-job-detail="${escapeHtml(job.id)}">${escapeHtml(job.org)} · ${escapeHtml(job.title)}</button><select data-application-status="${escapeHtml(job.id)}" aria-label="投递状态">${stages.map(([value, text]) => `<option value="${value}" ${(applications[job.id]?.status || "considering") === value ? "selected" : ""}>${text}</option>`).join("")}</select></article>`).join("") || `<p>暂无</p>`}</div></section>`;
    }).join("")}</div>
    <div class="postmortem-panel">
      <div><span>INTERVIEW REVIEW</span><h3>面试卡壳题反推短板</h3><p>把面试官追问但没答好的原题贴进来，自动提取技能并加入成长路线。</p></div>
      <form data-postmortem-form class="native-mini-form"><input name="company" required placeholder="企业 / 岗位"><textarea name="question" required rows="2" placeholder="例如 被追问 Redis 缓存穿透、Kafka 消息幂等和 Docker 网络模式"></textarea><button class="button primary compact" type="submit">提取短板</button></form>
      ${postmortems.length ? `<div class="postmortem-list">${postmortems.slice().reverse().map((item, index) => `<div><b>${escapeHtml(item.company)}</b><span>${escapeHtml(item.question)}</span><div>${(item.skillIds || []).map((skillId) => `<button type="button" class="skill-chip" data-job-search-skill="${escapeHtml(window.CC.skillName?.(skillId) || skillId)}">补齐 ${escapeHtml(window.CC.skillName?.(skillId) || skillId)}</button>`).join("")}</div><button type="button" data-remove-postmortem="${postmortems.length - 1 - index}">移除</button></div>`).join("")}</div>` : ""}
    </div>
  </section>`;
};

const nativeCompetitionsMarkup = () => {
  const catalog = window.CC?.COMPETITION_CATALOG || [];
  if (!catalog.length) return "";
  const legacy = engineStateFromVisual();
  const targetIds = new Set(legacy.comps?.targetIds || []);
  const profile = engineProfileFromVisual();
  const analyze = Boolean(profile && (profile.majorRaw || profile.completedCourseIds?.length || profile.evidences?.length));
  const status = analyze ? window.CC.skillStatusMap(profile) : null;
  const categories = [...new Set(catalog.map((item) => item.category).filter(Boolean))].sort();
  const families = [...(window.CC.MAJOR_FAMILIES || [])];
  const paths = [["job", "就业"], ["baoyan", "保研"], ["abroad", "留学"], ["civil_service", "考公"]];
  const query = competitionState.q.trim().toLowerCase();
  const filtered = catalog.filter((comp) => {
    if (competitionState.category !== "all" && comp.category !== competitionState.category) return false;
    if (competitionState.major !== "all" && !(comp.majors || []).includes(competitionState.major)) return false;
    if (competitionState.path !== "all" && !(comp.paths || []).includes(competitionState.path)) return false;
    if (!query) return true;
    return [comp.title, comp.org, comp.category, ...(comp.skills || []).map((item) => window.CC.skillName?.(item.skillId) || item.skillId), ...(comp.hardGate?.otherGates || [])]
      .filter(Boolean).join(" ").toLowerCase().includes(query);
  });
  const targets = catalog.filter((comp) => targetIds.has(comp.id));
  const coverageFor = (comp) => analyze && status && window.CC.coverageOf ? window.CC.coverageOf(status, comp) : null;
  const targetHint = targets.length ? "已选目标会同步进成长路线与冲突检查。" : "从下方 97 项竞赛里选择一项，设为行动目标。";
  return `<div class="native-competitions">
    <section class="module-panel competition-targets-panel">
      <div class="panel-top"><div class="section-focus-head"><span class="section-focus-icon"><i data-lucide="target" aria-hidden="true"></i></span><div><h2>我的竞赛目标</h2><p>${targetHint}</p></div></div><span class="status-pill ${targets.length ? "green" : ""}">${targets.length} 项</span></div>
      ${targets.length ? `<div class="competition-target-list">${targets.map((comp) => {
        const cov = coverageFor(comp);
        const missing = cov?.missingSkillIds || [];
        return `<article class="competition-target-card"><div><b>${escapeHtml(comp.title)}</b><small>${analyze && cov ? `技能覆盖 ${Math.round(cov.weightedCoverage * 100)}%${missing.length ? ` · 待补 ${missing.slice(0, 3).map((id) => escapeHtml(window.CC.skillName?.(id) || id)).join("、")}` : " · 核心技能已覆盖"}` : "建立档案后计算技能覆盖"}</small></div><button type="button" data-target-competition="${escapeHtml(comp.id)}">取消目标</button></article>`;
      }).join("")}</div>` : ""}
    </section>
    <div class="competition-filters catalog-filters" data-comp-filters>
      <label class="catalog-search">搜索<input type="search" data-comp-search value="${escapeHtml(competitionState.q)}" placeholder="搜索竞赛名称、主办方或能力"></label>
      <label>适用专业<select data-comp-major><option value="all">全部专业</option>${families.map((item) => `<option value="${escapeHtml(item.id)}" ${competitionState.major === item.id ? "selected" : ""}>${escapeHtml(item.shortName || item.name || item.id)}</option>`).join("")}</select></label>
      <div class="competition-filter-chips"><span class="filter-group-label">类别</span><button type="button" class="filter-chip ${competitionState.category === "all" ? "active" : ""}" data-comp-filter="all">全部类别</button>${categories.map((category) => `<button type="button" class="filter-chip ${competitionState.category === category ? "active" : ""}" data-comp-filter="${escapeHtml(category)}">${escapeHtml(category)}</button>`).join("")}</div>
      <div class="competition-filter-chips"><span class="filter-group-label">路径</span><button type="button" class="filter-chip ${competitionState.path === "all" ? "active" : ""}" data-comp-path="all">全部路径</button>${paths.map(([key, label]) => `<button type="button" class="filter-chip ${competitionState.path === key ? "active" : ""}" data-comp-path="${key}">${label}</button>`).join("")}<span class="toolbar-spacer"></span><span class="muted">${filtered.length} / ${catalog.length} 项</span></div>
    </div>
    <div class="competition-grid">
      ${filtered.map((comp) => {
        const cov = coverageFor(comp);
        const pct = cov ? Math.round(cov.weightedCoverage * 100) : null;
        const pathNames = (comp.paths || []).map((key) => paths.find(([id]) => id === key)?.[1]).filter(Boolean);
        const url = comp.citation?.sourceUrl || "";
        const skillNames = (comp.skills || []).slice(0, 4).map((item) => window.CC.skillName?.(item.skillId) || item.skillId).filter(Boolean);
        return `<article class="competition-card" data-comp-category="${escapeHtml(comp.category || "")}">
          <span class="competition-card-kicker"><em>${escapeHtml(comp.category || "竞赛")}</em><small>${escapeHtml(comp.org || "主办方待核验")}</small></span>
          <h3>${escapeHtml(comp.title)}</h3>
          <div class="competition-skill-tags">${skillNames.length ? skillNames.map((name) => `<span>${escapeHtml(name)}</span>`).join("") : `<span>核心技能待核验</span>`}</div>
          <div class="competition-card-meta"><b>${pathNames.length ? escapeHtml(pathNames.join(" / ")) : "通用能力"}</b><em>${pct != null ? `技能覆盖 ${pct}%` : "建档后匹配"}</em></div>
          <div class="competition-card-actions"><button type="button" class="${targetIds.has(comp.id) ? "active" : ""}" data-target-competition="${escapeHtml(comp.id)}">${targetIds.has(comp.id) ? "✓ 已设目标" : "设为竞赛目标"}</button>${url ? `<a href="${escapeHtml(url)}" target="_blank" rel="noopener">官网 / 目录 ↗</a>` : ""}</div>
        </article>`;
      }).join("") || `<div class="catalog-empty">当前筛选条件下没有竞赛，试试放宽类别、专业或路径。</div>`}
    </div>
  </div>`;
};

const nativeRoadmapJobPanel = () => {
  if (!window.CC?.computeGaps || !window.CC?.roadmapTasksOf) return "";
  const job = selectedTargetJob() || recommendJobs(1).items[0]?.job;
  if (!job) return "";
  const req = window.CC.REQ_BY_ID?.get?.(job.id);
  const profile = engineProfileFromVisual();
  if (!req || !profile) return "";
  const status = window.CC.skillStatusMap(profile);
  const coverage = window.CC.coverageOf(status, req);
  const percent = Math.round(coverage.weightedCoverage * 100);
  const gaps = window.CC.computeGaps(profile, [req.id]);
  const tasks = window.CC.roadmapTasksOf(gaps, {}, profile).slice(0, 4);
  const legacy = engineStateFromVisual();
  const submissions = legacy.jobs?.roadmapSubmissions || {};
  const compPicks = window.CC.recommendCompetitionsForJob?.(req, profile, 3) || [];
  return `<section class="module-panel native-roadmap-panel">
    <div class="panel-top"><div><span>ROLE-BASED ROADMAP</span><h2>围绕 ${escapeHtml(job.org)} · ${escapeHtml(job.title)} 的能力路线</h2></div><span class="status-pill green">岗位覆盖 ${percent}%</span></div>
    <p class="native-roadmap-copy">路线从该岗位的真实 JD 技能要求反推，共 ${gaps.length} 项缺口；提交作品链接后计入进度，并同步回档案证据。${selectedTargetJob() ? "" : "当前使用系统推荐的匹配岗位，可在岗位详情设为目标岗位。"}</p>
    <div class="native-roadmap-tasks">
      ${tasks.length ? tasks.map((task, index) => {
        const done = roadmapDone.has(task.id) || submissions[task.id]?.complete;
        const resource = task.resource;
        const artifactUrl = submissions[task.id]?.artifactUrl || "";
        return `<details class="native-roadmap-task ${done ? "done" : ""}" ${index === 0 ? "open" : ""}>
          <summary><span><b>${escapeHtml(task.title)}</b><small>${escapeHtml(task.skillName)}${task.schedule ? ` · ${[...new Set(task.schedule.weeks)].join("–")} 周` : ""} · 约 ${(task.hours || []).join("–")} 小时</small></span><em>${done ? "已完成" : task.hours?.[1] <= Number(profile.weeklyHours || 8) * 2 ? "优先开始" : "可排期"}</em></summary>
          <div class="native-roadmap-task-body">
            ${(task.missingPrerequisites || []).length ? `<p class="task-warning">先补基础：${task.missingPrerequisites.map(escapeHtml).join("、")}</p>` : ""}
            <ol>${(task.steps || []).map((step) => `<li>${escapeHtml(step)}</li>`).join("")}</ol>
            <p><b>交付物</b> · ${escapeHtml(task.deliverable || "")}</p>
            <ul>${(task.criteria || []).map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
            ${resource ? `<p><a href="${escapeHtml(resource[1])}" target="_blank" rel="noopener">${escapeHtml(resource[0])} ↗</a></p>` : ""}
            <form class="roadmap-submit-form" data-roadmap-submit-task="${escapeHtml(task.id)}" data-task-title="${escapeHtml(task.title)}">
              <label>作品链接<input name="artifactUrl" type="url" value="${escapeHtml(artifactUrl)}" placeholder="https://github.com/..." required></label>
              <label>验收说明<textarea name="note" rows="2" placeholder="写明实测结果、关键文件或演示位置">${escapeHtml(submissions[task.id]?.note || "")}</textarea></label>
              <button class="button compact primary" type="submit">${done ? "更新作品记录" : "提交作品并完成"}</button>
            </form>
          </div>
        </details>`;
      }).join("") : `<p class="profile-choice-empty">当前岗位核心技能均已有证据，可以继续补强高阶作品或冲刺更高匹配岗位。</p>`}
    </div>
    <details class="native-roadmap-research">
      <summary>拓展检索 · 开源项目、论文与岗位样本</summary>
      <div>
        ${(tasks[0]?.skillName || req.skills?.[0]?.skillId) ? `<a href="https://github.com/search?q=${encodeURIComponent(`${tasks[0]?.skillName || window.CC.skillName?.(req.skills[0].skillId)} 实战 项目`)}&type=repositories" target="_blank" rel="noopener">在 GitHub 检索相关开源项目 ↗</a><a href="https://api.crossref.org/works?query.title=${encodeURIComponent(tasks[0]?.skillName || window.CC.skillName?.(req.skills[0].skillId) || "")}&rows=5" target="_blank" rel="noopener">在 Crossref 检索论文方向 ↗</a>` : ""}
        <span>岗位样本需求 · 当前岗位需要的核心能力</span>
        <div>${(req.skills || []).sort((a, b) => Number(b.weight) - Number(a.weight)).slice(0, 8).map((item) => `<span class="skill-chip">${escapeHtml(window.CC.skillName?.(item.skillId) || item.skillId)} · ${Math.round(Number(item.weight || 0) * 100)}%</span>`).join("")}</div>
      </div>
    </details>
    ${compPicks.length ? `<div class="native-roadmap-competitions"><b>对应该岗位的赛事参考</b><div>${compPicks.map(({ comp }) => `<article><span>${escapeHtml(comp.category || "竞赛")}</span><strong>${escapeHtml(comp.title)}</strong><button type="button" data-target-competition="${escapeHtml(comp.id)}">设为竞赛目标</button></article>`).join("")}</div></div>` : ""}
    <div class="native-roadmap-ai"><button class="button compact" type="button" data-ai-growth-plan="${escapeHtml(job.id)}"><i data-lucide="sparkles"></i>AI 定制两周自研计划</button><div data-ai-growth-result="${escapeHtml(job.id)}"></div></div>
  </section>`;
};

const nativeAbroadAdvancedMarkup = (program) => {
  const match = engineAbroadMatch(program.id);
  if (!match) {
    return `<section class="program-section"><div class="program-advanced-note"><b>数据口径</b><span>该项目来自小程序公开目录，缺少完整分层均分与课表级先修字段；这里不生成伪精确资格分，请以官网要求为准。</span></div></section>`;
  }
  const { program: legacyProgram, result, profile } = match;
  const bandLabels = { reach: "冲刺", match: "稳妥", safety: "保底参考", blocked: "资格受限" };
  const eligibilityLabels = { PASS: "条件已满足", CONDITIONAL: "条件待补", FAIL: "资格受限", UNKNOWN: "待核实" };
  const prerequisites = {
    math_calculus: "微积分", math_linear_algebra: "线性代数", math_prob_stat: "概率与统计", prog_basic: "编程基础",
    cs_core: "计算机核心课程", ee_control_core: "电路与控制", econ_fin_core: "经济与金融", research_methods: "研究方法",
    law_core: "法学核心课程", med_bio_core: "生物与医学基础", arch_design_core: "建筑与设计基础", chem_mat_core: "化学与材料基础"
  };
  const cases = window.CC.similarAbroadCases(profile, window.CC.DATA?.studyAbroad?.cases || [], { programId: program.id, offerLimit: 2, cautionLimit: 2 });
  const outline = window.CC.buildAbroadOutline?.(profile, legacyProgram)?.markdown || "";
  const milestones = window.CC.buildAbroadMilestones?.(legacyProgram) || [];
  const caseCard = (item) => `<article class="similar-case-card ${["offer", "conditional_offer"].includes(item.outcome) ? "is-ok" : "is-warn"}"><span>${escapeHtml(item.outcome === "offer" ? "录取 Offer" : item.outcome === "conditional_offer" ? "有条件录取" : item.outcome === "waitlist" ? "候补" : "拒信")} · 相似度 ${Number(item.similarity || 0)}%</span><b>${escapeHtml(item.undergradSchoolTag || "背景未披露")}</b><small>${item.gpaPercent != null ? `GPA ${escapeHtml(item.gpaPercent)}` : escapeHtml(item.gpaRawText || "GPA 未披露")}${item.langText ? ` · ${escapeHtml(item.langText)}` : ""}</small></article>`;
  return `<section class="program-section native-abroad-advanced">
    ${programSectionHead("scan-search", "完整资格诊断", "ELIGIBILITY AUDIT")}
    <div class="abroad-eligibility-grid">
      <div><span>参考梯度</span><b>${escapeHtml(bandLabels[result.band] || result.band)} · ${Number(result.score || 0)} 分</b><small>${escapeHtml(eligibilityLabels[result.eligibility?.status] || "待核实")}</small></div>
      <div><span>当前梯度均分线</span><b>${result.minimum != null ? `≥ ${escapeHtml(result.minimum)}` : "待核实"}</b><small>${result.median != null ? `同梯度录取中位 ${escapeHtml(result.median)}` : "暂无同梯度中位样本"}</small></div>
      <div><span>语言政策</span><b>${escapeHtml(program.ielts || program.ieltsDetail || "待核实")}</b><small>${escapeHtml(window.CC.abroadRoundStatus?.(legacyProgram)?.status === "open" ? "当前申请轮开放中" : "以官网申请季为准")}</small></div>
    </div>
    ${(result.eligibility?.reasons || []).length ? `<ul class="abroad-audit-reasons">${result.eligibility.reasons.map((reason) => `<li>${escapeHtml(reason)}</li>`).join("")}</ul>` : `<p class="program-muted">已知学历、均分、先修与语言信息未发现明确阻断条件。</p>`}
    <h4 class="native-subheading">课表级先修核对</h4>
    ${(result.audit?.rows || []).length ? `<div class="prereq-audit-list">${result.audit.rows.map((row) => `<div class="${row.completed.length ? "ok" : row.inProgress.length ? "pending" : "bad"}"><b>${escapeHtml(prerequisites[row.tag] || row.tag)}</b><span>${row.completed.length ? `已修：${row.completed.map(escapeHtml).join("、")}` : row.inProgress.length ? `在修：${row.inProgress.map(escapeHtml).join("、")}` : "档案中未找到对应课程"}</span></div>`).join("")}</div>` : `<p class="program-muted">该项目未设置可核对的课程标签，建议跨专业申请时核对官网学分要求。</p>`}
    ${milestones.length ? `<h4 class="native-subheading">申请节点</h4><div class="abroad-milestone-row">${milestones.map((item) => `<span><b>${escapeHtml(item.title)}</b><small>${escapeHtml(item.detail || "")}${item.deadline ? ` · ${escapeHtml(item.deadline)}` : ""}</small></span>`).join("")}</div>` : ""}
    <h4 class="native-subheading">相似录取与拒信案例</h4>
    <div class="similar-cases-grid">${[...(cases.offers || []), ...(cases.cautions || [])].map(caseCard).join("") || `<p class="program-muted">该项目暂无可匹配的相似背景案例。</p>`}</div>
    <div class="outline-preview-actions"><b>基于当前档案的文书提纲</b><div><button class="button compact" type="button" data-ai-abroad-outline="${escapeHtml(program.id)}"><i data-lucide="sparkles"></i>AI 润色</button><button class="button compact" type="button" data-copy-abroad-outline="${escapeHtml(program.id)}">复制 Markdown</button><button class="button compact" type="button" data-export-abroad-outline="${escapeHtml(program.id)}">导出 .md</button></div></div>
    <details class="program-disclosure"><summary>查看文书提纲预览</summary><pre class="native-outline-preview">${escapeHtml(outline || "暂未生成提纲")}</pre></details>
    <div class="native-ai-result" data-ai-abroad-result="${escapeHtml(program.id)}"></div>
  </section>`;
};

const nativeAbroadLiveLookupMarkup = () => `<details class="module-panel native-abroad-lookup">
  <summary><span><b>实时查全球高校官网</b><small>直接检索高校招生章程与公开学术页面</small></span><i data-lucide="chevron-down"></i></summary>
  <form class="native-mini-form" data-abroad-live-lookup><input name="query" placeholder="例如 UCL MSc Robotics / HKU LLM / ETH Data Science" required><button class="button compact primary" type="submit">检索官网</button></form>
  <div class="native-source-results" data-abroad-lookup-results></div>
</details>`;

const nativePathInsightsMarkup = (selectedKeys) => {
  const legacy = engineStateFromVisual();
  const profile = engineProfileFromVisual();
  const pathMap = { abroad: "abroad", job: "job", baoyan: "baoyan", exam: "kaoyan" };
  const compPicks = [];
  selectedKeys.forEach((key) => {
    const picks = window.CC?.recommendCompetitionsForPath?.(pathMap[key], profile, 3) || [];
    picks.forEach((item) => {
      const comp = item.comp || item;
      if (comp && !compPicks.some((existing) => existing.id === comp.id)) compPicks.push(comp);
    });
  });
  const actions = [];
  const targetJob = selectedTargetJob();
  if (targetJob) {
    const req = window.CC.REQ_BY_ID?.get?.(targetJob.id);
    const gaps = req ? window.CC.computeGaps(profile, [req.id]) : [];
    window.CC.roadmapTasksOf?.(gaps, {}, profile).slice(0, 2).forEach((task) => actions.push({ id: `path-job:${task.id}`, title: task.title, detail: `${targetJob.org} · ${targetJob.title} · 约 ${(task.hours || []).join("–")} 小时`, tag: "就业" }));
  }
  const abroadStages = legacy.abroadPrefs?.stages || {};
  const savedAbroad = new Set(legacy.abroadPrefs?.savedIds || []);
  (window.CC.DATA?.studyAbroad?.programs || []).filter((item) => savedAbroad.has(item.id)).slice(0, 3).forEach((program) => {
    const stage = abroadStages[program.id] || "planning";
    const milestone = window.CC.buildAbroadMilestones?.(program)?.[0];
    actions.push({ id: `path-abroad:${program.id}`, title: `${program.titleZh} · ${stage === "planning" ? "选校定项" : stage === "materials" ? "准备文书" : stage === "language" ? "语言备考" : stage === "submitted" ? "等待审理" : stage === "offer" ? "确认录取" : "留位/签证"}`, detail: milestone?.detail || "以项目官网申请节点为准", tag: "留学" });
  });
  const compTargets = (legacy.comps?.targetIds || []).slice(0, 3);
  compTargets.forEach((id) => {
    const comp = window.CC.COMP_BY_ID?.get?.(id);
    if (comp) actions.push({ id: `path-comp:${comp.id}`, title: `准备 ${comp.title}`, detail: `目标赛事 · ${comp.category || "高认可竞赛"}`, tag: "竞赛" });
  });
  if (!actions.length && !compPicks.length) return "";
  return `<div class="native-path-extras">
    ${actions.length ? `<section class="module-panel path-action-panel"><div class="panel-top"><div><span>ACTION PLAN</span><h2>跨模块行动清单</h2></div><span class="status-pill">${actions.length} 项</span></div><div class="path-action-list">${actions.map((action) => `<label class="roadmap-task ${roadmapDone.has(action.id) ? "done" : ""}"><input type="checkbox" data-roadmap-task="${escapeHtml(action.id)}" ${roadmapDone.has(action.id) ? "checked" : ""}><span><b>${escapeHtml(action.title)}</b><small>${escapeHtml(action.detail)}</small></span><em>${escapeHtml(action.tag)}</em></label>`).join("")}</div></section>` : ""}
    ${compPicks.length ? `<section class="module-panel path-competition-panel"><div class="panel-top"><div><span>COMPETITION MATCH</span><h2>与当前路径匹配的竞赛</h2></div><button class="button compact" data-page="comps" type="button">全部 97 项竞赛</button></div><div class="path-competition-grid">${compPicks.slice(0, 6).map((comp) => `<article><span>${escapeHtml(comp.category || "竞赛")}</span><b>${escapeHtml(comp.title)}</b><p>${(comp.bonusEvidenceTypes || []).slice(0, 2).map(escapeHtml).join(" · ")}</p><button type="button" data-target-competition="${escapeHtml(comp.id)}">设为竞赛目标</button></article>`).join("")}</div></section>` : ""}
  </div>`;
};

const nativeIntelMarkup = () => {
  const items = window.CC?.DATA?.experienceIntel?.items || [];
  const legacy = engineStateFromVisual();
  const readIds = new Set(legacy.intelRead || []);
  const savedIds = new Set(legacy.intelSaved || []);
  const dismissedIds = new Set(legacy.intelDismissed || []);
  const helpfulIds = new Set(legacy.intelPrefs?.helpfulIds || []);
  const ranked = window.CC?.rankExperienceIntel
    ? window.CC.rankExperienceIntel(engineProfileFromVisual() || {}, (legacy.paths || []).map((key) => ({ baoyan: "baoyan", kaoyan: "kaoyan", liuxue: "abroad", jiuye: "job" }[key])).filter(Boolean), items, { readIds: [...readIds], dismissedIds: [...dismissedIds] })
    : items;
  const visible = (Array.isArray(ranked) ? ranked : items).filter((item) => !dismissedIds.has(item.id || item.expId || item.item?.id));
  const normalized = visible.map((entry) => entry.item || entry.experience || entry).filter(Boolean);
  const top = normalized.slice(0, 2);
  return `<div class="native-intel">
    ${top.length ? `<section class="module-panel intel-digest-panel"><div class="panel-top"><div><span>WEEKLY DIGEST</span><h2>本周最值得看的经验</h2></div><span class="status-pill green">${normalized.length} 条匹配</span></div><div class="intel-digest-grid">${top.map((item) => `<article><span>${escapeHtml(item.platformLabel || "公开经验")} · 匹配 ${Number(item.guidanceScore || 0.8) * 100 > 100 ? 100 : Math.round(Number(item.guidanceScore || 0.8) * 100)}</span><b>${escapeHtml(item.title || "")}</b><p>${escapeHtml(item.tldr || "")}</p></article>`).join("")}</div></section>` : ""}
    <div class="native-intel-list">${normalized.map((item) => {
      const id = item.id || item.expId || "";
      const tags = new Set(["本周行动"]);
      if ((item.pitfalls || []).length) tags.add("避坑");
      if ((item.authorBaseline?.startingState || "") && item.authorBaseline.startingState !== "unknown") tags.add("同起点");
      if ((item.interviewQuestions || []).length) tags.add("倒计时");
      return `<article class="intel-card native-intel-card ${readIds.has(id) ? "is-read" : ""}" data-intel-id="${escapeHtml(id)}" data-intel-tags="${escapeHtml([...tags].join(" "))}">
        <span class="entity-logo monogram"><b>${escapeHtml((item.platformLabel || "经").slice(0, 1))}</b></span>
        <div><span>${escapeHtml(item.platformLabel || "实战情报")} · 匹配 ${Number(item.guidanceScore || 0.8) * 100 > 100 ? 100 : Math.round(Number(item.guidanceScore || 0.8) * 100)} · ${escapeHtml(item.citation?.publishedAt || "")}</span><h3>${escapeHtml(item.title || "")}</h3><p>${escapeHtml(item.tldr || "")}</p><div class="chip-row">${(item.mappedSkillIds || []).slice(0, 3).map((skillId) => `<span class="skill-chip">${escapeHtml(window.CC.skillName?.(skillId) || skillId)}</span>`).join("")}</div><div class="intel-card-actions"><button type="button" data-intel-save="${escapeHtml(id)}">${savedIds.has(id) ? "已收藏" : "收藏"}</button><button type="button" data-intel-dismiss="${escapeHtml(id)}">忽略</button><button type="button" data-intel-helpful="${escapeHtml(id)}">${helpfulIds.has(id) ? "有帮助 ✓" : "有帮助"}</button>${item.actionTask?.title ? `<button type="button" class="primary" data-intel-adopt="${escapeHtml(id)}">采纳行动</button>` : ""}</div></div>
        <button class="row-action" data-intel-open aria-label="查看详情"><i data-lucide="arrow-up-right"></i></button>
      </article>`;
    }).join("")}</div>
  </div>`;
};

const nativeConflictMarkup = () => {
  const now = new Date();
  const base = new Date(now.getFullYear(), now.getMonth(), 1);
  const months = Array.from({ length: 7 }, (_, index) => new Date(base.getFullYear(), base.getMonth() + index, 1));
  const legacy = engineStateFromVisual();
  const profile = legacy.profile || {};
  const laneMap = new Map();
  const addItem = (lane, key, item) => {
    if (!laneMap.has(lane)) laneMap.set(lane, []);
    laneMap.get(lane).push({ ...item, key });
  };
  const monthOffset = (value) => {
    if (!value) return null;
    const match = String(value).match(/(20\d{2})[.\-/年]\s*(\d{1,2})/);
    if (!match) return null;
    return (Number(match[1]) - base.getFullYear()) * 12 + (Number(match[2]) - 1 - base.getMonth());
  };
  const barPosition = (startValue, endValue = startValue) => {
    const start = monthOffset(startValue);
    if (start == null || start < 0 || start >= months.length) return null;
    const end = Math.max(start, monthOffset(endValue) ?? start) + 1;
    const width = Math.max(14, Math.min(100 - (start / months.length) * 100, ((end - start) / months.length) * 100));
    return `left:${(start / months.length) * 100}%;width:${width}%`;
  };
  selectedPaths.forEach((key) => {
    const scenario = getPathScenario(key);
    const label = scenario.label;
    const windowMatch = String(scenario.window || "").match(/(20\d{2}).*?(\d{1,2})/);
    const startValue = windowMatch ? `${windowMatch[1]}-${String(windowMatch[2]).padStart(2, "0")}-01` : "";
    const style = barPosition(startValue, startValue);
    addItem(label, `path:${key}`, { title: scenario.event, detail: scenario.window, style });
  });
  (profile.schedules || []).forEach((schedule) => {
    const style = barPosition(schedule.startDate, schedule.endDate);
    addItem("固定日程", `schedule:${schedule.id}`, { title: schedule.title, detail: `${schedule.startDate || "近期"} → ${schedule.endDate || "待定"} · ${Number(schedule.weeklyHours) || 0}h/周`, style });
  });
  const savedAbroad = new Set(legacy.abroadPrefs?.savedIds || []);
  (window.CC?.DATA?.studyAbroad?.programs || []).filter((program) => savedAbroad.has(program.id)).slice(0, 5).forEach((program) => {
    (window.CC.buildAbroadMilestones?.(program) || []).slice(0, 2).forEach((milestone) => {
      const style = barPosition(milestone.deadline, milestone.deadline);
      addItem("留学", `abroad:${milestone.id}`, { title: milestone.title, detail: milestone.detail || milestone.deadline, style });
    });
  });
  (legacy.comps?.targetIds || []).slice(0, 5).forEach((compId) => {
    const program = window.CC?.COMP_BY_ID?.get?.(compId);
    if (!program) return;
    (window.CC.buildCompetitionMilestones?.([compId]) || []).forEach((milestone) => {
      const style = barPosition(milestone.deadline, milestone.deadline);
      addItem("竞赛", `comp:${compId}:${milestone.id}`, { title: milestone.title || program.title, detail: milestone.deadline || milestone.detail || "报名节点", style });
    });
  });
  const fixedHours = (profile.schedules || []).reduce((sum, item) => sum + Number(item.weeklyHours || 0), 0);
  const weeklyHours = Number(profile.weeklyHours || 8);
  const loadPct = weeklyHours ? Math.min(100, Math.round(fixedHours / weeklyHours * 100)) : 0;
  const missing = ["school", "major", "grade", "gpa", "rank", "rankTotal", "weeklyHours"].filter((key) => profile[key] == null || profile[key] === "");
  const monthLabels = months.map((date) => `${date.getMonth() + 1}月`);
  return `<div class="native-conflict">
    <section class="module-panel conflict-panel dynamic-conflict-panel">
      <div class="conflict-months"><span>路线 / 月份</span>${monthLabels.map((label) => `<b>${label}</b>`).join("")}</div>
      ${laneMap.size ? [...laneMap.entries()].map(([lane, items], laneIndex) => `<div class="conflict-lane"><div class="lane-name"><i class="${["green", "amber", "violet", "blue"][laneIndex % 4]}"></i>${escapeHtml(lane)}</div><div class="lane-track">${items.map((item) => `<span class="bar ${["green", "amber", "violet", "blue"][laneIndex % 4]}" ${item.style ? `style="${item.style}"` : `style="left:4%;width:18%"`} title="${escapeHtml(item.detail || "")}">${escapeHtml(item.title)}</span>`).join("")}</div></div>`).join("") : `<div class="catalog-empty"><p>还没有可放入时间轴的节点。先在路径与诊断选择路线，或添加固定日程、留学清单和竞赛目标。</p></div>`}
    </section>
    <div class="native-conflict-grid">
      <section class="module-panel weekly-load-panel">
        <div class="panel-top"><div><span>WEEKLY LOAD</span><h2>每周计划负荷</h2></div><span class="status-pill ${loadPct > 100 ? "amber" : "green"}">${fixedHours} / ${weeklyHours} 小时</span></div>
        <div class="native-load-bar"><i style="width:${loadPct}%"></i></div>
        <p>${loadPct > 100 ? "固定日程已超过每周可投入时间，需要先减少安排或延长准备周期。" : loadPct > 75 ? "固定日程接近上限，新增任务前需要留出缓冲。" : "当前固定日程仍在可投入时间范围内。"}</p>
        ${fixedHours > weeklyHours ? `<div class="conflict-alert"><i data-lucide="triangle-alert"></i><span><b>负荷冲突</b><small>固定日程已超出可投入时间 ${fixedHours - weeklyHours} 小时/周。</small></span></div>` : ""}
      </section>
      <section class="module-panel uncertainty-panel">
        <div class="panel-top"><div><span>UNCERTAINTY</span><h2>待补信息与冲突口径</h2></div></div>
        ${missing.length ? `<p>以下信息未填写，会影响日期、资格或负荷判断：</p><div class="chip-row">${missing.map((key) => `<span class="skill-chip">${escapeHtml({ school: "学校", major: "专业", grade: "年级", gpa: "均分", rank: "排名", rankTotal: "总人数", weeklyHours: "每周时间" }[key] || key)}</span>`).join("")}</div>` : `<p>当前关键信息已齐全，冲突节点会随档案、申请阶段和竞赛目标自动更新。</p>`}
        <p class="native-conflict-note">日期若来自官网或公开目录，会标注来源口径；估算节点只用于安排准备顺序，不代表官方截止日。</p>
      </section>
    </div>
  </div>`;
};

const nativeTechDetailsMarkup = () => {
  const weights = window.CC?.MATCH_WEIGHTS || {};
  const weightText = Object.entries(weights).map(([key, value]) => `${key} ${Math.round(Number(value) * 100)}%`).join(" · ");
  const counts = {
    jobs: CATALOG.jobs.length,
    courses: window.CC?.DATA?.courses?.length || PROFILE_LIBRARY_COURSES.length,
    skills: CATALOG.skills.length
  };
  return `<section class="module-panel native-tech-details">
    <div class="panel-top"><div><span>FULL TECHNICAL NOTES</span><h2>系统说明</h2></div><span class="status-pill">可追溯</span></div>
    <details><summary><b>① 数据流水线</b><small>采集 · 清洗 · 归一化 · 证据核验 · 匹配 · 路线 · 反馈</small></summary><p>岗位与经验数据经过来源登记、正文提纯、技能归一化、硬门槛抽取和快照时间标记后进入匹配层；用户确认的经历和课程只作为本人档案证据，系统把规则结果与解释层分开。</p></details>
    <details><summary><b>② 数据 Schema</b><small>${counts.jobs} 个岗位 · ${counts.courses} 门课程 · ${counts.skills} 项技能</small></summary><p>核心表包括 skills、courses、jobs、evidence、competition、program、case 与 action_plan。岗位保存技能权重、硬门槛、招聘类型、地点、来源和观测时间；经历保存角色、动作、材料链接和本人核验状态。</p></details>
    <details><summary><b>③ 匹配与资格口径</b><small>八维字段 · 硬门槛三态 · 证据优先</small></summary><p>${escapeHtml(weightText || "技能 · 项目 · 实习 · 方向 · 城市 · 类型 · 薪资 · 作品")}。资格结果分为符合、待核验、未满足；缺失数据明确标注，不把缺失当成不符合，也不输出虚假精确概率。</p></details>
    <details><summary><b>④ API 契约</b><small>岗位、留学、情报、AI 与本机账号接口</small></summary><p><code>/api/employment/llm/*</code> 负责经历分析、岗位解释、成长方案与文书润色；<code>/api/employment/warehouse/search</code> 负责全量岗位检索；<code>/api/employment/live/*</code> 负责官网与全网来源；<code>/api/abroad/*</code> 负责项目、实时查证和文书；本机账号使用 <code>/api/register</code>、<code>/api/login</code>、<code>/api/session</code> 与 <code>/api/profile/delete</code>。</p></details>
    <details><summary><b>⑤ 隐私与安全</b><small>脱敏、加密存储、最小采集</small></summary><p>姓名、手机号、邮箱和证件号在经历文本中自动脱敏；本机账号使用 AES-GCM 在浏览器中加密隔离保存；公开版本不要求上传原始简历到公网。</p></details>
    <details><summary><b>⑥ 技术与运行</b><small>静态页面 + 本机服务 + 自动降级</small></summary><p>产品主体为静态 HTML/CSS/JS，可在 GitHub Pages 直接运行；本地服务负责需要密钥或联网的 AI 与实时来源接口。后端不可用时，页面保留浏览、筛选、规则匹配、经历推导和本地保存。</p></details>
    <details><summary><b>⑦ 评测与演进</b><small>契约测试 · 端到端 · 可复现快照</small></summary><p>仓库保留了 employment、study abroad、experience intel 的合约测试和可复现快照；前端能力冒烟测试覆盖档案同步、岗位图谱、97 项竞赛、留学子视图和静态降级。后续扩展继续遵循“来源可追溯、缺失不臆造、用户确认才入库”。</p></details>
  </section>`;
};

function renderModulePage(page) {
  const draftCourseCount = profileDraft?.courses?.length || 0;
  const draftSkillCount = profileDraft?.skills?.length || 0;
  const previewAchievements = profileIsReset ? [] : allEvidenceRecords();
  const previewEvidenceCount = previewAchievements.length;
  const previewVerifiedCount = previewAchievements.filter((item) => item.verified).length;
  const previewEvidenceNote = previewEvidenceCount
    ? (previewVerifiedCount
      ? `${previewVerifiedCount} 段已核验${previewEvidenceCount > previewVerifiedCount ? ` · ${previewEvidenceCount - previewVerifiedCount} 段待核验` : ""}`
      : "已识别，待本人核对")
    : "尚未录入";
  if (page === "profile") return `
    <div class="module-page">
      ${moduleHeader("BUILD ROUTE · 01 / 05", "基础信息", "先确认学校、专业和毕业状态，完成后再进入课程选择。", `<button class="button" type="button" data-action="import-resume"><i data-lucide="file-up"></i>导入简历</button><button class="button danger" type="button" data-action="reset-profile"><i data-lucide="rotate-ccw"></i>重置档案</button>`)}
      <input type="file" accept=".txt,.md,.pdf,.doc,.docx" data-resume-input hidden>
      <div class="module-grid profile-layout">
        <section class="module-panel">
          <div class="panel-top"><div><span>STEP 01</span><h2>基础信息</h2></div><span class="status-pill amber" data-profile-status>正在检查</span></div>
          <form class="form-grid prototype-form" data-profile-form>
            <label class="autocomplete-field" data-autocomplete-field>学校
              <span class="autocomplete-control">
                <input name="school" value="临江大学（双非）" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="profile-school-suggestions" data-autocomplete-input data-autocomplete-type="universities">
                <button class="autocomplete-toggle" type="button" tabindex="-1" aria-label="展开学校候选" data-autocomplete-toggle><i data-lucide="chevron-down"></i></button>
              </span>
              <span class="autocomplete-menu" id="profile-school-suggestions" role="listbox" data-autocomplete-menu hidden></span>
            </label>
            <label class="autocomplete-field" data-autocomplete-field>专业
              <span class="autocomplete-control">
                <input name="major" value="汉语言文学" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="profile-major-suggestions" data-autocomplete-input data-autocomplete-type="majors">
                <button class="autocomplete-toggle" type="button" tabindex="-1" aria-label="展开专业候选" data-autocomplete-toggle><i data-lucide="chevron-down"></i></button>
              </span>
              <span class="autocomplete-menu" id="profile-major-suggestions" role="listbox" data-autocomplete-menu hidden></span>
            </label>
            <label>年级<select name="grade"><option>大一</option><option>大二</option><option>大三</option><option>大四</option></select></label>
            <label>出生日期<input name="birthday" type="text" inputmode="numeric" autocomplete="bday" placeholder="YYYY-MM-DD（选填）" aria-describedby="birthday-error"><small class="field-error" id="birthday-error" data-birthday-error hidden>请输入真实日期，例如 2003-05-06</small></label>
            <label class="required">毕业年月<input name="graduation" value="2028-06" type="month"></label>
            <label class="required">学历<select name="degree"><option>本科</option><option>硕士</option><option>博士</option></select></label>
            <label class="field-wide">每周可投入<input name="hours" value="8 小时"></label>
          </form>
          <div class="resume-import-note" data-resume-note role="status" aria-live="polite" hidden></div>
          <div class="form-note"><i data-lucide="info"></i><span>毕业年月与学历必须确认，但可以先把后续课程和技能浏览完。</span></div>
        </section>
        <aside class="module-aside">
          <span class="aside-kicker">PROFILE PROGRESS</span>
          <div class="big-progress"><b data-profile-progress>—</b><span>档案完整度</span></div>
          <div class="check-list" data-profile-checklist>
            <span data-profile-check="identity"><i data-lucide="circle"></i>学校与专业</span>
            <span data-profile-check="courses"><i data-lucide="circle"></i>课程记录</span>
            <span data-profile-check="skills"><i data-lucide="circle"></i>技能标签</span>
            <span data-profile-check="graduation"><i data-lucide="circle"></i>毕业时间与学历</span>
            <span data-profile-check="evidence"><i data-lucide="circle"></i>经历与成果</span>
          </div>
          <button class="button primary full" type="button" data-action="save-profile">保存并进入课程 <i data-lucide="arrow-right"></i></button>
        </aside>
      </div>
      ${nativeProfileExtrasMarkup()}
    </div>`;

  if (page === "courses") return `
    <div class="module-page">
      ${moduleHeader("BUILD ROUTE · 02 / 05", "课程", "选择你已经修过或正在学习的课程，后续会用于路径判断和岗位匹配。")}
      <div class="module-grid profile-layout">
        <section class="module-panel profile-step-panel">${profileCourseSectionMarkup()}</section>
        <aside class="module-aside profile-step-aside">
          <span class="aside-kicker">COURSE PROGRESS</span>
          <div class="big-progress"><b data-course-step-count>0</b><span>已选课程</span></div>
          <div class="info-rows compact"><div><span>当前专业</span><b>${escapeHtml(profileBasics?.major || "尚未填写")}</b></div><div><span>下一步</span><b>技能选择</b></div></div>
          <button class="button primary full" type="button" data-action="save-profile">保存并进入技能 <i data-lucide="arrow-right"></i></button>
        </aside>
      </div>
    </div>`;

  if (page === "skills") return `
    <div class="module-page">
      ${moduleHeader("BUILD ROUTE · 03 / 05", "技能", "选择你已经掌握或正在学习的工具、语言和软件能力，可多选。")}
      <div class="module-grid profile-layout">
        <section class="module-panel profile-step-panel">${profileSkillSectionMarkup()}</section>
        <aside class="module-aside profile-step-aside profile-skill-aside">
          <span class="aside-kicker">SKILL PROGRESS</span>
          <div class="big-progress"><b data-skill-step-count>0</b><span>已选技能</span></div>
          <div class="info-rows compact"><div><span>已选课程</span><b>${selectedProfileCourses.size} 门</b></div><div><span>下一步</span><b>经历工坊</b></div></div>
          <button class="button primary full" type="button" data-action="save-profile">保存并预览档案 <i data-lucide="arrow-right"></i></button>
        </aside>
      </div>
    </div>`;

  if (page === "evidence") return `
    <div class="module-page">
      ${moduleHeader("BUILD ROUTE · 04 / 05", "经历工坊", "把课程、项目、竞赛与实习整理成可核验成果；只有你核对并确认后，才会写入档案。", profileIsReset ? `<button class="button evidence-header-action" type="button" data-page="profile"><i data-lucide="user-round-pen"></i>完善基础档案</button>` : `<button class="button evidence-header-action" type="button" data-page="preview"><i data-lucide="file-check-2"></i>查看档案预览</button>`)}
      <div class="evidence-workshop" data-evidence-workshop>${evidenceWorkshopMarkup()}</div>
    </div>`;

  if (page === "preview" && profileIsReset) return `
    <div class="module-page">
      ${moduleHeader("BUILD ROUTE · 05 / 05", "档案尚未建立", "补齐基础信息后，这里才会生成可确认的档案快照。")}
      <section class="stat-strip">
        ${statTile("0", "课程", "尚未录入")}
        ${statTile("0", "技能", "尚未录入")}
        ${statTile("0", "成果", "尚未录入")}
        ${statTile("0%", "完整度", "等待开始", "amber")}
      </section>
      <section class="module-panel empty-state">
        <span class="empty-state-icon"><i data-lucide="file-check-2"></i></span>
        <h2>从第一项客观信息开始</h2>
        <p>录入学校、专业、毕业时间和课程后，档案预览会同步生成，不需要重复填写。</p>
        <button class="button primary" data-page="profile">开始建立档案 <i data-lucide="arrow-right"></i></button>
      </section>
    </div>`;

  if (page === "preview") return `
    <div class="module-page">
      ${moduleHeader("BUILD ROUTE · 05 / 05", "先确认客观能力底盘，再探索方向", "核对已录入信息，确认后会生成档案快照，下游匹配与诊断自动继承。", `<button class="button" data-page="profile"><i data-lucide="pencil"></i>修改档案</button>`)}
      <section class="stat-strip">
        ${statTile(String(draftCourseCount), "课程", draftCourseCount ? "已选择课程" : "尚未录入")}
        ${statTile(String(draftSkillCount), "技能", draftSkillCount ? "已选择技能" : "尚未录入", "green")}
        ${statTile(String(previewEvidenceCount), "成果", previewEvidenceNote, "blue")}
        ${statTile(profileDraft ? "100%" : "待保存", "完整度", profileDraft ? "已保存最新档案" : "内容已填写，尚未保存", profileDraft ? "green" : "amber")}
      </section>
      <div class="module-grid preview-layout">
        <section class="module-panel">
          <div class="panel-top"><div><span>ACADEMIC</span><h2>学籍与课程</h2></div><span class="status-pill green">基本就绪</span></div>
          <div class="info-rows">
            <div><span>院校专业</span><b>${escapeHtml(profileDraft?.school || "临江大学")} · ${escapeHtml(profileDraft?.major || "汉语言文学")}</b></div>
            <div><span>届别</span><b>${escapeHtml((profileDraft?.graduation || "2028-06").slice(0, 4))} 届 · ${escapeHtml(profileDraft?.degree || "本科")}</b></div>
            <div><span>成绩</span><b>均分 82 · 排名 18/120</b></div>
            <div><span>课程</span><b>${escapeHtml((profileDraft?.courses || []).join("、") || "尚未选择课程")}</b></div>
          </div>
        </section>
        <section class="module-panel">
          <div class="panel-top"><div><span>EVIDENCE</span><h2>技能与成果</h2></div><span class="status-pill blue">${previewEvidenceCount} 段经历</span></div>
          <div class="evidence-list">
            <div><i data-lucide="badge-check"></i><span><b>${escapeHtml((profileDraft?.skills || []).slice(0, 4).join("、") || "尚未选择技能")}</b><small>已选择技能 · ${draftSkillCount} 项</small></span></div>
            ${previewAchievements.map((item) => `<div class="evidence-preview-row"><i data-lucide="file-check"></i><span><b>${escapeHtml(item.title)}</b><small>${escapeHtml(item.type || "其他")} · ${escapeHtml(item.role || item.action || (item.verified ? "已核验" : "待核对"))}</small></span><button class="button preview-evidence-edit" type="button" data-preview-evidence-edit="${escapeHtml(item.id)}" aria-label="修改 ${escapeHtml(item.title)}"><i data-lucide="pencil"></i>修改</button></div>`).join("")}
          </div>
        </section>
      </div>
      <div class="confirm-ribbon"><div><b>确认归档后，将用于四条路径诊断</b><span>${profileDraft ? "档案信息已保存，可继续确认归档。" : "当前内容尚未保存，请先返回档案页确认。"}</span></div>${profileDraft ? `<button class="button primary" data-action="confirm-profile">确认归档，去探索路径 <i data-lucide="arrow-right"></i></button>` : `<button class="button primary" data-page="profile">返回保存档案 <i data-lucide="arrow-right"></i></button>`}</div>
    </div>`;

  if (page === "paths") {
    normalizeSelectedPathsForContext();
    const keys = Object.keys(PATH_DIAGNOSIS);
    const selected = keys.filter((key) => selectedPaths.has(key));
    const primary = selectedPaths.has(primaryPath) ? primaryPath : selected[0] || "abroad";
    const scenario = getPathScenario(primary);
    const context = recommendationContext();
    const time = profileTimeContext();
    const ready = context.hasData;
    return `
      <div class="module-page">
        ${moduleHeader("ROUTE PLANNING", "你正在考虑哪几条路？", "先选择正在考虑的路线，再依据当前年级、档案和经历完成最值得做的下一步。路径节点会自动随年级调整。")}
        <div class="path-picker-head">
          <div><span>选择关注路线</span><b>${escapeHtml(time.grade)}${context.major ? ` · ${escapeHtml(context.major)}` : ""} · 可按当前诊断调整主路线</b></div>
          <em data-path-selected-count aria-live="polite">已选 ${selected.length} 条</em>
        </div>
        <div class="path-grid">${keys.map(pathCardMarkup).join("")}</div>
        <div class="module-grid diagnosis-layout">
          <section class="module-panel diagnosis-main">
            <div class="diagnosis-title"><span data-path-diagnosis-label>${escapeHtml(ready ? scenario.label : "等待档案")}</span><h2 data-path-diagnosis-title>${escapeHtml(ready ? scenario.title : "先补齐档案，才能判断这条路径是否适合你")}</h2></div>
            <div class="diagnosis-score"><div><b data-path-score>${escapeHtml(ready ? scenario.score : "—")}</b><span>方向匹配</span></div><p data-path-diagnosis-copy>${escapeHtml(ready ? scenario.copy : "路径偏好已经保留。补充学校、专业、课程与技能后，系统会重新生成对应诊断。")}</p></div>
            <div class="two-point">
              <button class="path-next-action" type="button" data-page="${ready ? "roadmap" : "profile"}" data-roadmap-route="${ready ? primary : ""}" data-path-next-action><span>下一步 · 现在做</span><b data-path-next>${escapeHtml(ready ? scenario.next : "继续完善个人档案")}</b><small data-path-next-note>${escapeHtml(ready ? scenario.nextNote : "当前选择会自动带入首页和后续规划")}</small><i data-lucide="arrow-up-right" aria-hidden="true"></i></button>
              <div class="path-deadline-point"><span>最近硬节点</span><b data-path-deadline>${escapeHtml(scenario.deadline)}</b><small data-path-deadline-note>${escapeHtml(scenario.deadlineNote)}</small></div>
            </div>
          </section>
          <aside class="module-aside"><span class="aside-kicker">NEXT 90 DAYS</span><div data-path-timeline>${pathTimelineMarkup(selected)}</div></aside>
        </div>
        ${nativePathInsightsMarkup(selected)}
      </div>`;
  }

  if (page === "jobs") {
    const state = catalogState.jobs;
    const viewTabs = [
      ["overview", "岗位总览", "layout-grid"], ["list", "岗位列表", "search"], ["calendar", "校招日历", "calendar-days"], ["saved", "投递看板", "list-checks"]
    ];
    const directionGroups = jobDirectionGroups();
    const categoryCounts = new Map(directionGroups.map((group) => [group.id, group.count]));
    const categories = directionGroups.map((group) => group.id);
    const companies = [...new Set(CATALOG.jobs.map((job) => job.org).filter(Boolean))].sort((a, b) => a.localeCompare(b, "zh-CN"));
    const cities = [...new Set(CATALOG.jobs.flatMap((job) => job.locations || []))].sort((a, b) => a.localeCompare(b, "zh-CN"));
    const industries = [...new Set(CATALOG.jobs.map((job) => job.industry).filter(Boolean))].sort((a, b) => a.localeCompare(b, "zh-CN"));
    const graduations = [...new Set(CATALOG.jobs.flatMap((job) => (job.hardGate?.graduationYears || []).map(String)))].sort();
    const statuses = [...new Set(CATALOG.jobs.map((job) => job.sourceSnapshot?.status).filter(Boolean))].sort();
    const companyTypes = [...new Set(CATALOG.jobs.map((job) => job.companyType).filter(Boolean))].sort((a, b) => a.localeCompare(b, "zh-CN"));
    const degrees = ["本科", "硕士", "博士", "大专"].map((value) => [value, value]);
    let panel = "";

    if (state.view === "overview") {
      const topJobs = filteredJobCatalog().slice(0, 6);
      panel = `<div class="catalog-overview">
        ${jobRecommendationMarkup()}
        ${nativeJobOverviewMarkup(directionGroups)}
        <section class="module-panel">
          <div class="panel-top"><div><span>RECENT JOBS</span><h2>最近收录岗位</h2></div><span class="status-pill green">${CATALOG.jobs.length} 个总数</span></div>
          ${topJobs.map((job) => jobCatalogRow(job)).join("")}
        </section>
      </div>`;
    } else if (state.view === "calendar") {
      const calendar = [...CATALOG.campusCalendar].sort((a, b) => String(a.applyEnd || "9999").localeCompare(String(b.applyEnd || "9999"))).slice(0, 24);
      panel = `<section class="module-panel">
        <div class="panel-top"><div><span>CAMPUS CALENDAR</span><h2>校招与实习日历</h2></div><span class="status-pill">${CATALOG.campusCalendar.length} 个项目</span></div>
        ${calendar.map((item) => `<a class="module-row calendar-card" href="${escapeHtml(item.applyUrl || item.sourceUrl || "#")}" target="_blank" rel="noopener">
          <span class="date-box">${escapeHtml((item.applyEnd || "待定").slice(5))}</span>
          <div class="module-row-main"><b>${escapeHtml(item.company)} · ${escapeHtml(item.projectType || "招聘项目")}</b><span>${escapeHtml((item.tracks || []).slice(0, 5).join(" / ") || "岗位方向待确认")}</span><small>${escapeHtml(item.sector || "")} · ${escapeHtml((item.cities || []).slice(0, 4).join(" / ") || "城市待定")}${item.openJobs ? ` · ${item.openJobs} 个开放岗位` : ""}</small></div>
          <em>${item.gradYear ? `${item.gradYear} 届` : "查看"}</em><span class="row-action" aria-hidden="true"><i data-lucide="arrow-up-right"></i></span>
        </a>`).join("")}
      </section>`;
    } else if (state.view === "saved") {
      const savedJobs = CATALOG.jobs.filter((job) => state.saved.has(job.id));
      const groups = [
        ["campus", "校招 / 应届"], ["intern", "实习"], ["social", "社招 / 其他"]
      ];
      panel = `${nativeSavedFunnelMarkup(savedJobs)}
      <details class="module-panel saved-type-breakdown">
        <summary>按招聘类型查看 <small>保留原来的校招 / 实习 / 社招分组</small></summary>
        <div class="panel-top"><div><span>APPLICATION BOARD</span><h2>我的投递看板</h2></div><span class="status-pill ${savedJobs.length ? "green" : ""}">${savedJobs.length} 个收藏岗位</span></div>
        ${savedJobs.length ? `<div class="catalog-kanban">${groups.map(([key, label]) => `<section><h3>${label} <span>${savedJobs.filter((job) => key === "social" ? !["campus", "intern"].includes(jobTypeBucket(job)) : jobTypeBucket(job) === key).length}</span></h3><div>${savedJobs.filter((job) => key === "social" ? !["campus", "intern"].includes(jobTypeBucket(job)) : jobTypeBucket(job) === key).map((job) => jobCatalogRow(job)).join("") || `<p>暂无岗位</p>`}</div></section>`).join("")}</div>` : `<div class="catalog-empty"><p>还没有收藏岗位。</p><button class="button primary" data-job-view="list">去岗位列表挑选</button></div>`}
      </details>`;
    } else {
      const filtered = filteredJobCatalog();
      const totalPages = Math.max(1, Math.ceil(filtered.length / CATALOG_PAGE_SIZE));
      state.page = Math.min(state.page, totalPages);
      const start = (state.page - 1) * CATALOG_PAGE_SIZE;
      const end = Math.min(start + CATALOG_PAGE_SIZE, filtered.length);
      panel = `<div class="module-grid jobs-layout">
        <section class="module-panel">
          <form class="catalog-filters ${state.filtersOpen ? "" : "filters-collapsed"}" data-job-filters>
            <label class="catalog-search">搜索<input name="q" type="search" value="${escapeHtml(state.q)}" placeholder="搜索岗位、企业、城市或技能"></label>
            <label>招聘方式<select name="type">${selectOptions([["campus", "校招"], ["intern", "实习"], ["social", "社招"]], state.type, "全部方式")}</select></label>
            <label>城市<select name="city">${selectOptions(cities, state.city, "全部城市")}</select></label>
            <label>学历<select name="degree">${selectOptions(degrees, state.degree, "全部学历")}</select></label>
            <div class="catalog-filter-actions"><button class="button primary" type="submit">应用筛选</button><button class="button" type="button" data-reset-job-filters>清空条件</button></div>
          </form>
          <div class="toolbar catalog-quickfilters"><button class="filter-chip ${state.category === "all" ? "active" : ""}" data-job-category="all">全部岗位</button>${categories.slice(0, 10).map((category) => `<button class="filter-chip ${state.category === category ? "active" : ""}" data-job-category="${escapeHtml(category)}">${escapeHtml(category)}</button>`).join("")}${state.direction !== "all" ? `<button class="filter-chip active" type="button" data-job-direction-clear>清除方向筛选</button>` : ""}<span class="toolbar-spacer"></span><span class="muted">${filtered.length} 个结果</span></div>
          ${nativeJobCompareMarkup()}
          ${nativeJobSourcesMarkup()}
          <div class="panel-top"><div><span>JOB LIBRARY</span><h2>岗位列表</h2></div><span class="status-pill green" data-catalog-count>${filtered.length} 个岗位</span></div>
          ${filtered.slice(start, end).map((job) => jobCatalogRow(job)).join("") || `<div class="catalog-empty">当前筛选条件下没有岗位。</div>`}
          ${catalogPager("jobs", state.page, totalPages, start, end, filtered.length)}
        </section>
        <aside class="module-aside">
          <span class="aside-kicker">CATALOG STATUS</span>
          <div class="big-progress"><b>${CATALOG.jobs.length}</b><span>全部岗位可浏览</span></div>
          <div class="info-rows compact"><div><span>校招 / 应届</span><b>${CATALOG.jobs.filter((job) => jobTypeBucket(job) === "campus").length} 个</b></div><div><span>实习</span><b>${CATALOG.jobs.filter((job) => jobTypeBucket(job) === "intern").length} 个</b></div><div><span>覆盖城市</span><b>${cities.length} 个</b></div><div><span>收藏</span><b>${state.saved.size} 个</b></div></div>
        </aside>
      </div>`;
    }

    return `<div class="module-page">
      ${libraryCategoryTabs("jobs")}
      ${moduleHeader("CAREER LIBRARY", "岗位库", "按招聘方式、城市和学历筛选真实岗位，查看要求、来源与投递窗口。", `<button class="button primary" data-action="catalog-filter"><i data-lucide="sliders-horizontal"></i>筛选岗位</button>`)}
      <div class="catalog-view-tabs" role="navigation" aria-label="岗位库视图">${viewTabs.map(([key, label, icon]) => `<button class="${state.view === key ? "active" : ""}" data-job-view="${key}" aria-pressed="${state.view === key}"><i data-lucide="${icon}" aria-hidden="true"></i><span>${label}</span></button>`).join("")}</div>
      ${panel}
    </div>`;
  }

  if (page === "abroad") {
    const state = catalogState.abroad;
    const tabs = [
      ["overview", "选校概览"], ["programs", "项目库"],
      ["cases", "真实案例"], ["compare", "横向对比"],
      ["shortlist", "冲稳保清单"], ["outline", "文书提纲"]
    ];
    const filtered = filteredProgramCatalog();
    const query = state.q.trim().toLowerCase();
    const filteredCataloguePrograms = CATALOGUE_PROGRAMS.filter((program) => {
      if (state.region.length && !state.region.includes(program.region)) return false;
      if (state.university.length && !state.university.includes(program.universityId)) return false;
      if (state.discipline !== "all" && program.discipline !== state.discipline) return false;
      if (state.budget !== "all") {
        const estimate = programCostEstimate(program);
        if (estimate && Math.max(estimate.totalMin, estimate.totalMax) * 10000 > Number(state.budget)) return false;
      }
      if (state.ielts !== "all") {
        const requirement = Number(catalogueIelts(program));
        if (!Number.isFinite(requirement) || requirement > Number(state.ielts)) return false;
      }
      if (!query) return true;
      return `${program.schoolZh} ${program.schoolEn} ${program.titleZh || ""} ${program.titleEn} ${program.discipline} ${program.tuition || ""} ${program.cscseMajor || ""} ${program.status || ""}`.toLowerCase().includes(query);
    });
    const unifiedPrograms = [
      ...filtered.map(({ program, university }) => ({ program, university })),
      ...filteredCataloguePrograms.map((program) => ({ program, university: UNIVERSITY_BY_ID.get(program.universityId) }))
    ];
    const disciplineValues = Object.entries(ABROAD_DISCIPLINE_LABELS);
    const universityValues = universityOptionsForRegion(state.region);
    const caseRegions = [...new Set(CATALOG.cases.map((item) => {
      const program = ALL_PROGRAM_BY_ID.get(item.programId);
      return program ? UNIVERSITY_BY_ID.get(program.universityId)?.region : item.regionKey;
    }).filter(Boolean))].map((key) => [key, ABROAD_REGION_LABELS[key] || key]);
    const caseTiers = [...new Set(CATALOG.cases.map((item) => item.undergradTier).filter(Boolean))].sort();
    const caseMajors = [...new Set(CATALOG.cases.map((item) => item.majorFamily).filter(Boolean))].sort();
    const caseRows = CATALOG.cases.filter((item) => {
      const program = ALL_PROGRAM_BY_ID.get(item.programId);
      const university = program ? UNIVERSITY_BY_ID.get(program.universityId) : null;
      if (state.caseOutcome !== "all" && item.outcome !== state.caseOutcome) return false;
      if (state.caseRegion !== "all" && (university?.region || item.regionKey) !== state.caseRegion) return false;
      if (state.caseTier !== "all" && item.undergradTier !== state.caseTier) return false;
      if (state.caseMajor !== "all" && item.majorFamily !== state.caseMajor) return false;
      if (state.caseGpaMin !== "" && (item.gpaPercent == null || item.gpaPercent < Number(state.caseGpaMin))) return false;
      return true;
    });
    const casePages = Math.max(1, Math.ceil(caseRows.length / CATALOG_PAGE_SIZE));
    state.casePage = Math.min(state.casePage, casePages);
    const caseStart = (state.casePage - 1) * CATALOG_PAGE_SIZE;
    const caseEnd = Math.min(caseStart + CATALOG_PAGE_SIZE, caseRows.length);
    let panel = "";

    if (state.tab === "overview") {
      const picks = unifiedPrograms.slice(0, 6);
      panel = `<div class="catalog-overview">
        <section class="module-panel">
          <div class="panel-top"><div><span>DISCIPLINES</span><h2>按学科赛道看</h2></div><span class="status-pill">${disciplineValues.length} 个赛道</span></div>
          <div class="catalog-summary-grid">${disciplineValues.map(([key, label]) => {
            const count = unifiedPrograms.filter(({ program }) => program.discipline === key).length;
            return `<button type="button" data-abroad-discipline="${key}"><b>${escapeHtml(label)}</b><span><strong>${count}</strong> 个项目</span></button>`;
          }).join("")}</div>
        </section>
        <section class="module-panel">
          <div class="panel-top"><div><span>PROGRAM PICKS</span><h2>值得看的项目</h2></div><span class="status-pill green">${unifiedPrograms.length} 个项目</span></div>
          ${picks.map(({ program, university }) => unifiedProgramRow(program, university)).join("")}
        </section>
      </div>`;
    } else if (state.tab === "cases") {
      panel = `<section class="module-panel">
        <div class="panel-top"><div><span>OFFER + REJECT</span><h2>真实录取与拒信案例</h2></div><span class="status-pill">${caseRows.length} 条</span></div>
        <form class="catalog-filters" data-case-filters>
          <label>国家 / 地区<select name="region">${selectOptions(caseRegions, state.caseRegion, "全部地区")}</select></label>
          <label>本科梯度<select name="tier">${selectOptions(caseTiers.map((key) => [key, CASE_TIER_LABELS[key] || key]), state.caseTier, "全部梯度")}</select></label>
          <label>本科专业族<select name="major">${selectOptions(caseMajors.map((key) => [key, ABROAD_DISCIPLINE_LABELS[key] || key]), state.caseMajor, "全部专业")}</select></label>
          <label>最低 GPA<input name="gpaMin" type="number" min="0" max="100" value="${escapeHtml(state.caseGpaMin)}" placeholder="如 80"></label>
          <div class="catalog-filter-actions"><button class="button primary" type="submit">筛选案例</button><button class="button" type="button" data-reset-case-filters>清空条件</button></div>
        </form>
        <div class="toolbar"><button class="filter-chip ${state.caseOutcome === "all" ? "active" : ""}" data-case-outcome="all">全部结果</button>${Object.entries(CASE_OUTCOME_LABELS).map(([key, label]) => `<button class="filter-chip ${state.caseOutcome === key ? "active" : ""}" data-case-outcome="${key}">${label}</button>`).join("")}<span class="toolbar-spacer"></span><span class="muted">含录取、有条件录取、候补与拒信</span></div>
        ${caseRows.slice(caseStart, caseEnd).map((item) => {
          const program = ALL_PROGRAM_BY_ID.get(item.programId);
          const university = program ? UNIVERSITY_BY_ID.get(program.universityId) : null;
          return `<button class="module-row case-card" type="button" aria-haspopup="dialog" data-case-id="${escapeHtml(item.id)}">
            <span class="entity-logo monogram"><b>${escapeHtml((CASE_OUTCOME_LABELS[item.outcome] || "案").slice(0, 1))}</b></span>
            <div class="module-row-main"><b>${escapeHtml(program?.titleZh || item.titleZh || item.rawProgramTitle || "项目待补充")}</b><span>${escapeHtml(university?.nameZh || item.schoolZh || "")} · ${escapeHtml(CASE_OUTCOME_LABELS[item.outcome] || item.outcome)}</span><small>${escapeHtml(item.undergradSchoolTag || "背景未披露")} · ${item.gpaPercent != null ? `GPA ${item.gpaPercent}` : escapeHtml(item.gpaRawText || "GPA 未披露")} · ${escapeHtml(item.langText || "语言未披露")}</small></div>
            <em>${escapeHtml(CASE_OUTCOME_LABELS[item.outcome] || item.outcome)}</em><span class="row-action" aria-hidden="true"><i data-lucide="arrow-up-right"></i></span>
          </button>`;
        }).join("") || `<div class="catalog-empty">当前结果类型下没有案例。</div>`}
        ${catalogPager("abroad-cases", state.casePage, casePages, caseStart, caseEnd, caseRows.length)}
      </section>`;
    } else if (state.tab === "compare" || state.tab === "shortlist" || state.tab === "outline") {
      const selectedIds = state.tab === "compare" ? state.compare : state.saved;
      const items = [...selectedIds].map((id) => PROGRAM_BY_ID.get(id)).filter(Boolean).map((program) => ({ program, university: UNIVERSITY_BY_ID.get(program.universityId) }));
      if (state.tab === "outline" && state.selected) {
        const program = PROGRAM_BY_ID.get(state.selected);
        const university = program ? UNIVERSITY_BY_ID.get(program.universityId) : null;
        panel = program ? `<section class="module-panel outline-panel">
          <div class="panel-top"><div><span>STATEMENT OUTLINE</span><h2>${escapeHtml(university?.nameZh || "")} · ${escapeHtml(program.titleZh || program.titleEn)}</h2></div><span class="status-pill">结构化提纲</span></div>
          <div class="detail-facts"><div><span>项目方向</span><b>${escapeHtml(ABROAD_DISCIPLINE_LABELS[program.discipline] || program.discipline)}</b></div><div><span>语言政策</span><b>${escapeHtml(ABROAD_LANGUAGE_LABELS[program.langPolicy] || program.langPolicy)}</b></div><div><span>核心课程</span><b>${escapeHtml((program.coreModules || []).slice(0, 4).join(" / "))}</b></div><div><span>申请原文</span><b>${escapeHtml(program.requirementQuote || "待核验")}</b></div></div>
          <section class="detail-section"><h3>建议结构</h3><p>1. 为什么选择这个方向；2. 课程、项目与证据如何支撑先修要求；3. 为什么选择该项目与核心课程；4. 职业目标与毕业后规划。</p></section>
          <div class="drawer-actions"><button class="button" data-copy-abroad-outline="${escapeHtml(program.id)}">复制 Markdown</button><button class="button" data-export-abroad-outline="${escapeHtml(program.id)}">导出 .md</button><button class="button primary" data-abroad-tab="programs">返回项目库继续挑选</button></div>
        </section>` : `<div class="module-panel empty-state"><h2>先从项目库选择一个项目</h2><button class="button primary" data-abroad-tab="programs">打开项目库</button></div>`;
      } else {
        if (state.tab === "compare" && items.length) {
          const rows = [
            ["学校", ({ university }) => university?.nameZh || "—"],
            ["地区", ({ university }) => ABROAD_REGION_LABELS[university?.region] || university?.region || "—"],
            ["学科", ({ program }) => ABROAD_DISCIPLINE_LABELS[program.discipline] || program.discipline],
            ["学制", ({ program }) => `${program.durationMonths || "—"} 个月`],
            ["年总花费", ({ program }) => programBudgetWan(program) == null ? "待核验" : `约 ¥${programBudgetWan(program).toFixed(1)}万`],
            ["IELTS", ({ program }) => `总分 ${program.ieltsOverall || "—"} / 小分 ${program.ieltsSubMin || "—"}`],
            ["语言政策", ({ program }) => ABROAD_LANGUAGE_LABELS[program.langPolicy] || program.langPolicy],
            ["先修要求", ({ program }) => ABROAD_PREREQ_LABELS[program.prereqMode] || program.prereqMode],
            ["资格诊断", ({ program }) => {
              const audit = engineAbroadMatch(program.id)?.result;
              if (!audit) return "该项目完整先修/分层字段待核验";
              const band = { reach: "冲刺", match: "稳妥", safety: "保底", blocked: "受限" }[audit.band] || audit.band;
              return `${band} · ${Number(audit.score || 0)} 分 · ${audit.eligibility?.status || "UNKNOWN"}`;
            }],
            ["最近截止", ({ program }) => programDeadline(program) || "待核验"],
            ["核心课程", ({ program }) => (program.coreModules || []).slice(0, 4).join(" / ") || "待核验"]
          ];
          panel = `<section class="module-panel">
            <div class="panel-top"><div><span>COMPARE</span><h2>横向对比项目</h2></div><span class="status-pill">${items.length} / 4 项</span></div>
            <div class="compare-table" style="--compare-count:${items.length}">
              <div class="compare-row compare-head"><span>对比项</span>${items.map(({ program }) => `<b>${escapeHtml(program.titleZh || program.titleEn)}</b>`).join("")}</div>
              ${rows.map(([label, getter]) => `<div class="compare-row"><span>${label}</span>${items.map((item) => `<div>${escapeHtml(getter(item))}</div>`).join("")}</div>`).join("")}
              <div class="compare-row"><span>操作</span>${items.map(({ program }) => `<div><button class="button" data-program-compare="${escapeHtml(program.id)}" aria-pressed="true">移出对比</button></div>`).join("")}</div>
            </div>
            <div class="compare-actions"><button class="button" data-abroad-tab="programs">继续添加项目</button></div>
          </section>`;
        } else {
          const legacyAbroad = engineStateFromVisual().abroadPrefs || {};
          const stages = [["planning", "选校定项"], ["materials", "文书与推荐信"], ["language", "语言备考"], ["submitted", "已网申"], ["offer", "已录取"], ["decision", "留位/签证"]];
          panel = `<section class="module-panel">
            <div class="panel-top"><div><span>${state.tab === "compare" ? "COMPARE" : "SHORTLIST"}</span><h2>${state.tab === "compare" ? "横向对比项目" : "我的冲稳保清单"}</h2></div><span class="status-pill">${items.length} 个项目</span></div>
            ${items.length ? items.map(({ program, university }) => `<article class="shortlist-item">${programCatalogRow(program, university)}<div class="shortlist-stage"><span>申请阶段</span><select data-abroad-stage="${escapeHtml(program.id)}">${stages.map(([value, label]) => `<option value="${value}" ${(legacyAbroad.stages?.[program.id] || "planning") === value ? "selected" : ""}>${label}</option>`).join("")}</select></div></article>`).join("") : `<div class="catalog-empty"><p>${state.tab === "compare" ? "还没有加入对比的项目。" : "还没有加入选校清单的项目。"}</p><button class="button primary" data-abroad-tab="programs">去项目库挑选</button></div>`}
          </section>`;
        }
      }
    } else {
      const totalPages = Math.max(1, Math.ceil(unifiedPrograms.length / CATALOG_PAGE_SIZE));
      state.page = Math.min(state.page, totalPages);
      const start = (state.page - 1) * CATALOG_PAGE_SIZE;
      const end = Math.min(start + CATALOG_PAGE_SIZE, unifiedPrograms.length);
      panel = `<div class="module-grid abroad-layout">
        <section class="module-panel">
          <form class="catalog-filters ${state.filtersOpen ? "" : "filters-collapsed"}" data-abroad-filters>
            ${catalogMultiSelectMarkup({ name: "region", label: "地区", options: Object.entries(ABROAD_REGION_LABELS), selected: state.region, emptyLabel: "全部地区" })}
            ${catalogMultiSelectMarkup({ name: "university", label: "院校", options: universityValues, selected: state.university, emptyLabel: "全部院校", searchable: true })}
            <label class="catalog-search">搜索<input name="q" type="search" value="${escapeHtml(state.q)}" placeholder="搜索学校、项目、方向或核心课程"></label>
            <label>专业赛道<select name="discipline">${selectOptions(disciplineValues, state.discipline, "全部赛道")}</select></label>
            <label>年预算<select name="budget">${selectOptions([["200000", "≤ 20 万"], ["360000", "≤ 36 万"], ["500000", "≤ 50 万"]], state.budget, "不限预算")}</select></label>
            <label>IELTS 要求<select name="ielts">${selectOptions([["6", "≤ 6.0"], ["6.5", "≤ 6.5"], ["7", "≤ 7.0"], ["7.5", "≤ 7.5"]], state.ielts, "不限雅思")}</select></label>
            <div class="catalog-filter-actions abroad-filter-actions"><button class="button primary" type="submit">应用筛选</button><button class="button" type="button" data-reset-abroad-filters>清空条件</button></div>
          </form>
          ${nativeAbroadLiveLookupMarkup()}
          <div class="panel-top"><div><span>PROGRAM LIBRARY</span><h2>全部项目</h2></div><span class="status-pill" data-catalog-count>${unifiedPrograms.length} 个项目</span></div>
          ${unifiedPrograms.slice(start, end).map(({ program, university }) => unifiedProgramRow(program, university)).join("") || `<div class="catalog-empty">当前筛选条件下没有项目。</div>`}
          ${catalogPager("abroad", state.page, totalPages, start, end, unifiedPrograms.length)}
        </section>
        <aside class="module-aside program-route-aside">
          <span class="aside-kicker">CATALOG STATUS</span>
          <div class="big-progress"><b>${UNIFIED_PROGRAM_COUNT}</b><span>全部项目</span></div>
          <div class="info-rows compact"><div><span>覆盖院校</span><b>${UNIFIED_PROGRAM_UNIVERSITY_COUNT} 所</b></div><div><span>真实案例</span><b>${CATALOG.cases.length} 条</b></div><div><span>对比</span><b>${state.compare.size} / 4 项</b></div><div><span>清单</span><b>${state.saved.size} 项</b></div></div>
        </aside>
      </div>`;
    }

    return `<div class="module-page">
      ${libraryCategoryTabs("abroad")}
      ${moduleHeader("STUDY ABROAD", "留学库", "按地区、专业赛道、预算和语言要求筛选项目，并查看真实录取案例。", `<button class="button primary" data-action="catalog-filter"><i data-lucide="sliders-horizontal"></i>筛选项目</button>`)}
      ${abroadRecommendationMarkup()}
      <div class="catalog-view-tabs abroad-tabs">${tabs.map(([key, label]) => `<button class="${state.tab === key ? "active" : ""}" data-abroad-tab="${key}" aria-pressed="${state.tab === key}">${label}</button>`).join("")}</div>
      ${panel}
    </div>`;
  }

  if (page === "comps") return `
    <div class="module-page">
      ${libraryCategoryTabs("comps")}
      ${moduleHeader("COMPETITION LIBRARY", "竞赛库", "97 项竞赛统一管理：按专业、路径和能力要求筛选，设为目标后进入成长路线与冲突海图。")}
      ${nativeCompetitionsMarkup()}
    </div>`;

  if (page === "roadmap") {
    if (profileDraft || recommendationContext().hasData) return roadmapMarkup();
    return `
      <div class="module-page">
        ${moduleHeader("GROWTH ROADMAP", "尚未生成成长路线", "路线依赖课程、技能和经历的当前状态。先补齐档案，再安排下一步。")}
        <section class="module-panel empty-state">
          <span class="empty-state-icon"><i data-lucide="map"></i></span>
          <h2>没有档案，就不会生成假任务</h2>
          <p>完成基础信息或导入简历后，系统会按目标路径、年级和可用时间拆分任务。</p>
          <button class="button primary" data-page="profile">去建立档案 <i data-lucide="arrow-right"></i></button>
        </section>
      </div>`;
  }

  if (page === "intel") return `
    <div class="module-page">
      ${moduleHeader("EXPERIENCE INTELLIGENCE", "实战情报", "按与你相似的起点过滤经验、窗口和避坑信息。来源、日期和证据都要可追溯，可收藏、采纳并导入面试复盘。")}
      <div class="toolbar"><button class="filter-chip active" data-intel-filter="all">全部</button><button class="filter-chip" data-intel-filter="同起点">同起点</button><button class="filter-chip" data-intel-filter="本周行动">本周行动</button><button class="filter-chip" data-intel-filter="避坑">避坑</button><button class="filter-chip" data-intel-filter="倒计时">倒计时</button></div>
      ${nativeIntelMarkup()}
      <div class="intel-section-head"><span>MORE SOURCES</span><b>更多收录情报</b></div>
      <div class="intel-layout">
        <article class="intel-card" data-intel-tags="同起点 倒计时 避坑"><img src="assets/zhihu-preview.png" alt="知乎"><div><span>知乎 · 匹配 89 · 2026-12-06</span><h3>双非经管如何避开备考与秋招冲突</h3><p>先确定目标院校和投递窗口，再用同一份项目证据服务留学、考研复试与就业。</p><div class="chip-row"><span class="skill-chip">时间规划</span><span class="skill-chip">同起点</span></div></div><button class="row-action" data-intel-open><i data-lucide="arrow-up-right"></i></button></article>
        <article class="intel-card" data-intel-tags="本周行动 避坑"><img src="assets/nowcoder-preview.png" alt="牛客"><div><span>牛客 · 匹配 84 · 2026-12-05</span><h3>商业分析实习一面复盘：SQL 与业务归因怎么问</h3><p>面试官连续追问留存下降、渠道归因与取数口径，先把分析过程讲清楚比堆工具更重要。</p><div class="chip-row"><span class="skill-chip">SQL</span><span class="skill-chip">面试题</span></div></div><button class="row-action" data-intel-open><i data-lucide="arrow-up-right"></i></button></article>
        <article class="intel-card" data-intel-tags="本周行动 倒计时"><img src="assets/github.svg" alt="GitHub"><div><span>GitHub · 官方源 · 2026-12-07</span><h3>2027 夏令营信息追踪仓库</h3><p>当前收录 185 条院校通知，含报名截止、材料清单与官网链接。</p><div class="chip-row"><span class="skill-chip">保研</span><span class="skill-chip">官方来源</span></div></div><button class="row-action" data-intel-open><i data-lucide="arrow-up-right"></i></button></article>
      </div>
    </div>`;

  if (page === "conflict") return `
    <div class="module-page">
      ${moduleHeader("SCHEDULE CONFLICT", "冲突海图", "把课程、考试、实习、申请和竞赛节点放到同一张时间轴上，自动识别撞期和每周负荷。")}
      ${nativeConflictMarkup()}
    </div>`;

  if (page === "tech") return `
    <div class="module-page">
      ${moduleHeader("ENGINE & TRANSPARENCY", "引擎与技术", "查看数据来源、更新时间和匹配口径。任何门槛与结论都应能追溯。", `<span class="status-pill green">系统正常</span>`)}
      <div class="tech-grid">
        <section class="module-panel"><div class="panel-top"><div><span>DATA SOURCES</span><h2>数据来源</h2></div><span class="status-pill green">4 / 4 在线</span></div><div class="source-list"><div><img src="assets/github.svg" alt="GitHub"><span><b>GitHub 开源经验仓</b><small>最近更新 2026-12-07 · 185 条</small></span><em>在线</em></div><div><img src="assets/zhihu-preview.png" alt="知乎"><span><b>知乎公开经验</b><small>最近更新 2026-12-06 · 32 条</small></span><em>在线</em></div><div><img src="assets/nowcoder-preview.png" alt="牛客"><span><b>牛客面试与岗位信息</b><small>最近更新 2026-12-05 · 71 条</small></span><em>在线</em></div></div></section>
        <section class="module-panel"><div class="panel-top"><div><span>MATCHING LOGIC</span><h2>匹配口径</h2></div></div><div class="info-rows"><div><span>档案权重</span><b>课程 / 技能 / 成果</b></div><div><span>岗位门槛</span><b>学历 / 届别 / 技能 / 城市</b></div><div><span>缺失数据</span><b>显示“待核验”，不生成伪精确结论</b></div><div><span>更新时间</span><b>2026-12-08 09:30</b></div></div></section>
      </div>
      ${nativeTechDetailsMarkup()}
    </div>`;

  return "";
}

document.addEventListener("DOMContentLoaded", () => {
  hydrateVisualState();
  if (window.lucide) window.lucide.createIcons();
  document.querySelectorAll("svg.lucide").forEach((icon) => icon.setAttribute("aria-hidden", "true"));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const admittedCases = (CATALOG.cases || []).filter((item) => item.outcome === "offer" || item.outcome === "conditional_offer").length;
  const caseAdmissionRate = CATALOG.cases.length ? Math.round((admittedCases / CATALOG.cases.length) * 100) : null;
  const routeData = {
    abroad: {
      label: "留学",
      title: "留学路线",
      days: 267,
      event: "文书 + 材料窗口",
      window: "2027 · 6–8月",
      note: "均分、语言与背景经历共同决定选校范围。现在最值得补的是一段能写进文书的项目证据。",
      color: "#7562a7",
      macroLabel: "2023–2025 留学回国",
      macroValue: "53.56万",
      macroNote: "2025 出国 57.06万",
      trendYears: ["23", "24", "25"],
      trendValues: [41.56, 49.5, 53.56],
      secondaryLabel: "案例录取占比",
      secondaryValue: caseAdmissionRate == null ? "待核验" : `${caseAdmissionRate}%`,
      secondaryNote: `${admittedCases}/${CATALOG.cases.length} 条收录案例`,
      insight: "目标项目与先修课匹配，比“是否出国”更影响结果。",
      next: "锁定 3 个项目并核对先修课",
      sourceLabel: "教育部教育对外开放专题 / 站内案例"
    },
    job: {
      label: "就业",
      title: "就业路线",
      days: 84,
      event: "暑期实习投递",
      window: "2027 · 3–4月",
      note: "企业先看做过什么。把课程作业整理成可展示的项目，是本学期投入产出最高的一步。",
      color: "#356f9f",
      macroLabel: "2023–2026 毕业生规模",
      macroValue: "1270万",
      macroNote: "2026 届预计规模",
      trendYears: ["23", "24", "25", "26"],
      trendValues: [1158, 1179, 1222, 1270],
      secondaryLabel: "岗位库在库",
      secondaryValue: `${CATALOG.jobs.length}`,
      secondaryNote: "公开岗位可浏览",
      insight: "岗位机会充足，实习经历与可展示作品决定筛选结果。",
      next: "把课程作业整理成作品案例",
      sourceLabel: "教育部 / 人民日报"
    },
    baoyan: {
      label: "保研",
      title: "保研路线",
      days: 129,
      event: "夏令营报名",
      window: "2027 · 4–6月",
      note: "排名与绩点是硬门槛，科研竞赛决定上限。大三下成绩仍会计入，窗口只有 2–3 周。",
      color: "#205f4d",
      macroLabel: "2023–2025 推免资格高校",
      macroValue: "433所",
      macroNote: "2025 新增 67 所",
      trendYears: ["23", "24", "25"],
      trendValues: [366, 366, 433],
      secondaryLabel: "2025 新增备案",
      secondaryValue: "67所",
      secondaryNote: "教育部教学厅函〔2025〕20号",
      insight: "资格扩容带来机会，但专业排名和科研证据仍是核心。",
      next: "确认专业排名与推免资格",
      sourceLabel: "教育部 2025 推免备案通知"
    },
    exam: {
      label: "考研",
      title: "考研路线",
      days: 312,
      event: "正式报名",
      window: "2027 · 10月",
      note: "择校先看报录比和复试线。中途换学校成本很高，先把专业课和目标院校确定下来。",
      color: "#a96f24",
      macroLabel: "2023–2027 考研报名",
      macroValue: "347万",
      macroNote: "2026 为 343万",
      trendYears: ["23", "24", "25", "26", "27"],
      trendValues: [474, 438, 388, 343, 347],
      secondaryLabel: "录取率（估算）",
      secondaryValue: "≈27.1%",
      secondaryNote: "2024：118.57万 ÷ 438万",
      insight: "报名人数连续回落，但热门院校与专业竞争仍集中。",
      next: "先锁定 3 所目标院校与专业课",
      sourceLabel: "教育部统计公报 / 新华网"
    }
  };

  const routeItems = [...document.querySelectorAll(".route-item")];
  const deadline = document.querySelector(".deadline-float");
  const quote = document.querySelector(".quote-float p");
  const mapPanel = document.querySelector("[data-map-panel]");
  const mapNodes = {
    course: {
      kicker: "COURSE EVIDENCE",
      title: "课程与排名",
      copy: "课程报告可以拆成研究问题、方法和结果，同时服务保研材料、留学文书与就业作品。",
      tags: ["保研", "留学", "就业"]
    },
    research: {
      kicker: "RESEARCH EVIDENCE",
      title: "科研与实验",
      copy: "实验记录、论文和竞赛成果可进入保研夏令营、考研复试与留学研究计划，不必为每条路重做。",
      tags: ["保研", "考研", "留学"]
    },
    abroad: {
      kicker: "GLOBAL PATH",
      title: "留学申请",
      copy: "语言、先修课和项目证据共同决定选校范围，文书负责把已有经历讲成一条完整的研究线索。",
      tags: ["留学", "项目", "语言"]
    },
    job: {
      kicker: "CAREER EVIDENCE",
      title: "求职作品",
      copy: "同一段项目复盘可转化为简历 bullet、作品案例和面试讲述，重点是把行动、结果和影响说清楚。",
      tags: ["就业", "实习", "作品"]
    }
  };

  const setMapNode = (key) => {
    const item = mapNodes[key];
    if (!item || !mapPanel) return;
    if (mapPanel.dataset.current === key) return;
    mapPanel.dataset.current = key;
    document.querySelectorAll("[data-map-node]").forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.mapNode === key));
    });
    mapPanel.querySelector("[data-map-kicker]").textContent = item.kicker;
    mapPanel.querySelector("[data-map-title]").textContent = item.title;
    mapPanel.querySelector("[data-map-copy]").textContent = item.copy;
    mapPanel.querySelector("[data-map-tags]").innerHTML = item.tags.map((tag) => `<span>${escapeHtml(tag)}</span>`).join("");
    mapPanel.classList.remove("is-switching");
    void mapPanel.offsetWidth;
    mapPanel.classList.add("is-switching");
  };

  document.addEventListener("pointerover", (event) => {
    const node = event.target.closest("[data-map-node]");
    if (node) setMapNode(node.dataset.mapNode);
  });
  document.addEventListener("focusin", (event) => {
    const node = event.target.closest("[data-map-node]");
    if (node) setMapNode(node.dataset.mapNode);
  });
  document.addEventListener("click", (event) => {
    const node = event.target.closest("[data-map-node]");
    if (node) {
      setMapNode(node.dataset.mapNode);
    }
  });

  const syncHomeState = () => {
    normalizeSelectedPathsForContext();
    Object.keys(routeData).forEach((key) => {
      const scenario = getPathScenario(key);
      Object.assign(routeData[key], {
        days: scenario.days,
        event: scenario.event,
        window: scenario.window,
        note: scenario.copy,
        next: scenario.next,
        closed: scenario.closed
      });
    });
    const setText = (selector, value) => {
      document.querySelectorAll(selector).forEach((node) => {
        node.textContent = value;
      });
    };
    const homeEvidenceCount = profileIsReset ? 0 : allEvidenceRecords().length;

    setText('[data-home-stat="progress"]', profileIsReset ? "0%" : profileDraft ? "100%" : "57%");
    setText('[data-home-stat="courses"]', profileIsReset ? "0" : String(profileDraft?.courses?.length || 0));
    setText('[data-home-stat="skills"]', profileIsReset ? "0" : String(profileDraft?.skills?.length || 0));
    setText('[data-home-stat="evidence"]', String(homeEvidenceCount));
    setText('[data-home-node="profile"]', profileIsReset ? "尚未建立" : profileDraft ? "100% 已建立" : "57% 已建立");
    setText('[data-home-node="courses"]', profileIsReset ? "0 门已录入" : `${profileDraft?.courses?.length || 0} 门已录入`);
    setText('[data-home-node="evidence"]', `${homeEvidenceCount} 段成果`);
    setText('[data-home-copy]', profileIsReset ? "档案已经重置。先录入学校、专业、课程与技能，首页、诊断和成长路线会随你的填写同步更新。" : "课程、技能、经历和截止日已经汇到同一条路线上。现在最值得做的，是把还没成形的证据补出来。");
    setText("[data-profile-school]", profileIsReset ? "个人档案" : profileDraft?.school || "临江大学");
    setText("[data-profile-meta]", profileIsReset ? "尚未填写" : `${profileDraft?.major || "汉语言文学"} · ${profileDraft?.grade || "大三"}`);
    setText("[data-profile-avatar]", profileIsReset ? "?" : "临");
    setText("[data-profile-state]", profileIsReset ? "档案尚未开始 · 0% 已建立" : profileDraft ? "档案已保存 · 100% 已建立" : "档案草稿中 · 57% 已建立");
    setText("[data-home-opportunities-title]", profileIsReset ? "机会仍在，等待档案匹配" : "正在靠近你的机会");
    setText("[data-home-evidence-title]", profileIsReset ? "证据档案，等待重新建立" : "已经形成的作品与证据");

    const profileChip = document.querySelector("[data-profile-chip]");
    if (profileChip) profileChip.innerHTML = profileIsReset
      ? "<i></i>2026-12-07 · 档案未建立"
      : `<i></i>2026-12-07 · ${escapeHtml(profileDraft?.grade || "大三")} · ${escapeHtml((profileDraft?.graduation || "2028-06").slice(0, 4))} 届`;

    document.querySelectorAll("[data-home-match]").forEach((node) => {
      if (!node.dataset.defaultMatch) node.dataset.defaultMatch = node.textContent;
      node.textContent = profileIsReset ? "待匹配" : node.dataset.defaultMatch || node.textContent;
    });
    const evidenceGrid = document.querySelector("[data-home-evidence]");
    const evidenceEmpty = document.querySelector("[data-home-evidence-empty]");
    const week = document.querySelector("[data-home-week]");
    const weekEmpty = document.querySelector("[data-home-week-empty]");
    if (evidenceGrid) evidenceGrid.hidden = profileIsReset;
    if (evidenceEmpty) evidenceEmpty.hidden = !profileIsReset;
    if (week) week.hidden = profileIsReset;
    if (weekEmpty) weekEmpty.hidden = !profileIsReset;

    document.querySelectorAll(".experience-route-option").forEach((card) => {
      const key = card.dataset.pathShortcut;
      const item = routeData[key];
      if (!item) return;
      const match = profileIsReset ? "待补" : `${PATH_DIAGNOSIS[key]?.score || "—"}%`;
      const matchNote = profileIsReset ? "先完成档案" : profileDraft ? "已按档案重算" : "示例档案";
      const evidence = profileIsReset ? "0 项" : "2 项";
      const baseLabel = item.macroLabel.split(/\s+/).at(-1);
      const latest = item.trendValues?.at(-1);
      const previous = item.trendValues?.at(-2);
      const delta = latest != null && previous != null ? latest - previous : null;
      const deltaPercent = delta != null && previous ? Math.abs(delta / previous * 100).toFixed(1) : null;
      const deltaText = delta == null ? "" : `${delta >= 0 ? "↑" : "↓"} ${Math.abs(delta).toFixed(Number.isInteger(delta) ? 0 : 2)}${key === "abroad" ? "万" : key === "baoyan" ? "所" : "万"} · ${deltaPercent}%`;
      const trendMin = item.trendValues?.length ? Math.min(...item.trendValues) : 0;
      const trendMax = item.trendValues?.length ? Math.max(...item.trendValues) : 0;
      const trend = item.trendValues?.length ? `
        <span class="route-trend" aria-label="${escapeHtml(item.macroLabel)}">
          ${item.trendValues.map((value, index) => {
            const height = trendMax === trendMin ? 60 : Math.round(30 + (value - trendMin) / (trendMax - trendMin) * 70);
            return `<i style="--bar:${height}%"><em>${value}</em><small>${item.trendYears[index]}</small></i>`;
          }).join("")}
        </span>` : "";
      const preview = card.querySelector("[data-route-preview]");
      const base = card.querySelector("[data-route-base]");
      const cardDays = card.querySelector(":scope > b");
      const cardEvent = card.querySelector(":scope > em");
      card.classList.toggle("is-closed", Boolean(item.closed));
      card.setAttribute("aria-disabled", String(Boolean(item.closed)));
      if (cardDays) cardDays.textContent = item.closed ? "不可行" : `${item.days} 天`;
      if (cardEvent) cardEvent.textContent = item.event;
      if (base) base.innerHTML = `
        <span><small>路径匹配</small><b>${match}</b></span>
        <span><small>可复用证据</small><b>${evidence}</b></span>
        <span><small>${escapeHtml(baseLabel)}</small><b>${escapeHtml(item.macroValue)}</b></span>`;
      if (preview) preview.innerHTML = `
        <span class="route-preview-label">路径指标</span>
        <span class="route-metric-grid">
          <span class="route-metric macro">
            <span class="route-macro-head"><small>${escapeHtml(item.macroLabel)}</small>${deltaText ? `<em class="route-change ${delta < 0 ? "down" : "up"}">${deltaText}</em>` : ""}</span>
            <b>${escapeHtml(item.macroValue)}</b>
            <em>${escapeHtml(item.macroNote)}</em>
            ${trend}
          </span>
          <span class="route-metric"><small>剩余窗口</small><b>${item.closed ? "不可行" : `${item.days} 天`}</b><em>${escapeHtml(item.event)}</em></span>
          <span class="route-metric"><small>路径匹配</small><b>${match}</b><em>${matchNote}</em></span>
          <span class="route-metric"><small>${escapeHtml(item.secondaryLabel)}</small><b>${escapeHtml(item.secondaryValue)}</b><em>${escapeHtml(item.secondaryNote)}</em></span>
          <span class="route-metric"><small>可复用证据</small><b>${evidence}</b><em>项目 / 课程 / 实习</em></span>
        </span>
        <span class="route-preview-block-grid">
          <span class="route-preview-block"><small>判断</small><b>${escapeHtml(item.insight)}</b></span>
          <span class="route-preview-block"><small>下一步</small><b>${escapeHtml(item.next)}</b></span>
        </span>`;
    });

    routeItems.forEach((item) => {
      const active = selectedPaths.has(item.dataset.route);
      item.classList.toggle("active", active);
      item.setAttribute("aria-pressed", String(active));
    });
    document.querySelectorAll("[data-path-dot]").forEach((dot) => {
      dot.classList.toggle("idle", !selectedPaths.has(dot.dataset.pathDot));
    });

    const activeKey = selectedPaths.has(primaryPath) ? primaryPath : [...selectedPaths].at(-1);
    const data = routeData[activeKey];
    if (!data) {
      setText("[data-current-route]", "未选择");
      setText("[data-current-days]", "—");
      setText("[data-current-deadline]", "尚未选择路径");
      setText("[data-current-note]", "打开路径与诊断，选择一条路线后会显示最近的硬节点和本周重点。");
      if (deadline) {
        deadline.querySelector("strong").innerHTML = "—";
        deadline.querySelector("b").textContent = "尚未选择路径";
        deadline.querySelector("em").textContent = "打开路径与诊断进行选择";
      }
      if (quote) quote.textContent = "选择一条路径后，这里会显示最近的硬节点和本周重点。";
      document.querySelectorAll("[data-path-shortcut]").forEach((button) => {
        button.setAttribute("aria-pressed", "false");
      });
      return;
    }

    setText("[data-current-route]", data.label);
    setText("[data-current-days]", data.closed ? "—" : data.days);
    setText("[data-current-deadline]", data.event);
    setText("[data-current-note]", profileIsReset ? "档案尚未建立。先补齐学校、专业、课程与技能，路径诊断会自动更新。" : data.note);
    document.querySelectorAll("[data-path-shortcut]").forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.pathShortcut === activeKey));
    });
    document.querySelectorAll(".app-progress i").forEach((bar) => {
      bar.style.width = profileIsReset ? "0%" : profileDraft ? "100%" : "57%";
    });
    if (deadline) {
      deadline.querySelector("strong").innerHTML = data.closed ? "—" : `${data.days}<small>天</small>`;
      deadline.querySelector("b").textContent = data.event;
      deadline.querySelector("em").textContent = data.window;
      deadline.style.setProperty("--route-color", data.color);
    }
    if (quote) quote.textContent = profileIsReset ? "档案尚未建立。先补齐学校、专业、课程与技能，路径诊断会自动更新。" : data.note;
  };

  routeItems.forEach((item) => {
    item.addEventListener("click", () => {
      const key = item.dataset.route;
      if (getPathScenario(key).closed) {
        showToast("当前年级已错过这条路线的主流程，请选择其他路线。");
        return;
      }
      if (selectedPaths.has(key)) selectedPaths.delete(key);
      else {
        selectedPaths.add(key);
        primaryPath = key;
      }
      syncHomeState();
    });
  });

  document.querySelector("[data-action='next']").addEventListener("click", () => {
    if (profileIsReset) {
      location.hash = "profile";
      return;
    }
    window.scrollTo({ top: 760, behavior: "smooth" });
  });

  const sidebar = document.querySelector("#sidebar");
  const scrim = document.querySelector(".scrim");
  const menuButton = document.querySelector(".mobile-menu");
  const journeyOutlineButtons = [...document.querySelectorAll("[data-journey-outline-toggle]")];
  const journeyOutlinePanel = document.querySelector("#journey-outline-panel");
  const journeyOutlineClose = document.querySelector("[data-close-journey-outline]");
  let journeyOutlineOpener = null;
  const toast = document.createElement("div");
  toast.className = "prototype-toast";
  toast.setAttribute("role", "status");
  toast.setAttribute("aria-live", "polite");
  document.body.appendChild(toast);
  let toastTimer;
  const showToast = (message) => {
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
  };
  const setJourneyOutline = (open, trigger = null) => {
    if (!journeyOutlineButtons.length || !journeyOutlinePanel) return;
    if (open) journeyOutlineOpener = trigger;
    journeyOutlinePanel.hidden = !open;
    journeyOutlineButtons.forEach((button) => {
      button.setAttribute("aria-expanded", String(open && button === journeyOutlineOpener));
    });
  };
  const profileMajorValue = () => moduleView.querySelector('[data-profile-form] [name="major"]')?.value.trim() || profileBasics?.major || "";
  const profileMajorFamily = () => profileMajorInfo(profileMajorValue())?.family || "";
  const profileCourseCredits = (course) => course?.credits ?? course?.cr ?? null;
  const profileCourseStatus = (course) => course?.status === "已修" ? "已通过" : course?.status || "已通过";
  const profileCourseStatusOptions = (selected = "已通过") => ["已通过", "在修", "未通过"]
    .map((status) => `<option value="${status}" ${profileCourseStatus({ status: selected }) === status ? "selected" : ""}>${status}</option>`)
    .join("");
  const profileCourseChip = (course, removable = false) => {
    const selected = selectedProfileCourses.has(course.id);
    const credits = profileCourseCredits(course);
    return `<button class="profile-choice-chip ${selected ? "active" : ""}" type="button" data-profile-course="${escapeHtml(course.id)}" aria-pressed="${selected}"><i data-lucide="${selected ? (removable ? "x" : "check") : "plus"}"></i><span>${escapeHtml(course.name)}</span>${credits ? `<small>${credits} 学分</small>` : ""}</button>`;
  };
  const profileCurriculumChip = (course) => {
    const key = profileCourseKey(course.name);
    const selected = profileCurriculumSelection.has(key);
    const credits = profileCourseCredits(course);
    const label = credits ? `${credits} 学分` : (course.category === "专业必修" ? "必修" : "");
    return `<button class="profile-choice-chip ${selected ? "active" : ""}" type="button" data-curriculum-course="${escapeHtml(key)}" aria-pressed="${selected}"><i data-lucide="${selected ? "check" : "plus"}"></i><span>${escapeHtml(course.name)}</span>${label ? `<small>${label}</small>` : ""}</button>`;
  };
  const profileSkillChip = (skill, removable = false, showCategory = true) => {
    const selected = selectedProfileSkills.has(skill.id);
    return `<button class="profile-choice-chip ${selected ? "active" : ""}" type="button" data-profile-skill="${escapeHtml(skill.id)}" aria-pressed="${selected}"><i data-lucide="${selected ? (removable ? "x" : "check") : "plus"}"></i><span>${escapeHtml(skill.name)}</span>${showCategory && skill.category ? `<small>${escapeHtml(skill.category)}</small>` : ""}</button>`;
  };
  const recommendedProfileCourses = () => {
    const curriculumCourses = allProfileCurriculumCourses(profileMajorValue()).map((course) => course.course).filter(Boolean);
    return (curriculumCourses.length ? curriculumCourses : [...PROFILE_COURSE_BY_ID.values()]).slice(0, 12);
  };
  const recommendedProfileSkills = () => {
    const activeCourses = [...selectedProfileCourses.values()].filter((course) => profileCourseStatus(course) !== "未通过");
    const skillIds = new Set([
      ...activeCourses.flatMap((course) => course.teaches || []),
      ...recommendedProfileCourses().flatMap((course) => course.teaches || [])
    ]);
    const recommended = [...skillIds].map((id) => PROFILE_SKILL_BY_ID.get(id)).filter(Boolean);
    return [...recommended, ...PROFILE_SKILL_BY_ID.values()].filter((skill, index, list) => list.findIndex((item) => item.id === skill.id) === index).slice(0, 12);
  };
  const renderProfileCourseCatalog = () => {
    const container = moduleView.querySelector("[data-profile-course-catalog]");
    if (!container) return;
    const query = normalizeAutocompleteText(moduleView.querySelector("[data-profile-course-search]")?.value || "");
    const family = profileMajorFamily();
    const matches = [...PROFILE_COURSE_BY_ID.values()].filter((course) => {
      if (query) return normalizeAutocompleteText(course.name).includes(query);
      return family ? profileCourseFamily(course) === family : true;
    }).slice(0, 80);
    container.innerHTML = matches.length
      ? `<div class="profile-choice-chip-grid">${matches.map((course) => profileCourseChip(course)).join("")}</div>`
      : `<p class="profile-choice-empty">没有找到匹配课程，可在下方手动添加。</p>`;
    if (window.lucide) window.lucide.createIcons();
  };
  const profileCurriculumGroupsMarkup = (curriculum, query = profileCurriculumQuery) => {
    const keyword = normalizeAutocompleteText(query);
    const groups = curriculum.groups.map((group) => {
      const courses = group.courses.filter((course) => !keyword || normalizeAutocompleteText(course.name).includes(keyword));
      if (!courses.length) return "";
      const chosen = courses.filter((course) => profileCurriculumSelection.has(profileCourseKey(course.name))).length;
      return `<section class="profile-choice-group profile-curriculum-group" data-curriculum-group="${escapeHtml(group.key)}"><h4><span>${escapeHtml(group.cat)}</span><em>${chosen}/${courses.length} 已选</em></h4><div class="profile-choice-chip-grid">${courses.map(profileCurriculumChip).join("")}</div></section>`;
    }).filter(Boolean).join("");
    return groups || `<p class="profile-choice-empty">没有找到匹配课程，可清空筛选或从课程库中补充。</p>`;
  };
  const profileCurriculumMarkup = () => {
    const major = profileMajorValue();
    if (!major) {
      return `<div class="profile-course-prompt"><span><b>先确认你的专业</b><small>专业培养方案会按已确认专业匹配课程。</small></span><button class="button" type="button" data-page="profile">去填写专业</button></div>`;
    }
    const curriculum = getProfileCurriculum(major);
    const count = profileCurriculumSelection.size;
    const note = curriculum.matched ? curriculum.source : `${curriculum.source} · 未匹配到细分模板，建议上传本校培养方案或手动补充。`;
    return `<div class="profile-curriculum-head">
      <div class="profile-curriculum-title"><b>${escapeHtml(major)} → ${escapeHtml(curriculum.label)}</b><small>${escapeHtml(note)}</small></div>
      <div class="profile-curriculum-actions"><button class="button" type="button" data-curriculum-all-core>全选专业必修</button><button class="button" type="button" data-curriculum-clear>清空</button></div>
    </div>
    <label class="profile-choice-search profile-curriculum-search">筛选专业课程<input type="search" data-curriculum-search value="${escapeHtml(profileCurriculumQuery)}" placeholder="输入课程名称，如：数据结构 / 写作"></label>
    <div class="profile-curriculum-groups" data-profile-curriculum-groups>${profileCurriculumGroupsMarkup(curriculum)}</div>
    <div class="profile-curriculum-bar"><span>已勾选 <b data-curriculum-count>${count}</b> 门</span><div class="profile-curriculum-bar-actions"><label>添加为<select data-curriculum-status>${profileCourseStatusOptions(profileCurriculumStatus)}</select></label><button class="button primary" type="button" data-curriculum-review ${count ? "" : "disabled"}>核对所选 (${count})</button></div></div>`;
  };
  const profileCourseReviewMarkup = () => {
    const batch = profileCourseReview;
    const contextFields = [["school", "所属学校"], ["major", "所属专业"], ["version", "培养方案版本"]];
    const rows = batch.rows.map((row, index) => {
      const existing = [...selectedProfileCourses.entries()].filter(([, course]) => profileCourseKey(course.name) === profileCourseKey(row.name));
      const options = [
        ["keep", existing.length ? "保留原记录，跳过本门" : "跳过本门"],
        ...existing.map(([id, course]) => [`update:${id}`, `更新记录：${profileCourseStatus(course)}${course.source ? ` · ${course.source}` : ""}`]),
        ["add", existing.length ? "作为另一条修读记录新增" : "新增修读记录"]
      ];
      if (!options.some(([value]) => value === row.decision)) row.decision = options[0][0];
      const credits = profileCourseCredits(row);
      return `<div class="profile-review-row">
        <div class="profile-review-row-head"><b>${escapeHtml(row.name)}</b><small>${credits ? `${credits} 学分` : "学分待核"}</small></div>
        ${existing.length ? `<div class="profile-review-existing">档案已有：${existing.map(([, course]) => `${escapeHtml(course.name)} · ${escapeHtml(profileCourseStatus(course))}`).join("；")}</div>` : ""}
        <div class="profile-review-row-controls">
          <label>本次状态<select data-review-status="${index}">${profileCourseStatusOptions(row.status)}</select></label>
          <label>处理方式<select data-review-decision="${index}">${options.map(([value, label]) => `<option value="${escapeHtml(value)}" ${row.decision === value ? "selected" : ""}>${escapeHtml(label)}</option>`).join("")}</select></label>
        </div>
      </div>`;
    }).join("");
    return `<div class="profile-course-review">
      <div class="profile-course-review-head"><div><span>课程核对</span><h3>核对候选课程 · ${batch.rows.length} 门</h3></div><em>${escapeHtml(batch.source)}</em></div>
      <p class="profile-course-review-note">确认培养方案来源与每门课程状态。重复课程可保留原记录、更新已有记录，或作为另一条修读记录新增。</p>
      <div class="profile-course-review-context">${contextFields.map(([key, label]) => `<label>${label}<input type="text" data-course-context="${key}" value="${escapeHtml(batch[key] || "")}" placeholder="${key === "version" ? "如：2024 级培养方案" : "未知可留空"}"></label>`).join("")}</div>
      <div class="profile-course-review-list">${rows}</div>
      <div class="profile-course-review-foot"><button class="button" type="button" data-course-review-cancel>取消核对</button><button class="button primary" type="button" data-course-review-save>确认并保存</button></div>
    </div>`;
  };
  const profileSelectedCoursesMarkup = () => {
    if (!selectedProfileCourses.size) return `<span class="profile-choice-empty">还没有录入课程</span>`;
    return `<div class="profile-selected-course-list">${[...selectedProfileCourses.entries()].map(([id, course]) => {
      const credits = profileCourseCredits(course);
      const meta = [credits ? `${credits} 学分` : "", course.source || ""].filter(Boolean).join(" · ");
      return `<div class="profile-selected-course-row"><span class="profile-selected-course-main"><b>${escapeHtml(course.name)}</b><small>${escapeHtml(meta || "档案课程")}</small></span><select data-profile-course-status="${escapeHtml(id)}" aria-label="${escapeHtml(course.name)}修读状态">${profileCourseStatusOptions(course.status)}</select><button type="button" data-profile-course-remove="${escapeHtml(id)}" aria-label="移除 ${escapeHtml(course.name)}"><i data-lucide="x"></i></button></div>`;
    }).join("")}</div>`;
  };
  const syncProfileCourseRecommendations = () => {
    const target = moduleView.querySelector("[data-profile-course-recommendations]");
    if (!target) return;
    target.innerHTML = profileCourseReview ? profileCourseReviewMarkup() : profileCurriculumMarkup();
    if (window.lucide) window.lucide.createIcons();
  };
  const syncProfileCurriculumSelectionUI = () => {
    const root = moduleView.querySelector("[data-profile-course-recommendations]");
    if (!root) return;
    root.querySelectorAll("[data-curriculum-course]").forEach((chip) => {
      const selected = profileCurriculumSelection.has(chip.dataset.curriculumCourse);
      chip.classList.toggle("active", selected);
      chip.setAttribute("aria-pressed", String(selected));
      const icon = chip.querySelector("[data-lucide], svg.lucide");
      const nextIcon = selected ? "check" : "plus";
      if (icon && icon.getAttribute("data-lucide") !== nextIcon) {
        const replacement = document.createElement("i");
        replacement.setAttribute("data-lucide", nextIcon);
        icon.replaceWith(replacement);
      }
    });
    root.querySelectorAll("[data-curriculum-group]").forEach((group) => {
      const chips = [...group.querySelectorAll("[data-curriculum-course]")];
      const chosen = chips.filter((chip) => profileCurriculumSelection.has(chip.dataset.curriculumCourse)).length;
      const counter = group.querySelector("h4 em");
      if (counter) counter.textContent = `${chosen}/${chips.length} 已选`;
    });
    const count = profileCurriculumSelection.size;
    const countNode = root.querySelector("[data-curriculum-count]");
    if (countNode) countNode.textContent = String(count);
    const review = root.querySelector("[data-curriculum-review]");
    if (review) {
      review.disabled = !count;
      review.textContent = `核对所选 (${count})`;
    }
    if (window.lucide) window.lucide.createIcons();
  };
  const startProfileCourseReview = (candidates, status = "已通过", source = "手动录入", school = "", major = "") => {
    if (!candidates.length) return;
    const existingKeys = new Set([...selectedProfileCourses.values()].map((course) => profileCourseKey(course.name)));
    const seen = new Set();
    const rows = [];
    candidates.forEach((candidate) => {
      const name = candidate.name || candidate.n;
      const key = profileCourseKey(name);
      if (!key || seen.has(key)) return;
      seen.add(key);
      const library = candidate.course || (candidate.id ? PROFILE_COURSE_BY_ID.get(candidate.id) : null) || null;
      rows.push({
        name,
        credits: profileCourseCredits(candidate) ?? profileCourseCredits(library),
        courseId: library?.id || null,
        status: candidate.status || status,
        decision: existingKeys.has(key) ? "keep" : "add"
      });
    });
    if (!rows.length) return;
    profileCourseReview = { school: school || "", major: major || profileMajorValue(), version: "", source, rows };
    syncProfileCourseRecommendations();
  };
  const commitProfileCourseReview = () => {
    const batch = profileCourseReview;
    if (!batch) return;
    let added = 0;
    let updated = 0;
    batch.rows.forEach((row, index) => {
      if (row.decision === "keep") return;
      const nameKey = profileCourseKey(row.name);
      const library = (row.courseId && PROFILE_COURSE_BY_ID.get(row.courseId))
        || [...PROFILE_COURSE_BY_ID.values()].find((course) => profileCourseKey(course.name) === nameKey)
        || null;
      const entry = {
        ...(library || {}),
        id: library?.id || `plan:${nameKey}`,
        name: row.name,
        credits: row.credits ?? library?.credits ?? null,
        status: row.status || "已通过",
        school: batch.school.trim(),
        major: batch.major.trim(),
        version: batch.version.trim(),
        source: batch.source,
        custom: !library,
        teaches: library?.teaches || []
      };
      if (row.decision.startsWith("update:")) {
        const existingKey = row.decision.slice(7);
        const existing = selectedProfileCourses.get(existingKey);
        if (!existing) return;
        const merged = { ...existing, ...entry, id: existing.id || entry.id, teaches: existing.teaches?.length ? existing.teaches : entry.teaches };
        ["school", "major", "version", "source", "credits"].forEach((field) => {
          if ((entry[field] === "" || entry[field] == null) && existing[field] != null) merged[field] = existing[field];
        });
        Object.assign(existing, merged);
        updated += 1;
      } else {
        let mapKey = entry.id;
        if (selectedProfileCourses.has(mapKey)) mapKey = `duplicate:${entry.id}:${Date.now()}:${index}`;
        selectedProfileCourses.set(mapKey, entry);
        added += 1;
      }
    });
    profileCourseReview = null;
    profileCurriculumSelection.clear();
    profileCurriculumQuery = "";
    syncProfileChoiceUI();
    syncProfileCompleteness();
    showToast(`已新增 ${added} 门，更新 ${updated} 门，跳过 ${batch.rows.length - added - updated} 门。`);
  };
  const parseProfilePlanText = (text = "", major = profileMajorValue()) => {
    const known = allProfileCurriculumCourses(major);
    const raw = String(text || "").trim();
    if (!raw) return [];
    const lines = raw.split(/\r?\n/);
    const splitCells = (line) => line.split(/[,，;；、|\t]/).map((value) => value.trim().replace(/^"(.*)"$/, "$1").replace(/^[《<](.+)[》>]$/, "$1").trim());
    const headings = splitCells(lines[0]);
    const nameColumn = headings.findIndex((value) => ["课程", "课程名", "课程名称"].includes(value));
    const tokens = nameColumn >= 0
      ? lines.slice(1).map((line) => splitCells(line)[nameColumn]).filter(Boolean)
      : raw.split(/[\n\r;；、,，|\t]+/).map((value) => value.replace(/^"(.*)"$/, "$1").replace(/[《》<>""]/g, "").trim()).filter(Boolean);
    const seen = new Set();
    const output = [];
    tokens.forEach((token) => {
      if (!token || token.length < 2 || token.length > 64 || !/[^\d\s.\-/:()]/.test(token) || /^https?:\/\//i.test(token)) return;
      const exact = known.find((course) => profileCourseKey(course.name) === profileCourseKey(token));
      const fuzzy = exact || (token.length <= 24 ? known.find((course) => course.name === token || token.includes(course.name) || course.name.includes(token)) : null);
      const name = exact ? exact.name : (nameColumn >= 0 ? token : (fuzzy ? fuzzy.name : token));
      const key = profileCourseKey(name);
      if (!key || seen.has(key)) return;
      const looksCourse = nameColumn >= 0 || fuzzy || /[学论础析原理计语文化史法经管营销材料物理实验设计写作编程导论系统工程网络算法结构电路控制信号机器智能数据开发测试英语体育思政马克思心理]/.test(token) || (lines.length >= 2 && token.length <= 28);
      if (!looksCourse) return;
      seen.add(key);
      output.push({
        name,
        n: name,
        credits: exact?.credits ?? fuzzy?.credits ?? null,
        category: exact?.category || fuzzy?.category || "待核对课程",
        course: exact?.course || fuzzy?.course || null,
        courseId: exact?.course?.id || fuzzy?.course?.id || null,
        conf: exact || fuzzy ? "hi" : "mid"
      });
    });
    return output;
  };
  const handleProfileCourseImportText = (text, source = "粘贴培养方案文本") => {
    const candidates = parseProfilePlanText(text, profileMajorValue());
    if (!candidates.length) return 0;
    startProfileCourseReview(candidates, "已通过", source, profileBasics?.school || "", profileBasics?.major || profileMajorValue());
    return candidates.length;
  };
  const handleProfileCourseFile = async (file) => {
    if (!file || profileCourseImportBusy) return;
    profileCourseImportBusy = true;
    const statusNode = moduleView.querySelector("[data-course-import-status]");
    if (statusNode) statusNode.textContent = `正在解析 ${file.name}...`;
    const school = profileBasics?.school || "";
    const major = profileBasics?.major || profileMajorValue();
    try {
      let text = "";
      try {
        text = await ccExtractDocumentText(file);
      } catch {}
      const parsed = text ? parseProfilePlanText(text, major) : [];
      const fallback = allProfileCurriculumCourses(major);
      const candidates = parsed.length ? parsed : fallback;
      if (!candidates.length) {
        showToast("没有识别到课程，请检查文件或专业信息。");
        return;
      }
      startProfileCourseReview(candidates, "已通过", parsed.length ? `文件导入 · ${file.name}` : `公开方案回退 · ${file.name}`, school, major);
      showToast(parsed.length ? `已从 ${file.name} 识别 ${parsed.length} 门课程，请核对。` : `未提取到原文课程，已载入专业方案候选，请核对。`);
    } finally {
      profileCourseImportBusy = false;
      if (statusNode) statusNode.textContent = "支持 PDF / Word / TXT / MD / CSV，识别后进入核对。";
    }
  };
  const renderProfileSkillCatalog = () => {
    const container = moduleView.querySelector("[data-profile-skill-catalog]");
    if (!container) return;
    const query = normalizeAutocompleteText(moduleView.querySelector("[data-profile-skill-search]")?.value || "");
    const allSkills = [...PROFILE_SKILL_BY_ID.values()];
    const matches = allSkills.filter((skill) => {
      const category = skill.category || "其他";
      if (profileSkillCategory !== "all" && category !== profileSkillCategory) return false;
      return !query || normalizeAutocompleteText(`${skill.name} ${category}`).includes(query);
    });
    const groups = new Map();
    matches.forEach((skill) => {
      const category = skill.category || "其他";
      if (!groups.has(category)) groups.set(category, []);
      groups.get(category).push(skill);
    });
    container.innerHTML = groups.size
      ? [...groups.entries()].map(([category, skills]) => `<section class="profile-choice-group profile-skill-group"><h4><span>${escapeHtml(category)}</span><em>${skills.length} 项</em></h4><div class="profile-choice-chip-grid">${skills.map((skill) => profileSkillChip(skill, false, false)).join("")}</div></section>`).join("")
      : `<p class="profile-choice-empty">没有找到匹配技能，请调整分类或搜索关键词。</p>`;
    const count = moduleView.querySelector("[data-profile-skill-catalog-count]");
    if (count) count.textContent = matches.length === allSkills.length ? `${allSkills.length} 项` : `${matches.length} / ${allSkills.length} 项`;
    if (window.lucide) window.lucide.createIcons();
  };
  const syncProfileChoiceUI = () => {
    const courseCount = moduleView.querySelector("[data-profile-course-count]");
    const skillCount = moduleView.querySelector("[data-profile-skill-count]");
    const courseStepCount = moduleView.querySelector("[data-course-step-count]");
    const skillStepCount = moduleView.querySelector("[data-skill-step-count]");
    if (courseCount) courseCount.textContent = `${selectedProfileCourses.size} 门`;
    if (skillCount) skillCount.textContent = `${selectedProfileSkills.size} 项`;
    if (courseStepCount) courseStepCount.textContent = String(selectedProfileCourses.size);
    if (skillStepCount) skillStepCount.textContent = String(selectedProfileSkills.size);
    const courseRecommendations = moduleView.querySelector("[data-profile-course-recommendations]");
    const skillRecommendations = moduleView.querySelector("[data-profile-skill-recommendations]");
    const courseSelected = moduleView.querySelector("[data-profile-course-selected]");
    const skillSelected = moduleView.querySelector("[data-profile-skill-selected]");
    if (courseRecommendations) syncProfileCourseRecommendations();
    if (skillRecommendations) skillRecommendations.innerHTML = `<div class="profile-choice-chip-grid">${recommendedProfileSkills().map((skill) => profileSkillChip(skill)).join("")}</div>`;
    if (courseSelected) courseSelected.innerHTML = profileSelectedCoursesMarkup();
    if (skillSelected) skillSelected.innerHTML = selectedProfileSkills.size ? `<div class="profile-choice-chip-grid">${[...selectedProfileSkills.values()].map((skill) => profileSkillChip(skill, true)).join("")}</div>` : `<span class="profile-choice-empty">还没有选择技能</span>`;
    [["courses", selectedProfileCourses.size > 0, "02"], ["skills", selectedProfileSkills.size > 0, "03"]].forEach(([step, done, number]) => {
      const button = document.querySelector(`[data-journey-step="${step}"]`);
      if (!button) return;
      button.classList.toggle("done", done);
      const badge = button.querySelector("span");
      if (badge && !button.classList.contains("active")) badge.textContent = done ? "✓" : number;
    });
    renderProfileCourseCatalog();
    renderProfileSkillCatalog();
    if (window.lucide) window.lucide.createIcons();
  };
  const setBirthdayFieldError = (control, message = "") => {
    if (!control) return;
    const errorNode = control.closest("label")?.querySelector("[data-birthday-error]");
    if (errorNode) {
      errorNode.hidden = !message;
      errorNode.textContent = message;
    }
    control.setAttribute("aria-invalid", message ? "true" : "false");
  };
  const normalizeBirthdayField = (control, options = {}) => {
    if (!control) return "";
    const raw = control.value.trim();
    if (!raw) {
      setBirthdayFieldError(control, "");
      return "";
    }
    const normalized = parseResumeDate(raw, { notFuture: true });
    if (!normalized) {
      setBirthdayFieldError(control, "请输入真实日期，例如 2003-05-06");
      if (options.report) showToast("出生日期格式不正确，请按 YYYY-MM-DD 填写。");
      return null;
    }
    control.value = normalized;
    setBirthdayFieldError(control, "");
    return normalized;
  };
  const setResumeImportNote = (message = "", tone = "success") => {
    const note = moduleView.querySelector("[data-resume-note]");
    if (!note) return;
    note.hidden = !message;
    note.textContent = message;
    note.className = `resume-import-note ${tone}`;
  };
  const handleResumeImport = async (file) => {
    if (!file) return;
    const trigger = moduleView.querySelector("[data-action='import-resume']");
    const originalMarkup = trigger?.innerHTML || "";
    if (trigger) {
      trigger.disabled = true;
      trigger.textContent = "正在解析…";
    }
    setResumeImportNote("");
    showToast(`正在读取简历：${file.name}`);
    try {
      if (/\.doc$/i.test(file.name)) throw new Error("LEGACY_DOC_FORMAT");
      let extracted = "";
      if (/\.(txt|md)$/i.test(file.name)) {
        extracted = decodeResumeTextBuffer(await file.arrayBuffer());
      } else if (typeof ccExtractDocumentText === "function") {
        extracted = await ccExtractDocumentText(file);
      } else {
        throw new Error("UNSUPPORTED_RESUME_FILE");
      }
      const cleaned = cleanupResumeText(extracted);
      if (cleaned.length < 20) throw new Error("EMPTY_RESUME_TEXT");
      if (isGarbledResumeText(cleaned)) throw new Error("GARBLED_RESUME_TEXT");
      const parsed = extractResumeProfile(cleaned);
      const form = moduleView.querySelector("[data-profile-form]");
      if (!form) return;
      const labels = { school: "学校", major: "专业", grade: "年级", graduation: "毕业年月", degree: "学历", birthday: "出生日期", hours: "每周可投入" };
      const hasRecognizedValue = Object.keys(labels).some((name) => name === "birthday" ? Boolean(parseResumeDate(parsed.birthday, { notFuture: true })) : Boolean(parsed[name]));
      if (hasRecognizedValue) {
        Object.keys(labels).forEach((name) => {
          const control = form.querySelector(`[name="${name}"]`);
          if (control) control.value = "";
        });
      }
      const filled = [];
      for (const name of Object.keys(labels)) {
        let value = parsed[name];
        if (!value) continue;
        if (name === "birthday") {
          value = parseResumeDate(value, { notFuture: true });
          if (!value) continue;
        }
        const control = form.querySelector(`[name="${name}"]`);
        if (!control) continue;
        control.value = value;
        filled.push(labels[name]);
      }
      form.querySelectorAll("[data-autocomplete-input]").forEach(closeProfileAutocomplete);
      const birthdayControl = form.querySelector('[name="birthday"]');
      if (birthdayControl) setBirthdayFieldError(birthdayControl, "");
      if (profileBasics || profileDraft) profileDirty = true;
      const parsedEntries = Array.isArray(parsed.entries) ? parsed.entries : [];
      const importedTypes = [];
      let addedExperiences = 0;
      let updatedExperiences = 0;
      parsedEntries.forEach((entry, index) => {
        const type = EVIDENCE_TYPES.includes(entry.type) ? entry.type : "其他";
        const title = String(entry.title || "").trim().slice(0, 140);
        if (!title) return;
        const action = maskEvidenceText(entry.action || "").slice(0, 1600);
        const role = maskEvidenceText(entry.role || "").slice(0, 120);
        const materialsText = entry.artifactUrl ? entry.artifactUrl : "";
        const record = {
          id: `resume-${Date.now()}-${index}`,
          type,
          title,
          role,
          action,
          materialsText,
          rawText: maskEvidenceText(entry.rawText || `${title}\n${action}`),
          verified: false,
          source: "简历导入",
          suggestedSkills: detectEvidenceSkills(`${title} ${role} ${action}`),
          updatedAt: new Date().toISOString()
        };
        const existingIndex = evidenceItems.findIndex((item) => item.type === type && profileCourseKey(item.title) === profileCourseKey(title));
        if (existingIndex >= 0) {
          if (evidenceItems[existingIndex].verified) return;
          record.id = evidenceItems[existingIndex].id;
          evidenceItems.splice(existingIndex, 1, record);
          updatedExperiences += 1;
        } else {
          evidenceItems.push(record);
          addedExperiences += 1;
        }
        if (!importedTypes.includes(type)) importedTypes.push(type);
      });
      const importedContext = parsedEntries.map((entry) => `${entry.type} ${entry.title} ${entry.role} ${entry.action}`).join("\n");
      resumeProfileHints = {
        school: parsed.school || resumeProfileHints?.school || "",
        major: parsed.major || resumeProfileHints?.major || "",
        grade: parsed.grade || resumeProfileHints?.grade || "",
        graduation: parsed.graduation || resumeProfileHints?.graduation || "",
        degree: parsed.degree || resumeProfileHints?.degree || "",
        birthday: parsed.birthday || resumeProfileHints?.birthday || "",
        hours: parsed.hours || resumeProfileHints?.hours || "",
        targetRoles: [...new Set([...(parsed.targetRoles || []), ...(resumeProfileHints?.targetRoles || [])])].slice(0, 10),
        skills: detectEvidenceSkills(`${parsed.targetRoles?.join(" ") || ""} ${importedContext}`),
        evidenceText: maskEvidenceText(importedContext).slice(0, 4000)
      };
      resumeFormPending = true;
      evidenceSaved = evidenceItems.some((item) => item.verified);
      syncProfileCompleteness();
      const missing = ["school", "major", "degree", "graduation"]
        .filter((name) => !form.querySelector(`[name="${name}"]`)?.value.trim())
        .map((name) => labels[name]);
      let message = filled.length
        ? `已从 ${file.name} 识别 ${filled.length} 项：${filled.join("、")}。`
        : `已读取 ${file.name}，但没有识别到可回填字段。`;
      if (parsedEntries.length) {
        message += ` 已识别 ${parsedEntries.length} 段经历${importedTypes.length ? `（${importedTypes.join("、")}）` : ""}，已带入经历工坊待核对。`;
      }
      if (parsed.birthdayPartial) message += " 出生日期未通过完整日期校验，请手动核对。";
      if (missing.length) message += ` 仍需核对：${missing.join("、")}。`;
      const recognizedAny = Boolean(filled.length || addedExperiences || updatedExperiences);
      setResumeImportNote(message, recognizedAny ? "success" : "warn");
      showToast(filled.length
        ? `已识别 ${filled.length} 项档案信息${parsedEntries.length ? `、${parsedEntries.length} 段经历` : ""}，请核对。`
        : parsedEntries.length
          ? `已识别 ${parsedEntries.length} 段经历，已带入经历工坊待核对。`
          : "未识别到可用字段，请检查简历文本。");
    } catch (error) {
      const message = error?.message === "LEGACY_DOC_FORMAT"
        ? "暂不支持老式 .doc，请另存为 .docx 或 PDF 后重新上传。"
        : error?.message === "GARBLED_RESUME_TEXT"
          ? "简历文字层存在乱码，请上传可复制文字的 PDF/DOCX 或改用 TXT。"
          : error?.message === "EMPTY_RESUME_TEXT"
            ? "没有读取到可识别的简历文字，可能是扫描图片。"
            : "简历解析失败，请确认文件未加密、未损坏且格式受支持。";
      setResumeImportNote(message, "error");
      showToast(message);
    } finally {
      if (trigger) {
        trigger.disabled = false;
        trigger.innerHTML = originalMarkup;
        if (window.lucide) window.lucide.createIcons();
        document.querySelectorAll("svg.lucide").forEach((icon) => icon.setAttribute("aria-hidden", "true"));
      }
    }
  };
  const syncProfileCompleteness = () => {
    const form = moduleView.querySelector("[data-profile-form]");
    if (!form) return;
    const values = Object.fromEntries([...form.querySelectorAll("input, select")].map((control) => [control.name, control.value.trim()]));
    const checks = {
      identity: Boolean(values.school && values.major),
      courses: selectedProfileCourses.size > 0,
      skills: selectedProfileSkills.size > 0,
      graduation: Boolean(values.graduation && values.degree),
      evidence: evidenceItems.some((item) => item.verified)
    };
    const doneCount = Object.values(checks).filter(Boolean).length;
    const requiredComplete = Boolean(values.school && values.major && values.grade && values.graduation && values.degree);
    const missingCount = ["school", "major", "grade", "graduation", "degree"].filter((name) => !values[name]).length;
    const progress = moduleView.querySelector("[data-profile-progress]");
    const status = moduleView.querySelector("[data-profile-status]");
    if (progress) progress.textContent = `${doneCount * 20}%`;
    if (status) {
      const contentMissing = [selectedProfileCourses.size ? "" : "课程", selectedProfileSkills.size ? "" : "技能"].filter(Boolean);
      const basicSaved = Boolean((profileDraft || profileBasics) && !profileDirty);
      status.textContent = basicSaved ? "已保存" : requiredComplete ? (contentMissing.length ? `还需${contentMissing.join("和")}` : (profileDirty ? "有修改，待保存" : "内容齐全，待保存")) : `${missingCount} 项待补`;
      status.classList.toggle("green", basicSaved);
      status.classList.toggle("amber", !basicSaved);
    }
    moduleView.querySelectorAll("[data-profile-check]").forEach((row) => {
      const done = checks[row.dataset.profileCheck];
      row.classList.toggle("done", done);
      row.querySelector("[data-lucide]")?.setAttribute("data-lucide", done ? "check" : "circle");
    });
    if (window.lucide) window.lucide.createIcons();
    document.querySelectorAll("svg.lucide").forEach((icon) => icon.setAttribute("aria-hidden", "true"));
  };
  const syncEvidenceStage = () => {
    const root = moduleView.querySelector("[data-evidence-workshop]");
    if (!root) return;
    const rawInput = root.querySelector("[data-evidence-raw]");
    const rawLength = (rawInput ? rawInput.value : evidenceRawText).trim().length;
    const count = root.querySelector("[data-evidence-char-count]");
    if (count) count.textContent = `${rawLength} 字`;
    const targetSelect = root.querySelector("[data-evidence-target]");
    if (targetSelect) {
      const records = allEvidenceRecords();
      targetSelect.innerHTML = `<option value="">另起一份新经历（确认后入库）</option>${records.map((item) => `<option value="${escapeHtml(item.id)}">${escapeHtml(item.title)} · ${escapeHtml(item.type || "其他")}</option>`).join("")}`;
      targetSelect.value = evidenceTargetId;
    }

    const steps = root.querySelector("[data-evidence-steps]");
    if (steps) steps.outerHTML = evidenceStepsMarkup();

    const activeType = evidenceTypeSelection();
    root.querySelectorAll("[data-evidence-type]").forEach((chip) => {
      const active = chip.dataset.evidenceType === activeType;
      chip.classList.toggle("active", active);
      chip.setAttribute("aria-pressed", String(active));
    });
    root.querySelectorAll("[data-evidence-scenario]").forEach((chip) => {
      const active = chip.dataset.evidenceScenario === evidenceScenarioId;
      chip.classList.toggle("active", active);
      chip.setAttribute("aria-pressed", String(active));
    });

    const generate = root.querySelector("[data-action='evidence-generate']");
    if (generate) {
      generate.disabled = evidenceBusy;
      generate.innerHTML = `${evidenceBusy ? "正在识别与整理…" : "识别并生成包装草稿"} <i data-lucide="${evidenceBusy ? "sparkles" : "wand-sparkles"}"></i>`;
    }
    const status = evidenceStatusState();
    const statusNode = root.querySelector("[data-evidence-status]");
    if (statusNode) {
      statusNode.textContent = status.text;
      statusNode.className = status.className;
    }
    const insightHost = root.querySelector("[data-evidence-insight]");
    if (insightHost) insightHost.innerHTML = evidenceInsightMarkup();
    const editorHost = root.querySelector("[data-evidence-editor-host]");
    if (editorHost) editorHost.innerHTML = evidenceEditorMarkup();
    const libraryHost = root.querySelector("[data-evidence-library]");
    if (libraryHost) libraryHost.innerHTML = evidenceLibraryMarkup();
    if (window.lucide) window.lucide.createIcons();
    document.querySelectorAll("svg.lucide").forEach((icon) => icon.setAttribute("aria-hidden", "true"));
  };

  const loadEvidenceTarget = (targetId) => {
    const item = allEvidenceRecords().find((record) => record.id === targetId);
    if (!item) {
      evidenceTargetId = "";
      evidenceResult = null;
      evidenceDraft = null;
      evidenceResultSaved = false;
      syncEvidenceStage();
      return;
    }
    evidenceBusy = false;
    evidenceTargetId = item.id;
    evidenceScenarioId = "";
    evidenceSelectedType = item.type || detectEvidenceType(item.rawText || "");
    evidenceTypeOverride = true;
    evidenceRawText = item.rawText || item.action || "";
    evidenceResult = buildEvidenceAnalysis(evidenceRawText, { type: item.type, existing: item });
    evidenceDraft = buildEvidenceDraft(evidenceResult, item);
    evidenceResultSaved = Boolean(item.verified);
    evidenceAttachedFile = "";
    const textarea = moduleView.querySelector("[data-evidence-raw]");
    if (textarea) textarea.value = evidenceRawText;
    syncEvidenceStage();
  };

  const updateEvidenceDraftField = (control) => {
    if (!evidenceDraft || !control?.matches?.("[data-evidence-draft]")) return;
    const key = control.dataset.evidenceDraft;
    if (!key || !Object.hasOwn(evidenceDraft, key)) return;
    evidenceDraft[key] = control.type === "checkbox" ? control.checked : control.value;
    evidenceResultSaved = false;
    if (key === "type" && evidenceResult) {
      evidenceResult.detectedType = control.value;
      evidenceSelectedType = control.value;
      evidenceTypeOverride = true;
      moduleView.querySelectorAll("[data-evidence-type]").forEach((chip) => {
        const active = chip.dataset.evidenceType === control.value;
        chip.classList.toggle("active", active);
        chip.setAttribute("aria-pressed", String(active));
      });
    }
    const errorNode = moduleView.querySelector("[data-evidence-form-error]");
    if (errorNode) errorNode.hidden = true;
    const state = evidenceStatusState();
    moduleView.querySelectorAll("[data-evidence-status], .evidence-editor-head .status-pill").forEach((statusNode) => {
      statusNode.textContent = state.text;
      statusNode.className = state.className;
    });
    const saveButton = moduleView.querySelector("[data-action='evidence-save']");
    const saveLabel = evidenceTargetId ? "确认修改并更新" : "确认并写入档案";
    const labelNode = saveButton ? [...saveButton.childNodes].find((node) => node.nodeType === Node.TEXT_NODE) : null;
    if (labelNode) labelNode.nodeValue = `${saveLabel} `;
  };

  const detailDrawer = document.querySelector("#detail-drawer");
  const drawerScrim = document.querySelector(".drawer-scrim");
  const detailKicker = document.querySelector("#detail-kicker");
  const detailTitle = document.querySelector("#detail-title");
  const detailContent = document.querySelector("#detail-content");
  let drawerOpener = null;

  const copilotPanel = document.querySelector("#copilot-panel");
  const copilotScrim = document.querySelector(".copilot-scrim");
  const copilotMessages = document.querySelector("[data-copilot-messages]");
  const copilotSuggestions = document.querySelector("[data-copilot-suggestions]");
  const copilotContext = document.querySelector("[data-copilot-context]");
  const copilotForm = document.querySelector("[data-copilot-form]");
  const copilotInput = document.querySelector("#copilot-input");
  const copilotWebToggle = document.querySelector("[data-copilot-web]");
  const copilotSendButton = copilotForm.querySelector("button[type='submit']");
  const copilotInitialMarkup = copilotMessages.innerHTML;
  let copilotOpener = null;
  let copilotBusy = false;
  let copilotFollowUps = null;
  const copilotConversation = [];

  const currentPageKey = () => location.hash.slice(1) || "home";
  const nativeAccountDialog = () => document.querySelector("#native-account-dialog");
  const nativeAccountApi = async (route, body) => {
    const headers = { Authorization: `Bearer ${sessionStorage.getItem("cc.session") || ""}` };
    const options = { headers, cache: "no-store" };
    if (body !== undefined) {
      options.method = "POST";
      headers["Content-Type"] = "application/json";
      options.body = JSON.stringify(body);
    }
    const response = await fetch(apiUrl(`/api/${route}`), options);
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || "本机账号服务暂不可用");
    return result;
  };
  const updateNativeAccountDialog = (message = "") => {
    const dialog = nativeAccountDialog();
    if (!dialog) return;
    const active = Boolean(nativeVault?.id);
    const form = dialog.querySelector("[data-native-account-form]");
    const activeBox = dialog.querySelector("[data-native-account-active]");
    const name = dialog.querySelector("[data-native-account-name]");
    const status = dialog.querySelector("[data-native-account-status]");
    if (form) form.hidden = active;
    if (activeBox) activeBox.hidden = !active;
    if (name) name.textContent = active ? `已登录：${nativeVault.name || nativeVault.id}` : "";
    if (status && message) status.textContent = message;
  };
  const enterNativeAccount = async (info, restoreStored = true) => {
    const rawBytes = Uint8Array.from(info.key.match(/../g), (part) => parseInt(part, 16));
    const cryptoKey = await crypto.subtle.importKey("raw", rawBytes, "AES-GCM", false, ["encrypt", "decrypt"]);
    let restored = null;
    const envelope = readStoredJson(`cc.profile.${info.id}`);
    if (restoreStored && envelope?.generation === info.generation && envelope.iv && envelope.data) {
      try {
        const decrypted = await crypto.subtle.decrypt(
          { name: "AES-GCM", iv: decodeNativeBytes(envelope.iv) },
          cryptoKey,
          decodeNativeBytes(envelope.data)
        );
        restored = JSON.parse(new TextDecoder().decode(decrypted));
      } catch {}
    }
    const shadow = engineStateFromVisual();
    nativeVault = { id: info.id, name: info.name || "", generation: info.generation, cryptoKey };
    nativeEngineStateShadow = shadow;
    if (restored) {
      applyVisualSnapshot(restored);
      writeLegacyStateFromVisual();
    }
    saveVisualState();
    try {
      localStorage.removeItem(VISUAL_STATE_KEY);
      localStorage.removeItem(LEGACY_STATE_KEY);
    } catch {}
    updateNativeAccountDialog(`已通过本机账号 ${info.name || info.id} 加密保存。`);
  };
  const restoreNativeAccountSession = async () => {
    if (!sessionStorage.getItem("cc.session") || !location.hostname.match(/^(?:127\.0\.0\.1|localhost|\[::1\])$/)) return;
    try {
      await enterNativeAccount(await nativeAccountApi("session"), true);
    } catch {
      sessionStorage.removeItem("cc.session");
    }
  };
  const openNativeAccountDialog = async () => {
    const dialog = nativeAccountDialog();
    if (!dialog) return;
    updateNativeAccountDialog();
    if (!dialog.open) dialog.showModal();
    if (!nativeVault?.id && sessionStorage.getItem("cc.session")) {
      try {
        await enterNativeAccount(await nativeAccountApi("session"), true);
        updateNativeAccountDialog("已恢复本机加密账号会话。");
      } catch {
        sessionStorage.removeItem("cc.session");
      }
    }
  };
  const copilotPageLabel = () => PAGE_META[currentPageKey()] || "海图首页";
  const copilotFocusable = () => [...copilotPanel.querySelectorAll("button:not([disabled]), textarea:not([disabled]), a[href]")];
  const copilotSuggestionsForPage = () => {
    const page = currentPageKey();
    if (page === "jobs") return ["推荐适合我的岗位", "有哪些实习机会", "怎么筛选岗位"];
    if (page === "abroad") return ["推荐留学项目", "帮我比较项目", "哪些项目接受六级"];
    if (page === "profile") return ["我的档案还缺什么", "怎么导入简历", "保存后下一步做什么"];
    if (page === "paths") return ["我现在最该做什么", "解释路径诊断", "最近有哪些硬节点"];
    return ["我现在最该做什么", "推荐适合我的岗位", "推荐留学项目", "我的档案还缺什么"];
  };

  const renderCopilotSuggestions = () => {
    copilotSuggestions.replaceChildren(...(copilotFollowUps?.length ? copilotFollowUps : copilotSuggestionsForPage()).slice(0, 4).map((prompt) => {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.copilotPrompt = prompt;
      button.textContent = prompt;
      return button;
    }));
  };

  const updateCopilotContext = () => {
    copilotContext.textContent = `当前页面：${copilotPageLabel()} · ${profileIsReset ? "档案未建立" : profileDraft ? `档案：${profileDraft.school} · ${profileDraft.major}` : "档案草稿：57%"}`;
    renderCopilotSuggestions();
  };

  const formatCopilotMarkdown = (raw) => {
    const emojiPattern = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu;
    const visible = String(raw || "").split("【建议追问】")[0]
      .replace(/```[a-z]*|```/gi, "")
      .replace(emojiPattern, "")
      .trim();
    if (!visible) return "";
    const inline = (value) => escapeHtml(value)
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/\*\*/g, "")
      .replace(/^>\s*/, "");
    const lines = visible.split(/\r?\n/);
    const html = [];
    let listType = null;
    const closeList = () => {
      if (listType) html.push(`</${listType}>`);
      listType = null;
    };
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) {
        closeList();
        continue;
      }
      if (/^[-—_]{2,}$/.test(line)) {
        closeList();
        continue;
      }
      const heading = line.match(/^#{1,4}\s+(.+)$/)?.[1]
        || line.match(/^【([^】]+)】$/)?.[1]
        || line.match(/^\*\*([^*]+)\*\*$/)?.[1]
        || line.match(/^[一二三四五六七八九十]+、\s*(.+)$/)?.[1];
      if (heading) {
        closeList();
        html.push(`<h3>${inline(heading)}</h3>`);
        continue;
      }
      const bullet = line.match(/^[-*•]\s+(.+)$/)?.[1];
      if (bullet) {
        if (listType !== "ul") {
          closeList();
          listType = "ul";
          html.push("<ul>");
        }
        html.push(`<li>${inline(bullet)}</li>`);
        continue;
      }
      const numbered = line.match(/^\d+(?:[.)、]\s*|\s+)(.+)$/)?.[1];
      if (numbered) {
        if (listType !== "ol") {
          closeList();
          listType = "ol";
          html.push("<ol>");
        }
        html.push(`<li>${inline(numbered)}</li>`);
        continue;
      }
      closeList();
      html.push(`<p>${inline(line).replace(/\*\*/g, "")}</p>`);
    }
    closeList();
    return html.join("");
  };

  const addCopilotMessage = (role, text) => {
    const wrap = document.createElement("div");
    wrap.className = `copilot-message ${role === "user" ? "user" : "ai"}`;
    const label = document.createElement("b");
    label.textContent = role === "user" ? "你" : "AI 航线参谋";
    const body = document.createElement("div");
    body.className = "copilot-rich-text";
    body.textContent = text;
    wrap.append(label, body);
    copilotMessages.append(wrap);
    copilotMessages.scrollTop = copilotMessages.scrollHeight;
    return wrap;
  };

  const updateCopilotMessage = (wrap, { text, actions = [], citations = [], model = "", latencyMs = null, markdown = false }) => {
    const body = wrap.querySelector(".copilot-rich-text");
    if (markdown && wrap.classList.contains("ai")) body.innerHTML = formatCopilotMarkdown(text);
    else body.textContent = text;
    wrap.querySelectorAll(".copilot-message-actions, .copilot-citations, .copilot-meta").forEach((node) => node.remove());
    if (citations.length) {
      const citationBox = document.createElement("div");
      citationBox.className = "copilot-citations";
      const title = document.createElement("b");
      title.textContent = "查证来源";
      citationBox.append(title);
      citations.forEach((citation, index) => {
        const link = document.createElement("a");
        link.href = citation.url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = `[来源${citation.index || index + 1}] ${citation.title || citation.domain || citation.url}`;
        citationBox.append(link);
      });
      wrap.append(citationBox);
    }
    if (actions.length) {
      const actionRow = document.createElement("div");
      actionRow.className = "copilot-message-actions";
      actions.forEach(({ label: actionLabel, page }) => {
        const button = document.createElement("button");
        button.type = "button";
        button.dataset.copilotNav = page;
        button.textContent = actionLabel;
        actionRow.append(button);
      });
      wrap.append(actionRow);
    }
    if (model || latencyMs) {
      const meta = document.createElement("div");
      meta.className = "copilot-meta";
      meta.textContent = [model, latencyMs ? `${(latencyMs / 1000).toFixed(1)}s` : ""].filter(Boolean).join(" · ");
      wrap.append(meta);
    }
    copilotMessages.scrollTop = copilotMessages.scrollHeight;
  };

  const buildCopilotReply = (prompt) => {
    const page = currentPageKey();
    const terms = prompt.replace(/[，。！？、,.!?\s]/g, " ").split(/\s+/).filter((term) => term.length >= 2);
    if (/岗位|就业|实习|工作/.test(prompt)) {
      const matches = CATALOG.jobs.filter((job) => terms.some((term) => jobSearchText(job).includes(term))).slice(0, 3);
      const examples = (matches.length ? matches : CATALOG.jobs.slice(0, 3)).map((job) => `· ${job.org}｜${job.title}｜${job.locations?.[0] || "地点待定"}｜${jobSalary(job)}`);
      return {
        text: `岗位库现有 ${CATALOG.jobs.length} 个岗位，其中实习 ${CATALOG.jobs.filter((job) => jobTypeBucket(job) === "intern").length} 个。可以按技术、运营、产品、城市、学历和薪资筛选。\n${examples.join("\n")}`,
        actions: [{ label: "打开岗位库", page: "jobs" }]
      };
    }
    if (/留学|项目|选校|雅思|申请/.test(prompt)) {
      const matches = CATALOG.programs.map((program) => ({ program, university: UNIVERSITY_BY_ID.get(program.universityId) }))
        .filter(({ program, university }) => terms.some((term) => programSearchText(program, university).includes(term))).slice(0, 3);
      const examples = (matches.length ? matches : CATALOG.programs.slice(0, 3).map((program) => ({ program, university: UNIVERSITY_BY_ID.get(program.universityId) })))
        .map(({ program, university }) => `· ${university?.nameZh || ""}｜${program.titleZh}｜${programBudgetWan(program) == null ? "预算待核验" : `约 ¥${programBudgetWan(program).toFixed(1)}万/年`}`);
      return {
        text: `留学库现有 ${UNIFIED_PROGRAM_COUNT} 个项目、${UNIFIED_PROGRAM_UNIVERSITY_COUNT} 所学校和 ${CATALOG.cases.length} 条录取/拒信案例。\n${examples.join("\n")}`,
        actions: [{ label: "打开留学库", page: "abroad" }]
      };
    }
    if (/路径|保研|考研|方向|硬节点|最该|下一步|做什么|行动/.test(prompt)) {
      const names = [...selectedPaths].map((key) => PATH_DIAGNOSIS[key]?.label).filter(Boolean);
      const primary = PATH_DIAGNOSIS[primaryPath] || PATH_DIAGNOSIS.abroad;
      return {
        text: names.length
          ? `你当前关注 ${names.join(" / ")}。当前主路径是${primary.label}，下一步建议：${primary.next}。最近节点：${primary.deadline}，${primary.deadlineNote}。`
          : "你还没有选择路径。可以同时选择多条路径，系统会分别保留诊断和硬节点。",
        actions: [{ label: "打开路径诊断", page: "paths" }]
      };
    }
    if (/档案|简历|缺什么|完善/.test(prompt)) {
      return {
        text: profileDraft
          ? `已保存档案：${profileDraft.school} · ${profileDraft.major} · ${profileDraft.grade}。下一步可以补充课程、技能与一段可验证经历，再确认归档。`
          : profileIsReset
            ? "档案目前为空。先补充学校、专业、年级、毕业年月和学历，后续岗位与留学筛选才会带入个人条件。"
            : "当前是示例档案草稿，完整度 57%。建议补齐毕业年月、学历和一段可核验经历。",
        actions: [{ label: "打开个人档案", page: "profile" }]
      };
    }
    const summaries = {
      jobs: `岗位库现有 ${CATALOG.jobs.length} 个岗位，可切换推荐、列表、校招日历和投递看板。`,
      abroad: `留学库现有 ${UNIFIED_PROGRAM_COUNT} 个项目、${CATALOG.cases.length} 条案例，可筛选、对比和生成文书提纲。`,
      profile: "这里用于建立客观档案，支持导入简历、编辑和保存。",
      evidence: "经历工坊可以把原始经历整理为可核验成果。",
      paths: "路径诊断可以同时关注留学、就业、保研和考研。"
    };
    return {
      text: summaries[page] || "我可以帮你查岗位、找留学项目、解释路径诊断或检查档案。请直接告诉我你的目标、专业或想解决的问题。",
      actions: [{ label: "回到首页", page: "home" }]
    };
  };

  const buildCopilotHolisticContext = () => {
    const profile = profileDraft || {
      school: "临江大学（双非）",
      major: "汉语言文学",
      grade: "大三",
      graduation: "2028-06",
      degree: "本科",
      hours: "8 小时"
    };
    const degreeMap = { 大专: "associate", 本科: "bachelor", 硕士: "master", 博士: "phd" };
    const majorFamily = /计算机|软件|人工智能/.test(profile.major) ? "cs"
      : /数字媒体|新闻|传播|设计/.test(profile.major) ? "media_art"
        : /经济|金融|管理|会计/.test(profile.major) ? "econ_fin"
          : /汉语言|文学|历史|哲学/.test(profile.major) ? "chinese_hist"
            : null;
    const schoolTier = /985|清北/.test(profile.school) ? "985"
      : /211/.test(profile.school) ? "211"
        : /双一流/.test(profile.school) ? "double_first_class"
          : "non_double_first_class";
    const savedJobs = [...catalogState.jobs.saved].map((id) => CATALOG.jobs.find((job) => job.id === id)).filter(Boolean).map((job) => `${job.org}·${job.title}`).slice(0, 5);
    const savedPrograms = [...catalogState.abroad.saved].map((id) => PROGRAM_BY_ID.get(id)).filter(Boolean).map((program) => program.titleZh || program.titleEn).slice(0, 5);
    return {
      schoolTier,
      majorRaw: profile.major,
      majorFamily,
      grade: profile.grade,
      graduationYear: Number(String(profile.graduation || "2028").slice(0, 4)),
      degree: degreeMap[profile.degree] || "bachelor",
      gpaPercent: null,
      rankPercent: null,
      weeklyHours: Number.parseInt(profile.hours, 10) || 8,
      internWindow: "",
      activePaths: [...selectedPaths].map((key) => PATH_DIAGNOSIS[key]?.label).filter(Boolean),
      completedCourses: profileDraft?.courses?.length ? profileDraft.courses : ["现代汉语", "古代文学史", "写作基础", "市场营销"],
      verifiedSkills: profileDraft?.skills?.length ? profileDraft.skills : ["市场调研", "竞品分析", "文案写作", "公众号排版", "数据分析"],
      evidences: [
        { type: "项目", title: "市场营销期末项目", summary: "竞品调研与投放渠道选择", confirmed: true },
        { type: "实习实践", title: "校公众号排版运营", summary: "负责栏目选题、排版与发布", confirmed: true }
      ],
      targets: { jobs: savedJobs, abroad: savedPrograms, competitions: [] }
    };
  };

  const buildCopilotPageContext = () => ({
    route: currentPageKey(),
    profileSaved: Boolean(profileDraft),
    profileReset: profileIsReset,
    selectedPaths: [...selectedPaths],
    jobs: {
      total: CATALOG.jobs.length,
      view: catalogState.jobs.view,
      filter: catalogState.jobs.category,
      savedCount: catalogState.jobs.saved.size
    },
    abroad: {
      programs: UNIFIED_PROGRAM_COUNT,
      universities: new Set([
        ...CATALOG.programs.map((program) => program.universityId),
        ...CATALOGUE_PROGRAMS.map((program) => program.universityId)
      ]).size,
      cases: CATALOG.cases.length,
      tab: catalogState.abroad.tab,
      savedCount: catalogState.abroad.saved.size,
      compareCount: catalogState.abroad.compare.size
    }
  });

  const sendCopilotPrompt = async (prompt) => {
    const text = String(prompt || "").trim();
    if (!text || copilotBusy) return;
    copilotBusy = true;
    copilotSendButton.disabled = true;
    copilotSendButton.textContent = "生成中…";
    copilotConversation.push({ role: "user", content: text });
    addCopilotMessage("user", text);
    copilotInput.value = "";
    const replyNode = addCopilotMessage("assistant", "正在结合你的档案推演…");
    const historyForApi = copilotConversation.slice(-8);
    const startedAt = performance.now();
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 100000);
      const response = await fetch(apiUrl("/api/copilot/chat"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          messages: historyForApi,
          module: currentPageKey(),
          enableWebSearch: Boolean(copilotWebToggle?.checked),
          searchScope: currentPageKey() === "abroad" ? "abroad_official" : currentPageKey() === "jobs" ? "jobs" : "general",
          holisticContext: buildCopilotHolisticContext(),
          pageContext: buildCopilotPageContext(),
          stream: true
        })
      }).finally(() => clearTimeout(timer));
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const contentType = response.headers.get("content-type") || "";
      if (contentType.includes("application/x-ndjson")) {
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let streamText = "";
        let meta = {};
        let doneData = null;
        const bodyNode = replyNode.querySelector(".copilot-rich-text");
        const consume = (line) => {
          if (!line.trim()) return;
          let event;
          try { event = JSON.parse(line); } catch { return; }
          if (event.type === "meta") meta = event;
          if (event.type === "delta") {
            streamText += event.text || "";
            bodyNode.innerHTML = formatCopilotMarkdown(streamText);
            copilotMessages.scrollTop = copilotMessages.scrollHeight;
          }
          if (event.type === "done") doneData = event;
          if (event.type === "error") throw new Error(event.error || "STREAM_ERROR");
        };
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() || "";
          lines.forEach(consume);
        }
        if (buffer.trim()) consume(buffer);
        const result = doneData?.result || {};
        const answer = result.answer || result.rawText || streamText;
        if (!answer) throw new Error("EMPTY_ANSWER");
        const citations = doneData?.citations || result.citations || meta.citations || [];
        const followUps = Array.isArray(result.followUps) ? result.followUps : [];
        updateCopilotMessage(replyNode, {
          text: answer,
          citations,
          markdown: true,
          model: doneData?.model || meta.model || "",
          latencyMs: doneData?.latencyMs || Math.round(performance.now() - startedAt),
          actions: []
        });
        copilotConversation.push({ role: "assistant", content: answer });
        if (followUps.length) {
          copilotFollowUps = followUps;
          renderCopilotSuggestions();
        }
      } else {
        const data = await response.json();
        const result = data.result || data;
        const answer = result.answer || result.rawText || data.answer;
        if (!answer) throw new Error("EMPTY_ANSWER");
        const citations = result.citations || data.citations || [];
        const followUps = Array.isArray(result.followUps) ? result.followUps : [];
        updateCopilotMessage(replyNode, {
          text: answer,
          citations,
          markdown: true,
          model: data.model || result.model || "",
          latencyMs: data.latencyMs || Math.round(performance.now() - startedAt),
          actions: []
        });
        copilotConversation.push({ role: "assistant", content: answer });
        if (followUps.length) {
          copilotFollowUps = followUps;
          renderCopilotSuggestions();
        }
      }
    } catch {
      const reply = buildCopilotReply(text);
      updateCopilotMessage(replyNode, {
        text: reply.text,
        actions: reply.actions,
        markdown: true,
        model: "expert-copilot-v2 · 本地回退",
        latencyMs: Math.round(performance.now() - startedAt)
      });
      copilotConversation.push({ role: "assistant", content: reply.text });
      copilotFollowUps = [
        "接下来两周最该优先补哪一项代表作？",
        "结合我的专业还有哪些岗位或项目值得看？",
        "解释当前路径诊断里的关键门槛"
      ];
      renderCopilotSuggestions();
    } finally {
      copilotBusy = false;
      copilotSendButton.disabled = false;
      copilotSendButton.textContent = "发送";
      copilotInput.focus();
    }
  };

  const openCopilot = () => {
    copilotOpener = document.activeElement;
    updateCopilotContext();
    copilotPanel.hidden = false;
    copilotScrim.hidden = false;
    document.body.classList.add("copilot-open");
    requestAnimationFrame(() => copilotInput.focus());
  };

  const closeCopilot = () => {
    if (copilotPanel.hidden) return;
    copilotPanel.hidden = true;
    copilotScrim.hidden = true;
    document.body.classList.remove("copilot-open");
    if (copilotOpener instanceof HTMLElement) copilotOpener.focus();
    copilotOpener = null;
  };

  const drawerFocusable = () => [...detailDrawer.querySelectorAll("button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex='-1'])")];
  const closeDetailDrawer = () => {
    if (detailDrawer.hidden) return;
    detailDrawer.hidden = true;
    drawerScrim.hidden = true;
    document.body.classList.remove("drawer-open");
    if (drawerOpener instanceof HTMLElement) drawerOpener.focus();
    drawerOpener = null;
  };

  const openCatalogDetail = (row) => {
    const jobRecord = row.dataset.jobId ? CATALOG.jobs.find((job) => job.id === row.dataset.jobId) : null;
    const programRecord = row.dataset.programId ? ALL_PROGRAM_BY_ID.get(row.dataset.programId) : null;
    const universityRecord = row.dataset.universityId ? CATALOG.universities.find((university) => university.id === row.dataset.universityId) : null;
    const caseRecord = row.dataset.caseId ? CASE_BY_ID.get(row.dataset.caseId) : null;
    const isJob = row.classList.contains("job-card") || row.classList.contains("job-row");
    const content = row.querySelector(".module-row-main") || row.querySelector("div");
    const primary = content?.querySelector("b")?.textContent.trim() || "未命名";
    const secondary = [...content?.querySelectorAll("span") || []].map((node) => node.textContent.trim()).find(Boolean) || "";
    const extra = content?.querySelector("small")?.textContent.trim() || "";
    const badge = row.querySelector("em")?.textContent.trim() || (profileIsReset ? "待匹配" : "目录公开");
    const logo = row.querySelector("img");
    const company = isJob ? secondary.split(" · ")[0] : primary;
    const title = isJob ? primary : secondary;
    const detailMeta = isJob ? secondary.split(" · ").slice(1).join(" · ") : extra || secondary;
    const description = isJob
      ? primary.includes("分析") || primary.includes("研究")
        ? "负责业务数据整理、访谈或分析，输出可执行的业务结论，并与产品、运营和设计团队协作推进。"
        : "负责内容策略、活动执行与效果复盘，推动跨团队协作，并根据数据反馈持续优化。"
      : "项目详情包含培养方向、申请窗口、学制与先修要求。目录信息可直接浏览，个性化匹配需要档案数据。";

    drawerOpener = row;
    let courseProgramKey = "";
    if (jobRecord) {
      const logoPath = JOB_LOGOS[jobRecord.org];
      const skills = (jobRecord.skills || []).slice(0, 10);
      const matchInfo = engineJobMatch(jobRecord.id);
      const badgeText = matchInfo
        ? `${window.CC.TIER_META?.[matchInfo.match.tier]?.label || "匹配"} · ${Math.round(Number(matchInfo.match.matchScore) || 0)}`
        : (profileIsReset ? "待匹配" : "公开岗位");
      const legacyJobs = engineStateFromVisual().jobs || {};
      const applicationStatus = legacyJobs.applications?.[jobRecord.id]?.status || "considering";
      detailDrawer.dataset.kind = "job";
      detailKicker.textContent = "岗位详情";
      detailTitle.textContent = jobRecord.org;
      detailContent.innerHTML = `
        <div class="detail-summary">
          <span class="entity-logo ${logoPath ? "" : "monogram"}">${logoPath ? `<img src="${logoPath}" alt="${escapeHtml(jobRecord.org)}">` : `<b>${escapeHtml(jobRecord.org.slice(0, 1))}</b>`}</span>
          <div><span>${escapeHtml(jobRecord.title)}</span><b>${escapeHtml(jobRecord.org)}</b></div>
          <em>${escapeHtml(badgeText)}</em>
        </div>
        <div class="detail-facts">
          <div><span>招聘类型</span><b>${escapeHtml(jobRecord.recruitmentType || "待核验")}</b></div>
          <div><span>学历要求</span><b>${escapeHtml(jobDegree(jobRecord))}</b></div>
          <div><span>工作地点</span><b>${escapeHtml((jobRecord.locations || []).join(" / ") || "地点待定")}</b></div>
          <div><span>截止时间</span><b>${escapeHtml(jobRecord.deadline || "以官方发布为准")}</b></div>
        </div>
        ${nativeJobDetailMarkup(jobRecord)}
        <section class="detail-section"><h3>招聘原文</h3><p class="detail-jd">${escapeHtml(jobRecord.jdText || jobRecord.jd || description)}</p></section>
        ${skills.length ? `<section class="detail-section"><h3>相关技能</h3><div class="chip-row">${skills.map((skill) => `<span class="skill-chip">${escapeHtml(skill)}</span>`).join("")}</div></section>` : ""}
        ${nativePracticeMarkup(jobRecord)}
        <section class="detail-section"><h3>来源</h3><p>${escapeHtml(jobRecord.source || "公开岗位目录")} · ${escapeHtml(jobRecord.published || "")}</p></section>
        <div class="drawer-actions">
          ${jobRecord.url ? `<a class="button primary drawer-primary" href="${escapeHtml(jobRecord.url)}" target="_blank" rel="noopener">打开岗位原文</a>` : ""}
          <button class="button" type="button" data-job-save="${escapeHtml(jobRecord.id)}" aria-pressed="${catalogState.jobs.saved.has(jobRecord.id)}">${catalogState.jobs.saved.has(jobRecord.id) ? "移出收藏" : "收藏岗位"}</button>
          <label class="drawer-application-status">投递状态<select data-application-status="${escapeHtml(jobRecord.id)}">${[["considering", "待准备"], ["applied", "已投递"], ["interview", "笔面试"], ["offer", "Offer"], ["rejected", "复盘归档"]].map(([value, label]) => `<option value="${value}" ${applicationStatus === value ? "selected" : ""}>${label}</option>`).join("")}</select></label>
          <button class="button" type="button" data-close-drawer>关闭</button>
        </div>`;
    } else if (universityRecord) {
      detailDrawer.dataset.kind = "university";
      detailKicker.textContent = "学校详情";
      detailTitle.textContent = universityRecord.nameZh;
      detailContent.innerHTML = `
        <div class="detail-summary">
          <span class="entity-logo crest ${UNIVERSITY_CRESTS[universityRecord.nameZh] ? "" : "monogram"}">${UNIVERSITY_CRESTS[universityRecord.nameZh] ? `<img src="${UNIVERSITY_CRESTS[universityRecord.nameZh]}" alt="${escapeHtml(universityRecord.nameZh)}">` : `<b>${escapeHtml(universityRecord.nameZh.slice(0, 1))}</b>`}</span>
          <div><span>${escapeHtml(universityRecord.nameEn)}</span><b>${escapeHtml(universityRecord.nameZh)}</b></div>
          <em>${escapeHtml(universityRecord.qsBand || "QS 待核验")}</em>
        </div>
        <div class="detail-facts">
          <div><span>国家 / 地区</span><b>${countryLabel(universityRecord.countryCode)}</b></div>
          <div><span>城市</span><b>${escapeHtml(universityRecord.city || "待核验")}</b></div>
          <div><span>QS 区间</span><b>${escapeHtml(universityRecord.qsBand || "待核验")}</b></div>
          <div><span>官网域名</span><b>${escapeHtml(universityRecord.officialDomain || "待核验")}</b></div>
        </div>
        <section class="detail-section"><h3>毕业后工作政策</h3><p>${escapeHtml(universityRecord.pswVisaPolicy || "官方政策待核验")}</p></section>
        <section class="detail-section"><h3>项目目录入口</h3><p>打开学校官方研究生项目目录，查看全部项目、申请要求与截止时间。</p></section>
        <div class="drawer-actions">
          ${universityRecord.catalogueUrl ? `<a class="button primary drawer-primary" href="${escapeHtml(universityRecord.catalogueUrl)}" target="_blank" rel="noopener">打开官方项目目录</a>` : ""}
          <button class="button" type="button" data-close-drawer>关闭</button>
        </div>`;
    } else if (programRecord) {
      catalogState.abroad.selected = programRecord.id;
      const university = UNIVERSITY_BY_ID.get(programRecord.universityId) || CATALOG.universities.find((item) => item.id === programRecord.universityId);
      const isCatalogEntry = !PROGRAM_BY_ID.has(programRecord.id);
      const verifiedId = programRecord.verifiedId || (!isCatalogEntry ? programRecord.id : "");
      courseProgramKey = programRecord.wechatKey || (isCatalogEntry ? `${programRecord.catalogSchoolId}:${programRecord.catalogProgramId}` : "");
      detailDrawer.dataset.kind = "program";
      detailKicker.textContent = "项目详情";
      detailTitle.textContent = university?.nameZh || programRecord.schoolZh || "学校待补充";
      detailContent.innerHTML = catalogProgramDetailMarkup(programRecord, university, { verifiedId });
    } else if (caseRecord) {
      const program = ALL_PROGRAM_BY_ID.get(caseRecord.programId);
      const university = program ? UNIVERSITY_BY_ID.get(program.universityId) : null;
      detailDrawer.dataset.kind = "case";
      detailKicker.textContent = "真实案例";
      detailTitle.textContent = university?.nameZh || caseRecord.schoolZh || "案例详情";
      detailContent.innerHTML = `
        <div class="detail-summary">
          <span class="entity-logo monogram"><b>${escapeHtml((CASE_OUTCOME_LABELS[caseRecord.outcome] || "案").slice(0, 1))}</b></span>
          <div><span>${escapeHtml(program?.titleZh || caseRecord.titleZh || caseRecord.rawProgramTitle || "项目待补充")}</span><b>${escapeHtml(CASE_OUTCOME_LABELS[caseRecord.outcome] || caseRecord.outcome)}</b></div>
          <em>${caseRecord.intakeTerm ? escapeHtml(caseRecord.intakeTerm) : "案例"}</em>
        </div>
        <div class="detail-facts">
          <div><span>本科院校</span><b>${escapeHtml(caseRecord.undergradSchoolTag || "未披露")}</b></div>
          <div><span>本科专业</span><b>${escapeHtml(caseRecord.undergradMajor || "未披露")}</b></div>
          <div><span>GPA</span><b>${caseRecord.gpaPercent != null ? escapeHtml(caseRecord.gpaPercent) : escapeHtml(caseRecord.gpaRawText || "未披露")}</b></div>
          <div><span>语言</span><b>${escapeHtml(caseRecord.langText || "未披露")}</b></div>
        </div>
        <section class="detail-section"><h3>申请背景亮点</h3><div class="detail-check-list">${(caseRecord.highlights || []).map((item) => `<span><i data-lucide="check"></i>${escapeHtml(item)}</span>`).join("") || "<span>背景亮点未披露</span>"}</div></section>
        <section class="detail-section"><h3>复盘结论</h3><p>${escapeHtml(caseRecord.keyTakeaway || "暂无复盘结论")}</p></section>
        <section class="detail-section"><h3>来源</h3><p>${escapeHtml(caseRecord.sourceLabel || "公开案例")}</p></section>
        <div class="drawer-actions">
          ${caseRecord.sourceUrl ? `<a class="button primary drawer-primary" href="${escapeHtml(caseRecord.sourceUrl)}" target="_blank" rel="noopener">打开案例原文</a>` : ""}
          ${program ? `<button class="button" type="button" data-open-program="${escapeHtml(program.id)}">查看项目详情</button>` : ""}
          <button class="button" type="button" data-close-drawer>关闭</button>
        </div>`;
    } else {
      detailDrawer.dataset.kind = isJob ? "job" : "program";
      detailKicker.textContent = isJob ? "岗位详情" : "项目详情";
      detailTitle.textContent = company;
      detailContent.innerHTML = `
        <div class="detail-summary">
          ${logo ? `<span class="entity-logo"><img src="${logo.getAttribute("src")}" alt="${logo.getAttribute("alt") || ""}"></span>` : ""}
          <div><span>${escapeHtml(isJob ? title : secondary)}</span><b>${escapeHtml(isJob ? company : title)}</b></div>
          <em>${escapeHtml(badge)}</em>
        </div>
        <div class="detail-facts">
          <div><span>${isJob ? "公司" : "学校"}</span><b>${escapeHtml(company)}</b></div>
          <div><span>${isJob ? "职位" : "项目"}</span><b>${escapeHtml(title)}</b></div>
          <div><span>${isJob ? "地点与届别" : "项目信息"}</span><b>${escapeHtml(detailMeta || "以正式目录为准")}</b></div>
        </div>
        <section class="detail-section"><h3>${isJob ? "岗位内容" : "申请概况"}</h3><p>${escapeHtml(description)}</p></section>
        <div class="drawer-actions">
          <button class="button primary" type="button" data-detail-save>${isJob ? "收藏岗位" : "加入对比"}</button>
          <button class="button" type="button" data-close-drawer>关闭</button>
        </div>`;
    }
    detailDrawer.hidden = false;
    drawerScrim.hidden = false;
    document.body.classList.add("drawer-open");
    if (courseProgramKey) {
      detailContent.dataset.courseProgramKey = courseProgramKey;
      const renderCourses = (courses) => {
        if (detailContent.dataset.courseProgramKey !== courseProgramKey) return;
        const section = detailContent.querySelector("[data-program-course-section]");
        if (!section) return;
        const groups = courses[courseProgramKey] || [];
        section.innerHTML = groups.length
          ? renderProgramCourseGroups(groups)
          : programCourseFallbackMarkup(programRecord, courses);
        if (window.lucide) window.lucide.createIcons();
      };
      const renderPortrait = (portraits) => {
        if (detailContent.dataset.courseProgramKey !== courseProgramKey) return;
        const section = detailContent.querySelector("[data-program-admission-profile]");
        if (!section) return;
        section.innerHTML = renderAdmissionPortrait(portraits[courseProgramKey], programRecord);
        if (window.lucide) window.lucide.createIcons();
      };
      if (wechatCoursesData) renderCourses(wechatCoursesData);
      else loadWechatCourses().then(renderCourses);
      if (wechatPortraitsData) renderPortrait(wechatPortraitsData);
      else loadWechatPortraits().then(renderPortrait);
    } else {
      const section = detailContent.querySelector("[data-program-course-section]");
      if (section && programRecord?.coreModules?.length) {
        section.innerHTML = renderProgramCourseGroups([{ t: "核心课程", c: programRecord.coreModules }]);
      }
    }
    if (window.lucide) window.lucide.createIcons();
    detailDrawer.querySelectorAll("svg.lucide").forEach((icon) => icon.setAttribute("aria-hidden", "true"));
    requestAnimationFrame(() => detailDrawer.querySelector(".drawer-close")?.focus());
  };

  let previousFocus = null;
  const focusable = () => [...sidebar.querySelectorAll("a[href], button:not([disabled])")];
  const setMenu = (open) => {
    sidebar?.classList.toggle("open", open);
    scrim?.classList.toggle("show", open);
    menuButton?.setAttribute("aria-expanded", String(open));
    document.body.style.overflow = open ? "hidden" : "";
    if (open) {
      previousFocus = document.activeElement;
      requestAnimationFrame(() => focusable()[0]?.focus());
    } else if (previousFocus instanceof HTMLElement) {
      previousFocus.focus();
    }
  };

  const homeView = document.querySelector('[data-view="home"]');
  const moduleView = document.querySelector("#module-view");
  const pageTitle = document.querySelector("#page-title");
  const libraryMenus = [...document.querySelectorAll("[data-library-menu]")];
  const closeLibraryMenu = (menu) => {
    if (!menu) return;
    window.clearTimeout(menu._libraryCloseTimer);
    menu.classList.remove("is-open", "is-pinned");
    menu.querySelector("[data-library-menu-trigger]")?.setAttribute("aria-expanded", "false");
  };
  const closeAllLibraryMenus = (except = null) => {
    libraryMenus.forEach((menu) => {
      if (menu !== except) closeLibraryMenu(menu);
    });
  };
  const openLibraryMenu = (menu) => {
    if (!menu) return;
    closeAllLibraryMenus(menu);
    menu.classList.add("is-open");
    menu.querySelector("[data-library-menu-trigger]")?.setAttribute("aria-expanded", "true");
  };
  const scheduleLibraryMenuClose = (menu) => {
    if (!menu || menu.classList.contains("is-pinned") || menu.contains(document.activeElement)) return;
    window.clearTimeout(menu._libraryCloseTimer);
    menu._libraryCloseTimer = window.setTimeout(() => {
      if (!menu.matches(":hover") && !menu.contains(document.activeElement) && !menu.classList.contains("is-pinned")) {
        closeLibraryMenu(menu);
      }
    }, 180);
  };
  libraryMenus.forEach((menu) => {
    menu.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "touch") return;
      window.clearTimeout(menu._libraryCloseTimer);
      openLibraryMenu(menu);
    });
    menu.addEventListener("pointermove", (event) => {
      if (event.pointerType === "touch" || menu.classList.contains("is-open")) return;
      window.clearTimeout(menu._libraryCloseTimer);
      openLibraryMenu(menu);
    });
    menu.addEventListener("pointerleave", (event) => {
      if (event.pointerType !== "touch") scheduleLibraryMenuClose(menu);
    });
    menu.addEventListener("pointercancel", () => scheduleLibraryMenuClose(menu));
    menu.addEventListener("focusin", () => {
      window.clearTimeout(menu._libraryCloseTimer);
      openLibraryMenu(menu);
    });
    menu.addEventListener("focusout", () => {
      window.setTimeout(() => scheduleLibraryMenuClose(menu), 0);
    });
  });
  const setPage = (requested, renderOptions = {}) => {
    const previousScrollY = window.scrollY;
    const page = Object.hasOwn(PAGE_META, requested) ? requested : "home";
    if (page === "abroad") {
      loadWechatCourses();
      loadWechatPortraits();
    }
    closeAllLibraryMenus();
    const isHome = page === "home";
    const homeSection = isHome && requested.startsWith("home-") ? requested : "";
    const journeyPages = new Set(["profile", "courses", "skills", "evidence", "preview", "paths"]);
    document.body.classList.toggle("home-mode", isHome);
    document.body.classList.toggle("journey-mode", journeyPages.has(page));
    document.body.classList.toggle("library-mode", !isHome && !journeyPages.has(page));
    document.body.classList.toggle("diagnostic-mode", page === "paths");
    const libraryNavGroups = {
      home: "home", profile: "profile", courses: "profile", skills: "profile", evidence: "profile", preview: "profile",
      jobs: "opportunities", abroad: "opportunities", comps: "opportunities",
      paths: "opportunities", roadmap: "planning", intel: "planning", conflict: "planning",
      tech: "transparency"
    };
    document.querySelectorAll("[data-library-nav]").forEach((item) => {
      const active = item.dataset.libraryNav === libraryNavGroups[page];
      item.classList.toggle("active", active);
      if (active) item.setAttribute("aria-current", "page");
      else item.removeAttribute("aria-current");
    });
    document.querySelectorAll("[data-library-menu] [data-page]").forEach((link) => {
      const active = link.dataset.page === page;
      link.classList.toggle("active", active);
      if (active) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
      const status = link.querySelector("em");
      if (status) status.textContent = active ? "当前" : "打开";
    });
    homeView?.classList.toggle("active", isHome);
    moduleView?.classList.toggle("active", !isHome);
    if (moduleView && !isHome) {
      moduleView.innerHTML = renderModulePage(page);
    }
    const activeView = isHome ? homeView : moduleView;
    if (activeView && !reduceMotion) {
      activeView.classList.remove("page-enter");
      void activeView.offsetWidth;
      activeView.classList.add("page-enter");
    }
    if (pageTitle) pageTitle.textContent = PAGE_META[page];
    document.title = `${PAGE_META[page]} · 大学航线`;
    document.querySelectorAll(".nav-item").forEach((item) => {
      const active = item.dataset.page === page;
      item.classList.toggle("active", active);
      if (active) item.setAttribute("aria-current", "page");
      else item.removeAttribute("aria-current");
    });
    const journeyStepOrder = { profile: 1, courses: 2, skills: 3, evidence: 4, preview: 5 };
    const currentJourneyOrder = journeyStepOrder[page] || 0;
    document.querySelectorAll("[data-journey-outline-current]").forEach((outlineCurrent) => {
      outlineCurrent.textContent = currentJourneyOrder ? `${String(currentJourneyOrder).padStart(2, "0")} / 05` : "目录";
    });
    const directoryCurrentLabel = document.querySelector("[data-directory-current-label]");
    const directoryCurrentStep = document.querySelector("[data-directory-current-step]");
    const libraryStageLabels = {
      home: "首页总览",
      profile: "个人档案",
      opportunities: "探索机会",
      planning: "规划路线",
      transparency: "数据透明"
    };
    if (directoryCurrentLabel) directoryCurrentLabel.textContent = PAGE_META[page] || "海图首页";
    if (directoryCurrentStep) directoryCurrentStep.textContent = currentJourneyOrder
      ? `第 ${currentJourneyOrder} 步 / 共 5 步`
      : `当前分区 · ${libraryStageLabels[libraryNavGroups[page]] || "产品模块"}`;
    journeyOutlineButtons.forEach((button) => button.setAttribute("aria-label", `整体目录，当前页面 ${PAGE_META[page] || "海图首页"}`));
    const journeyStepComplete = {
      profile: Boolean(profileBasics && !profileDirty),
      courses: selectedProfileCourses.size > 0,
      skills: selectedProfileSkills.size > 0,
      evidence: evidenceSaved,
      preview: profileConfirmed,
    };

    document.querySelectorAll("[data-journey-step]").forEach((item) => {
      const active = item.dataset.journeyStep === page;
      const itemOrder = journeyStepOrder[item.dataset.journeyStep] || 0;
      const done = journeyStepComplete[item.dataset.journeyStep] && !active;
      item.classList.toggle("active", active);
      item.classList.toggle("done", done);
      const itemLabel = item.querySelector("b")?.textContent.trim() || "";
      item.setAttribute("aria-label", `${itemLabel}${active ? "，当前步骤" : done ? "，已完成" : ""}`);
      if (active) item.setAttribute("aria-current", "step");
      else item.removeAttribute("aria-current");
      const number = item.querySelector("span");
      if (number) number.textContent = done ? "✓" : String(itemOrder).padStart(2, "0");
    });
    document.querySelectorAll("[data-directory-page]").forEach((item) => {
      const active = item.dataset.directoryPage === page;
      item.classList.toggle("active", active);
      if (active) item.setAttribute("aria-current", "step");
      else item.removeAttribute("aria-current");
      const status = item.querySelector("em");
      if (status) status.textContent = active ? "当前" : "打开";
    });
    setJourneyOutline(false);
    if (window.lucide) window.lucide.createIcons();
    document.querySelectorAll("svg.lucide").forEach((icon) => icon.setAttribute("aria-hidden", "true"));
    document.querySelectorAll(".filter-chip[data-filter]").forEach((chip) => {
      chip.setAttribute("aria-pressed", String(chip.classList.contains("active")));
    });
    if (page === "home") syncHomeState();
    if (page === "profile") {
      if (profileBasics) {
        moduleView.querySelectorAll("[data-profile-form] input, [data-profile-form] select").forEach((control) => {
          control.value = profileBasics[control.name] || "";
        });
        if (profileDirty && resumeFormPending) restoreResumeHintsToForm();
        syncProfileCompleteness();
      } else {
        clearProfileDisplay();
        if (resumeFormPending) restoreResumeHintsToForm();
        syncProfileCompleteness();
      }
      syncProfileChoiceUI();
    }
    if (page === "courses" || page === "skills") syncProfileChoiceUI();
    let evidenceEditorFocus = false;
    if (page === "evidence") {
      if (pendingProfileEvidenceEdit) {
        const targetId = pendingProfileEvidenceEdit;
        pendingProfileEvidenceEdit = "";
        loadEvidenceTarget(targetId);
        evidenceEditorFocus = true;
      } else {
        syncEvidenceStage();
      }
    }
    if (page === "paths") syncPathSelection();
    saveVisualState();
    document.querySelector(".experience-modules")?.removeAttribute("open");
    setMenu(false);
    if (renderOptions.preserveScroll) {
      requestAnimationFrame(() => {
        window.scrollTo({ top: previousScrollY, behavior: "instant" });
        if (renderOptions.focusSelector) {
          moduleView.querySelector(renderOptions.focusSelector)?.focus({ preventScroll: true });
        }
      });
    } else if (evidenceEditorFocus) {
      requestAnimationFrame(() => moduleView.querySelector("#evidence-editor")?.scrollIntoView({ block: "start", behavior: "instant" }));
    } else if (homeSection) {
      requestAnimationFrame(() => document.getElementById(homeSection)?.scrollIntoView({ block: "start", behavior: "instant" }));
    } else {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  };

  const syncPathSelection = () => {
    normalizeSelectedPathsForContext();
    const choices = [...moduleView.querySelectorAll("[data-path-choice]")];
    choices.forEach((choice) => {
      const scenario = getPathScenario(choice.dataset.pathChoice);
      const active = selectedPaths.has(choice.dataset.pathChoice) && !scenario.closed;
      choice.disabled = scenario.closed;
      choice.classList.toggle("unavailable", scenario.closed);
      choice.classList.toggle("active", active);
      choice.setAttribute("aria-pressed", String(active));
    });

    const selectedChoices = choices.filter((choice) => selectedPaths.has(choice.dataset.pathChoice) && !choice.disabled);
    const label = moduleView.querySelector("[data-path-diagnosis-label]");
    const title = moduleView.querySelector("[data-path-diagnosis-title]");
    const score = moduleView.querySelector("[data-path-score]");
    const copy = moduleView.querySelector("[data-path-diagnosis-copy]");
    const next = moduleView.querySelector("[data-path-next]");
    const nextNote = moduleView.querySelector("[data-path-next-note]");
    const deadline = moduleView.querySelector("[data-path-deadline]");
    const deadlineNote = moduleView.querySelector("[data-path-deadline-note]");
    const selectedCount = moduleView.querySelector("[data-path-selected-count]");
    const nextAction = moduleView.querySelector("[data-path-next-action]");
    const timelineHost = moduleView.querySelector("[data-path-timeline]");
    if (selectedCount) selectedCount.textContent = `已选 ${selectedChoices.length} 条`;
    if (timelineHost) timelineHost.innerHTML = pathTimelineMarkup(selectedChoices.map((choice) => choice.dataset.pathChoice));

    if (!selectedChoices.length) {
      label.textContent = "尚未选择路径";
      title.textContent = "先选一条想探索的路线";
      score.textContent = "—";
      copy.textContent = "可以同时选择多条路径，每条路的门槛、窗口和准备动作会分别保留。";
      next.textContent = "选择至少一条路径";
      nextNote.textContent = "选择后生成对应诊断";
      if (nextAction) {
        nextAction.dataset.page = "paths";
        nextAction.removeAttribute("data-roadmap-route");
      }
      deadline.textContent = "待选择";
      deadlineNote.textContent = "不会生成截止日提醒";
      return;
    }

    const activeKey = selectedPaths.has(primaryPath) ? primaryPath : selectedChoices.at(-1).dataset.pathChoice;
    primaryPath = activeKey;
    const data = getPathScenario(activeKey);
    const context = recommendationContext();
    const ready = context.hasData;
    const names = selectedChoices.map((choice) => choice.querySelector("b").textContent);
    label.textContent = !ready
      ? `${names.join(" / ")} · 等待档案`
      : selectedChoices.length > 1 ? `${names.join(" / ")} · 组合诊断` : `${names[0]} · 当前诊断`;
    if (!ready) {
      title.textContent = "先补齐档案，才能判断这条路径是否适合你";
      score.textContent = "—";
      copy.textContent = "路径偏好已经保留。补充学校、专业、课程与技能后，系统会重新生成对应诊断。";
      next.textContent = "继续完善个人档案";
      nextNote.textContent = "当前选择会自动带入首页和后续规划";
      if (nextAction) {
        nextAction.dataset.page = "profile";
        nextAction.removeAttribute("data-roadmap-route");
      }
      deadline.textContent = data.deadline;
      deadlineNote.textContent = data.deadlineNote;
      return;
    }
    title.textContent = data.title;
    score.textContent = data.score;
    copy.textContent = data.copy;
    next.textContent = data.next;
    nextNote.textContent = data.nextNote;
    if (nextAction) {
      nextAction.dataset.page = "roadmap";
      nextAction.dataset.roadmapRoute = activeKey;
    }
    deadline.textContent = data.deadline;
    deadlineNote.textContent = data.deadlineNote;
  };

  const clearProfileDisplay = () => {
    moduleView.querySelectorAll("[data-profile-form] input, [data-profile-form] select").forEach((control) => {
      control.value = "";
    });
    moduleView.querySelectorAll("[data-autocomplete-input]").forEach(closeProfileAutocomplete);
    moduleView.querySelectorAll("[data-birthday-error]").forEach((node) => { node.hidden = true; node.textContent = "请输入真实日期，例如 2003-05-06"; });
    moduleView.querySelectorAll("[data-profile-form] [name='birthday']").forEach((control) => control.setAttribute("aria-invalid", "false"));
    setResumeImportNote("");

    const progress = moduleView.querySelector("[data-profile-progress]");
    const status = moduleView.querySelector("[data-profile-status]");
    const checklist = moduleView.querySelector("[data-profile-checklist]");
    if (progress) progress.textContent = "0%";
    if (status) {
      status.textContent = "尚未开始";
      status.classList.remove("amber");
    }
    checklist?.querySelectorAll("span").forEach((row) => {
      row.classList.remove("done");
      row.querySelector("[data-lucide]")?.setAttribute("data-lucide", "circle");
    });
    if (window.lucide) window.lucide.createIcons();
    document.querySelectorAll("svg.lucide").forEach((icon) => icon.setAttribute("aria-hidden", "true"));
  };

  const restoreResumeHintsToForm = () => {
    if (!resumeProfileHints) return;
    const form = moduleView.querySelector("[data-profile-form]");
    if (!form) return;
    ["school", "major", "grade", "graduation", "degree", "birthday", "hours"].forEach((name) => {
      const control = form.querySelector(`[name="${name}"]`);
      if (control && resumeProfileHints[name]) control.value = resumeProfileHints[name];
    });
    const note = moduleView.querySelector("[data-resume-note]");
    if (note) {
      note.hidden = false;
      note.className = "resume-import-note success";
      note.textContent = resumeProfileHints.__savedDraft ? "已恢复上次填写的基础信息，请核对后保存。" : "已保留上次简历识别的基础信息，请核对后保存。";
    }
  };

  const resetProfile = (options = {}) => {
    const confirmed = options.skipConfirm || window.confirm("重置档案会清空基础信息、课程、技能和经历记录，且无法撤销。路径偏好将保留。确定重置吗？");
    if (!confirmed) return;
    profileIsReset = true;
    profileDraft = null;
    profileBasics = null;
    profileDirty = false;
    evidenceSaved = false;
    clearTimeout(evidenceTimer);
    evidenceItems.length = 0;
    evidenceRawText = "";
    evidenceScenarioId = "";
    evidenceSelectedType = "其他";
    evidenceTypeOverride = false;
    evidenceTargetId = "";
    evidenceResult = null;
    evidenceDraft = null;
    evidenceBusy = false;
    evidenceResultSaved = false;
    evidenceAttachedFile = "";
    profileConfirmed = false;
    selectedProfileCourses.clear();
    selectedProfileSkills.clear();
    profileCurriculumSelection.clear();
    profileCurriculumStatus = "已通过";
    profileCurriculumQuery = "";
    profileSkillCategory = "all";
    profileCourseReview = null;
    resumeProfileHints = null;
    resumeFormPending = false;
    currentProfileFormValues = null;
    roadmapFocusRoute = "";
    pendingProfileEvidenceEdit = "";
    roadmapDone.clear();
    examTargets.fill("");
    try {
      localStorage.removeItem(VISUAL_STATE_KEY);
      localStorage.removeItem(VISUAL_HISTORY_KEY);
      localStorage.removeItem(LEGACY_STATE_KEY);
    } catch {}
    clearProfileDisplay();
    syncProfileChoiceUI();
    syncHomeState();
    showToast("档案已重置，可以重新开始建立。");
  };

  const applyCompetitionFilters = () => {
    const query = moduleView.querySelector("[data-comp-search]")?.value.trim().toLowerCase() || "";
    const activeFilter = moduleView.querySelector("[data-comp-filter].active")?.dataset.compFilter || "all";
    moduleView.querySelectorAll("[data-comp-category]").forEach((card) => {
      const matchesCategory = activeFilter === "all" || card.dataset.compCategory === activeFilter;
      const matchesQuery = !query || card.innerText.toLowerCase().includes(query);
      card.hidden = !(matchesCategory && matchesQuery);
    });
  };
  const applyJobDirectionFilters = () => {
    const query = normalizeAutocompleteText(moduleView.querySelector("[data-job-direction-search]")?.value || "");
    const items = [...moduleView.querySelectorAll("[data-direction-item]")];
    items.forEach((item) => {
      item.hidden = Boolean(query) && !normalizeAutocompleteText(item.dataset.directionLabel || item.textContent).includes(query);
    });
    const atlas = moduleView.querySelector(".career-atlas-grid");
    if (atlas) atlas.hidden = ![...atlas.querySelectorAll("[data-direction-item]")].some((item) => !item.hidden);
    const empty = moduleView.querySelector("[data-job-direction-empty]");
    if (empty) empty.hidden = items.some((item) => !item.hidden);
  };

  document.addEventListener("click", (event) => {
    const activeCatalogMultiSelect = event.target.closest("[data-catalog-multiselect]");
    document.querySelectorAll("[data-catalog-multiselect][open]").forEach((details) => {
      if (details !== activeCatalogMultiSelect) details.open = false;
    });

    const removeSchedule = event.target.closest("[data-remove-schedule]");
    if (removeSchedule) {
      const formValues = readProfileFormSnapshot();
      writeLegacyStateFromVisual();
      const legacy = readStoredJson(LEGACY_STATE_KEY) || {};
      legacy.profile = legacy.profile || {};
      legacy.profile.schedules = Array.isArray(legacy.profile.schedules) ? legacy.profile.schedules : [];
      legacy.profile.schedules.splice(Number(removeSchedule.dataset.removeSchedule), 1);
      writeStoredJson(LEGACY_STATE_KEY, legacy);
      if (formValues) {
        resumeProfileHints = { ...formValues, __savedDraft: true };
        resumeFormPending = true;
      }
      setPage("profile");
      showToast("已删除固定日程。");
      return;
    }

    const restoreHistory = event.target.closest("[data-restore-history]");
    if (restoreHistory) {
      const entry = readVisualHistory()[Number(restoreHistory.dataset.restoreHistory)];
      if (!entry?.state) return;
      applyVisualSnapshot(entry.state);
      writeLegacyStateFromVisual();
      saveVisualState();
      closeDetailDrawer();
      setPage(currentPageKey() === "preview" ? "preview" : "profile");
      showToast(`已恢复 ${new Date(entry.at).toLocaleString("zh-CN", { hour12: false })} 的档案版本。`);
      return;
    }

    const profileHistory = event.target.closest("[data-action='profile-history']");
    if (profileHistory) {
      const history = readVisualHistory();
      detailDrawer.dataset.kind = "history";
      detailKicker.textContent = "历史档案";
      detailTitle.textContent = `历史版本 · ${history.length}`;
      detailContent.innerHTML = history.length
        ? `<p class="drawer-lead">每次确认归档会保存一个版本，可随时恢复，最多保留最近 10 个版本。</p><div class="history-list">${history.map((entry, index) => `<button class="history-row" type="button" data-restore-history="${index}"><span><b>${new Date(entry.at).toLocaleString("zh-CN", { hour12: false })}</b><small>${escapeHtml(entry.state?.basics?.school || "未填写学校")} · ${escapeHtml(entry.state?.basics?.major || "未填写专业")} · ${Number(entry.state?.courses?.length || 0)} 门课程 · ${Number(entry.state?.evidence?.length || 0)} 段经历</small></span><em>恢复</em></button>`).join("")}</div>`
        : `<div class="catalog-empty"><p>还没有归档版本。在档案预览点击“确认归档”后会生成第一个版本。</p></div>`;
      detailDrawer.hidden = false;
      drawerScrim.hidden = false;
      document.body.classList.add("drawer-open");
      if (window.lucide) window.lucide.createIcons();
      return;
    }

    const profileExport = event.target.closest("[data-action='profile-export']");
    if (profileExport) {
      const payload = {
        version: 1,
        exportedAt: new Date().toISOString(),
        visual: collectVisualState(),
        engine: engineStateFromVisual()
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `course-compass-profile-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
      showToast("档案 JSON 已导出。");
      return;
    }

    const profileImport = event.target.closest("[data-action='profile-import']");
    if (profileImport) {
      moduleView.querySelector("[data-profile-import]")?.click();
      return;
    }

    const profileAccount = event.target.closest("[data-action='profile-account']");
    if (profileAccount) {
      openNativeAccountDialog();
      return;
    }

    const accountClose = event.target.closest("[data-action='account-close']");
    if (accountClose) {
      nativeAccountDialog()?.close();
      return;
    }

    const accountLogout = event.target.closest("[data-action='account-logout']");
    if (accountLogout) {
      void (async () => {
        try { await nativeAccountApi("logout", {}); } catch {}
        await nativeVaultWrite;
        sessionStorage.removeItem("cc.session");
        nativeVault = null;
        nativeEngineStateShadow = null;
        nativeAccountDialog()?.close();
        saveVisualState();
        showToast("已退出本机加密账号。");
      })();
      return;
    }

    const accountDelete = event.target.closest("[data-action='account-delete']");
    if (accountDelete) {
      if (!nativeVault?.id || !window.confirm("删除本机账号中的档案且无法撤销，确定继续吗？")) return;
      void (async () => {
        const id = nativeVault.id;
        try { await nativeAccountApi("profile/delete", { generation: nativeVault.generation }); } catch {}
        localStorage.removeItem(`cc.profile.${id}`);
        sessionStorage.removeItem("cc.session");
        nativeVault = null;
        nativeEngineStateShadow = null;
        nativeAccountDialog()?.close();
        resetProfile({ skipConfirm: true });
        showToast("本机账号档案已删除并清空。");
      })();
      return;
    }

    const libraryMenuTrigger = event.target.closest("[data-library-menu-trigger]");
    if (libraryMenuTrigger) {
      const menu = libraryMenuTrigger.closest("[data-library-menu]");
      const pinned = menu?.classList.contains("is-pinned");
      closeAllLibraryMenus(menu);
      if (pinned) {
        closeLibraryMenu(menu);
      } else if (menu) {
        menu.classList.add("is-open", "is-pinned");
        libraryMenuTrigger.setAttribute("aria-expanded", "true");
      }
      return;
    }
    if (!event.target.closest("[data-library-menu]")) closeAllLibraryMenus();

    const copilotClear = event.target.closest("[data-copilot-clear]");
    if (copilotClear) {
      if (copilotBusy) {
        showToast("正在生成回答，请稍候再清空。");
        return;
      }
      copilotConversation.length = 0;
      copilotFollowUps = null;
      copilotMessages.innerHTML = copilotInitialMarkup;
      renderCopilotSuggestions();
      copilotInput.focus();
      return;
    }

    const copilotClose = event.target.closest("[data-copilot-close]");
    if (copilotClose) {
      closeCopilot();
      return;
    }

    const copilotNav = event.target.closest("[data-copilot-nav]");
    if (copilotNav) {
      closeCopilot();
      location.hash = copilotNav.dataset.copilotNav;
      return;
    }

    const copilotPrompt = event.target.closest("[data-copilot-prompt]");
    if (copilotPrompt) {
      sendCopilotPrompt(copilotPrompt.dataset.copilotPrompt);
      return;
    }

    const openCopilotTrigger = event.target.closest("[data-action='open-copilot']");
    if (openCopilotTrigger) {
      openCopilot();
      return;
    }

    const closeTrigger = event.target.closest("[data-close-drawer]");
    if (closeTrigger) {
      closeDetailDrawer();
      return;
    }

    const profileCourseChoice = event.target.closest("[data-profile-course]");
    if (profileCourseChoice) {
      const id = profileCourseChoice.dataset.profileCourse;
      if (selectedProfileCourses.has(id)) selectedProfileCourses.delete(id);
      else {
        const course = PROFILE_COURSE_BY_ID.get(id);
        if (course) selectedProfileCourses.set(id, { ...course, status: "已通过", source: "课程库补充" });
      }
      syncProfileChoiceUI();
      syncProfileCompleteness();
      return;
    }

    const profileCourseRemove = event.target.closest("[data-profile-course-remove]");
    if (profileCourseRemove) {
      selectedProfileCourses.delete(profileCourseRemove.dataset.profileCourseRemove);
      syncProfileChoiceUI();
      syncProfileCompleteness();
      return;
    }

    const curriculumChoice = event.target.closest("[data-curriculum-course]");
    if (curriculumChoice) {
      const key = curriculumChoice.dataset.curriculumCourse;
      if (profileCurriculumSelection.has(key)) profileCurriculumSelection.delete(key);
      else profileCurriculumSelection.add(key);
      syncProfileCurriculumSelectionUI();
      syncProfileCompleteness();
      return;
    }

    const curriculumAllCore = event.target.closest("[data-curriculum-all-core]");
    if (curriculumAllCore) {
      const core = profileCurriculumCoreGroup(getProfileCurriculum(profileMajorValue()));
      (core?.courses || []).forEach((course) => profileCurriculumSelection.add(profileCourseKey(course.name)));
      syncProfileCurriculumSelectionUI();
      return;
    }

    const curriculumClear = event.target.closest("[data-curriculum-clear]");
    if (curriculumClear) {
      profileCurriculumSelection.clear();
      syncProfileCurriculumSelectionUI();
      return;
    }

    const curriculumReview = event.target.closest("[data-curriculum-review]");
    if (curriculumReview) {
      const curriculum = getProfileCurriculum(profileMajorValue());
      const candidates = allProfileCurriculumCourses(profileMajorValue()).filter((course) => profileCurriculumSelection.has(profileCourseKey(course.name)));
      const status = moduleView.querySelector("[data-curriculum-status]")?.value || profileCurriculumStatus;
      startProfileCourseReview(candidates, status, `内置专业参考 · ${curriculum.label}`, profileBasics?.school || "", profileBasics?.major || profileMajorValue());
      return;
    }

    const reviewCancel = event.target.closest("[data-course-review-cancel]");
    if (reviewCancel) {
      profileCourseReview = null;
      syncProfileCourseRecommendations();
      return;
    }

    const reviewSave = event.target.closest("[data-course-review-save]");
    if (reviewSave) {
      commitProfileCourseReview();
      return;
    }

    const profileSkillChoice = event.target.closest("[data-profile-skill]");
    if (profileSkillChoice) {
      const id = profileSkillChoice.dataset.profileSkill;
      if (selectedProfileSkills.has(id)) selectedProfileSkills.delete(id);
      else {
        const skill = PROFILE_SKILL_BY_ID.get(id);
        if (skill) selectedProfileSkills.set(id, skill);
      }
      syncProfileChoiceUI();
      syncProfileCompleteness();
      return;
    }

    const addCustomCourse = event.target.closest("[data-add-profile-course]");
    if (addCustomCourse) {
      const input = moduleView.querySelector("[data-profile-custom-course]");
      const name = input?.value.trim() || "";
      if (!name) {
        input?.focus();
        showToast("请输入课程名称。");
        return;
      }
      const library = [...PROFILE_COURSE_BY_ID.values()].find((course) => profileCourseKey(course.name) === profileCourseKey(name)) || null;
      startProfileCourseReview(
        [{ name: library?.name || name, credits: library?.credits ?? null, course: library, courseId: library?.id || null }],
        "已通过",
        "手动录入",
        profileBasics?.school || "",
        profileBasics?.major || profileMajorValue()
      );
      if (input) input.value = "";
      return;
    }

    const importCoursePlan = event.target.closest("[data-action='import-course-plan']");
    if (importCoursePlan) {
      moduleView.querySelector("[data-course-import-file]")?.click();
      return;
    }

    const parseCourseImport = event.target.closest("[data-action='parse-course-import']");
    if (parseCourseImport) {
      const textarea = moduleView.querySelector("[data-course-import-text]");
      const count = handleProfileCourseImportText(textarea?.value || "");
      if (!count) {
        textarea?.focus();
        showToast("没有识别到课程，请检查文本格式。");
        return;
      }
      if (textarea) textarea.value = "";
      showToast(`已识别 ${count} 门课程，请在核对面板确认。`);
      return;
    }

    const clearProfileCourses = event.target.closest("[data-action='clear-profile-courses']");
    if (clearProfileCourses) {
      selectedProfileCourses.clear();
      syncProfileChoiceUI();
      syncProfileCompleteness();
      showToast("已清空已录入课程。");
      return;
    }

    const clearProfileSkills = event.target.closest("[data-action='clear-profile-skills']");
    if (clearProfileSkills) {
      selectedProfileSkills.clear();
      syncProfileChoiceUI();
      showToast("已清空已选技能。");
      return;
    }

    const courseTab = event.target.closest("[data-course-tab]");
    if (courseTab) {
      const container = courseTab.closest(".course-container");
      container.querySelectorAll("[data-course-tab]").forEach((tab) => {
        const active = tab === courseTab;
        tab.classList.toggle("active", active);
        tab.setAttribute("aria-selected", String(active));
      });
      container.querySelectorAll("[data-course-panel]").forEach((panel) => {
        panel.hidden = panel.dataset.coursePanel !== courseTab.dataset.courseTab;
      });
      return;
    }

    const jobSave = event.target.closest("[data-job-save]");
    if (jobSave) {
      const id = jobSave.dataset.jobSave;
      const saved = catalogState.jobs.saved.has(id);
      if (saved) catalogState.jobs.saved.delete(id);
      else catalogState.jobs.saved.add(id);
      jobSave.dataset.active = String(!saved);
      jobSave.textContent = saved ? "收藏岗位" : "移出收藏";
      showToast(saved ? "已从投递看板移除。" : "已收藏到投递看板。");
      return;
    }

    const programCompare = event.target.closest("[data-program-compare]");
    if (programCompare) {
      const id = programCompare.dataset.programCompare;
      const compared = catalogState.abroad.compare.has(id);
      if (!compared && catalogState.abroad.compare.size >= 4) {
        showToast("最多选择 4 个项目进行横向对比。");
        return;
      }
      if (compared) catalogState.abroad.compare.delete(id);
      else catalogState.abroad.compare.add(id);
      programCompare.setAttribute("aria-pressed", String(!compared));
      programCompare.textContent = compared ? "加入对比" : "移出对比";
      const compareTab = moduleView.querySelector('[data-abroad-tab="compare"]');
      if (compareTab) compareTab.textContent = `横向对比 ${catalogState.abroad.compare.size}/4`;
      showToast(compared ? "已移出横向对比。" : "已加入横向对比。");
      return;
    }

    const programSave = event.target.closest("[data-program-save]");
    if (programSave) {
      const id = programSave.dataset.programSave;
      const saved = catalogState.abroad.saved.has(id);
      if (saved) catalogState.abroad.saved.delete(id);
      else catalogState.abroad.saved.add(id);
      programSave.setAttribute("aria-pressed", String(!saved));
      programSave.textContent = saved ? "加入清单" : "移出清单";
      const shortlistTab = moduleView.querySelector('[data-abroad-tab="shortlist"]');
      if (shortlistTab) shortlistTab.textContent = `冲稳保清单 ${catalogState.abroad.saved.size}`;
      showToast(saved ? "已从选校清单移除。" : "已加入冲稳保清单。");
      return;
    }

    const openProgram = event.target.closest("[data-open-program]");
    if (openProgram) {
      const synthetic = document.createElement("button");
      synthetic.className = "program-card";
      synthetic.dataset.programId = openProgram.dataset.openProgram;
      openCatalogDetail(synthetic);
      return;
    }

    const detailSave = event.target.closest("[data-detail-save]");
    if (detailSave) {
      const saved = detailSave.dataset.active === "true";
      const labels = detailDrawer.dataset.kind === "job" ? ["收藏岗位", "已收藏"] : ["加入对比", "已加入对比"];
      detailSave.dataset.active = String(!saved);
      detailSave.textContent = saved ? labels[0] : labels[1];
      showToast(saved ? "已取消保存。" : "已保存到当前会话。");
      return;
    }

    const importResume = event.target.closest("[data-action='import-resume']");
    if (importResume) {
      moduleView.querySelector("[data-resume-input]")?.click();
      return;
    }

    const uploadEvidence = event.target.closest("[data-action='upload-evidence']");
    if (uploadEvidence) {
      moduleView.querySelector("[data-evidence-file]")?.click();
      return;
    }

    const saveProfile = event.target.closest("[data-action='save-profile']");
    if (saveProfile) {
      const activePage = location.hash.slice(1) || "profile";
      if (activePage === "profile") {
        const controls = [...moduleView.querySelectorAll("[data-profile-form] input, [data-profile-form] select")];
        const birthdayControl = controls.find((control) => control.name === "birthday");
        if (birthdayControl && normalizeBirthdayField(birthdayControl, { report: true }) === null) {
          birthdayControl.focus();
          return;
        }
        const requiredNames = new Set(["school", "major", "grade", "graduation", "degree"]);
        const missing = controls.find((control) => requiredNames.has(control.name) && !control.value.trim());
        if (missing) {
          missing.focus();
          showToast("请先补齐学校和专业等必填信息。");
          return;
        }
        const previousMajor = profileBasics?.major || "";
        profileBasics = Object.fromEntries(controls.map((control) => [control.name, control.value.trim()]));
        currentProfileFormValues = { ...profileBasics };
        resumeProfileHints = null;
        resumeFormPending = false;
        if (previousMajor !== profileBasics.major) {
          profileCurriculumSelection.clear();
          profileCurriculumQuery = "";
          profileCourseReview = null;
        }
        profileDirty = false;
        syncProfileChoiceUI();
        location.hash = "courses";
        showToast("基础信息已保存，请选择课程。");
        return;
      }

      if (activePage === "courses") {
        if (!profileBasics) {
          location.hash = "profile";
          showToast("请先完成基础信息。");
          return;
        }
        if (!selectedProfileCourses.size) {
          showToast("请至少选择一门课程，再继续。");
          return;
        }
        if (profileCourseReview) {
          showToast("请先完成或取消当前课程核对。");
          return;
        }
        location.hash = "skills";
        showToast("课程已保存，请选择技能。");
        return;
      }

      if (activePage === "skills") {
        if (!profileBasics) {
          location.hash = "profile";
          showToast("请先完成基础信息。");
          return;
        }
        if (!selectedProfileCourses.size) {
          location.hash = "courses";
          showToast("请先选择至少一门课程。");
          return;
        }
        if (!selectedProfileSkills.size) {
          showToast("请至少选择一项技能，再继续。");
          return;
        }
        profileDraft = {
          ...profileBasics,
          courses: [...selectedProfileCourses.values()].map((course) => `${course.name}（${profileCourseStatus(course)}）`),
          skills: [...selectedProfileSkills.values()].map((skill) => skill.name)
        };
        profileIsReset = false;
        profileDirty = false;
        profileConfirmed = false;
        syncHomeState();
        location.hash = "preview";
        showToast("档案已保存，正在预览。");
        return;
      }

      if (!selectedProfileCourses.size && activePage !== "courses") {
        moduleView.querySelector("[data-profile-course-section]")?.scrollIntoView({ behavior: "smooth", block: "center" });
        showToast("请至少选择一门课程，再继续。");
        return;
      }
      if (!selectedProfileSkills.size && activePage !== "skills") {
        moduleView.querySelector("[data-profile-skill-section]")?.scrollIntoView({ behavior: "smooth", block: "center" });
        showToast("请至少选择一项技能，再继续。");
        return;
      }
    }

    const confirmProfile = event.target.closest("[data-action='confirm-profile']");
    if (confirmProfile) {
      profileConfirmed = true;
      profileDirty = false;
      pushVisualHistory("确认归档");
      writeLegacyStateFromVisual();
      location.hash = "paths";
      return;
    }

    const evidenceType = event.target.closest("[data-evidence-type]");
    if (evidenceType) {
      evidenceSelectedType = evidenceType.dataset.evidenceType || "其他";
      evidenceTypeOverride = true;
      if (evidenceResult) {
        evidenceResult.detectedType = evidenceSelectedType;
        if (evidenceDraft) evidenceDraft.type = evidenceSelectedType;
        evidenceResultSaved = false;
      }
      syncEvidenceStage();
      return;
    }

    const evidenceScenario = event.target.closest("[data-evidence-scenario]");
    if (evidenceScenario) {
      const scenario = EVIDENCE_SCENARIOS.find((item) => item.id === evidenceScenario.dataset.evidenceScenario);
      if (!scenario) return;
      evidenceBusy = false;
      evidenceTargetId = "";
      evidenceScenarioId = scenario.id;
      evidenceRawText = scenario.text;
      evidenceSelectedType = scenario.detectedType;
      evidenceTypeOverride = true;
      evidenceResult = null;
      evidenceDraft = null;
      evidenceResultSaved = false;
      evidenceAttachedFile = "";
      const textarea = moduleView.querySelector("[data-evidence-raw]");
      if (textarea) {
        textarea.value = scenario.text;
        textarea.setAttribute("aria-invalid", "false");
      }
      syncEvidenceStage();
      showToast(`已载入「${scenario.chip}」示例，可继续修改原文后生成草稿。`);
      return;
    }

    const generateEvidence = event.target.closest("[data-action='evidence-generate']");
    if (generateEvidence) {
      const textarea = moduleView.querySelector("[data-evidence-raw]");
      const text = textarea?.value.trim() || "";
      if (text.length < 20) {
        textarea?.setAttribute("aria-invalid", "true");
        textarea?.focus();
        showToast("请先粘贴至少一句完整的经历描述。");
        return;
      }
      if (evidenceBusy) return;
      const manualType = evidenceTypeOverride ? evidenceSelectedType : "";
      evidenceRawText = text;
      evidenceBusy = true;
      evidenceResult = null;
      evidenceDraft = null;
      evidenceResultSaved = false;
      clearTimeout(evidenceTimer);
      syncEvidenceStage();
      if (evidenceEngine === "qwen") {
        void (async () => {
          try {
            const base = buildEvidenceAnalysis(text, { type: manualType });
            const target = selectedTargetJob();
            const done = await streamEngineLlm("/api/employment/llm/evidence-analyze", {
              excerpt: text,
              major: profileBasics?.major || profileDraft?.major || "",
              targetHint: target ? `${target.title}（${target.org || ""}）` : ""
            });
            const result = done.result || {};
            if (result.framing) base.aiFraming = plainAiText(result.framing);
            if (Array.isArray(result.bullets) && result.bullets.length) base.bullets = result.bullets.map(plainAiText).filter(Boolean);
            if (Array.isArray(result.gaps) && result.gaps.length) base.gaps = result.gaps.map(plainAiText).filter(Boolean);
            if (result.insight) base.hidden = plainAiText(result.insight);
            base.engine = "qwen";
            evidenceResult = base;
            evidenceDraft = buildEvidenceDraft(base);
            evidenceBusy = false;
            evidenceResultSaved = false;
            syncEvidenceStage();
            showToast("AI 已生成建议草稿，请核对后确认入库。");
          } catch {
            const fallback = buildEvidenceAnalysis(text, { type: manualType });
            evidenceResult = fallback;
            evidenceDraft = buildEvidenceDraft(fallback);
            evidenceBusy = false;
            evidenceResultSaved = false;
            syncEvidenceStage();
            showToast("AI 服务暂不可用，已自动改用规则识别完成。");
          }
          if (location.hash === "#evidence") {
            moduleView.querySelector("#evidence-editor")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
          }
        })();
        return;
      }
      evidenceTimer = window.setTimeout(() => {
        evidenceResult = buildEvidenceAnalysis(text, { type: manualType });
        evidenceDraft = buildEvidenceDraft(evidenceResult);
        evidenceBusy = false;
        evidenceResultSaved = false;
        syncEvidenceStage();
        showToast("已生成可编辑草稿，请在下方核对后再确认入库。");
        if (location.hash === "#evidence") {
          moduleView.querySelector("#evidence-editor")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
      }, 420);
      return;
    }

    const previewEvidenceEdit = event.target.closest("[data-preview-evidence-edit]");
    if (previewEvidenceEdit) {
      pendingProfileEvidenceEdit = previewEvidenceEdit.dataset.previewEvidenceEdit || "";
      if (location.hash === "#evidence") setPage("evidence");
      else location.hash = "evidence";
      return;
    }

    const editEvidence = event.target.closest("[data-evidence-edit]");
    if (editEvidence) {
      loadEvidenceTarget(editEvidence.dataset.evidenceEdit || "");
      moduleView.querySelector("#evidence-editor")?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }

    const viewSavedEvidence = event.target.closest("[data-evidence-view-saved]");
    if (viewSavedEvidence) {
      moduleView.querySelector("#evidence-library")?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }

    const compFilter = event.target.closest("[data-comp-filter]");
    if (compFilter) {
      competitionState.category = compFilter.dataset.compFilter || "all";
      compFilter.closest(".competition-filter-chips")?.querySelectorAll("[data-comp-filter]").forEach((chip) => {
        const active = chip === compFilter;
        chip.classList.toggle("active", active);
        chip.setAttribute("aria-pressed", String(active));
      });
      applyCompetitionFilters();
      return;
    }

    const compPath = event.target.closest("[data-comp-path]");
    if (compPath) {
      competitionState.path = compPath.dataset.compPath || "all";
      setPage("comps");
      return;
    }

    const targetCompetition = event.target.closest("[data-target-competition]");
    if (targetCompetition) {
      const id = targetCompetition.dataset.targetCompetition;
      writeLegacyStateFromVisual();
      const legacy = readStoredJson(LEGACY_STATE_KEY) || {};
      legacy.comps = legacy.comps || {};
      const ids = new Set(legacy.comps.targetIds || []);
      if (ids.has(id)) ids.delete(id); else ids.add(id);
      legacy.comps.targetIds = [...ids];
      writeStoredJson(LEGACY_STATE_KEY, legacy);
      if (nativeVault?.id) nativeEngineStateShadow = legacy;
      setPage("comps");
      showToast(ids.has(id) ? "已设为竞赛目标。" : "已取消竞赛目标。");
      return;
    }

    const intelFilter = event.target.closest("[data-intel-filter]");
    if (intelFilter) {
      intelFilter.closest(".toolbar")?.querySelectorAll("[data-intel-filter]").forEach((chip) => chip.classList.toggle("active", chip === intelFilter));
      const value = intelFilter.dataset.intelFilter;
      moduleView.querySelectorAll("[data-intel-tags]").forEach((card) => {
        card.hidden = value !== "all" && !card.dataset.intelTags.split(/\s+/).includes(value);
      });
      return;
    }

    const toggleLegacyIntelList = (key, id) => {
      writeLegacyStateFromVisual();
      const legacy = readStoredJson(LEGACY_STATE_KEY) || {};
      const list = new Set(legacy[key] || []);
      if (list.has(id)) list.delete(id); else list.add(id);
      legacy[key] = [...list];
      writeStoredJson(LEGACY_STATE_KEY, legacy);
      if (nativeVault?.id) nativeEngineStateShadow = legacy;
      setPage("intel");
    };
    const intelSave = event.target.closest("[data-intel-save]");
    if (intelSave) {
      toggleLegacyIntelList("intelSaved", intelSave.dataset.intelSave);
      showToast("实战情报收藏状态已更新。");
      return;
    }
    const intelDismiss = event.target.closest("[data-intel-dismiss]");
    if (intelDismiss) {
      toggleLegacyIntelList("intelDismissed", intelDismiss.dataset.intelDismiss);
      showToast("已更新情报过滤状态。");
      return;
    }
    const intelHelpful = event.target.closest("[data-intel-helpful]");
    if (intelHelpful) {
      const id = intelHelpful.dataset.intelHelpful;
      writeLegacyStateFromVisual();
      const legacy = readStoredJson(LEGACY_STATE_KEY) || {};
      legacy.intelPrefs = legacy.intelPrefs || { helpfulIds: [], tagWeights: {} };
      const helpful = new Set(legacy.intelPrefs.helpfulIds || []);
      if (helpful.has(id)) helpful.delete(id); else helpful.add(id);
      legacy.intelPrefs.helpfulIds = [...helpful];
      writeStoredJson(LEGACY_STATE_KEY, legacy);
      if (nativeVault?.id) nativeEngineStateShadow = legacy;
      setPage("intel");
      return;
    }
    const intelAdopt = event.target.closest("[data-intel-adopt]");
    if (intelAdopt) {
      const item = (window.CC?.DATA?.experienceIntel?.items || []).find((entry) => entry.id === intelAdopt.dataset.intelAdopt);
      if (!item) return;
      const actionId = `intel-action:${item.id}`;
      roadmapDone.add(actionId);
      writeLegacyStateFromVisual();
      const legacy = readStoredJson(LEGACY_STATE_KEY) || {};
      legacy.actionPlan = Array.isArray(legacy.actionPlan) ? legacy.actionPlan : [];
      if (!legacy.actionPlan.some((entry) => entry.id === actionId)) {
        legacy.actionPlan.push({
          id: actionId,
          source: "exp_intel",
          expId: item.id,
          title: item.actionTask?.title || item.title,
          detail: item.actionTask?.deliverable || item.tldr || "",
          hours: item.actionTask?.estimatedHours || 1
        });
      }
      writeStoredJson(LEGACY_STATE_KEY, legacy);
      if (nativeVault?.id) nativeEngineStateShadow = legacy;
      saveVisualState();
      showToast("已采纳行动，可在路径诊断和成长路线继续处理。");
      return;
    }
    const importIntelQuestions = event.target.closest("[data-intel-import-questions]");
    if (importIntelQuestions) {
      const item = (window.CC?.DATA?.experienceIntel?.items || []).find((entry) => entry.id === importIntelQuestions.dataset.intelImportQuestions);
      if (!item) return;
      writeLegacyStateFromVisual();
      const legacy = readStoredJson(LEGACY_STATE_KEY) || {};
      legacy.jobs = legacy.jobs || {};
      legacy.jobs.postmortems = Array.isArray(legacy.jobs.postmortems) ? legacy.jobs.postmortems : [];
      (item.interviewQuestions || []).forEach((question) => {
        legacy.jobs.postmortems.push({
          id: `pm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          company: item.platformLabel || "实战情报",
          question,
          skillIds: [...new Set((window.CC.extractSkillsFromText?.(question) || []).map((skill) => skill.skillId))].slice(0, 6),
          recordedAt: new Date().toISOString()
        });
      });
      writeStoredJson(LEGACY_STATE_KEY, legacy);
      if (nativeVault?.id) nativeEngineStateShadow = legacy;
      showToast("已将面试题收入岗位库的面试复盘。");
      return;
    }

    const intelOpen = event.target.closest("[data-intel-open]");
    if (intelOpen) {
      const card = intelOpen.closest(".intel-card");
      const title = card?.querySelector("h3")?.textContent.trim() || "实战情报";
      const source = card?.querySelector("span")?.textContent.trim() || "公开来源";
      const body = card?.querySelector("p")?.textContent.trim() || "";
      const tags = [...card?.querySelectorAll(".skill-chip") || []].map((tag) => tag.textContent.trim());
      drawerOpener = intelOpen;
      detailDrawer.dataset.kind = "intel";
      detailKicker.textContent = "实战情报";
      detailTitle.textContent = title;
      const intelId = card?.dataset.intelId || "";
      const item = (window.CC?.DATA?.experienceIntel?.items || []).find((entry) => entry.id === intelId);
      detailContent.innerHTML = item ? `
        <div class="detail-section" style="margin-top:0;padding-top:0;border-top:0"><h3>核心结论</h3><p>${escapeHtml(item.tldr || body)}</p></div>
        ${(item.keySteps || []).length ? `<section class="detail-section"><h3>可执行步骤</h3><ol class="native-detail-steps">${item.keySteps.map((step) => `<li>${escapeHtml(step)}</li>`).join("")}</ol></section>` : ""}
        ${(item.pitfalls || []).length ? `<section class="detail-section"><h3>避坑提醒</h3><ul class="native-detail-steps">${item.pitfalls.map((step) => `<li>${escapeHtml(step)}</li>`).join("")}</ul></section>` : ""}
        ${(item.interviewQuestions || []).length ? `<section class="detail-section"><h3>真实面试追问</h3><ul class="native-detail-steps">${item.interviewQuestions.map((question) => `<li>${escapeHtml(question)}</li>`).join("")}</ul><button class="button compact" type="button" data-intel-import-questions="${escapeHtml(item.id)}">收入面试复盘题库</button></section>` : ""}
        ${item.actionTask?.title ? `<section class="detail-section"><h3>可采纳行动</h3><div class="practice-project-card"><span>${Number(item.actionTask.estimatedHours || 1)} 小时</span><b>${escapeHtml(item.actionTask.title)}</b><small>${escapeHtml(item.actionTask.deliverable || "")}</small></div><button class="button compact primary" type="button" data-intel-adopt="${escapeHtml(item.id)}">采纳到行动清单</button></section>` : ""}
        <div class="detail-facts"><div><span>来源</span><b>${escapeHtml(item.platformLabel || source)}</b></div><div><span>核验日期</span><b>${escapeHtml(item.citation?.verifiedAt || item.citation?.publishedAt || "待核验")}</b></div></div>
        ${item.citation?.sourceUrl ? `<div class="drawer-actions"><a class="button primary drawer-primary" href="${escapeHtml(item.citation.sourceUrl)}" target="_blank" rel="noopener">打开来源原文</a><button class="button" type="button" data-close-drawer>关闭</button></div>` : `<div class="drawer-actions"><button class="button" type="button" data-close-drawer>关闭</button></div>`}`
        : `
        <div class="detail-section" style="margin-top:0;padding-top:0;border-top:0"><h3>内容摘要</h3><p>${escapeHtml(body)}</p></div>
        <div class="detail-facts"><div><span>来源</span><b>${escapeHtml(source)}</b></div><div><span>匹配依据</span><b>${escapeHtml(tags.join(" / ") || "公开目录")}</b></div></div>
        <div class="drawer-actions"><button class="button" type="button" data-close-drawer>关闭</button></div>`;
      detailDrawer.hidden = false;
      drawerScrim.hidden = false;
      document.body.classList.add("drawer-open");
      if (window.lucide) window.lucide.createIcons();
      requestAnimationFrame(() => detailDrawer.querySelector(".drawer-close")?.focus());
      return;
    }

    const filterAction = event.target.closest("[data-action='catalog-filter']");
    if (filterAction) {
      const activePage = document.querySelector(".nav-item.active")?.dataset.page;
      if (window.matchMedia("(max-width: 620px)").matches && ["jobs", "abroad"].includes(activePage)) {
        const state = activePage === "jobs" ? catalogState.jobs : catalogState.abroad;
        state.filtersOpen = !state.filtersOpen;
        setPage(activePage);
        return;
      }
      if (activePage === "jobs" && catalogState.jobs.view !== "list") {
        catalogState.jobs.view = "list";
        setPage("jobs");
      } else if (activePage === "abroad" && catalogState.abroad.tab !== "programs") {
        catalogState.abroad.tab = "programs";
        setPage("abroad");
      }
      requestAnimationFrame(() => {
        const filters = moduleView.querySelector(".catalog-filters");
        filters?.classList.add("filter-focus");
        filters?.scrollIntoView({ behavior: "smooth", block: "center" });
        filters?.querySelector("input, select")?.focus({ preventScroll: true });
        setTimeout(() => filters?.classList.remove("filter-focus"), 900);
      });
      showToast("已打开完整筛选条件。");
      return;
    }

    const directionRole = event.target.closest("[data-job-direction-role]");
    if (directionRole) {
      const directionId = directionRole.dataset.directionId;
      const role = directionRole.dataset.jobDirectionRole;
      writeLegacyStateFromVisual();
      const legacy = readStoredJson(LEGACY_STATE_KEY) || {};
      legacy.jobs = legacy.jobs || {};
      legacy.jobs.preferences = legacy.jobs.preferences || { primaryDirectionId: null, secondaryDirectionIds: [], excludedDirectionIds: [] };
      const prefs = legacy.jobs.preferences;
      if (role === "primary") {
        prefs.primaryDirectionId = prefs.primaryDirectionId === directionId ? null : directionId;
        prefs.secondaryDirectionIds = (prefs.secondaryDirectionIds || []).filter((id) => id !== directionId);
        prefs.excludedDirectionIds = (prefs.excludedDirectionIds || []).filter((id) => id !== directionId);
      } else if (role === "secondary") {
        const list = new Set(prefs.secondaryDirectionIds || []);
        if (list.has(directionId)) list.delete(directionId); else list.add(directionId);
        prefs.secondaryDirectionIds = [...list];
        if (prefs.primaryDirectionId === directionId) prefs.primaryDirectionId = null;
        prefs.excludedDirectionIds = (prefs.excludedDirectionIds || []).filter((id) => id !== directionId);
      } else if (role === "excluded") {
        const list = new Set(prefs.excludedDirectionIds || []);
        if (list.has(directionId)) list.delete(directionId); else list.add(directionId);
        prefs.excludedDirectionIds = [...list];
        if (prefs.primaryDirectionId === directionId) prefs.primaryDirectionId = null;
        prefs.secondaryDirectionIds = (prefs.secondaryDirectionIds || []).filter((id) => id !== directionId);
      }
      writeStoredJson(LEGACY_STATE_KEY, legacy);
      setPage("jobs", {
        preserveScroll: true,
        focusSelector: `[data-job-direction-role="${role}"][data-direction-id="${directionId}"]`
      });
      showToast("求职方向偏好已更新。");
      return;
    }

    const directionFilter = event.target.closest("[data-job-direction-filter]");
    if (directionFilter) {
      catalogState.jobs.direction = directionFilter.dataset.jobDirectionFilter;
      catalogState.jobs.category = "all";
      catalogState.jobs.view = "list";
      catalogState.jobs.page = 1;
      setPage("jobs");
      return;
    }
    if (event.target.closest("[data-job-direction-clear]")) {
      catalogState.jobs.direction = "all";
      catalogState.jobs.page = 1;
      setPage("jobs");
      return;
    }

    const targetJob = event.target.closest("[data-target-job]");
    if (targetJob) {
      const jobId = targetJob.dataset.targetJob;
      selectedTargetJobId = selectedTargetJobId === jobId ? "" : jobId;
      writeLegacyStateFromVisual();
      saveVisualState();
      const job = CATALOG.jobs.find((item) => item.id === jobId);
      targetJob.classList.toggle("primary", Boolean(selectedTargetJobId));
      targetJob.textContent = selectedTargetJobId ? "✓ 当前目标岗位" : "设为反推目标";
      showToast(selectedTargetJobId ? `已将 ${job?.org || ""} · ${job?.title || ""} 设为成长路线目标。` : "已取消目标岗位。");
      return;
    }

    const jobCompare = event.target.closest("[data-job-compare]");
    if (jobCompare) {
      if (jobCompare.closest("#detail-content")) {
        const id = jobCompare.dataset.jobCompare;
        if (catalogState.jobs.compare.has(id)) catalogState.jobs.compare.delete(id);
        else if (catalogState.jobs.compare.size >= 4) {
          showToast("最多选择 4 个岗位进行横向对比。");
          return;
        } else catalogState.jobs.compare.add(id);
        jobCompare.setAttribute("aria-pressed", String(catalogState.jobs.compare.has(id)));
        jobCompare.textContent = catalogState.jobs.compare.has(id) ? "移出对比" : "加入岗位对比";
        writeLegacyStateFromVisual();
        saveVisualState();
        showToast(catalogState.jobs.compare.has(id) ? "已加入岗位对比，关闭详情后可在岗位列表顶部查看。" : "已移出岗位对比。");
      } else {
        catalogState.jobs.compare.delete(jobCompare.dataset.jobCompare);
        writeLegacyStateFromVisual();
        saveVisualState();
        setPage("jobs");
      }
      return;
    }

    const jobResume = event.target.closest("[data-job-resume]");
    if (jobResume) {
      const job = CATALOG.jobs.find((item) => item.id === jobResume.dataset.jobResume);
      if (!job) return;
      const basics = profileBasics || profileDraft || resumeProfileHints || readProfileFormSnapshot() || {};
      const verified = evidenceItems.filter((item) => item.verified);
      const evidence = (verified.length ? verified : evidenceItems).slice(0, 6);
      const jobSkills = jobSkillNames(job).slice(0, 8);
      const match = engineJobMatch(job.id);
      const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>${escapeHtml(job.org)} · ${escapeHtml(job.title)}｜定向简历</title><style>body{margin:0;background:#ecece7;font:13px/1.65 "Microsoft YaHei",sans-serif;color:#24352d}.sheet{box-sizing:border-box;width:210mm;min-height:297mm;margin:18px auto;padding:18mm 17mm;background:#fff;box-shadow:0 8px 30px #0002}h1{margin:0;font-size:24px}h2{margin:20px 0 8px;padding-bottom:5px;border-bottom:1px solid #b8c2ba;font-size:15px}p{margin:5px 0}.meta,.muted{color:#5e6f64}.skill{display:inline-block;margin:3px 5px 3px 0;padding:2px 7px;border:1px solid #bdc9c0;border-radius:99px}.item{margin:9px 0}.item b{font-size:13px}.print{position:fixed;right:22px;top:18px;padding:8px 14px;border:0;border-radius:6px;background:#235f4c;color:#fff;cursor:pointer}@media print{body{background:#fff}.sheet{margin:0;box-shadow:none}.print{display:none}}</style></head><body><button class="print" onclick="print()">打印 / 导出 PDF</button><main class="sheet"><h1>${escapeHtml(basics.school || "院校待填写")} · ${escapeHtml(basics.major || "专业待填写")}</h1><p class="meta">${escapeHtml(basics.grade || "")}${basics.graduation ? ` · ${escapeHtml(String(basics.graduation).slice(0, 4))} 届` : ""}${basics.degree ? ` · ${escapeHtml(basics.degree)}` : ""}${match ? ` · 岗位匹配 ${Math.round(match.match.matchScore)} 分` : ""}</p><p><b>目标岗位：</b>${escapeHtml(job.org)} · ${escapeHtml(job.title)}</p><h2>岗位核心能力</h2><p>${jobSkills.map((skill) => `<span class="skill">${escapeHtml(skill)}</span>`).join("")}</p><h2>与岗位相关的经历</h2>${evidence.map((item) => `<div class="item"><b>${escapeHtml(item.title)}</b>${item.role ? ` · ${escapeHtml(item.role)}` : ""}<p>${escapeHtml(item.action || item.rawText || "")}</p>${item.materialsText ? `<p class="muted">材料：${escapeHtml(item.materialsText)}</p>` : ""}</div>`).join("") || `<p class="muted">暂无已确认经历，请先在经历工坊补充真实项目或实习。</p>`}<h2>求职说明</h2><p class="muted">本简历仅整理已录入的真实档案与已核验经历，未确认的量化数据请手动补充；请勿虚构未发生的经历或成果。</p></main></body></html>`;
      const blob = new Blob([html], { type: "text/html;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const opened = window.open(url, "_blank");
      if (!opened) {
        const link = document.createElement("a");
        link.href = url;
        link.download = `${job.org}-${job.title}-定向简历.html`.replace(/[\\/:*?"<>|]/g, "-");
        link.click();
      }
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      return;
    }

    const downloadPractice = event.target.closest("[data-download-practice]");
    if (downloadPractice) {
      const job = CATALOG.jobs.find((item) => item.id === downloadPractice.dataset.downloadPractice);
      const result = engineJobMatch(job?.id);
      const plan = result ? window.CC.jobPracticePlan?.(result.req, result.profile, { mode: "smoke", focus: "any" }) : null;
      if (!job || !plan) return;
      const lines = [
        `# ${job.org} · ${job.title} 练习计划`,
        "",
        plan.selected ? `## 项目\n${plan.selected.title || plan.selected.repo}\n${plan.selected.url || ""}\n` : "",
        "## 执行步骤", ...(plan.steps || []).map((step, index) => `${index + 1}. ${step}`),
        "", "## 验收证据", plan.selected?.proof || "保留可复现链接、截图或测试结果。"
      ];
      const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `${job.org}-${job.title}-练习计划.md`.replace(/[\\/:*?"<>|]/g, "-");
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
      return;
    }

    const openJobFromBoard = event.target.closest("[data-open-job-detail]");
    if (openJobFromBoard) {
      const synthetic = document.createElement("button");
      synthetic.className = "module-row job-card";
      synthetic.dataset.jobId = openJobFromBoard.dataset.openJobDetail;
      openCatalogDetail(synthetic);
      return;
    }

    const removePostmortem = event.target.closest("[data-remove-postmortem]");
    if (removePostmortem) {
      writeLegacyStateFromVisual();
      const legacy = readStoredJson(LEGACY_STATE_KEY) || {};
      legacy.jobs = legacy.jobs || {};
      legacy.jobs.postmortems = Array.isArray(legacy.jobs.postmortems) ? legacy.jobs.postmortems : [];
      legacy.jobs.postmortems.splice(Number(removePostmortem.dataset.removePostmortem), 1);
      writeStoredJson(LEGACY_STATE_KEY, legacy);
      setPage("jobs");
      return;
    }

    const postmortemSkill = event.target.closest("[data-job-search-skill]");
    if (postmortemSkill) {
      catalogState.jobs.q = postmortemSkill.dataset.jobSearchSkill;
      catalogState.jobs.view = "list";
      catalogState.jobs.page = 1;
      setPage("jobs");
      return;
    }

    const removeJobLead = event.target.closest("[data-remove-job-lead]");
    if (removeJobLead) {
      writeLegacyStateFromVisual();
      const legacy = readStoredJson(LEGACY_STATE_KEY) || {};
      legacy.jobs = legacy.jobs || {};
      legacy.jobs.personalLeads = Array.isArray(legacy.jobs.personalLeads) ? legacy.jobs.personalLeads : [];
      legacy.jobs.personalLeads.splice(Number(removeJobLead.dataset.removeJobLead), 1);
      writeStoredJson(LEGACY_STATE_KEY, legacy);
      setPage("jobs");
      return;
    }

    const aiJobExplain = event.target.closest("[data-ai-job-explain]");
    if (aiJobExplain) {
      const jobId = aiJobExplain.dataset.aiJobExplain;
      const result = engineJobMatch(jobId);
      const host = document.querySelector(`[data-ai-job-result="${CSS.escape(jobId)}"]`);
      if (!result || !host) return;
      host.innerHTML = `<p class="native-ai-loading"><span class="spinner"></span>正在生成岗位深度诊断…</p>`;
      void (async () => {
        try {
          const done = await streamEngineLlm("/api/employment/llm/match-copilot", {
            jobId: result.req.id,
            title: result.req.title,
            org: result.req.org || result.req.orgLabel || "",
            jobType: result.req.jobType || result.req.recruitmentType || "",
            locations: result.req.locations || [],
            jdText: result.req.jdText || "",
            fields: result.field.fields,
            eligibilityStatus: window.CC.ELIGIBILITY_LABEL?.[result.match.eligibility.status],
            matchScore: result.match.matchScore,
            coveredSkills: result.match.coveredSkillIds.map((id) => window.CC.skillName?.(id) || id),
            missingSkills: result.match.missingSkillIds.map((id) => window.CC.skillName?.(id) || id),
            evidences: result.profile.evidences.slice(0, 5).map((item) => ({ title: item.title, summary: item.description, confirmed: item.verified })),
            forceRefresh: false
          });
          const data = done.result || {};
          const section = (title, items) => (Array.isArray(items) && items.length ? `<div><b>${escapeHtml(title)}</b><ul>${items.map((item) => `<li>${escapeHtml(plainAiText(item))}</li>`).join("")}</ul></div>` : "");
          host.innerHTML = `<div class="native-ai-card"><h4>${escapeHtml(plainAiText(data.verdict || "AI 岗位诊断已完成"))}</h4><div class="native-ai-sections">${section("语义契合与隐含要求", data.semanticInsights)}${section("有据简历改写", data.resumeBullets)}${section("面试追问与抓手", data.interviewQuestions)}${section("两周冲刺动作", data.sprintActions)}</div><small>生成引擎：${escapeHtml(done.model || "AI")}</small></div>`;
        } catch {
          host.innerHTML = `<p class="native-ai-error">AI 暂不可用，上方八维规则匹配结果仍可正常参考。</p>`;
        }
      })();
      return;
    }

    const aiGrowthPlan = event.target.closest("[data-ai-growth-plan]");
    if (aiGrowthPlan) {
      const jobId = aiGrowthPlan.dataset.aiGrowthPlan;
      const job = CATALOG.jobs.find((item) => item.id === jobId);
      const result = engineJobMatch(jobId);
      const host = document.querySelector(`[data-ai-growth-result="${CSS.escape(jobId)}"]`);
      if (!job || !result || !host) return;
      host.innerHTML = `<p class="native-ai-loading"><span class="spinner"></span>正在定制两周自研计划…</p>`;
      const focusSkill = result.field.missingCore?.[0] || result.field.coreSkills?.[0];
      void (async () => {
        try {
          const done = await streamEngineLlm("/api/employment/llm/growth-plan", {
            focusSkillName: focusSkill?.name || "岗位核心技能",
            weeklyHours: Number(result.profile.weeklyHours || 8),
            major: result.profile.majorRaw || "",
            coveredSkills: result.field.coreSkills?.filter((item) => item.status !== "UNLEARNED").map((item) => item.name).slice(0, 8) || [],
            targetJobs: [{
              title: result.req.title,
              org: result.req.org || "",
              quotes: (window.CC.jobRequirementsOf?.(result.req) || []).filter((item) => item.skillId === focusSkill?.skillId && item.textSpan).map((item) => item.textSpan).slice(0, 3)
            }],
            forceRefresh: false
          });
          const data = done.result || {};
          const list = (title, items) => (Array.isArray(items) && items.length ? `<div><b>${escapeHtml(title)}</b><ul>${items.map((item) => `<li>${escapeHtml(plainAiText(item))}</li>`).join("")}</ul></div>` : "");
          host.innerHTML = `<div class="native-ai-card"><h4>${escapeHtml(plainAiText(data.positioning || "两周自研计划已生成"))}</h4><div class="native-ai-sections">${list("核心技术机理", data.knowledge)}${list("两周自研日程", data.projectPlan)}${list("作品集验收标准", data.acceptance)}</div><small>${escapeHtml(focusSkill?.name || "")} · ${escapeHtml(done.model || "AI")}</small></div>`;
        } catch {
          host.innerHTML = `<p class="native-ai-error">AI 暂不可用，可按上方项目步骤和验收标准继续完成。</p>`;
        }
      })();
      return;
    }

    const aiAbroadOutline = event.target.closest("[data-ai-abroad-outline]");
    if (aiAbroadOutline) {
      const programId = aiAbroadOutline.dataset.aiAbroadOutline;
      const match = engineAbroadMatch(programId);
      const host = document.querySelector(`[data-ai-abroad-result="${CSS.escape(programId)}"]`);
      if (!match || !host) return;
      host.innerHTML = `<p class="native-ai-loading"><span class="spinner"></span>正在润色文书提纲…</p>`;
      void (async () => {
        try {
          const legacy = engineStateFromVisual();
          const response = await fetch(apiUrl("/api/abroad/llm/sop-outline"), {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ programId, useCloud: true, profile: match.profile, abroadPrefs: legacy.abroadPrefs || {} }),
            signal: AbortSignal.timeout(40000)
          });
          if (!response.ok) throw new Error("UNAVAILABLE");
          const data = await response.json();
          host.innerHTML = `<div class="native-ai-card"><h4>AI 润色文书提纲</h4><pre class="native-outline-preview">${escapeHtml(data.markdown || "")}</pre><small>${escapeHtml(data.model || data.mode || "规则提纲")}</small></div>`;
        } catch {
          host.innerHTML = `<p class="native-ai-error">AI 润色暂不可用，已保留本地有据提纲。</p>`;
        }
      })();
      return;
    }

    const copyAbroadOutline = event.target.closest("[data-copy-abroad-outline]");
    if (copyAbroadOutline) {
      const match = engineAbroadMatch(copyAbroadOutline.dataset.copyAbroadOutline);
      const markdown = match ? window.CC.buildAbroadOutline?.(match.profile, match.program)?.markdown || "" : "";
      if (!markdown) {
        showToast("该项目暂未生成完整文书提纲，请先补齐档案或参考项目建议结构。");
        return;
      }
      navigator.clipboard?.writeText(markdown).then(() => showToast("文书提纲 Markdown 已复制。")).catch(() => showToast("浏览器未允许复制，请使用导出按钮。"));
      return;
    }

    const exportAbroadOutline = event.target.closest("[data-export-abroad-outline]");
    if (exportAbroadOutline) {
      const match = engineAbroadMatch(exportAbroadOutline.dataset.exportAbroadOutline);
      const markdown = match ? window.CC.buildAbroadOutline?.(match.profile, match.program)?.markdown || "" : "";
      if (!markdown) {
        showToast("该项目暂未生成完整文书提纲。");
        return;
      }
      const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `${match.program.titleZh || "留学项目"}-文书提纲.md`.replace(/[\\/:*?"<>|]/g, "-");
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
      return;
    }

    const jobView = event.target.closest("[data-job-view]");
    if (jobView) {
      catalogState.jobs.view = jobView.dataset.jobView;
      catalogState.jobs.page = 1;
      setPage("jobs");
      return;
    }

    const jobCategory = event.target.closest("[data-job-category]");
    if (jobCategory) {
      catalogState.jobs.category = jobCategory.dataset.jobCategory;
      catalogState.jobs.direction = jobCategory.dataset.directionScope || "all";
      catalogState.jobs.view = "list";
      catalogState.jobs.page = 1;
      setPage("jobs");
      return;
    }

    const abroadTab = event.target.closest("[data-abroad-tab]");
    if (abroadTab) {
      catalogState.abroad.tab = abroadTab.dataset.abroadTab;
      setPage("abroad");
      return;
    }

    const abroadDiscipline = event.target.closest("[data-abroad-discipline]");
    if (abroadDiscipline) {
      catalogState.abroad.discipline = abroadDiscipline.dataset.abroadDiscipline;
      catalogState.abroad.tab = "programs";
      catalogState.abroad.page = 1;
      setPage("abroad");
      return;
    }

    const caseOutcome = event.target.closest("[data-case-outcome]");
    if (caseOutcome) {
      catalogState.abroad.caseOutcome = caseOutcome.dataset.caseOutcome;
      catalogState.abroad.casePage = 1;
      setPage("abroad");
      return;
    }

    const resetJobFilters = event.target.closest("[data-reset-job-filters]");
    if (resetJobFilters) {
      Object.assign(catalogState.jobs, {
        q: "", category: "all", type: "all", city: "all", company: "all", degree: "all",
        industry: "all", source: "all", salary: "all", graduation: "all", status: "all",
        companyType: "all", direction: "all", sort: "latest", page: 1
      });
      setPage("jobs");
      return;
    }

    const resetAbroadFilters = event.target.closest("[data-reset-abroad-filters]");
    if (resetAbroadFilters) {
      Object.assign(catalogState.abroad, {
        q: "", region: [], university: [], discipline: "all", budget: "all", language: "all",
        prerequisite: "all", ielts: "all", deadline: "all", page: 1, cataloguePage: 1
      });
      setPage("abroad");
      return;
    }

    const resetCaseFilters = event.target.closest("[data-reset-case-filters]");
    if (resetCaseFilters) {
      Object.assign(catalogState.abroad, {
        caseOutcome: "all", caseRegion: "all", caseTier: "all", caseMajor: "all", caseGpaMin: "", casePage: 1
      });
      setPage("abroad");
      return;
    }

    const filterChip = event.target.closest(".filter-chip[data-filter]");
    if (filterChip) {
      const scope = filterChip.dataset.filterScope;
      if (!scope || !catalogState[scope]) return;
      catalogState[scope].filter = filterChip.dataset.filter;
      catalogState[scope].page = 1;
      setPage(scope);
      showToast(filterChip.dataset.filter === "all" ? "已显示全部目录内容。" : `已应用筛选：${filterChip.textContent.trim()}`);
      return;
    }

    const catalogStep = event.target.closest("[data-catalog-step]");
    if (catalogStep) {
      const kind = catalogStep.dataset.catalogKind;
      if (kind === "abroad-cases") {
        catalogState.abroad.casePage += catalogStep.dataset.catalogStep === "next" ? 1 : -1;
        setPage("abroad");
      } else if (kind === "abroad-catalogue") {
        catalogState.abroad.cataloguePage += catalogStep.dataset.catalogStep === "next" ? 1 : -1;
        setPage("abroad");
      } else {
        if (!catalogState[kind]) return;
        catalogState[kind].page += catalogStep.dataset.catalogStep === "next" ? 1 : -1;
        setPage(kind);
      }
      showToast("目录已翻页。");
      return;
    }

    const catalogRow = event.target.closest(".job-card, .job-row, .program-card, .program-row, .case-card, .catalogue-program-card");
    if (catalogRow) {
      openCatalogDetail(catalogRow);
      return;
    }

    const resetTrigger = event.target.closest("[data-action='reset-profile']");
    if (resetTrigger) {
      resetProfile();
      return;
    }

    const pathChoice = event.target.closest("[data-path-choice]");
    if (pathChoice) {
      const key = pathChoice.dataset.pathChoice;
      if (getPathScenario(key).closed) {
        showToast("当前年级已错过这条路线的主流程，请选择其他路线。");
        return;
      }
      if (selectedPaths.has(key)) selectedPaths.delete(key);
      else {
        selectedPaths.add(key);
        primaryPath = key;
      }
      syncPathSelection();
      syncHomeState();
      return;
    }

    const pathShortcut = event.target.closest("[data-path-shortcut]");
    if (pathShortcut) {
      const key = pathShortcut.dataset.pathShortcut;
      if (Object.hasOwn(PATH_DIAGNOSIS, key)) {
        if (getPathScenario(key).closed) {
          showToast("当前年级已错过这条路线的主流程，请选择其他路线。");
          return;
        }
        selectedPaths.add(key);
        primaryPath = key;
        if (pathShortcut.classList.contains("experience-route-option")) {
          const expand = !pathShortcut.classList.contains("is-expanded");
          document.querySelectorAll(".experience-route-option").forEach((card) => {
            card.classList.toggle("is-expanded", card === pathShortcut && expand);
            card.setAttribute("aria-expanded", String(card === pathShortcut && expand));
          });
        }
        syncHomeState();
      }
      return;
    }

    const roadmapOpen = event.target.closest("[data-roadmap-open]");
    if (roadmapOpen) {
      const key = roadmapOpen.dataset.roadmapOpen;
      if (key === "job") {
        catalogState.jobs.view = "list";
        setPage("jobs");
      } else if (key === "abroad") {
        catalogState.abroad.tab = "programs";
        setPage("abroad");
      } else if (key === "baoyan") {
        setPage("evidence");
      } else if (key === "exam") {
        const input = moduleView.querySelector("[data-exam-target]");
        input?.scrollIntoView({ behavior: "smooth", block: "center" });
        input?.focus();
      }
      return;
    }

    const trigger = event.target.closest("[data-page]");
    if (!trigger) return;
    if (trigger.dataset.roadmapRoute) {
      const route = trigger.dataset.roadmapRoute;
      if (Object.hasOwn(PATH_DIAGNOSIS, route) && !getPathScenario(route).closed) {
        selectedPaths.add(route);
        primaryPath = route;
        roadmapFocusRoute = route;
      }
    }
    const page = trigger.dataset.page;
    if (!Object.hasOwn(PAGE_META, page)) return;
    event.preventDefault();
    const nextHash = `#${page}`;
    if (location.hash === nextHash) setPage(page);
    else location.hash = page;
  });

  document.addEventListener("submit", (event) => {
    if (event.target.matches("[data-schedule-form]")) {
      event.preventDefault();
      const fields = new FormData(event.target);
      const title = String(fields.get("title") || "").trim();
      if (!title) return;
      const formValues = readProfileFormSnapshot();
      writeLegacyStateFromVisual();
      const legacy = readStoredJson(LEGACY_STATE_KEY) || {};
      legacy.profile = legacy.profile || {};
      legacy.profile.schedules = Array.isArray(legacy.profile.schedules) ? legacy.profile.schedules : [];
      legacy.profile.schedules.push({
        id: `sch-${Date.now()}`,
        category: String(fields.get("category") || "其他固定安排"),
        title: title.slice(0, 80),
        startDate: String(fields.get("startDate") || ""),
        endDate: String(fields.get("endDate") || ""),
        slots: String(fields.get("slots") || "").slice(0, 60),
        weeklyHours: Math.max(0, Math.min(60, Number(fields.get("weeklyHours")) || 0))
      });
      writeStoredJson(LEGACY_STATE_KEY, legacy);
      if (formValues) {
        resumeProfileHints = { ...formValues, __savedDraft: true };
        resumeFormPending = true;
      }
      setPage("profile");
      showToast("已添加固定日程。");
      return;
    }

    if (event.target.matches("[data-native-account-form]")) {
      event.preventDefault();
      const form = event.target;
      const mode = event.submitter?.value === "register" ? "register" : "login";
      const username = String(form.elements.username?.value || "").trim();
      const password = String(form.elements.password?.value || "");
      const status = nativeAccountDialog()?.querySelector("[data-native-account-status]");
      if (!username || password.length < 6) {
        if (status) status.textContent = "请输入账号名和至少 6 位密码。";
        return;
      }
      if (!crypto?.subtle) {
        if (status) status.textContent = "当前浏览器不支持 Web Crypto 安全存储。";
        return;
      }
      void (async () => {
        try {
          const result = await nativeAccountApi(mode, { name: username, password });
          sessionStorage.setItem("cc.session", result.token);
          form.reset();
          await enterNativeAccount(await nativeAccountApi("session"), mode === "login");
          updateNativeAccountDialog(mode === "register" ? "已创建并绑定本机加密账号。" : "已登录并恢复加密档案。");
          setPage(currentPageKey() || "profile");
          showToast(mode === "register" ? "已创建本机加密账号。" : "已登录本机加密账号。");
        } catch (error) {
          if (status) status.textContent = error?.message || "本机账号操作失败。";
        }
      })();
      return;
    }

    if (event.target.matches("[data-native-job-preferences]")) {
      event.preventDefault();
      const fields = new FormData(event.target);
      writeLegacyStateFromVisual();
      const legacy = readStoredJson(LEGACY_STATE_KEY) || {};
      legacy.jobs = legacy.jobs || {};
      legacy.jobs.preferences = {
        ...(legacy.jobs.preferences || {}),
        cities: String(fields.get("cities") || "").split(/[、,，/\s]+/).map((item) => item.trim()).filter(Boolean).slice(0, 20),
        salaryMin: Number(fields.get("salaryMin")) || null,
        otherDirection: String(fields.get("otherDirection") || "").trim().slice(0, 120),
        jobTypes: fields.getAll("jobTypes").map(String)
      };
      legacy.jobs.personalized = fields.has("personalized");
      writeStoredJson(LEGACY_STATE_KEY, legacy);
      if (nativeVault?.id) nativeEngineStateShadow = legacy;
      setPage("jobs", {
        preserveScroll: true,
        focusSelector: '[data-native-job-preferences] button[type="submit"]'
      });
      showToast("求职偏好已保存，岗位匹配已重新计算。");
      return;
    }

    if (event.target.matches("[data-practice-path-form]")) {
      event.preventDefault();
      const paths = String(new FormData(event.target).get("paths") || "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
      const host = event.target.querySelector("[data-practice-path-result]");
      const groups = window.CC.inspectPracticePaths?.(paths) || [];
      if (host) host.innerHTML = groups.length
        ? `<div class="practice-path-groups">${groups.map((group) => `<div><b>${escapeHtml(group.label)}</b><span>${group.files.map((file) => `<code>${escapeHtml(file)}</code>`).join("")}</span></div>`).join("")}</div>`
        : `<p class="muted">没有识别到关键文件。可以粘贴 README、入口文件、依赖文件或测试目录路径。</p>`;
      return;
    }

    if (event.target.matches("[data-postmortem-form]")) {
      event.preventDefault();
      const fields = new FormData(event.target);
      const company = String(fields.get("company") || "").trim();
      const question = String(fields.get("question") || "").trim();
      if (!company || !question) return;
      const skillIds = [...new Set((window.CC.extractSkillsFromText?.(question) || []).map((item) => item.skillId))].slice(0, 8);
      writeLegacyStateFromVisual();
      const legacy = readStoredJson(LEGACY_STATE_KEY) || {};
      legacy.jobs = legacy.jobs || {};
      legacy.jobs.postmortems = Array.isArray(legacy.jobs.postmortems) ? legacy.jobs.postmortems : [];
      legacy.jobs.postmortems.push({ id: `pm-${Date.now()}`, company, question, skillIds, recordedAt: new Date().toISOString() });
      writeStoredJson(LEGACY_STATE_KEY, legacy);
      if (nativeVault?.id) nativeEngineStateShadow = legacy;
      setPage("jobs");
      showToast(skillIds.length ? `已识别 ${skillIds.length} 项待补短板。` : "已记录本次面试复盘。");
      return;
    }

    if (event.target.matches("[data-job-lead-form]")) {
      event.preventDefault();
      const raw = String(new FormData(event.target).get("leads") || "");
      const parsed = raw.split(/\r?\n/).map((line) => {
        const parts = line.trim().split(/\t+|\s{2,}/).map((item) => item.trim()).filter(Boolean);
        const urlIndex = parts.findIndex((part) => /^https?:\/\//i.test(part));
        if (urlIndex < 0) return null;
        return { title: parts.slice(0, urlIndex).join(" ") || "手动岗位线索", url: parts[urlIndex] };
      }).filter(Boolean);
      if (!parsed.length) {
        showToast("请每行填写岗位名称和投递网址。");
        return;
      }
      writeLegacyStateFromVisual();
      const legacy = readStoredJson(LEGACY_STATE_KEY) || {};
      legacy.jobs = legacy.jobs || {};
      const existing = Array.isArray(legacy.jobs.personalLeads) ? legacy.jobs.personalLeads : [];
      const merged = [...existing, ...parsed].slice(0, 500);
      legacy.jobs.personalLeads = [...new Map(merged.map((lead) => [lead.url, lead])).values()];
      writeStoredJson(LEGACY_STATE_KEY, legacy);
      if (nativeVault?.id) nativeEngineStateShadow = legacy;
      setPage("jobs");
      showToast(`已保存 ${parsed.length} 条岗位线索。`);
      return;
    }

    if (event.target.matches("[data-job-warehouse-form]")) {
      event.preventDefault();
      const form = event.target;
      const fields = new FormData(form);
      const host = form.parentElement.querySelector("[data-job-warehouse-results]");
      const params = new URLSearchParams({ q: String(fields.get("q") || ""), city: String(fields.get("city") || ""), limit: "20" });
      if (host) host.innerHTML = `<p class="muted">正在检索全量岗位仓…</p>`;
      void (async () => {
        try {
          const response = await fetch(apiUrl(`/api/employment/warehouse/search?${params}`));
          if (!response.ok) throw new Error("UNAVAILABLE");
          const data = await response.json();
          const items = data.items || [];
          if (host) host.innerHTML = items.length ? items.slice(0, 10).map((item) => `<a href="${escapeHtml(item.url || item.applyUrl || "#")}" target="_blank" rel="noopener"><b>${escapeHtml(item.title || "岗位")}</b><small>${escapeHtml(item.org || item.company || "")} · ${escapeHtml((item.locations || [item.city]).filter(Boolean).join(" / "))}</small></a>`).join("") : `<p class="muted">当前关键词没有命中岗位，可调整条件重试。</p>`;
        } catch {
          if (host) host.innerHTML = `<p class="muted">在线岗位仓暂不可用，静态版仍可浏览本地全部岗位。</p>`;
        }
      })();
      return;
    }

    if (event.target.matches("[data-job-web-form]")) {
      event.preventDefault();
      const form = event.target;
      const fields = new FormData(form);
      const host = form.parentElement.querySelector("[data-job-web-results]");
      const query = String(fields.get("query") || "").trim();
      if (host) host.innerHTML = `<p class="muted">正在全网检索公开岗位…</p>`;
      void (async () => {
        try {
          const response = await fetch(apiUrl("/api/employment/live/web-jobs"), {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ query, city: "", jobType: "", major: profileBasics?.major || profileDraft?.major || "", limit: 8 })
          });
          if (!response.ok) throw new Error("UNAVAILABLE");
          const data = await response.json();
          const items = data.items || [];
          if (host) host.innerHTML = items.length ? items.map((item) => `<a href="${escapeHtml(item.url || item.applyUrl || "#")}" target="_blank" rel="noopener"><b>${escapeHtml(item.title || "岗位")}</b><small>${escapeHtml(item.org || "")} · ${escapeHtml((item.locations || []).join(" / "))}</small></a>`).join("") : `<p class="muted">暂未检索到公开岗位。</p>`;
        } catch {
          if (host) host.innerHTML = `<p class="muted">全网检索暂不可用，可使用本地岗位库。</p>`;
        }
      })();
      return;
    }

    if (event.target.matches("[data-roadmap-submit-task]")) {
      event.preventDefault();
      const taskId = event.target.dataset.roadmapSubmitTask;
      const fields = new FormData(event.target);
      const artifactUrl = String(fields.get("artifactUrl") || "").trim();
      if (!/^https?:\/\//i.test(artifactUrl)) {
        showToast("请填写有效的作品链接。");
        return;
      }
      writeLegacyStateFromVisual();
      const legacy = readStoredJson(LEGACY_STATE_KEY) || {};
      legacy.jobs = legacy.jobs || {};
      legacy.jobs.roadmapSubmissions = legacy.jobs.roadmapSubmissions || {};
      legacy.jobs.roadmapSubmissions[taskId] = {
        artifactUrl,
        note: String(fields.get("note") || "").trim(),
        complete: true,
        submittedAt: new Date().toISOString()
      };
      writeStoredJson(LEGACY_STATE_KEY, legacy);
      if (nativeVault?.id) nativeEngineStateShadow = legacy;
      roadmapDone.add(taskId);
      saveVisualState();
      setPage("roadmap");
      showToast("作品记录已提交，成长路线覆盖进度已更新。");
      return;
    }

    if (event.target.matches("[data-abroad-live-lookup]")) {
      event.preventDefault();
      const form = event.target;
      const query = String(new FormData(form).get("query") || "").trim();
      const host = form.parentElement.querySelector("[data-abroad-lookup-results]");
      if (query.length < 2) {
        showToast("请输入院校或项目名称。");
        return;
      }
      if (host) host.innerHTML = `<p class="muted">正在检索高校官网公开页面…</p>`;
      void (async () => {
        try {
          const response = await fetch(apiUrl("/api/abroad/live-lookup"), {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ query }),
            signal: AbortSignal.timeout(22000)
          });
          if (!response.ok) throw new Error("UNAVAILABLE");
          const data = await response.json();
          const items = data.items || [];
          if (host) host.innerHTML = items.length ? items.map((item) => `<a href="${escapeHtml(item.url)}" target="_blank" rel="noopener"><b>${escapeHtml(item.title || item.domain || "公开页面")} ↗</b><small>${escapeHtml((item.markdownExcerpt || item.snippet || "").slice(0, 240))}</small></a>`).join("") : `<p class="muted">没有检索到公开页面，请调整院校或项目英文名称。</p>`;
        } catch {
          if (host) host.innerHTML = `<p class="muted">实时官网检索暂不可用，静态版仍可浏览已收录项目。</p>`;
        }
      })();
      return;
    }

    if (event.target.matches("[data-copilot-form]")) {
      event.preventDefault();
      sendCopilotPrompt(new FormData(event.target).get("message"));
      return;
    }

    if (event.target.matches("[data-evidence-editor-form]")) {
      event.preventDefault();
      const form = event.target;
      const errorNode = form.querySelector("[data-evidence-form-error]");
      const field = (name) => form.querySelector(`[data-evidence-draft="${name}"]`);
      const fail = (message, name) => {
        if (errorNode) {
          errorNode.textContent = message;
          errorNode.hidden = false;
        }
        field(name)?.focus();
        showToast(message);
      };
      const title = field("title")?.value.trim() || "";
      const type = field("type")?.value || "其他";
      const role = field("role")?.value.trim() || "";
      const action = field("action")?.value.trim() || "";
      const materialsText = field("materialsText")?.value.trim() || "";
      const truthConfirmed = Boolean(field("truthConfirmed")?.checked);
      if (!evidenceResult) return;
      if (!title) return fail("请填写确认后的经历名称。", "title");
      if (action.length < 4) return fail("请写清动作与真实成果，再确认入库。", "action");
      if (!truthConfirmed) return fail("请先确认本人角色与经历真实，再写入档案。", "truthConfirmed");
      const id = evidenceTargetId || `evidence-${Date.now()}`;
      const record = {
        id,
        type,
        title,
        role,
        action,
        materialsText,
        rawText: maskEvidenceText(evidenceRawText),
        verified: true,
        suggestedSkills: [...(evidenceResult.skills || [])],
        updatedAt: new Date().toISOString()
      };
      const existingIndex = evidenceItems.findIndex((item) => item.id === id);
      if (existingIndex >= 0) evidenceItems.splice(existingIndex, 1, record);
      else evidenceItems.push(record);
      Object.assign(evidenceDraft, { title, type, role, action, materialsText, truthConfirmed: true });
      evidenceResult.detectedType = type;
      evidenceTargetId = id;
      evidenceResultSaved = true;
      evidenceSaved = true;
      syncHomeState();
      syncEvidenceStage();
      showToast(existingIndex >= 0
        ? (profileIsReset ? "经历已更新到经历档案。" : "经历已更新，档案预览同步更新。")
        : (profileIsReset ? "经历已保存到经历档案，完善基础信息后会进入档案预览。" : "经历已写入个人档案，档案预览同步更新。"));
      return;
    }

    if (event.target.matches("[data-job-filters]")) {
      event.preventDefault();
      const fields = new FormData(event.target);
      Object.assign(catalogState.jobs, {
        q: String(fields.get("q") || "").trim(),
        type: String(fields.get("type") || "all"),
        city: String(fields.get("city") || "all"),
        company: String(fields.get("company") || "all"),
        degree: String(fields.get("degree") || "all"),
        industry: String(fields.get("industry") || "all"),
        source: String(fields.get("source") || "all"),
        salary: String(fields.get("salary") || "all"),
        graduation: String(fields.get("graduation") || "all"),
        status: String(fields.get("status") || "all"),
        companyType: String(fields.get("companyType") || "all"),
        sort: String(fields.get("sort") || "latest"),
        page: 1,
        filtersOpen: false
      });
      setPage("jobs");
      showToast("岗位筛选已更新。");
    }

    if (event.target.matches("[data-abroad-filters]")) {
      event.preventDefault();
      const fields = new FormData(event.target);
      Object.assign(catalogState.abroad, {
        q: String(fields.get("q") || "").trim(),
        region: fields.getAll("region").map(String).filter(Boolean),
        university: fields.getAll("university").map(String).filter(Boolean),
        discipline: String(fields.get("discipline") || "all"),
        budget: String(fields.get("budget") || "all"),
        language: String(fields.get("language") || "all"),
        prerequisite: String(fields.get("prerequisite") || "all"),
        ielts: String(fields.get("ielts") || "all"),
        deadline: String(fields.get("deadline") || "all"),
        page: 1,
        cataloguePage: 1,
        filtersOpen: false
      });
      setPage("abroad");
      showToast("留学项目筛选已更新。");
    }

    if (event.target.matches("[data-case-filters]")) {
      event.preventDefault();
      const fields = new FormData(event.target);
      Object.assign(catalogState.abroad, {
        caseRegion: String(fields.get("region") || "all"),
        caseTier: String(fields.get("tier") || "all"),
        caseMajor: String(fields.get("major") || "all"),
        caseGpaMin: String(fields.get("gpaMin") || "").trim(),
        casePage: 1
      });
      setPage("abroad");
      showToast("案例筛选已更新。");
    }
  });

  document.addEventListener("change", async (event) => {
    if (event.target.matches('[data-profile-form] [name="birthday"]')) {
      normalizeBirthdayField(event.target, { report: true });
      return;
    }

    if (event.target.matches("[data-catalog-multiselect] input[type='checkbox']")) {
      const details = event.target.closest("[data-catalog-multiselect]");
      if (event.target.matches("[data-abroad-region]")) {
        syncAbroadUniversityChoices(event.target.closest("[data-abroad-filters]"));
      }
      updateCatalogMultiSelectSummary(details);
      return;
    }

    if (event.target.matches("[data-evidence-target]")) {
      loadEvidenceTarget(event.target.value || "");
      return;
    }

    if (event.target.matches("[data-evidence-draft]")) {
      updateEvidenceDraftField(event.target);
      return;
    }

    if (event.target.matches("[data-profile-course-status]")) {
      const course = selectedProfileCourses.get(event.target.dataset.profileCourseStatus);
      if (course) course.status = event.target.value;
      syncProfileCompleteness();
      return;
    }

    if (event.target.matches("[data-curriculum-status]")) {
      profileCurriculumStatus = event.target.value;
      return;
    }

    if (event.target.matches("[data-profile-skill-category]")) {
      profileSkillCategory = event.target.value || "all";
      renderProfileSkillCatalog();
      return;
    }

    if (event.target.matches("[data-review-status]") && profileCourseReview) {
      const row = profileCourseReview.rows[Number(event.target.dataset.reviewStatus)];
      if (row) row.status = event.target.value;
      return;
    }

    if (event.target.matches("[data-review-decision]") && profileCourseReview) {
      const row = profileCourseReview.rows[Number(event.target.dataset.reviewDecision)];
      if (row) row.decision = event.target.value;
      return;
    }

    if (event.target.matches("[data-course-import-file]")) {
      const file = event.target.files?.[0];
      if (!file) return;
      await handleProfileCourseFile(file);
      event.target.value = "";
      return;
    }

    if (event.target.matches("[data-resume-input]")) {
      const file = event.target.files?.[0];
      if (!file) return;
      await handleResumeImport(file);
      event.target.value = "";
      return;
    }

    if (event.target.matches("[data-evidence-file]")) {
      const file = event.target.files?.[0];
      if (!file) return;
      const label = moduleView.querySelector("[data-evidence-file-label]");
      const textarea = moduleView.querySelector("[data-evidence-raw]");
      let text = "";
      if (/\.(txt|md)$/i.test(file.name)) {
        text = await file.text();
      } else if (/\.(pdf|docx?)$/i.test(file.name) && typeof ccExtractDocumentText === "function") {
        try {
          text = await ccExtractDocumentText(file);
        } catch {
          showToast("文件解析失败，请换一份文件或直接粘贴原文。");
          event.target.value = "";
          return;
        }
      }
      evidenceAttachedFile = file.name;
      if (label) label.textContent = file.name;
      if (text.trim()) {
        evidenceRawText = text.trim();
        evidenceScenarioId = "";
        evidenceTypeOverride = false;
        evidenceResult = null;
        evidenceDraft = null;
        evidenceResultSaved = false;
        evidenceSaved = evidenceItems.some((item) => item.verified);
        if (textarea) {
          textarea.value = evidenceRawText;
          textarea.setAttribute("aria-invalid", "false");
        }
        syncEvidenceStage();
        showToast(`已读取 ${file.name}，请检查原文后生成草稿。`);
      } else if (/\.(png|jpe?g)$/i.test(file.name)) {
        showToast(`已附加图片：${file.name}，请同时保留文字说明。`);
        if (textarea) textarea.focus();
      } else {
        showToast(`已附加材料：${file.name}`);
      }
      event.target.value = "";
      return;
    }

    if (event.target.matches("[data-exam-target]")) {
      const index = Number(event.target.dataset.examTarget);
      if (Number.isInteger(index) && index >= 0 && index < examTargets.length) examTargets[index] = event.target.value.trim();
      return;
    }

    if (event.target.matches("[data-roadmap-task]")) {
      const id = event.target.dataset.roadmapTask;
      if (event.target.checked) roadmapDone.add(id);
      else roadmapDone.delete(id);
      event.target.closest(".roadmap-task")?.classList.toggle("done", event.target.checked);
      const pending = [...moduleView.querySelectorAll("[data-roadmap-task]")].filter((input) => !input.checked).length;
      const pill = moduleView.querySelector("[data-roadmap-pending]");
      if (pill) pill.textContent = `本周 ${pending} 项`;
    }
  });

  document.addEventListener("dragover", (event) => {
    const zone = event.target.closest?.(".profile-course-import");
    if (!zone) return;
    event.preventDefault();
    zone.classList.add("is-dragging");
  });
  document.addEventListener("dragleave", (event) => {
    const zone = event.target.closest?.(".profile-course-import");
    if (zone && !zone.contains(event.relatedTarget)) zone.classList.remove("is-dragging");
  });
  document.addEventListener("drop", async (event) => {
    const zone = event.target.closest?.(".profile-course-import");
    if (!zone) return;
    event.preventDefault();
    zone.classList.remove("is-dragging");
    const file = event.dataTransfer?.files?.[0];
    if (file) await handleProfileCourseFile(file);
  });

  document.addEventListener("focusin", (event) => {
    const input = event.target.closest("[data-autocomplete-input]");
    if (input && input.value.trim()) renderProfileAutocomplete(input);
  });
  document.addEventListener("pointerdown", (event) => {
    const option = event.target.closest("[data-autocomplete-value]");
    if (option) {
      const input = option.closest("[data-autocomplete-field]")?.querySelector("[data-autocomplete-input]");
      event.preventDefault();
      chooseProfileAutocomplete(input, option);
      return;
    }
    const toggle = event.target.closest("[data-autocomplete-toggle]");
    if (toggle) {
      const input = toggle.closest("[data-autocomplete-field]")?.querySelector("[data-autocomplete-input]");
      const menu = toggle.closest("[data-autocomplete-field]")?.querySelector("[data-autocomplete-menu]");
      if (!input || !menu) return;
      event.preventDefault();
      if (menu.hidden) {
        input.focus();
        renderProfileAutocomplete(input, true);
      } else {
        closeProfileAutocomplete(input);
      }
      return;
    }
    if (!event.target.closest("[data-autocomplete-field]")) {
      document.querySelectorAll("[data-autocomplete-input]").forEach(closeProfileAutocomplete);
    }
  });
  document.addEventListener("keydown", (event) => {
    const input = event.target.closest("[data-autocomplete-input]");
    if (!input) return;
    const menu = input.closest("[data-autocomplete-field]")?.querySelector("[data-autocomplete-menu]");
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (menu?.hidden) renderProfileAutocomplete(input, !input.value.trim());
      const active = Number(menu?.dataset.active || "-1");
      setProfileAutocompleteActive(input, event.key === "ArrowDown" ? active + 1 : active - 1);
      return;
    }
    if (event.key === "Enter" && menu && !menu.hidden) {
      const active = Number(menu.dataset.active || "-1");
      const option = active >= 0 ? menu.querySelector(`#${CSS.escape(`${menu.id}-option-${active}`)}`) : null;
      if (option) {
        event.preventDefault();
        chooseProfileAutocomplete(input, option);
      }
      return;
    }
    if (event.key === "Escape" && menu && !menu.hidden) {
      event.preventDefault();
      closeProfileAutocomplete(input);
    }
  });

  document.addEventListener("input", (event) => {
    if (event.target.matches("[data-multiselect-search]")) {
      filterCatalogMultiSelectOptions(event.target.closest("[data-catalog-multiselect]"));
      return;
    }
    if (event.target.matches("[data-comp-search]")) {
      competitionState.q = event.target.value;
      applyCompetitionFilters();
      return;
    }
    if (event.target.matches("[data-job-direction-search]")) {
      applyJobDirectionFilters();
      return;
    }
    if (event.target.matches("[data-profile-course-search]")) {
      renderProfileCourseCatalog();
      return;
    }
    if (event.target.matches("[data-curriculum-search]")) {
      profileCurriculumQuery = event.target.value;
      const groups = moduleView.querySelector("[data-profile-curriculum-groups]");
      if (groups) groups.innerHTML = profileCurriculumGroupsMarkup(getProfileCurriculum(profileMajorValue()));
      if (window.lucide) window.lucide.createIcons();
      return;
    }
    if (event.target.matches("[data-course-context]")) {
      if (profileCourseReview) profileCourseReview[event.target.dataset.courseContext] = event.target.value;
      return;
    }
    if (event.target.matches("[data-profile-skill-search]")) {
      renderProfileSkillCatalog();
      return;
    }
    if (event.target.matches("[data-autocomplete-input]")) renderProfileAutocomplete(event.target);
    if (event.target.closest("[data-profile-form]")) {
      if (profileDraft || profileBasics) profileDirty = true;
      if (event.target.name === "birthday") setBirthdayFieldError(event.target, "");
      syncProfileCompleteness();
      if (event.target.name === "major") syncProfileChoiceUI();
      return;
    }
    if (event.target.matches("[data-evidence-raw]")) {
      evidenceRawText = event.target.value;
      evidenceScenarioId = "";
      evidenceTypeOverride = false;
      evidenceResult = null;
      evidenceDraft = null;
      evidenceResultSaved = false;
      evidenceSaved = evidenceItems.some((item) => item.verified);
      event.target.setAttribute("aria-invalid", "false");
      syncEvidenceStage();
      return;
    }
    if (event.target.matches("[data-evidence-draft]")) {
      updateEvidenceDraftField(event.target);
    }
  });

  const setupHomeMotion = () => {
    const progressBar = document.querySelector(".experience-scroll-progress");
    const heroImage = document.querySelector(".experience-hero-image");
    const targets = [...document.querySelectorAll([
      ".experience-intro .experience-wrap",
      ".experience-product-copy",
      ".experience-app",
      ".experience-section-head",
      ".experience-route-option",
      ".opportunity-preview-head",
      ".opportunity-preview-card",
      ".experience-tile",
      ".experience-intelligence-image",
      ".experience-intelligence-copy",
      ".experience-footer-top",
      ".experience-footer-bottom"
    ].join(","))];
    const revealElement = (element) => {
      if (element.classList.contains("is-revealed")) return;
      element.style.setProperty("--reveal-opacity", "1");
      element.style.setProperty("--reveal-shift", "0px");
      element.style.setProperty("--reveal-blur", "0px");
      element.classList.add("is-revealed");
    };
    targets.forEach((element) => element.classList.add("reveal-item"));
    document.documentElement.classList.add("motion-ready");

    if (reduceMotion) {
      targets.forEach(revealElement);
      return;
    }

    let frame = 0;
    const updateRevealMotion = () => {
      if (document.visibilityState !== "visible") return;
      const start = window.innerHeight * 0.91;
      const travel = Math.max(180, window.innerHeight * 0.29);
      targets.forEach((element) => {
        if (element.classList.contains("is-revealed")) return;
        const bounds = element.getBoundingClientRect();
        if (!bounds.width && !bounds.height) return;
        const progress = Math.min(1, Math.max(0, (start - bounds.top) / travel));
        const eased = progress * progress * (3 - 2 * progress);
        element.style.setProperty("--reveal-opacity", eased.toFixed(3));
        element.style.setProperty("--reveal-shift", `${((1 - eased) * 6).toFixed(2)}px`);
        element.style.setProperty("--reveal-blur", `${((1 - eased) * 5).toFixed(2)}px`);
        if (progress >= 0.995) revealElement(element);
      });
    };
    const updateScrollMotion = () => {
      frame = 0;
      updateRevealMotion();
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      if (progressBar) progressBar.style.transform = `scaleX(${progress})`;
      if (heroImage && document.body.classList.contains("home-mode")) {
        heroImage.style.transform = `translate3d(0, ${Math.min(96, window.scrollY * 0.14)}px, 0) scale(1.04)`;
      }
    };
    const scheduleScrollMotion = () => {
      if (!frame) frame = requestAnimationFrame(updateScrollMotion);
    };
    window.addEventListener("scroll", scheduleScrollMotion, { passive: true });
    window.addEventListener("resize", scheduleScrollMotion, { passive: true });
    window.addEventListener("hashchange", scheduleScrollMotion);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") scheduleScrollMotion();
    });
    requestAnimationFrame(() => requestAnimationFrame(scheduleScrollMotion));
  };

  setupHomeMotion();
  const initialHash = location.hash.slice(1);
  const initialPage = initialHash.startsWith("home-") ? "home" : initialHash || "home";
  if (initialHash.startsWith("home-")) {
    history.replaceState(null, "", `${location.pathname}${location.search}#home`);
  }
  setPage(initialPage);
  restoreNativeAccountSession().then(() => {
    if (nativeVault?.id) setPage(currentPageKey());
  });
  window.addEventListener("hashchange", () => setPage(location.hash.slice(1) || "home"));

  menuButton?.addEventListener("click", () => setMenu(!sidebar?.classList.contains("open")));
  scrim?.addEventListener("click", () => setMenu(false));
  document.querySelectorAll("[data-journey-scroll]").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      const targetMap = {
        basic: "[data-profile-form]",
        course: "[data-profile-course-section]",
        skill: "[data-profile-skill-section]"
      };
      const scrollTarget = () => {
        const target = moduleView.querySelector(targetMap[button.dataset.journeyScroll]);
        if (!target) return;
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      };
      const stepOrder = { profile: "01", courses: "02", skills: "03", evidence: "04", preview: "05" };
      const stepLabels = { profile: "基础信息", courses: "课程选择", skills: "技能选择", evidence: "经历工坊", preview: "档案预览" };
      const doneStates = {
        profile: Boolean(profileDraft && !profileDirty),
        courses: selectedProfileCourses.size > 0,
        skills: selectedProfileSkills.size > 0,
        evidence: evidenceSaved,
        preview: profileConfirmed,
      };
      document.querySelectorAll("[data-journey-step]").forEach((item) => {
        const active = item === button;
        item.classList.toggle("active", active);
        item.classList.toggle("done", !active && Boolean(doneStates[item.dataset.journeyStep]));
        if (active) item.setAttribute("aria-current", "step");
        else item.removeAttribute("aria-current");
        const badge = item.querySelector("span");
        if (badge) badge.textContent = !active && doneStates[item.dataset.journeyStep] ? "✓" : stepOrder[item.dataset.journeyStep];
      });
      document.querySelectorAll("[data-journey-outline-current]").forEach((node) => {
        node.textContent = `${stepOrder[button.dataset.journeyStep]} / 05`;
      });
      const directoryLabel = document.querySelector("[data-directory-current-label]");
      const directoryStep = document.querySelector("[data-directory-current-step]");
      if (directoryLabel) directoryLabel.textContent = stepLabels[button.dataset.journeyStep];
      if (directoryStep) directoryStep.textContent = `第 ${Number(stepOrder[button.dataset.journeyStep])} 步 / 共 5 步`;
      if (location.hash === "#profile") requestAnimationFrame(scrollTarget);
      else {
        location.hash = "profile";
        setTimeout(scrollTarget, 180);
      }
    });
  });
  journeyOutlineButtons.forEach((button) => {
    button.addEventListener("click", () => setJourneyOutline(journeyOutlinePanel?.hidden ?? false, button));
  });
  journeyOutlineClose?.addEventListener("click", () => {
    setJourneyOutline(false);
    journeyOutlineOpener?.focus();
  });
  journeyOutlinePanel?.addEventListener("click", (event) => {
    if (event.target.closest("[data-page]")) setJourneyOutline(false);
  });
  document.addEventListener("click", (event) => {
    if (!journeyOutlinePanel || journeyOutlinePanel.hidden) return;
    if (event.target.closest("#journey-outline-panel, [data-journey-outline-toggle]")) return;
    setJourneyOutline(false);
  });
  sidebar?.addEventListener("click", (event) => {
    if (event.target.closest("a[href]")) setMenu(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.target.matches("[data-multiselect-search]") && event.key === "Enter") {
      event.preventDefault();
      return;
    }
    if (event.key === "Escape") {
      const openMultiSelect = event.target.closest("[data-catalog-multiselect][open]");
      if (openMultiSelect) {
        event.preventDefault();
        openMultiSelect.open = false;
        openMultiSelect.querySelector("summary")?.focus();
        return;
      }
    }
    if (event.key === "Escape") {
      const openLibraryMenu = document.querySelector("[data-library-menu].is-open");
      if (openLibraryMenu) {
        openLibraryMenu.querySelector("[data-library-menu-trigger]")?.focus();
        closeLibraryMenu(openLibraryMenu);
        return;
      }
    }
    if (journeyOutlinePanel && !journeyOutlinePanel.hidden && event.key === "Escape") {
      setJourneyOutline(false);
      journeyOutlineOpener?.focus();
      return;
    }
    if (!copilotPanel.hidden) {
      if (event.key === "Escape") {
        closeCopilot();
        return;
      }
      if (event.key === "Enter" && !event.shiftKey && event.target === copilotInput) {
        event.preventDefault();
        copilotForm.requestSubmit();
        return;
      }
      if (event.key !== "Tab") return;
      const items = copilotFocusable();
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
      return;
    }

    if (!detailDrawer.hidden) {
      if (event.key === "Escape") {
        closeDetailDrawer();
        return;
      }
      const activeCourseTab = event.target.closest(".course-tab");
      if (activeCourseTab && ["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) {
        event.preventDefault();
        const tabs = [...activeCourseTab.closest(".course-tabbar").querySelectorAll(".course-tab")];
        const currentIndex = tabs.indexOf(activeCourseTab);
        const nextIndex = event.key === "Home" ? 0
          : event.key === "End" ? tabs.length - 1
          : (currentIndex + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
        tabs[nextIndex].focus();
        tabs[nextIndex].click();
        return;
      }
      if (event.key !== "Tab") return;
      const items = drawerFocusable();
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
      return;
    }

    if (!sidebar?.classList.contains("open")) return;
    if (event.key === "Escape") {
      setMenu(false);
      return;
    }
    if (event.key !== "Tab") return;
    const items = focusable();
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  let visualSaveTimer = 0;
  document.addEventListener("change", (event) => {
    if (event.target.matches?.("[data-evidence-engine]")) {
      evidenceEngine = event.target.value === "qwen" ? "qwen" : "rule";
      return;
    }
    if (event.target.matches?.("[data-application-status]")) {
      const jobId = event.target.dataset.applicationStatus;
      writeLegacyStateFromVisual();
      const legacy = readStoredJson(LEGACY_STATE_KEY) || {};
      legacy.jobs = legacy.jobs || {};
      legacy.jobs.applications = legacy.jobs.applications || {};
      legacy.jobs.applications[jobId] = { status: event.target.value, updatedAt: new Date().toISOString() };
      if (!catalogState.jobs.saved.has(jobId)) {
        catalogState.jobs.saved.add(jobId);
        if (!legacy.jobs.savedIds.includes(jobId)) legacy.jobs.savedIds.push(jobId);
      }
      writeStoredJson(LEGACY_STATE_KEY, legacy);
      if (nativeVault?.id) nativeEngineStateShadow = legacy;
      saveVisualState();
      if (catalogState.jobs.view === "saved") setPage("jobs");
      showToast("投递状态已更新。");
      return;
    }
    if (event.target.matches?.("[data-comp-major]")) {
      competitionState.major = event.target.value || "all";
      setPage("comps");
      return;
    }
    if (event.target.matches?.("[data-abroad-stage]")) {
      const programId = event.target.dataset.abroadStage;
      writeLegacyStateFromVisual();
      const legacy = readStoredJson(LEGACY_STATE_KEY) || {};
      legacy.abroadPrefs = legacy.abroadPrefs || {};
      legacy.abroadPrefs.stages = legacy.abroadPrefs.stages || {};
      legacy.abroadPrefs.stages[programId] = event.target.value;
      writeStoredJson(LEGACY_STATE_KEY, legacy);
      if (nativeVault?.id) nativeEngineStateShadow = legacy;
      showToast("申请阶段已更新，并同步到冲突海图。");
      return;
    }
    const field = event.target.closest?.("[data-engine-profile-field]");
    if (field) {
      writeLegacyStateFromVisual();
      const legacy = readStoredJson(LEGACY_STATE_KEY) || {};
      legacy.profile = legacy.profile || {};
      const key = field.dataset.engineProfileField;
      if (key === "intern") {
        legacy.profile.intern = field.value;
      } else {
        const value = Number(field.value);
        legacy.profile[key] = field.value === "" || !Number.isFinite(value) ? null : value;
        if (key === "rank" || key === "rankTotal") {
          const rank = Number(legacy.profile.rank);
          const total = Number(legacy.profile.rankTotal);
          if (rank > 0 && total > 0 && rank > total) {
            legacy.profile.rank = null;
            showToast("专业排名不能大于专业总人数，已清除排名，请重新填写。");
          }
        }
      }
      writeStoredJson(LEGACY_STATE_KEY, legacy);
      return;
    }
    if (event.target.matches?.("[data-engine-slot]")) {
      writeLegacyStateFromVisual();
      const legacy = readStoredJson(LEGACY_STATE_KEY) || {};
      legacy.profile = legacy.profile || {};
      legacy.profile.availableSlots = [...document.querySelectorAll("[data-engine-slot]:checked")].map((input) => input.value);
      writeStoredJson(LEGACY_STATE_KEY, legacy);
    }
  });
  document.addEventListener("change", async (event) => {
    if (!event.target.matches?.("[data-profile-import]")) return;
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (parsed.engine) {
        writeStoredJson(LEGACY_STATE_KEY, parsed.engine);
        mergeLegacyStateIntoVisual();
      } else {
        applyVisualSnapshot(parsed.visual || parsed);
        saveVisualState();
        writeLegacyStateFromVisual();
      }
      setPage(currentPageKey() || "profile");
      showToast("已导入档案并同步全站状态。");
    } catch {
      showToast("档案 JSON 无法解析，请确认文件来源于大学航线。");
    }
    event.target.value = "";
  });
  const scheduleVisualSave = () => {
    window.clearTimeout(visualSaveTimer);
    visualSaveTimer = window.setTimeout(saveVisualState, 120);
  };
  document.addEventListener("input", (event) => {
    if (event.target.closest?.("[data-profile-form]")) currentProfileFormValues = readProfileFormSnapshot();
    scheduleVisualSave();
  }, true);
  document.addEventListener("change", scheduleVisualSave, true);
  document.addEventListener("click", scheduleVisualSave, true);
  window.addEventListener("pagehide", saveVisualState);
});
