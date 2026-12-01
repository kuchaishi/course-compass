/* Course Compass 反推引擎（vanilla JS 内联移植，确定性计算，LLM 不得改动数字/门槛/evidenceId） */
(function () {
  const D = window.CC_DATA;
  const EXTRA_SKILLS = [
    ['store_operations', '门店经营', ['门店运营', '门店管理', '门店经营', '零售管理']],
    ['supplier_sourcing', '采购与供应商管理', ['供应商开发', '采购管理', '采购寻源', '供应商管理']],
    ['logistics_planning', '物流规划', ['物流规划', '物流管理', '仓网规划', '运输规划']],
    ['clinical_care', '临床诊疗与护理', ['临床护理', '基础护理', '临床诊疗', '护理学']],
    ['clinical_research', '临床研究', ['临床研究', '临床试验管理', '临床药理']],
    ['animal_health', '动物健康与养殖管理', ['动物医学', '畜牧学', '饲养管理', '养殖管理']],
    ['embedded_c', '嵌入式 C/C++', ['c/c++', 'c语言', '嵌入式c']],
    ['mcu', '单片机与 MCU', ['单片机', 'mcu', 'stm32', 'arm cortex', 'stm32f407']],
    ['rtos', '实时操作系统', ['rtos', 'freertos', 'rt-thread']],
    ['industrial_bus', '工业通信', ['can总线', 'can 总线', 'can bus', 'can/uart', 'can/vesc', 'uart', 'modbus', 'ethercat', '串口通信']],
    ['analog_digital', '模拟与数字电路', ['模拟电路', '数字电路', '模电', '数电', '电子技术']],
    ['pcb', 'PCB 设计', ['pcb', 'altium', '立创eda', 'kicad']],
    ['plc', 'PLC 控制', ['plc', 'tia portal', '梯形图']],
    ['control_system', '运动与自动控制', ['自动控制', '运动控制', '机器人控制', '电机控制', 'simulink', 'matlab', '卡尔曼滤波', 'kalman', '双闭环', 'pid', '前馈控制', '力控', '控制工程', '控制策略', '运动学建模', '硬件在环', 'hil']],
    ['golang', 'Go 语言 / 微服务', ['golang', 'go语言', 'go 开发', 'go开发', 'gin框架', 'grpc']],
    ['cpp_modern', '现代 C++ / 高性能开发', ['modern c++', 'c++11', 'c++17', 'c++20', 'c++开发', '高性能开发', 'stl', 'c++']],
    ['redis', 'Redis 与高并发缓存', ['redis', '缓存击穿', '缓存穿透', '分布式锁', 'memcached']],
    ['mq_kafka', '消息队列与异步架构', ['kafka', 'rabbitmq', 'rocketmq', '消息队列', 'pulsar']],
    ['cloud_k8s', '云原生与 Kubernetes', ['k8s', 'kubernetes', '云原生', 'helm', 'ci/cd', 'cicd', 'github actions']],
    ['computer_vision', '计算机视觉与 OpenCV', ['计算机视觉', 'opencv', 'yolo', 'yolov5', 'yolov8', '目标检测', '图像识别', 'cv算法', '三维重建', 'slam视觉', '视觉slam', '光流', 'optical flow', 'raft', '单目深度', '双目视觉', '3d视觉', '立体视觉', '视觉感知', '视觉伺服', '缺陷检测', '机器视觉', 'resnet', '多目标跟踪', '感知算法', '点云']],
    ['ros_slam', 'ROS2 与机器人导航', ['ros2', 'ros 2', 'ros', 'slam', '路径规划', '导航算法', 'gazebo', 'moveit', 'rosbag', 'rviz', 'rviz2', 'costmap', 'nav2', '自主导航', '多传感器融合', '传感器融合', '具身智能', '具身导航', '视觉语言导航', 'vln', 'vla', 'sim2real', 'amr']],
    ['fpga_verilog', 'FPGA 与数字 IC (Verilog)', ['fpga', 'verilog', 'systemverilog', '数字ic', 'ic验证', 'vivado', 'rtl']],
    ['ai_agent_workflow', 'AI Agent 与工作流编排', ['dify', 'coze', 'langgraph', 'mcp协议', '工作流编排', '智能体编排', 'ai工作流', 'function calling', 'ai agent', 'agent harness', 'agent评测', '智能体']],
    ['sql_bi', 'BI 看板与数据可视化', ['tableau', 'powerbi', 'power bi', 'superset', 'bi看板', '飞书多维表格']],
    ['growth_ops', '增长投放与漏斗实验', ['增长运营', '用户增长', 'a/b测试', 'ab测试', 'roi分析', '小红书种草', '信息流投放', '千川']],
  ];
  const EXTRA_ALIASES_PATCH = {
    '回归分析': { skillId: 'statistics' },
    '概率论': { skillId: 'statistics' },
    '销售预测': { skillId: 'business_analysis' },
    '经营分析': { skillId: 'business_analysis' },
    '用户访谈': { skillId: 'market_research' },
    '问卷分析': { skillId: 'market_research' },
    'netty': { skillId: 'spring_boot', subTag: 'Netty' },
    '微服务': { skillId: 'spring_boot', subTag: '微服务' },
    'next.js': { skillId: 'web_frontend', subTag: 'Next.js' },
    'nextjs': { skillId: 'web_frontend', subTag: 'Next.js' },
    'tailwind': { skillId: 'web_frontend', subTag: 'TailwindCSS' },
    'vite': { skillId: 'web_frontend', subTag: 'Vite' },
    'playwright': { skillId: 'software_testing', subTag: 'Playwright' },
    '自动化测试': { skillId: 'software_testing', subTag: '自动化测试' },
    '接口测试': { skillId: 'software_testing', subTag: '接口测试' },
    '测试开发': { skillId: 'software_testing', subTag: '测试开发' },
    '测试用例': { skillId: 'software_testing', subTag: '测试用例' },
    '集成测试': { skillId: 'software_testing', subTag: '集成测试' },
    '性能测试': { skillId: 'software_testing', subTag: '性能测试' },
    '压力测试': { skillId: 'software_testing', subTag: '压力测试' },
    '大模型应用': { skillId: 'llm_app_dev' },
    'langchain': { skillId: 'llm_app_dev', subTag: 'LangChain' },
    'rag': { skillId: 'llm_app_dev', subTag: 'RAG' },
    '多模态': { skillId: 'deep_learning', subTag: '多模态' },
    '跨模态': { skillId: 'deep_learning', subTag: '跨模态' },
    'transformer': { skillId: 'deep_learning', subTag: 'Transformer' },
    'fine-tuning': { skillId: 'deep_learning', subTag: 'Fine-tuning' },
    '微调': { skillId: 'deep_learning', subTag: '微调' },
    '零样本': { skillId: 'deep_learning', subTag: 'Zero-shot' },
    'zero-shot': { skillId: 'deep_learning', subTag: 'Zero-shot' },
    '保形预测': { skillId: 'ml_basics', subTag: 'Conformal Prediction' },
    'conformal prediction': { skillId: 'ml_basics', subTag: 'Conformal Prediction' },
    'docker': { skillId: 'linux_deploy', subTag: 'Docker' },
    'ubuntu': { skillId: 'linux_deploy', subTag: 'Ubuntu' },
  };
  const V3_EXTRA_SKILLS = [
    ['legal_research','法律检索与案例研判','法学公管'],['contract_review','合同起草与合规审查','法学公管'],
    ['bar_exam','法律职业资格/法考A证','法学公管'],['ip_compliance','知识产权与专利实务','法学公管'],
    ['public_policy','政策分析与行政实务','法学公管'],['litigation_arbitration','诉讼仲裁文书与庭审实务','法学公管'],
    ['gcp_clinical','GCP临床试验与监查','医药健康'],['pharmacovigilance','药物警戒PV与医学注册','医药健康'],
    ['medical_writing','医学撰写与文献循证','医药健康'],['molecular_bio','分子克隆与细胞实验','医药生科'],
    ['chromatography_ms','色谱质谱与药物分析','医药化工'],['epi_biostat','流行病学调查与医学统计','医药健康'],
    ['medical_imaging_diag','医学影像与临床检验诊断','医药健康'],['food_qc_haccp','食品理化检测与HACCP体系','生科农食'],
    ['vet_clinical','兽医临床诊断与疫病防控','生科农食'],['bioinformatics','生物信息学与组学分析','生科农食'],
    ['plant_breeding','作物栽培与现代育种','生科农食'],['bioprocess_ferment','微生物发酵与生物分离工程','生科农食'],
    ['bim_revit','BIM建模与Revit协同','土建测绘'],['cost_bidding','工程造价与招投标计量','土建测绘'],
    ['gis_spatial','GIS空间分析与遥感解译','土建测绘'],['urban_planning','国土空间与城乡规划设计','土建测绘'],
    ['structural_calc','结构计算与PKPM/YJK建模','土建测绘'],['gnss_surveying','GNSS精密测绘与点云处理','土建测绘'],
    ['chem_process_aspen','化工流程模拟Aspen Plus','材料化工'],['ehs_safety','化工过程安全与EHS管理','材料化工'],
    ['eia_carbon','环境影响评价与双碳核算','能源环境'],['thermal_storage','热管理与储能系统设计','能源环境'],
    ['semicon_process','半导体工艺与薄膜表征','材料电子'],['mat_characterization','材料微观表征XRD/SEM/TEM','材料化工'],
    ['water_waste_treat','水污染控制与固废处理工艺','能源环境'],['pv_wind_grid','光伏风电系统与微电网仿真','能源环境'],
    ['power_grid_relay','电力系统潮流与继电保护','电子电气'],['rf_signal_dsp','信号处理与射频通信仿真','电子电气'],
    ['cae_cfd_sim','流体与多物理场仿真ANSYS/CFD','机械车辆'],['cnc_cam_mfg','数控加工CAM与精密公差GD&T','机械车辆'],
    ['math_modeling_opt','运筹优化与数学建模求解器','数理统计'],['actuarial_pricing','精算建模与寿险非寿险定价','数理金融'],
    ['cpa_accounting','企业会计准则与CPA实务','经管财会'],['tax_planning','税务申报与税务筹划','经管财会'],
    ['risk_compliance','金融风控与内控合规','经管财会'],['quant_backtest','量化因子挖掘与回测','数理金融'],
    ['supply_erp','ERP系统与供应链协同','经管财会'],['intl_trade_customs','国际贸易实务与跨境结算单证','经管外语'],
    ['figma_uiux','Figma交互原型与设计系统','艺术传媒'],['visual_branding','品牌视觉与版式设计','艺术传媒'],
    ['3d_modeling_dcc','Blender/C4D三维视觉与渲染','艺术传媒'],['game_ta','游戏引擎美术与Shader基础','艺术传媒'],
    ['av_production','视听影视摄制与音频后期制作','艺术传媒'],['translation_catti','笔译口译实务与CATTI','外语国际'],
    ['cross_border_bd','海外市场拓展与跨文化商务','外语国际'],['multilingual_loc','多语种本地化与术语管理','外语国际'],
    ['foreign_lang_proficiency','外语专四专八与小语种认证','外语国际'],['teacher_cert','教师资格证与课堂教学实训','教育心理'],
    ['psych_assessment','心理测量与量表统计分析','教育心理'],['ux_research','用户体验研究UXR与可用性测试','教育心理'],
    ['counseling_eap','心理咨询访谈与EAP辅导实务','教育心理'],['archival_museum','文献考据与文博策展实务','人文文博'],
    ['ancient_philology','古籍整理校勘与出版编校实务','人文文博'],
  ];
  const SKILL_BY_ID = new Map([
    ...V3_EXTRA_SKILLS.map(([id, name, category]) => ({ id, name, category })),
    ...D.skills,
    ...EXTRA_SKILLS.map(([id, name]) => ({ id, name, category: '行业硬核技能' })),
  ].map(s => [s.id, s]));
  const COURSE_BY_ID = new Map(D.courses.map((c) => [c.id, c]));
  const JOB_BY_ID = new Map(D.jobs.map((j) => [j.id, j]));
  const ALIASES = {
    ...Object.fromEntries(EXTRA_SKILLS.flatMap(([skillId, , aliases]) => aliases.map(alias => [alias, { skillId }]))),
    ...D.aliases,
    ...EXTRA_ALIASES_PATCH,
  };
  // Bare 2-char "测试" causes massive false positives on lab/benchmark/HIL/test-time research text.
  delete ALIASES['测试'];
  const ALIAS_KEYS = Object.keys(ALIASES).sort((a, b) => b.length - a.length);
  const PLACEHOLDER = '[待补充实测数据]';
  const EMPLOYMENT_SCHEMA_VERSION = '1.3';
  const MATCH_VERSION = 'match-2.0.0';
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
  const round2 = (n) => Math.round(n * 100) / 100;
  const round3 = (n) => Math.round(n * 1000) / 1000;
  const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const isAscii = (a) => /^[\x20-\x7e]+$/.test(a);
  const DEFAULT_LEGACY_COURSE_FAMILY_MAP = {
    cs_intro: 'cs', cs_ds: 'cs', cs_db: 'cs', cs_java: 'cs', cs_statistics: 'cs', cs_os: 'cs',
    cs_net: 'cs', cs_web: 'cs', cs_se: 'cs', cs_ml: 'cs', cs_ai: 'cs',
    chn_modern: 'chinese_hist', chn_writing: 'chinese_hist', chn_literature: 'chinese_hist',
    chn_media: 'chinese_hist', chn_marketing: 'chinese_hist', chn_statistics: 'chinese_hist',
    chn_admin: 'chinese_hist', chn_research: 'chinese_hist', chn_ai: 'chinese_hist', chn_speech: 'chinese_hist',
    econ_math: 'econ_fin', econ_micro: 'econ_fin', econ_finance: 'econ_fin',
    econ_statistics: 'econ_fin', econ_invest: 'econ_fin', econ_ba: 'econ_fin',
    econ_accounting: 'mgmt_acct', econ_marketing: 'mgmt_acct', econ_audit: 'mgmt_acct', econ_consult: 'mgmt_acct',
    mm_math: 'mech_aero', mm_cad: 'mech_aero', mm_mechanics: 'mech_aero', mm_design: 'mech_aero', mm_automation: 'mech_aero',
    mm_materials: 'mat_chem', mm_quality: 'mat_chem', mm_process: 'mat_chem', mm_battery: 'mat_chem', mm_experiment: 'mat_chem',
  };
  const LEGACY_COURSE_FAMILY_MAP = D.legacyCourseFamilyMap || DEFAULT_LEGACY_COURSE_FAMILY_MAP;
  const coursesOfMajor = (m) => {
    if (!m) return [];
    if (['chinese', 'econ', 'mat_mech'].includes(m)) return D.courses.filter((c) => c.major === m);
    return D.courses.filter((c) => c.major === m || LEGACY_COURSE_FAMILY_MAP[c.id] === m);
  };
  const rankPercent = (p) => (p.rank ? (p.rank.position / p.rank.total) * 100 : null);
  const skillName = (id) => (SKILL_BY_ID.get(id) ? SKILL_BY_ID.get(id).name : id);
  const courseName = (id) => (COURSE_BY_ID.get(id) ? COURSE_BY_ID.get(id).name : id);

  /* ---- 技能归一化：Java≠JavaScript，长别名优先，整词边界/中文子串 ---- */
  function normalizeSkill(raw) {
    const k = String(raw).trim().toLowerCase();
    const e = ALIASES[k];
    return e ? { skillId: e.skillId, subTag: e.subTag, matchedAlias: k } : null;
  }
  function extractSkillsFromText(text) {
    const lower = String(text).toLowerCase();
    const found = [];
    const consumed = new Array(lower.length).fill(false);
    for (const alias of ALIAS_KEYS) {
      const entry = ALIASES[alias];
      if (isAscii(alias)) {
        const re = new RegExp('(?<![a-z0-9])' + escapeRegExp(alias) + '(?![a-z0-9])', 'g');
        let m;
        while ((m = re.exec(lower)) !== null) {
          const start = m.index;
          if (consumed.slice(start, start + alias.length).some(Boolean)) continue;
          for (let i = start; i < start + alias.length; i++) consumed[i] = true;
          found.push({ skillId: entry.skillId, subTag: entry.subTag, matchedAlias: alias });
        }
      } else {
        let idx = lower.indexOf(alias);
        while (idx !== -1) {
          if (!consumed.slice(idx, idx + alias.length).some(Boolean)) {
            for (let i = idx; i < idx + alias.length; i++) consumed[i] = true;
            found.push({ skillId: entry.skillId, subTag: entry.subTag, matchedAlias: alias });
          }
          idx = lower.indexOf(alias, idx + alias.length);
        }
      }
    }
    const seen = new Set();
    return found.filter((f) => {
      const key = f.skillId + '|' + (f.subTag || '');
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }
  function countOccurrences(lowerText, alias) {
    const re = isAscii(alias)
      ? new RegExp('(?<![a-z0-9])' + escapeRegExp(alias) + '(?![a-z0-9])', 'g')
      : new RegExp(escapeRegExp(alias), 'g');
    return (lowerText.match(re) || []).length;
  }

  /* ---- 三态 + 经历分级权重（实习/自研项目/竞赛/科研为主；课设仅作零经历兜底低权重） ---- */
  const VERIFICATION_FACTOR = { unverified: 0.45, user_confirmed: 0.92, system_verified: 0.96, reviewer_verified: 1, rejected: 0 };
  const EVIDENCE_TYPE_WEIGHT = { internship: 1.0, project: 0.94, competition: 0.90, research: 0.88, other: 0.72, coursework: 0.38 };
  const CANONICAL_TYPE_LABEL = { internship: '实习', project: '项目', competition: '竞赛', research: '科研', coursework: '课设', other: '成果' };
  function classifyEvidenceText(typeStr, fallbackText = '') {
    const t = String(typeStr || '').trim();
    if (/实习|intern/i.test(t)) return 'internship';
    if (/竞赛|大赛|比赛|获奖/i.test(t)) return 'competition';
    if (/科研|论文|发表|专利|课题/i.test(t)) return 'research';
    if (/课设|课程作业|课程设计|作业|实验报告/i.test(t)) return 'coursework';
    if (/项目|开源|自研|独立开发|project/i.test(t)) return 'project';
    if (!t || t === '成果' || t === '其他') {
      const f = String(fallbackText || '');
      if (/实习|intern/i.test(f)) return 'internship';
      if (/竞赛|大赛|电赛|蓝桥杯|数模|robomaster|robocon|挑战杯|互联网\+|icpc|acm/i.test(f)) return 'competition';
      if (/论文|科研|课题组|综述|专利/i.test(f)) return 'research';
      if (/课程作业|课设|课程设计|期末作业|实验报告/i.test(f)) return 'coursework';
    }
    return 'other';
  }
  function canonicalEvidenceType(ev) {
    const t = String(ev?.type || '').trim();
    if (['实习', '项目', '竞赛', '科研', '课设'].includes(t)) return t;
    return CANONICAL_TYPE_LABEL[classifyEvidenceText(t, (ev?.title || '') + ' ' + (ev?.description || ''))];
  }
  function evidenceKindOf(ev) {
    return classifyEvidenceText(ev?.type || '', (ev?.title || '') + ' ' + (ev?.description || ''));
  }
  function hasHardcoreExperience(p) {
    return (p?.evidences || []).some(ev => verificationOf(ev) !== 'rejected' && ['internship', 'project', 'competition', 'research'].includes(evidenceKindOf(ev)));
  }
  const verificationOf = (e) => Object.hasOwn(VERIFICATION_FACTOR, e.verificationStatus)
    ? e.verificationStatus : e.verified ? 'user_confirmed' : 'unverified';
  const hasVerifiedEvidence = (e) => VERIFICATION_FACTOR[verificationOf(e)] >= VERIFICATION_FACTOR.user_confirmed;
  function skillStatusMap(p) {
    const m = new Map();
    for (const cid of p.completedCourseIds) {
      for (const sid of (COURSE_BY_ID.get(cid)?.teaches || [])) m.set(sid, 'learned_unverified');
    }
    for (const sid of p.completedCourseSkillIds || []) m.set(sid, 'learned_unverified');
    for (const ev of p.evidences) {
      const status = verificationOf(ev);
      if (status === 'rejected') continue;
      const kind = evidenceKindOf(ev);
      for (const sid of ev.skillIds) {
        if (hasVerifiedEvidence(ev) && kind !== 'coursework') m.set(sid, 'evidenced');
        else if (!m.has(sid)) m.set(sid, 'learned_unverified');
      }
    }
    return m;
  }
  const SELF_STUDY_CATALOG = {
    java: {
      bilibili: [
        { title: '黑马程序员 Java 零基础到并发与 JVM 实战', author: '黑马程序员', hours: '35h', focus: '集合源码 / 多线程锁 / JVM 调优', url: 'https://search.bilibili.com/all?keyword=黑马程序员+Java+并发+JVM' },
        { title: '尚硅谷 JUC 并发编程与高并发实战', author: '尚硅谷', hours: '12h', focus: 'CompletableFuture / ThreadPool / AQS 底层', url: 'https://search.bilibili.com/all?keyword=尚硅谷+JUC+并发编程' },
      ],
      officialDoc: { label: 'Dev.java 官方文档', url: 'https://dev.java/learn/' },
      selfProject: {
        title: '自研高并发抢券/秒杀服务（非课设 CRUD）',
        whyHiringLikes: '能讲清线程池参数调优、乐观锁防超卖与 JUnit 并发压测对比，面试直接甩开图书管理系统',
        deliverables: ['GitHub 工程仓库 + README 架构图', 'JUnit 并发竞争测试全绿截图', 'JMeter 压测 QPS 与耗时对比表'],
      },
      contests: ['蓝桥杯 Java 软件开发', '中国软件杯'],
    },
    spring_boot: {
      bilibili: [
        { title: '尚硅谷 SpringBoot3 + 微服务实战精讲', author: '尚硅谷', hours: '24h', focus: 'REST 契约 / MyBatis-Plus / 统一异常处理', url: 'https://search.bilibili.com/all?keyword=尚硅谷+SpringBoot3' },
        { title: '黑马点评 Redis + Spring Boot 实战项目课', author: '黑马程序员', hours: '28h', focus: '分布式锁 / 秒杀异步下单 / 缓存一致性', url: 'https://search.bilibili.com/all?keyword=黑马点评+SpringBoot+Redis' },
      ],
      officialDoc: { label: 'Spring Boot 官方指南', url: 'https://spring.io/guides' },
      selfProject: {
        title: '高并发校园拼单/抢券微服务 + Redis 分布式锁实战',
        whyHiringLikes: '覆盖校招高频 80% 考点：事务边界、幂等校验、Redis 缓存防穿透与 MockMvc 集成测试',
        deliverables: ['Docker Compose 一键拉起源码', 'Swagger/OpenAPI 接口文档', 'JMeter 1000 并发对比实测日志'],
      },
      contests: ['中国软件杯', '阿里云天池编程赛'],
    },
    golang: {
      bilibili: [
        { title: 'Go 语言 Gin + GORM 微服务全栈实战', author: '七米 / 尚硅谷', hours: '22h', focus: 'Goroutine 调度 / Channel / Gin 中间件', url: 'https://search.bilibili.com/all?keyword=Go语言+Gin+GORM+微服务' },
        { title: 'MIT 6.824 / 6.5840 分布式系统精讲（中文字幕）', author: 'MIT OpenCourseWare', hours: '30h', focus: 'Raft 共识 / MapReduce / 分布式 KV', url: 'https://search.bilibili.com/all?keyword=MIT+6.824+分布式系统' },
      ],
      officialDoc: { label: 'Go 官方 Tour & Effective Go', url: 'https://go.dev/doc/effective_go' },
      selfProject: {
        title: '基于 Raft 或一致性哈希的轻量级分布式 KV 存储 / 短链高并发网关',
        whyHiringLikes: '体现对 Goroutine 并发模型、pprof 性能火焰图与网络 I/O 的真实工程掌控',
        deliverables: ['GitHub 仓库 + Go Benchmark 基准数据', 'pprof CPU/内存火焰图截图', '节点宕机容错演示'],
      },
      contests: ['全国大学生计算机系统能力大赛', 'CCF CSP'],
    },
    cpp_modern: {
      bilibili: [
        { title: '侯捷 C++ 面向对象与 STL 源码剖析 + 现代 C++11/17', author: '侯捷 / 恋恋风辰', hours: '26h', focus: '右值引用 / 智能指针 / Epoll Reactor', url: 'https://search.bilibili.com/all?keyword=现代C+++Reactor+网络编程' },
        { title: 'C++ 高性能 Web 服务器（Muduo / Epoll 线程池）手搓实战', author: 'B站硬核自研向', hours: '16h', focus: '零拷贝 / 定时器轮 / 内存泄漏 Valgrind 排查', url: 'https://search.bilibili.com/all?keyword=C+++WebServer+Epoll+实战' },
      ],
      officialDoc: { label: 'cppreference 标准参考', url: 'https://en.cppreference.com/w/' },
      selfProject: {
        title: 'Linux Epoll Reactor 多线程高并发网络库 / 异步日志系统',
        whyHiringLikes: 'C++ 校招核心试金石，直接支撑操作系统、网络 IO 多路复用与内存管理追问',
        deliverables: ['CMake 工程 + Webbench 压测报告', 'ASan/Valgrind 零内存泄漏证明', '状态机解析时序图'],
      },
      contests: ['ACM-ICPC / CCPC', '计算机系统能力大赛'],
    },
    redis: {
      bilibili: [
        { title: '黑马程序员 Redis 原理与集群高并发专题', author: '黑马程序员', hours: '18h', focus: '跳表与底层结构 / 哨兵集群 / 缓存雪崩击穿', url: 'https://search.bilibili.com/all?keyword=黑马+Redis+原理+高并发' },
      ],
      officialDoc: { label: 'Redis 官方文档', url: 'https://redis.io/docs/latest/' },
      selfProject: {
        title: '多级缓存架构压测台（本地 Caffeine + Redis Lua 限流器）',
        whyHiringLikes: '量化展示加缓存前后 P99 延迟与数据库 CPU 降幅，面试官最爱问实测数据',
        deliverables: ['Lua 原子脚本源码', '击穿/雪崩故障注入测试对比表'],
      },
      contests: ['中国软件杯'],
    },
    mq_kafka: {
      bilibili: [
        { title: '尚硅谷 Kafka / RocketMQ 原理与削峰填谷实战', author: '尚硅谷', hours: '14h', focus: '顺序消息 / 死信队列 / 消费幂等与防丢失', url: 'https://search.bilibili.com/all?keyword=尚硅谷+Kafka+RocketMQ' },
      ],
      officialDoc: { label: 'Apache Kafka 文档', url: 'https://kafka.apache.org/documentation/' },
      selfProject: {
        title: '异步削峰订单消息管线（死信重试 + 幂等消费验证）',
        whyHiringLikes: '证明你懂分布式最终一致性与消息堆积排障，不只是调用 send() API',
        deliverables: ['Docker Compose Kafka 演练仓库', '消费者宕机与重复投递幂等验证日志'],
      },
      contests: ['阿里云天池中间件大赛'],
    },
    sql_rdbms: {
      bilibili: [
        { title: '尚硅谷 MySQL 高级篇（索引 B+树 / 事务 MVCC / EXPLAIN 优化）', author: '尚硅谷宋红康', hours: '20h', focus: '联合索引最左匹配 / 锁机制 / 慢查询定位', url: 'https://search.bilibili.com/all?keyword=尚硅谷+MySQL高级篇+MVCC+索引' },
      ],
      officialDoc: { label: 'PostgreSQL 官方文档', url: 'https://www.postgresql.org/docs/' },
      selfProject: {
        title: '百万级数据表结构设计与 EXPLAIN 慢查询 10 倍优化实验',
        whyHiringLikes: '用真实 100 万行模拟订单数据实测建索引前后扫描行数与耗时对比',
        deliverables: ['建表与造数脚本', 'EXPLAIN 优化前后执行计划与耗时对比报告'],
      },
      contests: ['全国大学生计算机系统能力大赛数据库赛道'],
    },
    linux_deploy: {
      bilibili: [
        { title: '尚硅谷 Docker 与 Linux 运维实战精讲', author: '尚硅谷周阳', hours: '14h', focus: '容器网络 / 多阶段构建 / Nginx 反向代理', url: 'https://search.bilibili.com/all?keyword=尚硅谷+Docker+实战' },
      ],
      officialDoc: { label: 'Docker 官方文档', url: 'https://docs.docker.com/get-started/' },
      selfProject: {
        title: '个人项目全链路容器化 + Nginx 网关 + Prometheus/健康探针监控',
        whyHiringLikes: '让你的所有开源项目拥有公网/一键可拉起体验，而非老师机上的本地截图',
        deliverables: ['最小化 Dockerfile + Compose', '一次故障注入排查实录'],
      },
      contests: ['华为 ICT 大赛云赛道'],
    },
    cloud_k8s: {
      bilibili: [
        { title: '尚硅谷 Kubernetes (K8s) 云原生从入门到生产实践', author: '尚硅谷雷丰阳', hours: '22h', focus: 'Pod 调度 / Service / Ingress / CI/CD 流水线', url: 'https://search.bilibili.com/all?keyword=尚硅谷+K8s+云原生' },
      ],
      officialDoc: { label: 'Kubernetes 官方文档', url: 'https://kubernetes.io/docs/home/' },
      selfProject: {
        title: '基于 Kind/k3s + GitHub Actions 的服务自动构建与滚动发布流水线',
        whyHiringLikes: '基础设施与后端通用加分硬核工程证明',
        deliverables: ['K8s Manifest + CI YAML', '零停机滚动升级验证录屏/日志'],
      },
      contests: ['华为 ICT 大赛'],
    },
    web_frontend: {
      bilibili: [
        { title: 'React 18 + TypeScript + Next.js 全栈实战精讲', author: 'Coderwhy / 技术蛋老师', hours: '24h', focus: 'Hooks 原理 / 状态管理 / 性能优化 / SSR', url: 'https://search.bilibili.com/all?keyword=React18+TypeScript+实战' },
        { title: '浏览器渲染原理与前端性能调优专题', author: '渡一 / 程序员鱼皮', hours: '10h', focus: '事件循环 / 虚拟列表 / Core Web Vitals', url: 'https://search.bilibili.com/all?keyword=前端+浏览器渲染原理+性能优化' },
      ],
      officialDoc: { label: 'React 官方中文文档', url: 'https://zh-hans.react.dev/learn' },
      selfProject: {
        title: '万行数据虚拟滚动协同看板 + Playwright E2E 自动化验证',
        whyHiringLikes: '用真实渲染帧率、首屏 LCP 与端到端断言证明前端工程深度',
        deliverables: ['线上可访问站点链接', 'Performance 帧率优化前后对比', 'Playwright 测试用例'],
      },
      contests: ['字节跳动前端青训营', '中国软件杯'],
    },
    python: {
      bilibili: [
        { title: '小甲鱼 / 黑马 Python 数据结构与异步工程实战', author: '黑马 / 莫烦', hours: '18h', focus: 'Asyncio 并发 / FastAPI / Pytest 自动化测试', url: 'https://search.bilibili.com/all?keyword=Python+FastAPI+异步+实战' },
      ],
      officialDoc: { label: 'Python 官方教程', url: 'https://docs.python.org/zh-cn/3/tutorial/index.html' },
      selfProject: {
        title: 'FastAPI 异步数据抓取清洗管线 + Pytest 边界回归套件',
        whyHiringLikes: '告别单文件脚本，展现类型标注、异常处理与可复现测试能力',
        deliverables: ['GitHub 仓库 + pyproject.toml', 'Pytest 覆盖率报告'],
      },
      contests: ['蓝桥杯 Python', '全国大学生数学建模'],
    },
    llm_app_dev: {
      bilibili: [
        { title: '动手学大模型应用开发（RAG / Agent / Eval 全链路）', author: 'Datawhale / 吴恩达', hours: '16h', focus: '混合检索 / Rerank / Function Calling / 评测集', url: 'https://search.bilibili.com/all?keyword=Datawhale+大模型应用开发+RAG+Agent' },
        { title: '李宏毅 Generative AI / 大语言模型原理精讲', author: '台大李宏毅', hours: '20h', focus: 'Transformer / RLHF / Agentic Workflow', url: 'https://search.bilibili.com/all?keyword=李宏毅+生成式AI+大模型' },
      ],
      officialDoc: { label: 'LangGraph & OpenAI Function Calling 指南', url: 'https://langchain-ai.github.io/langgraph/' },
      selfProject: {
        title: '垂直领域混合检索 RAG + 工具调用 Agent（带 30 条人工评测集与 Badcase 归因）',
        whyHiringLikes: 'AI 应用校招最看重：不要只套壳 Chat UI，要拿得出 Recall@5、幻觉率与延迟对比表',
        deliverables: ['本地可跑 GitHub Repo', 'Baseline vs Rerank 评测对照表', 'Badcase 分析报告'],
      },
      contests: ['Datawhale AI 夏令营', '阿里云天池大模型赛', 'Qoder 高校创造力大赛'],
    },
    ai_agent_workflow: {
      bilibili: [
        { title: 'MCP 协议 + LangGraph / Dify 多智能体工作流实战', author: 'B站 AI Agent 专题', hours: '12h', focus: 'Tool Use / Human-in-the-loop / 状态持久化', url: 'https://search.bilibili.com/all?keyword=LangGraph+MCP+Agent+实战' },
      ],
      officialDoc: { label: 'Model Context Protocol 官方规范', url: 'https://modelcontextprotocol.io/' },
      selfProject: {
        title: '多工具协同垂直工作流 Agent（带结构化 Schema 校验与失败降级）',
        whyHiringLikes: '展示你在 Agent 稳定性、防注入与确定性校验上的工程思考',
        deliverables: ['Agent 仓库 + 在线演示录屏', '工具调用成功率评测脚本'],
      },
      contests: ['Qoder 高校创造力大赛', '讯飞 AI 开发者大赛'],
    },
    deep_learning: {
      bilibili: [
        { title: '跟李沐学 AI：动手学深度学习 PyTorch 版', author: '李沐 (Mu Li)', hours: '40h', focus: 'ResNet / Attention / Transformer 手写复现', url: 'https://search.bilibili.com/all?keyword=李沐+动手学深度学习+PyTorch' },
      ],
      officialDoc: { label: 'PyTorch 官方教程', url: 'https://pytorch.org/tutorials/' },
      selfProject: {
        title: '开源数据集端到端训练 + 消融实验 + 典型错例分析仓库',
        whyHiringLikes: '算法岗面试官最认你的超参消融表格与 Grad-CAM / 错例洞察，而不是跑通 demo.py',
        deliverables: ['训练/评测脚本 + 固定种子复现说明', '消融对比表格'],
      },
      contests: ['天池/Kaggle 算法竞赛', '挑战杯'],
    },
    computer_vision: {
      bilibili: [
        { title: '计算机视觉 OpenCV + YOLOv8/v11 工业检测部署实战', author: '霹雳吧啦Wz / 同济子豪兄', hours: '22h', focus: '目标检测 / TensorRT/ONNX 推理加速 / 标定', url: 'https://search.bilibili.com/all?keyword=霹雳吧啦Wz+目标检测+YOLO' },
      ],
      officialDoc: { label: 'OpenCV & ONNX Runtime 文档', url: 'https://docs.opencv.org/4.x/' },
      selfProject: {
        title: '工业缺陷或双目深度检测 + ONNX/TensorRT 帧率加速实测',
        whyHiringLikes: '兼具模型精度与端侧推理延迟优化，机器人/智驾/制造企业最抢手',
        deliverables: ['训练+ONNX推理源码', 'PyTorch vs ONNX 耗时与 mAP 对比表'],
      },
      contests: ['RoboMaster 视觉组', '中国机器人及人工智能大赛'],
    },
    ml_basics: {
      bilibili: [
        { title: '吴恩达机器学习 + 菜菜的 sklearn 实战精讲', author: '吴恩达 / 菜菜', hours: '24h', focus: '特征工程 / XGBoost/LightGBM / 防泄漏交叉验证', url: 'https://search.bilibili.com/all?keyword=菜菜的sklearn+机器学习' },
      ],
      officialDoc: { label: 'scikit-learn 官方用户指南', url: 'https://scikit-learn.org/stable/user_guide.html' },
      selfProject: {
        title: '金融风控/用户流失预测竞赛级 Baseline（Pipeline 防泄漏 + SHAP 可解释性）',
        whyHiringLikes: '严格隔离验证集并输出特征贡献度归因',
        deliverables: ['Notebook/脚本 + PR/AUC 对比表', 'SHAP 归因图'],
      },
      contests: ['Kaggle Tabular', '全国大学生统计建模大赛'],
    },
    embedded_c: {
      bilibili: [
        { title: '正点原子 / 江协科技 C语言指针与嵌入式底层精讲', author: '江协科技 / 正点原子', hours: '20h', focus: '指针与内存布局 / 位操作 / volatile 与中断安全', url: 'https://search.bilibili.com/all?keyword=嵌入式C语言+指针+内存+正点原子' },
      ],
      officialDoc: { label: 'Embedded C 编码规范', url: 'https://barrgroup.com/embedded-systems/books/embedded-c-coding-standard' },
      selfProject: {
        title: '零动态内存分配的环形缓冲区 + 协议帧状态机解析库（含 PC 单元测试）',
        whyHiringLikes: '不用等买开发板，直接展示对字节序、断包粘包、CRC 校验与内存安全的扎实功底',
        deliverables: ['纯 C 模块仓库 + Unity/CMock 测试报告', '异常丢包/乱序用例日志'],
      },
      contests: ['全国大学生嵌入式芯片与系统设计竞赛', '蓝桥杯嵌入式'],
    },
    mcu: {
      bilibili: [
        { title: '江协科技 STM32 入门教程（寄存器与标准/HAL库精讲）', author: '江协科技', hours: '28h', focus: 'GPIO/中断/DMA/串口/定时器 PWM', url: 'https://search.bilibili.com/all?keyword=江协科技+STM32' },
        { title: '稚晖君 / 硬核嵌入式 HAL 库 + DMA + 空闲中断实战', author: '正点原子 / 野火', hours: '16h', focus: '串口 DMA 不定长收发 / I2C/SPI 驱动排查', url: 'https://search.bilibili.com/all?keyword=STM32+HAL库+DMA+串口空闲中断' },
      ],
      officialDoc: { label: 'ST STM32 官方文档', url: 'https://www.st.com/en/microcontrollers-microprocessors/stm32-32-bit-arm-cortex-mcus/documentation.html' },
      selfProject: {
        title: '基于 STM32（或 Renode/QEMU 仿真）的多传感器 DMA 采集与闭环调速系统',
        whyHiringLikes: '能现场画出 DMA + 空闲中断 + 逻辑分析仪波形排查链路，完胜点灯流水账',
        deliverables: ['CubeMX/HAL 工程源码', '逻辑分析仪/串口实测截图', '接线与排障手册'],
      },
      contests: ['全国大学生电子设计竞赛', '蓝桥杯嵌入式组', 'RoboMaster'],
    },
    rtos: {
      bilibili: [
        { title: '韦东山 FreeRTOS 源码详解与任务调度实战', author: '韦东山百问网', hours: '20h', focus: '任务切换 / 消息队列 / 信号量优先级翻转', url: 'https://search.bilibili.com/all?keyword=韦东山+FreeRTOS' },
      ],
      officialDoc: { label: 'FreeRTOS 官方文档', url: 'https://www.freertos.org/Documentation/00-Overview' },
      selfProject: {
        title: 'QEMU / Zephyr RTOS 多线程传感器采集与优先级调度延迟实测',
        whyHiringLikes: '不用开发板也能跑 QEMU 仿真实测队列满超时与堆栈水位线',
        deliverables: ['RTOS 源码仓库 + 仿真日志', '任务响应延迟测试记录'],
      },
      contests: ['全国大学生嵌入式芯片与系统设计竞赛'],
    },
    industrial_bus: {
      bilibili: [
        { title: '汽车与机器人 CAN / CAN-FD 总线与 SocketCAN 实战', author: '工控嵌入式专题', hours: '8h', focus: '报文帧结构 / DBC 解析 / 总线仲裁与错误帧', url: 'https://search.bilibili.com/all?keyword=CAN总线+SocketCAN+DBC解析' },
      ],
      officialDoc: { label: 'Linux SocketCAN 文档', url: 'https://www.kernel.org/doc/html/latest/networking/can.html' },
      selfProject: {
        title: 'Linux vcan 虚拟 CAN 总线电机指令收发与 DBC 解析/异常过滤工具',
        whyHiringLikes: '新能源车企/机器人公司（如理想、博世、普渡）面试核心直击点',
        deliverables: ['SocketCAN C/Python 源码', 'candump 过滤验证日志'],
      },
      contests: ['全国大学生智能汽车竞赛', 'RoboMaster'],
    },
    ros_slam: {
      bilibili: [
        { title: '鱼香ROS2 (动手学ROS2) + 古月居 SLAM 导航实战', author: '鱼香ROS / 古月居', hours: '26h', focus: 'Topic/Service/Action / TF2 / Nav2 仿真建图', url: 'https://search.bilibili.com/all?keyword=鱼香ROS2+动手学ROS2+Nav2' },
      ],
      officialDoc: { label: 'ROS 2 官方文档', url: 'https://docs.ros.org/en/humble/' },
      selfProject: {
        title: 'Gazebo 仿真差速小车 SLAM 建图与动态避障 Nav2 调参对比',
        whyHiringLikes: '普渡、智元、大疆、车企智驾规控实习标准入场券',
        deliverables: ['ROS2 Package 源码', 'RViz 建图与避障录屏', '关键参数调优笔记'],
      },
      contests: ['RoboMaster 哨兵/高校AI挑战赛', '全国大学生智能车竞赛'],
    },
    fpga_verilog: {
      bilibili: [
        { title: '正点原子 / 小梅哥 FPGA Verilog 从零到数字 IC 仿真实战', author: '小梅哥 / 正点原子', hours: '28h', focus: '跨时钟域 CDC / 状态机 / AXI 总线 / Testbench', url: 'https://search.bilibili.com/all?keyword=小梅哥+FPGA+Verilog+Testbench' },
      ],
      officialDoc: { label: 'HDLBits 刷题平台', url: 'https://hdlbits.01xz.net/' },
      selfProject: {
        title: '手写异步 FIFO + AXI-Lite 外设控制器与 SystemVerilog 仿真波形验证',
        whyHiringLikes: '芯片验证与 FPGA 研发岗面试必考手撕异步 FIFO 与时序约束',
        deliverables: ['Verilog 源码 + Testbench', 'ModelSim/Verilator 波形与覆盖率截图'],
      },
      contests: ['全国大学生集成电路创新创业大赛（集创赛）'],
    },
    pcb: {
      bilibili: [
        { title: '凡亿教育 / 立创 EDA 四层板高速 PCB 设计与信号完整性实战', author: '凡亿 / 嘉立创', hours: '20h', focus: '原理图规范 / 差分走线 / 电源树与打板调试', url: 'https://search.bilibili.com/all?keyword=立创EDA+四层板+PCB实战' },
      ],
      officialDoc: { label: 'KiCad / 立创 EDA 文档', url: 'https://docs.kicad.org/' },
      selfProject: {
        title: '独立设计一块带电源保护与通信接口的 STM32 最小系统四层控制板（免费打样焊接）',
        whyHiringLikes: '嘉立创每月可免费打样，实物板卡 + 示波器纹波测试图是最硬核的硬件简历',
        deliverables: ['原理图与 PCB 源文件 + BOM', '实物实测纹波/带载照片'],
      },
      contests: ['全国大学生电子设计竞赛'],
    },
    control_system: {
      bilibili: [
        { title: 'DR_CAN 自动控制原理 + 现代控制理论（PID / LQR / 卡尔曼滤波）', author: 'DR_CAN', hours: '18h', focus: '状态空间 / LQR 推导 / Simulink 仿真建模', url: 'https://search.bilibili.com/all?keyword=DR_CAN+自动控制+卡尔曼滤波+LQR' },
      ],
      officialDoc: { label: 'MATLAB & Simulink Onramp', url: 'https://matlabacademy.mathworks.com/' },
      selfProject: {
        title: '倒立摆/电机双闭环 PID vs LQR Simulink 抗扰动仿真对比',
        whyHiringLikes: '把课本公式落成抗阶跃扰动超调量、调节时间量化对比图',
        deliverables: ['Simulink/Python 控制模型源码', '超调量与稳态误差对比曲线'],
      },
      contests: ['全国大学生智能汽车竞赛', 'RoboMaster'],
    },
    plc: {
      bilibili: [
        { title: '西门子 S7-1200/1500 TIA Portal 博途与工业通信实战', author: '工控老王 / 技成培训', hours: '22h', focus: 'SCL 结构化编程 / Profinet / 西门子杯赛题', url: 'https://search.bilibili.com/all?keyword=TIA+Portal+西门子1200+SCL+实战' },
      ],
      officialDoc: { label: '西门子杯赛题中心', url: 'https://www.siemenscup-cimc.org.cn/' },
      selfProject: {
        title: 'TIA Portal + Factory IO 虚拟分拣产线闭环控制与急停联锁仿真',
        whyHiringLikes: '无需实体产线即可演示完整工控逻辑与异常联锁恢复',
        deliverables: ['博途工程 + SCL 代码', 'Factory IO 联调演示录屏'],
      },
      contests: ['西门子杯中国智能制造挑战赛'],
    },
    solidworks: {
      bilibili: [
        { title: 'SolidWorks 零件建模、装配体干涉检查与工程图出图规范', author: 'SolidWorks 实战派', hours: '16h', focus: '自顶向下设计 / 公差配合 / BOM 出图', url: 'https://search.bilibili.com/all?keyword=SolidWorks+装配体+工程图+实战' },
      ],
      officialDoc: { label: 'FreeCAD / SolidWorks 学习中心', url: 'https://my.solidworks.com/' },
      selfProject: {
        title: '带传动校核与公差标注的机器人机械臂末端执行器完整装配包',
        whyHiringLikes: '脱离教科书老式减速器测绘，体现真实机械结构与公差选型思考',
        deliverables: ['三维装配模型 + 规范工程图 PDF', '干涉检查与选型计算书'],
      },
      contests: ['全国大学生机械创新设计大赛', 'ROBOCON'],
    },
    finite_element: {
      bilibili: [
        { title: 'ANSYS Workbench 结构静力学、模态分析与网格收敛性验证', author: '仿真秀 / B站CAE', hours: '15h', focus: '边界条件约束 / 应力奇异排查 / 轻量化拓扑优化', url: 'https://search.bilibili.com/all?keyword=ANSYS+Workbench+结构静力学+网格无关性' },
      ],
      officialDoc: { label: 'ANSYS 学习论坛', url: 'https://courses.ansys.com/' },
      selfProject: {
        title: '新能源电池包支架/机械臂连杆静力学与模态轻量优化对比报告',
        whyHiringLikes: '做网格无关性验证与结构减重对比，直接命中车企 CAE/结构校招面试追问',
        deliverables: ['仿真工程文件', '减重前后最大应力与安全系数对照表'],
      },
      contests: ['全国大学生机械创新设计大赛'],
    },
    battery_materials: {
      bilibili: [
        { title: '锂离子电池电化学原理、阻抗 EIS 与电池测试体系精讲', author: '材料人 / 学术科研派', hours: '14h', focus: '倍率性能 / EIS 拟合 / 产热与失效分析', url: 'https://search.bilibili.com/all?keyword=锂离子电池+电化学+EIS+倍率性能' },
      ],
      officialDoc: { label: 'PyBaMM 开源电池仿真文档', url: 'https://docs.pybamm.org/' },
      selfProject: {
        title: '基于 PyBaMM 的不同倍率/温度下锂电池电压曲线与极化仿真对比分析',
        whyHiringLikes: '用开源电化学仿真工具补足没有高精尖测试设备的遗憾，展现定量研发思维',
        deliverables: ['PyBaMM 复现脚本 + 极化曲线对比报告'],
      },
      contests: ['全国大学生可再生能源科技竞赛', '挑战杯'],
    },
    data_analysis: {
      bilibili: [
        { title: '跟猴子学数据分析（SQL + Python Pandas + 指标体系搭建）', author: '猴子数据分析 / 戴师兄', hours: '22h', focus: '漏斗/留存/RFM / 异常波动归因 / A/B 测试', url: 'https://search.bilibili.com/all?keyword=戴师兄+数据分析+SQL+Python+实战' },
      ],
      officialDoc: { label: 'pandas 官方教程', url: 'https://pandas.pydata.org/docs/getting_started/intro_tutorials/index.html' },
      selfProject: {
        title: '基于千万级真实电商公开行为日志的用户留存与复购归因专题报告',
        whyHiringLikes: '阿里/字节/美团商业分析标配实操：自己写 SQL+Python 得出可落地的业务调优测算',
        deliverables: ['GitHub SQL+Python 脚本', '一页纸高管数据结论与预测看板'],
      },
      contests: ['正大杯全国大学生市场调查与分析大赛', '全国大学生统计建模大赛'],
    },
    sql_bi: {
      bilibili: [
        { title: 'Tableau / PowerBI 商业智能看板搭建与业务指标体系实战', author: '戴师兄 / 商业分析派', hours: '12h', focus: 'DAX 度量值 / 多维钻取看板 / 经营周报自动化', url: 'https://search.bilibili.com/all?keyword=PowerBI+Tableau+商业看板+实战' },
      ],
      officialDoc: { label: 'Microsoft Power BI 学习路径', url: 'https://learn.microsoft.com/zh-cn/training/powerplatform/power-bi' },
      selfProject: {
        title: '零售供应链/电商 GMV 异动监控交互式 BI 看板',
        whyHiringLikes: '直观视觉作品集链接，面试商分/运营岗直接投屏展示',
        deliverables: ['看板截图/公开链接', '指标口径字典与异常归因摘要'],
      },
      contests: ['正大杯市调大赛', '全国高校商业精英挑战赛'],
    },
    market_research: {
      bilibili: [
        { title: '大厂产品与用研经理：深度用户访谈、问卷设计、Kano 模型与竞品拆解', author: '三节课 / PMTalk', hours: '10h', focus: '去偏见追问技巧 / 样本抽样 / 需求优先级矩阵', url: 'https://search.bilibili.com/all?keyword=用户研究+用户访谈+Kano模型+产品经理' },
      ],
      officialDoc: { label: '人人都是产品经理 · 用研专题', url: 'https://www.woshipm.com/' },
      selfProject: {
        title: '针对某高频校内/消费 App（如 AI 搜索/校园外卖）的 15 人深度访谈与功能改版 PRD',
        whyHiringLikes: '脱离“随便发 20 份同学问卷”的流水账，拿出真实访谈录音逐字稿、痛点频次与高保真原型',
        deliverables: ['访谈提纲与脱敏逐字稿', '需求优先级矩阵 + Axure/Figma 原型链接'],
      },
      contests: ['正大杯全国大学生市场调查与分析大赛', '中国国际大学生创新大赛'],
    },
    competitive_analysis: {
      bilibili: [
        { title: '产品经理商业级竞品分析框架（体验路径拆解 / 商业化变现对比）', author: 'PM 成长营', hours: '8h', focus: '五层架构拆解 / 业务链路对比 / 策略建议', url: 'https://search.bilibili.com/all?keyword=产品经理+竞品分析+拆解报告' },
      ],
      officialDoc: { label: '人人都是产品经理 · 竞品分析库', url: 'https://www.woshipm.com/' },
      selfProject: {
        title: '豆包 vs Kimi vs DeepSeek（或小红书 vs 抖音电商）全链路商业化与交互深度体验报告',
        whyHiringLikes: '作品集投递腾讯/字节/小红书产品与运营岗最硬的敲门砖',
        deliverables: ['20 页图文并茂 PDF/飞书文档作品集链接', '核心流程状态机与优化原型图'],
      },
      contests: ['全国高校商业精英挑战赛', '中国国际大学生创新大赛'],
    },
    growth_ops: {
      bilibili: [
        { title: '小红书 / 抖音从零起号实操 + 数据复盘与千川/聚光投放逻辑', author: '新媒体运营实战', hours: '14h', focus: 'CTR/完播率优化 / AB 封面测试 / 转化漏斗', url: 'https://search.bilibili.com/all?keyword=小红书+起号+运营+数据复盘+AB测试' },
      ],
      officialDoc: { label: '巨量算数 & 运营派公开数据', url: 'https://trendinsight.oceanengine.com/' },
      selfProject: {
        title: '独立从 0 启动一个垂直内容账号完成 10 篇 A/B 选题实测并输出转化漏斗复盘',
        whyHiringLikes: '真金白银的公开主页链接 + 阅读量/互动率迭代曲线，甩开“我写过几篇推文”',
        deliverables: ['公开账号主页链接', '10 篇内容的曝光-点击-互动归因表格'],
      },
      contests: ['大广赛', '全国大学生电子商务三创赛'],
    },
    new_media_ops: {
      bilibili: [
        { title: '爆款内容网感养成 + 剪映/PR 高效短视频全流程与数据驱动运营', author: '运营实战课', hours: '12h', focus: '黄金前三秒 / 选题库搭建 / 平台推荐算法逻辑', url: 'https://search.bilibili.com/all?keyword=新媒体运营+爆款逻辑+数据复盘' },
      ],
      officialDoc: { label: '新榜公开榜单与趋势洞察', url: 'https://www.newrank.cn/' },
      selfProject: {
        title: '独立运营垂直号（如 AI 效率/专业科普）30 天，建立选题库与爆款拆解手册',
        whyHiringLikes: '可验证的真实主页与迭代对比，证明你有网感和执行闭环',
        deliverables: ['账号链接', '爆款 vs 低阅读对比复盘文档'],
      },
      contests: ['全国大学生广告艺术大赛（大广赛）'],
    },
    copywriting: {
      bilibili: [
        { title: '商业文案与品牌整合营销策划实训课', author: '广告创意专题', hours: '10h', focus: '消费者洞察 / 卖点提炼 / 品牌整合传播提案', url: 'https://search.bilibili.com/all?keyword=广告文案+品牌策划+大广赛' },
      ],
      officialDoc: { label: '大广赛历届获奖作品库', url: 'https://www.sun-ada.net/' },
      selfProject: {
        title: '认领真实品牌命题输出整套传播方案 + 实际落地推文/海报测试点击率',
        whyHiringLikes: '带有真实反馈数据或获奖记录的品牌作品集',
        deliverables: ['品牌提案 PDF + 实测图文链接'],
      },
      contests: ['大广赛', '全国高校商业精英挑战赛品牌策划'],
    },
    financial_modeling: {
      bilibili: [
        { title: '投行/行研必修：财务三张表配平、DCF 估值与可比公司建模实战', author: '金融建模 / CPA 实务', hours: '18h', focus: '三表勾稽 / WACC 测算 / 敏感性矩阵', url: 'https://search.bilibili.com/all?keyword=DCF估值+三张表+财务建模+Excel' },
      ],
      officialDoc: { label: '东方财富研报与公司公告', url: 'https://data.eastmoney.com/report/' },
      selfProject: {
        title: '针对一家真实新能源/AI 龙头上市公司的完整三表预测 + DCF 敏感性 Excel 模型与深度研报',
        whyHiringLikes: '券商行研/投行/战投实习面试必收硬通货附件',
        deliverables: ['动态配平 Excel 模型', '15 页标准行研报告 PDF'],
      },
      contests: ['工行杯全国大学生金融科技创新大赛', 'CFA 全球投资分析大赛'],
    },
    industry_research: {
      bilibili: [
        { title: '买方/卖方行业研究实务：产业链拆解、专家访谈与财报交叉验证', author: '行研入门课', hours: '14h', focus: '供给需求测算 / 竞争格局 / 估值锚点', url: 'https://search.bilibili.com/all?keyword=行业研究+研报写作+产业链拆解' },
      ],
      officialDoc: { label: '巨潮资讯官方上市公司公告', url: 'http://www.cninfo.com.cn/' },
      selfProject: {
        title: '某新兴赛道（如人形机器人/低空经济）产业链全景图谱与核心标的深度研究报告',
        whyHiringLikes: '用公开招股书与年报一手数据做测算，告别复制粘贴券商研报',
        deliverables: ['原创行研报告 PDF', '产业链上下游毛利率/产能测算表'],
      },
      contests: ['全国高校商业精英挑战赛', '挑战杯'],
    },
    official_writing: {
      bilibili: [
        { title: '国家公文写作规范（GB/T 9704）与机关材料/申论高分底层逻辑', author: '体制内写作 / 申论名师', hours: '12h', focus: '请示/报告/纪要规范 / 政论文结构 / 基层调研报告', url: 'https://search.bilibili.com/all?keyword=公文写作+GB+9704+机关材料' },
      ],
      officialDoc: { label: '中国政府网政策文件库', url: 'https://www.gov.cn/zhengce/' },
      selfProject: {
        title: '结合家乡或校园治理痛点撰写一份规范调研专报 + 校级活动全套标准公文集',
        whyHiringLikes: '体制内/国央企党政办与综合管理岗最重“手头有成品材料”',
        deliverables: ['标准排版调研报告', '4 类合规公文作品集'],
      },
      contests: ['中华经典诵写讲大赛', '挑战杯社会调查'],
    },
    teaching_design: {
      bilibili: [
        { title: '教资面试/教师编无生试讲高分示范 + BOPPPS 教学设计精讲', author: '师范教学示范', hours: '14h', focus: '导入互动 / 板书结构 / 分层作业与课堂诊断', url: 'https://search.bilibili.com/all?keyword=无生试讲+教学设计+BOPPPS' },
      ],
      officialDoc: { label: '国家中小学智慧教育平台', url: 'https://basic.smartedu.cn/' },
      selfProject: {
        title: '完整录制 3 节 15 分钟无生试讲微课视频 + 配套逐字稿与学情分层教案',
        whyHiringLikes: '学校与教培机构简历初筛+面试最直接的硬凭证',
        deliverables: ['微课视频链接', '3 份完整教学设计教案'],
      },
      contests: ['全国师范生微课大赛', '“田家炳杯”全国师范院校师范生教学技能竞赛'],
    },
  };
  function selfStudyFor(skillId) {
    if (SELF_STUDY_CATALOG[skillId]) return SELF_STUDY_CATALOG[skillId];
    const name = skillName(skillId);
    const q = encodeURIComponent(name + ' 教程 实战');
    const lr = LEARNING_RESOURCES[skillId];
    return {
      bilibili: [
        { title: `B 站体系课检索：${name} 从入门到项目实战`, author: 'B站开源/机构公开课', hours: '10–20h', focus: '核心概念精讲 + 真实行业案例实操', url: `https://search.bilibili.com/all?keyword=${q}` },
      ],
      officialDoc: lr ? { label: lr[0], url: lr[1] } : { label: `GitHub 开源实战检索 (${name})`, url: `https://github.com/search?q=${encodeURIComponent(name)}&type=repositories` },
      selfProject: {
        title: `独立自研「${name}」可验证实战作品（脱离课本例题，附公开输入数据与测试记录）`,
        whyHiringLikes: '招聘方更信任你在真实业务边界下独立跑通的可复现交付物，而非仅考过期末考试',
        deliverables: ['可公开访问的仓库/作品链接', '实测对比结果与复现 README'],
      },
      contests: ['结合专业匹配学科竞赛实战验证'],
    };
  }
  function buildColdStartCourseworkGuide(p, targetReqs = []) {
    if (hasHardcoreExperience(p)) {
      return {
        needed: false,
        reason: '你已具备自研项目、学科竞赛、科研或实习等硬核经历，建议直接用这些高权重成果对标岗位，课程作业保持低权重即可。',
        items: [],
      };
    }
    const targetSkills = new Set(targetReqs.flatMap(r => (r.skills || []).map(s => s.skillId)));
    const candidateCourseIds = [...new Set([...(p.completedCourseIds || []), ...(p.inProgressCourseIds || [])])];
    const courses = candidateCourseIds.map(id => COURSE_BY_ID.get(id)).filter(Boolean);
    const fallbackPool = courses.length ? courses : coursesOfMajor(p.major).slice(0, 4);
    const items = fallbackPool.map(c => {
      const hitSkills = c.teaches.filter(sid => !targetSkills.size || targetSkills.has(sid));
      return {
        courseId: c.id,
        courseName: c.name,
        assignmentTitle: c.assignment.title,
        hitSkillNames: (hitSkills.length ? hitSkills : c.teaches).map(skillName),
        score: hitSkills.length,
        upgradeHint: c.assignment.upgradeTasks?.[0]?.title || '补充边界测试、真实数据集与公开可复现 README，包装成可展示项目',
        deliverable: c.assignment.upgradeTasks?.[0]?.deliverable || '可运行仓库与复现说明',
      };
    }).sort((a, b) => b.score - a.score).slice(0, 3);
    return {
      needed: true,
      reason: '当前暂无实习或独立项目经历：你的课程设计（课设）与专业实验已作为冷启动核心依据接入就业匹配；先挑 1 门对口课设补充个人分工、实测数据或报告/代码链接即可投递入门实习，同时主线跟进上方 B 站体系课与自研项目！',
      items,
    };
  }
  const STATUS_FACTOR = { evidenced: 1, learned_unverified: 0.5, not_learned: 0 };
  const STATUS_MAP = { not_learned: 'UNLEARNED', learned_unverified: 'LEARNED_UNVERIFIED', evidenced: 'VERIFIED' };
  const STATUS_LABEL = { UNLEARNED: '尚未学习', LEARNED_UNVERIFIED: '学过待验证', VERIFIED: '已有证据' };
  function reverseStatusOf(p, sid) { return STATUS_MAP[skillStatusMap(p).get(sid) || 'not_learned']; }
  const DEGREE_RANK = { associate: 1, bachelor: 2, master: 3, phd: 4 };
  const DEGREE_LABEL = { associate: '大专', bachelor: '本科', master: '硕士', phd: '博士' };
  const ELIGIBILITY_LABEL = { PASS: '已核对的资格符合', FAIL: '明确门槛未满足', UNKNOWN: '资格待核验' };
  function evaluateEligibility(p, job) {
    const g = job.hardGate || {};
    const checks = [];
    const add = (key, label, actual, meets) => checks.push({ key, label,
      status: actual == null ? 'UNKNOWN' : meets(actual) ? 'PASS' : 'FAIL' });
    const unknown = (key, label) => add(key, label, null, () => false);
    const type = jobTypeOf(job);
    if (g.graduationYears?.length) add('graduation', '招聘届别 ' + g.graduationYears.join('/'), p.graduationYear, year => g.graduationYears.map(Number).includes(year));
    else if (type === 'campus') unknown('graduation', '招聘届别待核验');
    if (DEGREE_LABEL[g.minDegree]) add('degree', '最低学历 ' + DEGREE_LABEL[g.minDegree], DEGREE_RANK[p.degree] ?? null, degree => degree >= DEGREE_RANK[g.minDegree]);
    else if (job.kind !== 'competition' && g.degreeUnrestricted !== true) unknown('degree', '最低学历待核验');
    if (g.minGpaPercent != null) add('gpa', '均分 ≥' + g.minGpaPercent, p.gpaPercent, gpa => gpa >= g.minGpaPercent);
    if (g.maxRankPercent != null) add('rank', '排名前 ' + g.maxRankPercent + '%', rankPercent(p), rank => rank <= g.maxRankPercent);
    if (g.englishRequirement) unknown('english', '语言要求 ' + g.englishRequirement);
    for (const [index, label] of (g.otherGates || []).entries()) {
      if (type === 'campus' && g.graduationYears?.length && /应届.*(?:届别|校招)/.test(label)) continue;
      if (/在校生/.test(label) && p.graduationYear != null) {
        const todayMonth = new Date().toISOString().slice(0, 7);
        const gradMonth = p.graduationDate || (p.graduationYear + '-06');
        add('notes-' + index, '在校生身份（' + p.graduationYear + '届）', gradMonth >= todayMonth, Boolean);
        continue;
      }
      unknown('notes-' + index, label);
    }
    if (!checks.length && job.kind !== 'competition' && !g.degreeUnrestricted) unknown('source', '招聘资格待核验');
    const failed = checks.filter(check => check.status === 'FAIL');
    const pending = checks.filter(check => check.status === 'UNKNOWN');
    return { status: failed.length ? 'FAIL' : pending.length ? 'UNKNOWN' : 'PASS', checks, failed, pending };
  }
  const checkHardGate = (p, job) => evaluateEligibility(p, job).failed.map(check => check.label);
  function dedupeSkillsById(skills) {
    const byId = new Map();
    for (const s of skills || []) {
      const prev = byId.get(s.skillId);
      if (!prev || (s.weight || 0) > (prev.weight || 0)) byId.set(s.skillId, s);
    }
    return [...byId.values()];
  }
  function coverageOf(status, req) {
    let weighted = 0, total = 0;
    const covered = [], missing = [];
    for (const s of dedupeSkillsById(req.skills)) {
      total += s.weight;
      const st = status.get(s.skillId) || 'not_learned';
      weighted += s.weight * STATUS_FACTOR[st];
      if (st === 'not_learned') missing.push(s.skillId); else covered.push(s.skillId);
    }
    return { weightedCoverage: total === 0 ? 0 : round3(weighted / total), coveredSkillIds: covered, missingSkillIds: missing };
  }
  function forwardMatch(p, reqs, now = new Date()) {
    if (p.personalized === false) p = { completedCourseIds: [], evidences: [], preferences: {} };
    const status = skillStatusMap(p);
    const profileSignals = matchProfileSignals(p, now);
    const all = reqs.map((req) => {
      const eligibility = evaluateEligibility(p, req);
      const cov = coverageOf(status, req);
      const freshness = jobFreshness(req, now);
      const majorAlignment = majorAlignmentOf(p, req);
      const factors = matchFactors(p, profileSignals, req, majorAlignment, cov);
      const matchScore = scoreMatchFactors(factors, MATCH_WEIGHTS);
      const completeness = [req.skills.length > 0, !!req.jdText,
        eligibility.checks.some(check => check.key === 'degree' && req.hardGate?.minDegree),
        jobTypeOf(req) !== 'campus' || !!req.hardGate?.graduationYears?.length].filter(Boolean).length / 4;
      const confidence = round3(0.35 * completeness + 0.30 * profileSignals.completeness
        + 0.20 * sourceReliability(req) + 0.15 * freshness.score);
      const result = { req, matchVersion: MATCH_VERSION, schemaVersion: EMPLOYMENT_SCHEMA_VERSION, calculatedAt: now.toISOString(), eligibility,
        matchScore, confidence, factors, freshness, majorAlignment, projectRelevance: factors.project,
        evidenceRefs: [...new Set(req.skills.flatMap(skill => profileSignals.evidenceRefs.get(skill.skillId) || []))],
        missingCount: cov.missingSkillIds.length, ...cov };
      const { tier, reason } = recommendTierOf(result);
      return { ...result, tier, tierReason: reason };
    });
    return { all: all.sort(compareMatches) };
  }

  /* ---- 技能缺口（只聚合目标需求技能，行动建议模板确定性生成） ---- */
  function gapAction(st, courseIds, completed) {
    if (st === 'evidenced') return '已有可核验证据，可直接用于岗位匹配与有据简历。';
    const uncompleted = courseIds.filter((id) => !completed.includes(id));
    const completedHere = courseIds.filter((id) => completed.includes(id));
    if (st === 'learned_unverified') {
      const names = completedHere.map((id) => '《' + courseName(id) + '》').join('、');
      return names ? '已修 ' + names + '，可把课程作业升级为可核验成果。'
        : '已有学习或成果记录，可补充作品与验证说明。';
    }
    if (uncompleted.length) {
      const names = uncompleted.slice(0, 2).map((id) => '《' + courseName(id) + '》').join('、');
      return '尚未修读：优先修 ' + names + '，并完成配套作业升级任务积累证据。';
    }
    if (completedHere.length) return '课程已覆盖但证据不足：重做《' + courseName(completedHere[0]) + '》作业并补充可核验交付物。';
    return '培养方案未覆盖：通过选修、竞赛或项目实战补齐，并保留可核验交付物。';
  }
  function computeGaps(p, targetReqIds) {
    const status = skillStatusMap(p);
    const required = new Map();
    const targets=distinctPostings(targetReqIds.map(id=>REQ_BY_ID.get(id)).filter(Boolean));
    for (const req of targets) {
      const rid=req.id;
      for (const s of req.skills) {
        const e = required.get(s.skillId) || { maxWeight: 0, reqIds: [] };
        e.maxWeight = Math.max(e.maxWeight, s.weight);
        if (!e.reqIds.includes(rid)) e.reqIds.push(rid);
        required.set(s.skillId, e);
      }
    }
    const courses = coursesOfMajor(p.major);
    const items = [];
    for (const [sid, req] of required) {
      const st = status.get(sid) || 'not_learned';
      const relatedCourseIds = courses.filter((c) => c.teaches.includes(sid)).map((c) => c.id);
      const evidenceIds = p.evidences.filter((ev) => ev.skillIds.includes(sid)).map((ev) => ev.id);
      const tasks = D.courses.flatMap(c => c.assignment.upgradeTasks).filter(task => task.skillId === sid);
      const task = tasks.slice().sort((a, b) => a.estimatedHours - b.estimatedHours)[0];
      const hoursRange=roadmapHoursOf(sid,task);
      const hours=Math.ceil((hoursRange[0]+hoursRange[1])/2);
      const jobCoverage = req.reqIds.length / Math.max(1, targets.length);
      const priority = round3(req.maxWeight * (1 - STATUS_FACTOR[st]) * jobCoverage * (st === 'learned_unverified' ? 1 : 0.75)
        * (task||ROADMAP_EXERCISES[sid] ? 1 : 0.65) / hours);
      items.push({ skillId: sid, skillName: skillName(sid), status: st, requiredByReqIds: req.reqIds, jobCoverage, hours, hoursRange, priority,
        estimated: !task&&!ROADMAP_EXERCISES[sid], task: task || null, maxWeight: req.maxWeight, relatedCourseIds, evidenceIds,
        action: gapAction(st, relatedCourseIds, p.completedCourseIds) });
    }
    const order = { not_learned: 0, learned_unverified: 1, evidenced: 2 };
    return items.sort((a, b) => b.priority - a.priority || order[a.status] - order[b.status] || b.maxWeight - a.maxWeight);
  }
  function simulateGapImpact(p, gap, now = new Date()) {
    const jobs = gap.requiredByReqIds.map(id => REQ_BY_ID.get(id)).filter(req => req?.kind === 'job');
    const current=forwardMatch(p,jobs,now).all;
    const baseline=new Map(current.filter(match=>!match.freshness.ended&&match.eligibility.status!=='FAIL').map(match=>[match.req.id,match]));
    const evidence={id:'simulation',type:'项目',skillIds:[gap.skillId],verificationStatus:'user_confirmed',
      observedAt:now.toISOString(),hasPortfolio:true};
    const simulated=forwardMatch({...p,evidences:[...p.evidences,evidence]},[...baseline.values()].map(match=>match.req),now).all;
    const deltas=[],moves=new Map();
    let newlyScored=0,reduced=0;
    for(const match of simulated){
      const before=baseline.get(match.req.id);
      if(before.matchScore==null&&match.matchScore!=null) newlyScored++;
      else if(before.matchScore!=null&&match.matchScore!=null){
        if(match.matchScore>before.matchScore) deltas.push(match.matchScore-before.matchScore);
        if(match.matchScore<before.matchScore) reduced++;
      }
      if(TIER_ORDER[match.tier]<TIER_ORDER[before.tier]){
        const key=before.tier+':'+match.tier;
        const move=moves.get(key)||{from:before.tier,to:match.tier,count:0};
        move.count++;
        moves.set(key,move);
      }
    }
    return {min:deltas.length?Math.min(...deltas):null,max:deltas.length?Math.max(...deltas):null,improved:deltas.length,
      newlyScored,reduced,evaluated:baseline.size,excluded:current.length-baseline.size,promotions:[...moves.values()]};
  }

  const GENERIC_SKILL_IDS = new Set(['teamwork_comm', 'logic_expression', 'office_advanced', 'project_mgmt', 'programming_basics']);
  const ROADMAP_EXERCISES = {
    industrial_bus: {
      title:'验证 CAN 报文收发', prerequisites:['embedded_c'],
      steps:['准备支持 SocketCAN 的 Linux 环境，使用虚拟 CAN 接口。','编写发送与接收程序，记录报文 ID、载荷及时间。','增加一条不匹配 ID 的过滤用例，保存原始日志。'],
      tools:'Linux SocketCAN、vcan、can-utils', resource:['Linux SocketCAN 文档','https://www.kernel.org/doc/html/latest/networking/can.html'],
      deliverable:'收发代码、复现说明与过滤测试日志', criteria:['指定 ID 和载荷能从发送端到达接收端。','非目标 ID 被过滤，日志能区分两个用例。'],
      hours:[5,9], cost:'已有 Linux 或虚拟机即可练习，无需购买开发板。',
    },
    web_frontend: {
      title:'验证页面完整交互流程', prerequisites:['javascript'],
      steps:['选取一个列表或表单页面，记录数据输入和预期界面。','实现空数据与提交失败状态。','测试正常和失败流程，保存结果与复现步骤。'],
      tools:'浏览器开发工具、Playwright', resource:['Playwright 官方测试指南','https://playwright.dev/docs/writing-tests'],
      deliverable:'可运行页面、流程用例及结果记录', criteria:['有效操作能更新页面，刷新后行为符合预期。','失败或空数据状态有可观察反馈。'],
      hours:[4,8], cost:'使用本地浏览器与开源测试工具。',
    },
    python: {
      title:'实现可复现的 Python 小工具', prerequisites:[],
      steps:['选择一个可用公开或自造数据表达的小问题，定义输入与输出。','实现核心逻辑，并用参数或文件输入运行。','验证正常、空输入和错误格式，记录命令和结果。'],
      tools:'Python、标准库测试工具', resource:['Python 官方教程','https://docs.python.org/zh-cn/3/tutorial/index.html'],
      deliverable:'源码、样例数据、复现说明与回归记录', criteria:['给定样例可按说明复现预期输出。','空输入或错误格式能被明确处理。'],
      hours:[3,6], cost:'本机可运行，使用公开或自造数据。',
    },
    software_testing: {
      title:'为个人演示项目补回归测试', prerequisites:[],
      steps:['选一条自己控制的演示页面核心流程，写下成功与失败预期。','加入一条正常路径和一条边界路径的断言。','保留测试通过记录，并记录引入预期错误后的失败结果。'],
      tools:'Playwright 或项目现有测试框架', resource:['Playwright 官方测试指南','https://playwright.dev/docs/writing-tests'],
      deliverable:'可复跑测试、结果报告及失败诊断', criteria:['两个用例分别覆盖正常和边界行为。','引入对应回归时，断言在预期位置失败。'],
      hours:[4,7], cost:'使用本机和开源测试工具。',
    },
    data_analysis: {
      title:'做一份可复现的数据分析', prerequisites:['python'],
      steps:['选择公开或自造数据，记录字段、清洗规则和指标口径。','处理缺失值与重复值，计算分组指标。','保存可重跑代码，并对照两种处理策略的结果。'],
      tools:'Python、pandas', resource:['pandas 官方入门教程','https://pandas.pydata.org/docs/getting_started/intro_tutorials/index.html'],
      deliverable:'分析脚本、数据说明和结果对照表', criteria:['按文档可从原始样例生成结果。','说明缺失和去重策略如何影响至少一个指标。'],
      hours:[4,8], cost:'使用本地开源工具和公开或自造数据。',
    },
    llm_app_dev: {
      title:'构建 RAG / Agent 工具调用与评测闭环', prerequisites:['python'],
      steps:['选定具体垂直场景（如技术文档问答或结构化抽取），准备 15–20 条真实测试样本。','基于本机 Ollama (千问 3.8) 或标准接口实现检索增强 / Function Calling 与输出 Schema 校验。','编写评测脚本记录基线与改进方案的准确率、延迟及至少 2 类 Badcase 归因。'],
      tools:'Python、Ollama (千问 3.8) / OpenAI SDK、结构化校验', resource:null,
      deliverable:'可运行源码仓库、评测数据集与基线对比报告', criteria:['给定测试集可按 README 复现完整推理、工具调用与结构化校验流程。','附基线与改进方案的量化评测对照表及至少 2 条失败边界样例分析。'],
      hours:[6,10], cost:'直接复用本机 Ollama 千问模型与开源工具，零额外费用。',
    },
    deep_learning: {
      title:'完成深度学习基线训练与消融评测', prerequisites:['python'],
      steps:['选用公开小规模数据集，固定随机种子与训练/验证划分。','训练基线模型并对比一项明确改动（如学习率调度、正则或特征融合）。','保存训练曲线、评测指标与典型误判样本分析。'],
      tools:'Python、PyTorch', resource:null,
      deliverable:'训练与评测脚本、实验配置及消融结果表', criteria:['固定随机种子后可按说明复现训练与验证评测输出。','清晰对比基线与改动方案指标，并分析至少 2 类典型误判样例。'],
      hours:[6,12], cost:'本机 GPU 或公开免费算力环境运行。',
    },
    nlp: {
      title:'实现文本分类或抽取流水线与误差分析', prerequisites:['python'],
      steps:['准备公开中文/英文文本样本，明确标签定义与评价指标（F1/Exact Match）。','搭建分词/Embedding 特征或预训练微调基线并输出预测结果。','统计混淆矩阵并针对高频错例做一次规则或数据清洗改进。'],
      tools:'Python、HuggingFace / scikit-learn', resource:null,
      deliverable:'文本处理与评测代码、指标对比表与错例归因记录', criteria:['从原始测试集可一键跑出前后两次评测指标。','给出具体错例分类及改进前后的对比证据。'],
      hours:[5,10], cost:'本机开源环境即可完成。',
    },
    ml_basics: {
      title:'构建防数据泄漏的特征工程与分类基准', prerequisites:['python'],
      steps:['使用 Pipeline 封装预处理与模型训练，确保验证集不参与拟合。','对比两种经典模型（如逻辑回归 vs 树模型）在同折验证下的表现。','输出混淆矩阵、PR/ROC 指标与特征重要性核查。'],
      tools:'Python、scikit-learn', resource:null,
      deliverable:'Pipeline 脚本、交叉验证结果与误判分析', criteria:['训练与测试切分严格隔离，脚本可复跑出一致指标。','包含模型对比表与类别不平衡或边界样本处理说明。'],
      hours:[4,8], cost:'本机开源工具运行。',
    },
    java: {
      title:'实现并发安全与异常边界完备的 Java 服务模块', prerequisites:[],
      steps:['围绕具体业务场景设计领域对象、接口契约与错误码。','实现核心逻辑并处理空值、超时或并发竞争场景。','编写 JUnit 单元测试覆盖正常流与异常回滚。'],
      tools:'JDK、Maven/Gradle、JUnit', resource:null,
      deliverable:'Java 工程源码、单元测试套件与运行日志', criteria:['mvn/gradle test 可直接跑通全部正常与异常边界断言。','关键并发或异常分支有明确验证用例。'],
      hours:[5,9], cost:'本机开源 JDK 环境。',
    },
    spring_boot: {
      title:'搭建含参数校验与集成测试的 Spring Boot 接口', prerequisites:['java'],
      steps:['定义 REST 接口、DTO 校验规则与数据库读写层。','加入分页查询、统一异常处理与事务边界。','使用 MockMvc / Testcontainers 完成正常与非法入参集成测试。'],
      tools:'Java、Spring Boot、MySQL/SQLite', resource:null,
      deliverable:'Spring Boot 服务源码、API 示例与集成测试报告', criteria:['接口在正常、空结果与非法参数下返回预期状态码与结构。','集成测试可在本机独立复跑通过。'],
      hours:[6,10], cost:'本机开源环境运行。',
    },
    sql_rdbms: {
      title:'设计业务表结构并用 EXPLAIN 验证索引优化', prerequisites:[],
      steps:['设计含主外键约束与复合查询需求的 2–3 张关联表并灌入测试数据。','编写聚合统计与分页慢查询 SQL，记录优化前 EXPLAIN 执行计划。','建立合适索引或改写查询，对比优化前后扫描行数与耗时。'],
      tools:'PostgreSQL / MySQL / SQLite', resource:['PostgreSQL 官方文档','https://www.postgresql.org/docs/'],
      deliverable:'建表与查询 SQL、测试数据生成脚本及 EXPLAIN 前后对照', criteria:['SQL 脚本可从空库建表并复现查询结果。','提供加索引前后的执行计划或扫描行数实测对比。'],
      hours:[4,8], cost:'本机开源数据库环境。',
    },
    linux_deploy: {
      title:'容器化部署后端服务并验证健康检查与日志排障', prerequisites:[],
      steps:['为现有 Web/API 服务编写最小化 Dockerfile 与 Compose 配置。','配置环境变量隔离、健康检查探针与日志输出。','模拟下游超时或端口异常，记录定位与恢复命令链路。'],
      tools:'Linux / WSL、Docker Compose', resource:null,
      deliverable:'Dockerfile/Compose 配置、启动验证脚本与故障演练记录', criteria:['单条命令可拉起服务并通过健康检查接口验证。','包含一次异常注入后的日志排障与恢复实录。'],
      hours:[4,8], cost:'本机 Docker / WSL 环境。',
    },
    algorithms: {
      title:'针对实际检索/调度问题完成复杂度优化与压测', prerequisites:[],
      steps:['从项目或赛题中选定一个存在性能瓶颈的查找、图遍历或动态规划子问题。','分别实现朴素基线与优化数据结构/算法版本，并以对拍保证结果一致。','在 ≥3 组量级输入下实测耗时与内存占用，绘制对比表。'],
      tools:'C++ / Python / Java', resource:null,
      deliverable:'双版本源码、随机对拍脚本与多规模耗时实测表', criteria:['随机测试集下优化版与基线版输出 100% 一致。','提供至少 3 个数据规模下的真实运行耗时对比。'],
      hours:[4,7], cost:'本机编译器/解释器环境。',
    },
    golang: {
      title:'构建 Go Gin 并发微服务与 Benchmark 基准测试', prerequisites:[],
      steps:['使用 Gin + GORM/SQLite 设计轻量级短链或分布式任务调度服务，实现优雅停机与统一错误码。','用 Goroutine + Channel 实现异步消费或限流器，并避免数据竞争（`go test -race`）。','使用 `go test -bench` 与 `pprof` 输出并发吞吐与内存分配对比。'],
      tools:'Go 1.22+、Gin、pprof', resource:['Go 官方 Effective Go','https://go.dev/doc/effective_go'],
      deliverable:'Go 工程源码、`go test -race` 全绿记录与 Benchmark 报告', criteria:['并发安全检测（-race）零告警通过。','提供基准压测数据与 pprof 热点定位说明。'],
      hours:[6,10], cost:'本机开源 Go 工具链。',
    },
    cpp_modern: {
      title:'实现现代 C++ RAII 线程池与内存安全验证', prerequisites:[],
      steps:['基于 C++17 标准实现支持任务队列与 `std::future` 返回值的固定/动态线程池。','使用智能指针与移动语义消除裸指针泄漏，编写高频并发压测程序。','开启 `-fsanitize=address,thread` 编译验证零内存越界与竞态。'],
      tools:'GCC/Clang (C++17)、CMake、ASan/TSan', resource:['cppreference','https://en.cppreference.com/w/'],
      deliverable:'CMake 工程源码、ASan/TSan 零报错日志与吞吐测试表', criteria:['开启 AddressSanitizer 与 ThreadSanitizer 连续压测无报错。','对比单线程与多线程耗时曲线。'],
      hours:[6,10], cost:'本机开源 C++ 工具链。',
    },
    redis: {
      title:'用 Redis + Lua 实现防超卖分布式锁与缓存击穿演练', prerequisites:[],
      steps:['搭建本地 Redis 实例，编写 Lua 原子脚本实现令牌桶限流或库存防超卖扣减。','构造热点 Key 突然失效并发场景，分别测试无防护与逻辑过期/互斥锁方案的 DB 穿透率。','记录压测前后 QPS 与数据库请求数对照表。'],
      tools:'Redis、Python/Java/Go、压测脚本', resource:['Redis 官方文档','https://redis.io/docs/latest/'],
      deliverable:'Lua 脚本、压测脚本与击穿对比实测报告', criteria:['100 并发抢购下库存零超卖且幂等校验通过。','提供击穿前后数据库命中次数对比。'],
      hours:[4,8], cost:'本机 Redis/Docker 环境。',
    },
    mq_kafka: {
      title:'搭建 Kafka/RabbitMQ 异步削峰与消费幂等验证管线', prerequisites:[],
      steps:['用 Docker Compose 启动单节点消息队列与消费者服务，定义消息结构与幂等 Key。','模拟消费者崩溃重启与消息重复投递场景，验证手动 ACK 与死信队列兜底。','对比同步写库与消息队列削峰在突发流量下的响应延迟。'],
      tools:'Docker Compose、Kafka/RabbitMQ', resource:['Apache Kafka 文档','https://kafka.apache.org/documentation/'],
      deliverable:'Compose 编排、生产者/消费者源码与重复消费防重实录', criteria:['重复投递同一消息 3 次最终业务状态仅生效 1 次。','死信队列能捕获异常消息并保留排查日志。'],
      hours:[5,9], cost:'本机 Docker 环境。',
    },
    cloud_k8s: {
      title:'基于 Docker + CI/CD 跑通容器编排与零停机升级', prerequisites:['linux_deploy'],
      steps:['为前后端或微服务编写多阶段构建 Dockerfile，将镜像体积压缩至最小。','编写 GitHub Actions 或本地脚本自动执行单测、构建镜像与健康检查验证。','在本地 Kind/k3s 或 Compose 下演练滚动更新与探针就绪检查。'],
      tools:'Docker、Kubernetes (Kind/k3s)、GitHub Actions', resource:['Kubernetes 官方文档','https://kubernetes.io/docs/home/'],
      deliverable:'Dockerfile、K8s/CI 配置文件与滚动发布验证记录', criteria:['代码提交或脚本触发可自动完成构建与测试验证。','包含就绪探针配置与失败回滚说明。'],
      hours:[5,9], cost:'本机开源容器工具链。',
    },
    computer_vision: {
      title:'完成 YOLOv8/OpenCV 视觉检测与 ONNX 推理加速实测', prerequisites:['python'],
      steps:['选取公开工业缺陷或交通目标小数据集，完成标注检查与训练/验证切分。','训练基线检测模型并导出为 ONNX 格式，对比 PyTorch 原生与 ONNX Runtime 推理延迟。','统计 mAP 与至少 3 张典型误检/漏检边界样例分析。'],
      tools:'Python、PyTorch、OpenCV、ONNX Runtime', resource:['OpenCV 官方文档','https://docs.opencv.org/4.x/'],
      deliverable:'训练与导出脚本、推理耗时对比表与 Badcase 截图', criteria:['可一键运行 ONNX 推理输出带框检测图与延迟数据。','明确记录 PyTorch vs ONNX 耗时及误检原因。'],
      hours:[6,11], cost:'本机环境或免费公开 Colab 算力。',
    },
    ros_slam: {
      title:'在 Gazebo 仿真中跑通 ROS2 SLAM 建图与 Nav2 避障', prerequisites:['embedded_c'],
      steps:['搭建 ROS2 Humble 环境与 TurtleBot3/差速小车 Gazebo 仿真世界。','启动 SLAM Toolbox 完成未知室内地图构建，保存栅格地图文件。','配置 Nav2 局部/全局代价地图参数，实测静态与动态障碍物绕行成功率。'],
      tools:'Ubuntu / Docker、ROS2 Humble、Gazebo、RViz2', resource:['ROS2 官方文档','https://docs.ros.org/en/humble/'],
      deliverable:'ROS2 启动包、构建地图产物与 Nav2 调参对比记录', criteria:['无需实体机器人即可在 Gazebo 完整复现建图与导航。','记录两组不同膨胀半径参数对窄道通过率的影响。'],
      hours:[6,12], cost:'本机 Linux/Docker 仿真环境，无需购买底盘。',
    },
    fpga_verilog: {
      title:'手写异步 FIFO + 状态机并完成 Verilator/ModelSim 波形验证', prerequisites:[],
      steps:['使用 Verilog 实现带格雷码同步的异步 FIFO（跨时钟域 CDC）及空满标志逻辑。','编写完备 Testbench，分别覆盖不同读写时钟频率、连续写满与连续读空边界。','导出关键节点时序波形截图，并补充亚稳态与两级触发器打拍说明。'],
      tools:'Verilog、Icarus Verilog / Verilator / GTKWave', resource:['HDLBits 刷题平台','https://hdlbits.01xz.net/'],
      deliverable:'RTL 源码、Testbench 与波形对比截图', criteria:['仿真器跑通跨时钟域异步读写断言零数据丢失。','清晰标注空满标志产生与同步延时波形。'],
      hours:[6,10], cost:'本机开源 Verilog 仿真工具链。',
    },
    ai_agent_workflow: {
      title:'构建多工具协作 Agent 与结构化校验评测闭环', prerequisites:['python'],
      steps:['围绕真实校招或知识检索场景设计至少 2 个外部工具（如检索工具 + 规则校验器）。','实现带 JSON Schema 校验、超限重试与防 Prompt 注入隔离的 Agent 编排链路。','构建 15 条边界测试用例，量化统计工具调用准确率与兜底降级率。'],
      tools:'Python / TypeScript、MCP / LangGraph、千问 API', resource:['MCP 官方规范','https://modelcontextprotocol.io/'],
      deliverable:'可运行 Agent 工程、Schema 契约与 15 条评测对照表', criteria:['恶意指令注入测试能被拦截，Schema 校验 100% 合法。','输出基线对比改进后的工具调用成功率。'],
      hours:[5,9], cost:'复用本机或云端大模型接口。',
    },
    sql_bi: {
      title:'搭建电商/业务指标多维钻取 BI 看板与异动归因手册', prerequisites:['data_analysis'],
      steps:['准备公开电商或金融时序明细数据，定义 GMV、复购率、转化漏斗核心指标口径。','使用 PowerBI / Tableau / Apache Superset 搭建支持日期与品类下钻的交互看板。','模拟某一时段转化暴跌 20%，输出从维度拆解到原因定位的标准化复盘文档。'],
      tools:'Power BI Desktop / Superset / SQL', resource:null,
      deliverable:'看板文件/截图、SQL 取数口径字典与异动归因报告', criteria:['看板各指标与底层 SQL 聚合口径完全核对一致。','附一份可复用的漏斗异常定位 SOP。'],
      hours:[4,8], cost:'免费开源或社区版桌面工具。',
    },
    market_research: {
      title:'完成 10+ 深度用户访谈与竞品矩阵（真实产品作品集）', prerequisites:[],
      steps:['选定一款真实在用产品，设计非引导式访谈提纲并访谈至少 8–10 名真实目标用户。','整理痛点频次统计与 Kano/RICE 需求优先级矩阵。','对比 3 家主流竞品核心交互路径，产出一页纸改版建议原型。'],
      tools:'飞书文档 / Figma / 问卷星', resource:['人人都是产品经理','https://www.woshipm.com/'],
      deliverable:'脱敏访谈纪要、需求优先级表与改版原型对比图', criteria:['每条痛点结论均可回溯至具体受访者原话编号。','竞品对比维度 ≥6 项并明确给出取舍理由。'],
      hours:[6,10], cost:'零成本校内外实操调研。',
    },
    competitive_analysis: {
      title:'撰写商业级 3 强竞品深度拆解与原型优化方案', prerequisites:[],
      steps:['锁定赛道内 3 款标杆产品，从战略定位、核心功能流、商业化变现三层完整拆解。','亲手绘制核心业务流程图与状态机差异对比表。','聚焦 1 个具体体验痛点设计高保真优化方案与预期指标假设。'],
      tools:'Figma / 墨刀 / 飞书文档', resource:['人人都是产品经理','https://www.woshipm.com/'],
      deliverable:'商业级竞品分析作品集 PDF + 核心流程对比图', criteria:['包含真实体验截图对比与可量化的改版验证指标定义。','避免堆砌官网介绍，全部基于亲自走查体验。'],
      hours:[5,9], cost:'零成本公开产品实测。',
    },
    growth_ops: {
      title:'完成垂直账号冷启动 A/B 选题实测与漏斗复盘', prerequisites:[],
      steps:['在小红书/B站/公众号开启或接手一个垂直账号，设定目标人群与核心指标（CTR/完播率）。','针对同一主题设计 2 组不同封面/标题的 A/B 对照内容并实际发布。','收集 7 天真实后台数据，输出归因结论与下一轮迭代策略。'],
      tools:'小红书/B站后台数据、Excel', resource:null,
      deliverable:'公开账号/内容链接、A/B 数据对照表与迭代复盘文档', criteria:['提供真实发布链接与前后两组曝光-点击率数据对比。','明确指出 1 个无效假设与 1 个有效提升动作。'],
      hours:[5,9], cost:'零成本公开自媒体平台实战。',
    },
    financial_modeling: {
      title:'独立搭建真实上市公司三张表配平与 DCF 敏感性模型', prerequisites:[],
      steps:['从巨潮资讯下载目标行业龙头近 3 年真实年报与最新季报数据。','在 Excel 搭建利润表、资产负债表、现金流量表联动预测模型并确保资产=负债+权益严格配平。','加入 WACC 与永续增长率二维敏感性矩阵，撰写 1 页核心投资备忘录。'],
      tools:'Excel、巨潮资讯公告', resource:['巨潮资讯官方公告库','http://www.cninfo.com.cn/'],
      deliverable:'动态配平 Excel 建模文件 + 1 页估值备忘录 PDF', criteria:['修改营收增长率假设时三表自动重算且配平差值为 0。','每一项历史数据标注具体年报页码出处。'],
      hours:[6,10], cost:'零成本公开财报数据。',
    },
  };
  function roadmapHoursOf(skillId,template){
    if(ROADMAP_EXERCISES[skillId]) return ROADMAP_EXERCISES[skillId].hours;
    const hours=template?.estimatedHours;
    return hours?[Math.max(1,Math.floor(hours*0.8)),Math.ceil(hours*1.25)]:[8,16];
  }
  function roadmapTaskOf(gap,context) {
    const exercise=ROADMAP_EXERCISES[gap.skillId];
    const study=selfStudyFor(gap.skillId);
    const rawTemplate=gap.task;
    const rawCourse=rawTemplate&&D.courses.find(item=>item.assignment.upgradeTasks.some(task=>task.id===rawTemplate.id));
    const course=rawCourse&&(!context?.major||rawCourse.major===context.major)?rawCourse:null;
    const template=course?rawTemplate:null;
    const resource=exercise?.resource||LEARNING_RESOURCES[gap.skillId]||(study.officialDoc?[study.officialDoc.label,study.officialDoc.url]:null);
    const title=exercise?.title||study.selfProject?.title||template?.title||'自研「'+gap.skillName+'」工程验证实战项目';
    const deliverable=exercise?.deliverable||study.selfProject?.deliverables?.join('、')||template?.deliverable||'可复现源码/作品链接、验证数据与检查记录';
    const criteria=exercise?.criteria||(template?[template.acceptance,'交付物中可定位本人完成的部分和一条实际验证记录。']:
      ['用独立样例展示该技能的输入、处理与输出。','写清本人贡献、验证步骤及至少一个边界情况。']);
    const hours=exercise?exercise.hours:(gap.hoursRange||roadmapHoursOf(gap.skillId,template));
    const prerequisites=exercise?.prerequisites.map(skillName)||course?.prereq.map(courseName)||[];
    const missingPrerequisites=context?(exercise
      ?exercise.prerequisites.filter(id=>!context.skillStates.has(id)).map(skillName)
      :(course?.prereq||[]).filter(id=>!context.completedCourseIds.includes(id)).map(courseName)):[];
    const weeklyHours=context?.weeklyHours;
    const schedule=weeklyHours?{weeks:hours.map(value=>Math.ceil(value/weeklyHours)),
      twoWeekFit:hours[1]<=weeklyHours*2?'fits':hours[0]<=weeklyHours*2?'possible':'over'}:null;
    return { id:'roadmap-v1:'+gap.skillId, skillId:gap.skillId, skillName:gap.skillName, title, deliverable, criteria, resource,
      selfStudy: study,
      steps:exercise?.steps||['通过 B 站体系课与官方文档夯实核心机制与工程边界。','独立实现「'+deliverable+'」并上传公开仓库/作品链接。','按验收标准自检，记录正常路径与至少一个异常边界实测数据。'],
      prerequisites,missingPrerequisites,schedule,
      tools:exercise?.tools||'按目标岗位 JD 原文技术栈选用开源工具',
      hours,
      timeBasis:exercise?'按自学理解、独立实现与压测验收三个阶段估算。':'自研实战项目的通用工时范围，可按当前基础灵活调整。',
      cost:exercise?.cost||'优先复用 B 站免费公开课与本机开源工具，零额外费用。',
      priority:gap.priority, jobCount:gap.requiredByReqIds.length };
  }
  function roadmapTasksOf(gaps, submissions = {}, profile = null) {
    const context=profile?{major:profile.major||null,weeklyHours:profile.weeklyHours,skillStates:skillStatusMap(profile),completedCourseIds:profile.completedCourseIds}:null;
    const tasks=gaps.filter(gap=>gap.status!=='evidenced'||Object.hasOwn(submissions,'roadmap-v1:'+gap.skillId))
      .map(gap=>({...roadmapTaskOf(gap,context),complete:gap.status==='evidenced'}));
    const fit={fits:0,possible:1,over:2};
    return tasks.sort((a,b)=>Number(a.complete)-Number(b.complete)||Number(GENERIC_SKILL_IDS.has(a.skillId))-Number(GENERIC_SKILL_IDS.has(b.skillId))||
      Number(!!a.missingPrerequisites.length)-Number(!!b.missingPrerequisites.length)||
      (fit[a.schedule?.twoWeekFit]??0)-(fit[b.schedule?.twoWeekFit]??0)||b.priority-a.priority||b.jobCount-a.jobCount);
  }
  function reviewRoadmapEvidence(task, submission) {
    const notes=Array.isArray(submission.notes)?submission.notes:[];
    const criteria=task.criteria.map((text,index)=>({
      text, note:String(notes[index]||'').trim(),
    })).map(criterion=>({...criterion,status:criterion.note?'reported':'missing'}));
    const allReported=criteria.every(criterion=>criterion.status==='reported');
    const link=submission.artifactUrl||'';
    const url=/^https?:\/\//i.test(link)&&URL.canParse(link)?new URL(link):null;
    const hasArtifact=!!url&&!url.username&&!url.password;
    return { criteria, hasArtifact, readyForReview:allReported&&hasArtifact,
      status:allReported&&hasArtifact?'review_ready':criteria.some(criterion=>criterion.note)||hasArtifact?'partial':'missing' };
  }

  /* ---- 逆向目标分析：三态 + 课本专业优先/跨专业兜底 + 作业升级 ---- */
  function recommend(st, name, ownUncompleted, crossUncompleted, completedHere, linkedEvidence, completed) {
    if (st === 'VERIFIED') {
      const titles = linkedEvidence.map((ev) => '「' + ev.title + '」').join('、');
      const note = linkedEvidence.every(hasVerifiedEvidence)
        ? '证据已核验，可直接进有据简历。'
        : '已有证据可进简历，但未核验量化指标仍显示 ' + PLACEHOLDER + '，严禁编造。';
      return note + '关联证据：' + titles + '。';
    }
    if (st === 'LEARNED_UNVERIFIED') {
      if (linkedEvidence.length && !completedHere.length) return '成果已关联此技能。补交作品或可检查的交付物，再确认成果。';
      const names = completedHere.map((id) => '《' + courseName(id) + '》').join('、');
      const c = COURSE_BY_ID.get(completedHere[0]);
      const assignment = c ? c.assignment.title : '期末大作业';
      return '学过无证据：把' + (names || '相关课程') + '作业「' + assignment + '」升级为可核验交付物（见作业升级），即可转为已有证据。';
    }
    if (ownUncompleted.length) {
      const first = ownUncompleted[0];
      const unmet = first.prereq.filter((x) => COURSE_BY_ID.has(x) && !completed.has(x));
      const note = unmet.length === 0 ? '先修已满足，可直接选修' : '需先补先修（' + unmet.map(courseName).join('、') + '）';
      return '尚未学习：优先选修本专业《' + courseName(first.id) + '》（' + note + '），并完成配套作业升级积累证据。';
    }
    if (crossUncompleted.length) {
      const names = crossUncompleted.slice(0, 2).map((c) => '《' + courseName(c.id) + '》').join('、');
      return '本专业培养方案未覆盖「' + name + '」：可跨专业选修 ' + names + '，或通过自学 / 竞赛 / 项目实战补齐并保留可核验交付物。';
    }
    return '课程图谱未覆盖「' + name + '」：通过自学模块、竞赛或项目实战补齐，并保留可核验交付物。';
  }
  function analyzeTargets(p, input) {
    const required = new Map();
    const unrecognized = [];
    const targetReqIds = [];
    const add = (sid, weight, rid, subTag) => {
      const e = required.get(sid) || { maxWeight: 0, reqIds: [], subTags: new Set() };
      e.maxWeight = Math.max(e.maxWeight, weight);
      if (rid && !e.reqIds.includes(rid)) e.reqIds.push(rid);
      if (subTag) e.subTags.add(subTag);
      required.set(sid, e);
    };
    const ids=input.reqIds||[];
    unrecognized.push(...ids.filter(id=>!REQ_BY_ID.has(id)));
    for (const req of distinctPostings(ids.map(id=>REQ_BY_ID.get(id)).filter(Boolean))) {
      targetReqIds.push(req.id);
      for (const s of req.skills) add(s.skillId, s.weight, req.id);
    }
    for (const raw of input.skillIds || []) {
      if (SKILL_BY_ID.has(raw)) { add(raw, 0.5, null); continue; }
      const n = normalizeSkill(raw);
      if (!n) { unrecognized.push(raw); continue; }
      add(n.skillId, 0.5, null, n.subTag);
    }
    if (input.jdText && input.jdText.trim())
      for (const n of extractSkillsFromText(input.jdText)) add(n.skillId, 0.5, null, n.subTag);

    const status = skillStatusMap(p);
    const completed = new Set(p.completedCourseIds);
    const ownCourses = coursesOfMajor(p.major);
    const skills = [];
    for (const [sid, req] of required) {
      const st = STATUS_MAP[status.get(sid) || 'not_learned'];
      const teaching = D.courses.filter((c) => c.teaches.includes(sid));
      const completedHere = teaching.filter((c) => completed.has(c.id)).map((c) => c.id);
      const linkedEvidence = p.evidences.filter((ev) => ev.skillIds.includes(sid));
      const ownUncompleted = ownCourses.filter((c) => c.teaches.includes(sid) && !completed.has(c.id));
      const crossUncompleted = teaching.filter((c) => c.major !== p.major && !completed.has(c.id));
      skills.push({ skillId: sid, skillName: skillName(sid), status: st, maxWeight: req.maxWeight,
        requiredByReqIds: req.reqIds, subTags: [...req.subTags],
        teachingCourseIds: teaching.map((c) => c.id), completedCourseIds: completedHere,
        evidenceIds: linkedEvidence.map((ev) => ev.id),
        evidenceVerified: linkedEvidence.some(hasVerifiedEvidence),
        recommendedCourseIds: st === 'UNLEARNED' ? [...ownUncompleted.map((c) => c.id), ...crossUncompleted.map((c) => c.id)] : [],
        upgradeCourseIds: st === 'LEARNED_UNVERIFIED' ? completedHere : [],
        recommendation: recommend(st, skillName(sid), ownUncompleted, crossUncompleted, completedHere, linkedEvidence, completed) });
    }
    const order = { UNLEARNED: 0, LEARNED_UNVERIFIED: 1, VERIFIED: 2 };
    skills.sort((a, b) => order[a.status] - order[b.status] || b.maxWeight - a.maxWeight);
    return { targetReqIds, skills, unrecognized };
  }

  /* ---- Kahn 拓扑排序（已修视为满足先修） ---- */
  const SEMESTER_INDEX = { '大一上': 1, '大一下': 2, '大二上': 3, '大二下': 4, '大三上': 5, '大三下': 6, '大四上': 7, '大四下': 8 };
  const semesterOf = (id) => SEMESTER_INDEX[(COURSE_BY_ID.get(id) || {}).semester] || 99;
  function topoSortCourses(major, completedIds) {
    const courses = coursesOfMajor(major);
    const completed = new Set(completedIds);
    const inDegree = new Map(), dependents = new Map();
    for (const c of courses) {
      const unmet = c.prereq.filter((x) => !completed.has(x) && COURSE_BY_ID.has(x));
      inDegree.set(c.id, unmet.length);
      for (const x of unmet) { const l = dependents.get(x) || []; l.push(c.id); dependents.set(x, l); }
    }
    const queue = courses.filter((c) => !completed.has(c.id) && (inDegree.get(c.id) || 0) === 0)
      .sort((a, b) => semesterOf(a.id) - semesterOf(b.id) || a.id.localeCompare(b.id)).map((c) => c.id);
    const order = [];
    while (queue.length) {
      const id = queue.shift();
      order.push(id);
      for (const dep of dependents.get(id) || []) {
        const next = (inDegree.get(dep) || 1) - 1;
        inDegree.set(dep, next);
        if (next === 0) { queue.push(dep); queue.sort((a, b) => semesterOf(a) - semesterOf(b) || a.localeCompare(b)); }
      }
    }
    const remaining = courses.filter((c) => !completed.has(c.id)).map((c) => c.id);
    const readyNow = courses.filter((c) => !completed.has(c.id) && c.prereq.every((x) => completed.has(x))).map((c) => c.id);
    return { order, completed: courses.filter((c) => completed.has(c.id)).map((c) => c.id), remaining, readyNow, blocked: remaining.filter((id) => !readyNow.includes(id)) };
  }

  /* ---- 作业升级（工时来自精标模板，周数确定性推出） ---- */
  function titleAffinity(text, title) {
    for (let i = 0; i + 4 <= title.length; i++) if (text.includes(title.slice(i, i + 4))) return 3;
    return 0;
  }
  function matchCourseByText(p, text) {
    if (!text.trim()) return null;
    const found = extractSkillsFromText(text);
    const courses = coursesOfMajor(p.major);
    if (!found.length) { const c = courses.find((c) => text.includes(c.name) || text.includes(c.assignment.title)); return c ? c.id : null; }
    const wanted = new Set(found.map((f) => f.skillId));
    let best = null;
    for (const c of courses) {
      const descSkills = new Set(extractSkillsFromText(c.assignment.description).map((s) => s.skillId));
      const score = c.teaches.filter((s) => wanted.has(s)).length + titleAffinity(text, c.assignment.title) +
        [...wanted].filter((s) => descSkills.has(s)).length + (text.includes(c.name) ? 2 : 0);
      if (score > 0 && (!best || score > best.score)) best = { id: c.id, score };
    }
    return best ? best.id : null;
  }
  function buildUpgradePlan(p, courseId, sourceText, gaps) {
    const resolvedId = courseId || matchCourseByText(p, sourceText);
    if (!resolvedId) return null;
    const course = COURSE_BY_ID.get(resolvedId);
    if (!course) return null;
    const gapSkills = new Set(gaps.filter((g) => g.status !== 'evidenced').map((g) => g.skillId));
    const tasks = [...course.assignment.upgradeTasks].sort((a, b) =>
      (gapSkills.has(a.skillId) ? 0 : 1) - (gapSkills.has(b.skillId) ? 0 : 1) || b.estimatedHours - a.estimatedHours);
    const totalHours = tasks.reduce((s, t) => s + t.estimatedHours, 0);
    const weeklyHours = Math.max(p.weeklyHours, 1);
    const weeksNeeded = Math.ceil(totalHours / weeklyHours);
    return { id: 'plan_' + course.id, courseId: course.id, assignmentTitle: course.assignment.title, sourceText, tasks,
      totalHours, weeklyHours, weeksNeeded, fitsBudget: weeksNeeded <= 8, mode: 'deterministic',
      evidenceOutputs: tasks.map((t) => ({ evidenceId: 'ev_plan_' + course.id + '_' + t.id, title: t.deliverable, skillIds: [t.skillId], verified: false })) };
  }

  /* ---- 有据简历：每条绑定 evidenceId，未核验量化一律占位符 ---- */
  function buildGroundedBullets(p, targetReqId) {
    const reqSkills = new Set(((REQ_BY_ID.get(targetReqId || '') || {}).skills || []).map((s) => s.skillId));
    const bullets = p.evidences.filter(ev => verificationOf(ev) !== 'rejected').map((ev) => {
      const placeholders = [];
      const clauses = (ev.metrics || []).map((m) => {
        if (m.verified && m.value != null) return m.label + ' ' + m.value;
        const phrase = m.label + ' ' + PLACEHOLDER;
        placeholders.push(phrase);
        return phrase;
      });
      const text = ev.title + '：' + ev.description + (clauses.length ? ' ' + clauses.join('；') + '。' : '');
      const fullyVerified = hasVerifiedEvidence(ev) && (ev.metrics || []).every((m) => m.verified && m.value != null);
      return { id: 'bullet_' + ev.id, text, evidenceId: ev.id, courseId: ev.courseId, verified: fullyVerified, placeholders, targetReqId };
    });
    if (!reqSkills.size) return bullets;
    const relevance = (b) => { const ev = p.evidences.find((e) => e.id === b.evidenceId); return (ev ? ev.skillIds : []).filter((s) => reqSkills.has(s)).length; };
    return bullets.sort((a, b) => relevance(b) - relevance(a));
  }

  /* ---- 粘贴 JD 确定性解析 ---- */
  const DELIVERABLE_RULES = [
    { re: /github|repo|开源|代码仓库|gitlab/i, label: '可运行代码仓库（GitHub Repo + README）' },
    { re: /测试报告|单元测试|集成测试|压测/, label: '测试报告（用例 + 覆盖率）' },
    { re: /看板|可视化|dashboard|报表/i, label: '数据分析看板' },
    { re: /作品集|作品|demo|演示/i, label: '作品集 / 可演示 Demo' },
    { re: /研究报告|分析报告|调研报告|报告/, label: '分析 / 研究报告' },
    { re: /访谈|调研|问卷|用户研究/, label: '真实访谈 / 调研记录' },
    { re: /论文|发表|期刊|会议/, label: '论文 / 发表记录' },
    { re: /专利/, label: '专利' },
    { re: /竞赛|获奖|奖项|大赛/, label: '竞赛获奖证明' },
    { re: /实习证明|实习经历|实习/, label: '实习证明' },
    { re: /证书|资格证|持证/, label: '资格证书' },
  ];
  const TITLE_HINT = /工程师|经理|专员|岗位|实习|研究|分析|运营|开发|教师|公务员|选调|设计师|算法|产品|财务|审计|咨询|编辑|策划/;
  function extractJobTitle(text) {
    const labeled = text.match(/(?:岗位名称|岗位|职位|招聘岗位)\s*[:：]\s*([^\n，,。;；]{2,40})/);
    if (labeled) return labeled[1].trim();
    const firstLine = text.split(/\r?\n/).map((l) => l.trim()).find((l) => l.length > 0);
    if (firstLine && TITLE_HINT.test(firstLine) && firstLine.length <= 40) return firstLine;
    const hinted = text.match(/([^\n，,。;；]{0,16}(?:工程师|经理|专员|实习生|研究员|分析师|运营|开发|教师|设计师))[^\n，,。;；]{0,8}/);
    if (hinted) return hinted[1].trim().slice(0, 40);
    return '自定义岗位（粘贴 JD）';
  }
  function extractGates(text) {
    const gates = [], seen = new Set();
    const push = (type, label, raw) => { const k = type + '|' + label; if (seen.has(k)) return; seen.add(k); gates.push({ type, label, raw: raw.trim().slice(0, 80) }); };
    for (const m of text.matchAll(/(202[4-9])\s*届/g)) push('graduation', m[1] + '届', m[0]);
    for (const m of text.matchAll(/(?:^|[^\d])(2[5-9])\s*届/g)) push('graduation', '20' + m[1] + '届', m[0]);
    for (const m of text.matchAll(/(?:学历|要求|具备)?\s*(本科|硕士|研究生|大专|博士)(?:及以上|以上|学历)?/g)) push('degree', m[1], m[0]);
    for (const m of text.matchAll(/(?:均分|绩点|GPA)\s*(?:≥|>=|不低于|要求|达到)?\s*(\d{2,3})/gi)) push('gpa', '均分≥' + m[1], m[0]);
    for (const m of text.matchAll(/前\s*(\d{1,2})\s*%/g)) push('rank', '排名前' + m[1] + '%', m[0]);
    for (const m of text.matchAll(/(英语四级|CET-?4|CET-?6|英语六级|雅思\s*\d?\.?\d?|托福\s*\d{2,3}|专四|专八)/gi)) push('english', m[1], m[0]);
    for (const m of text.matchAll(/(中共党员|党员|学生干部|应届|往届|实习经历|工作经验)/g)) push('other', m[1], m[0]);
    return gates;
  }
  function extractHardGateObject(text, existing = {}) {
    const raw = String(text || '');
    const gate = {
      graduationYears: [...(existing.graduationYears || [])],
      minDegree: existing.minDegree ?? null,
      minGpaPercent: existing.minGpaPercent ?? null,
      maxRankPercent: existing.maxRankPercent ?? null,
      englishRequirement: existing.englishRequirement ?? null,
      otherGates: [...(existing.otherGates || [])],
    };
    if (!gate.graduationYears.length) {
      const years = new Set();
      for (const m of raw.matchAll(/(202[5-9])\s*(?:届|毕业生|应届)/g)) years.add(Number(m[1]));
      for (const m of raw.matchAll(/(?:^|[^\d])(2[5-9])\s*届/g)) years.add(Number('20' + m[1]));
      for (const m of raw.matchAll(/毕业时间[^。\n；;]{0,16}(202[5-9])/g)) years.add(Number(m[1]));
      if (years.size) gate.graduationYears = [...years].sort((a, b) => a - b);
    }
    if (!gate.minDegree) {
      const degMap = { '大专': 'associate', '专科': 'associate', '本科': 'bachelor', '大学本科': 'bachelor', '学士': 'bachelor', '硕士': 'master', '研究生': 'master', '博士': 'phd' };
      const rank = { associate: 1, bachelor: 2, master: 3, phd: 4 };
      const clauses = raw.split(/[\r\n。；;]+/).filter(line => !/优先|加分|更佳/.test(line) || /本科及以上|大专及以上/.test(line));
      let minRank = Infinity, picked = null;
      for (const line of clauses) {
        for (const m of line.matchAll(/(大专|专科|大学本科|本科|硕士|研究生|博士)(?:及以上|以上|或以上)?(?:学历)?/g)) {
          const id = degMap[m[1]];
          if (id && rank[id] < minRank) { minRank = rank[id]; picked = id; }
        }
      }
      if (picked) gate.minDegree = picked;
    }
    if (!gate.englishRequirement) {
      const eng = raw.match(/(CET-?[46]|英语[四六]级|雅思\s*\d(?:\.\d)?|托福\s*\d{2,3}|英语流利|英文读写流利)/i);
      if (eng) gate.englishRequirement = eng[1].trim();
    }
    return gate;
  }
  function extractDeliverables(text) {
    const out = [];
    for (const r of DELIVERABLE_RULES) if (r.re.test(text) && !out.includes(r.label)) out.push(r.label);
    return out.length ? out : ['可核验的项目交付物（README + 成果文件）'];
  }
  function parseJdCore(p, text) {
    const lower = text.toLowerCase();
    const normalized = extractSkillsFromText(text);
    const bySkill = new Map();
    for (const n of normalized) {
      const freq = countOccurrences(lower, n.matchedAlias);
      const weight = round2(clamp(0.4 + 0.15 * Math.max(0, freq - 1), 0.4, 1));
      const e = bySkill.get(n.skillId) || { weight: 0, subTags: new Set() };
      e.weight = Math.max(e.weight, weight);
      if (n.subTag) e.subTags.add(n.subTag);
      bySkill.set(n.skillId, e);
    }
    const skills = [...bySkill.entries()].map(([sid, e]) => ({ skillId: sid, skillName: skillName(sid), subTags: [...e.subTags], weight: e.weight, status: reverseStatusOf(p, sid) }))
      .sort((a, b) => b.weight - a.weight);
    const analysis = analyzeTargets(p, { jdText: text });
    const verifiedCount = analysis.skills.filter((s) => s.status === 'VERIFIED').length;
    const unverifiedCount = analysis.skills.filter((s) => s.status === 'LEARNED_UNVERIFIED').length;
    const unlearnedCount = analysis.skills.filter((s) => s.status === 'UNLEARNED').length;
    const topGaps = analysis.skills.filter((s) => s.status !== 'VERIFIED').slice(0, 3).map((s) => s.skillName + '（' + STATUS_LABEL[s.status] + '）');
    const jobTitle = extractJobTitle(text);
    return { jobTitle, hardGates: extractGates(text), skills, deliverables: extractDeliverables(text),
      analysis, verifiedCount, unverifiedCount, unlearnedCount, topGaps,
      coverageNote: 'JD 归一化出 ' + skills.length + ' 项技能：' + verifiedCount + ' 项已有证据 / ' + unverifiedCount + ' 项学过待验证 / ' + unlearnedCount + ' 项尚未学习。',
      summary: jobTitle + '：匹配 ' + skills.length + ' 项技能，' + verifiedCount + ' 项已有证据，优先补齐 ' + (topGaps[0] || '关键缺口') + '。',
      unrecognized: analysis.unrecognized };
  }

  /* ---- 竞赛需求种子（A 级官网，能力要求为精标基准模型） ---- */
  const V = '2026-11-18';
  const cite = (sourceName, sourceUrl, tier) => ({ sourceName, sourceUrl, publishDate: V, verifiedDate: V, trustTier: tier || 'A_OFFICIAL' });
  const COMPETITIONS = [
    { id: 'comp_lanqiao', kind: 'competition', title: '蓝桥杯（软件类 / Python / Java / C++）', org: '工业和信息化部人才交流中心', category: '程序设计竞赛',
      majors: ['cs', 'mat_mech'], paths: ['job', 'baoyan'], hardGate: { graduationYears: [], minDegree: null, minGpaPercent: null, maxRankPercent: null, englishRequirement: null, otherGates: ['个人赛，按省赛 / 国赛分级'] },
      skills: [{ skillId: 'programming_basics', weight: 0.3 }, { skillId: 'data_structures', weight: 0.3 }, { skillId: 'algorithms', weight: 0.3 }, { skillId: 'python', weight: 0.1 }],
      bonusEvidenceTypes: ['省赛 / 国赛获奖证书', '在线判题通过记录'], isBenchmarkModel: true, snapshotDate: V, citation: cite('蓝桥杯大赛官网', 'https://dasai.lanqiao.cn') },
    { id: 'comp_acm', kind: 'competition', title: 'ACM-ICPC / CCPC 程序设计竞赛', org: 'ICPC 基金会 / 中国计算机学会', category: '程序设计竞赛',
      majors: ['cs'], paths: ['job', 'baoyan'], hardGate: { graduationYears: [], minDegree: null, minGpaPercent: null, maxRankPercent: null, englishRequirement: null, otherGates: ['3 人组队，校内选拔'] },
      skills: [{ skillId: 'algorithms', weight: 0.4 }, { skillId: 'data_structures', weight: 0.35 }, { skillId: 'programming_basics', weight: 0.15 }, { skillId: 'teamwork_comm', weight: 0.1 }],
      bonusEvidenceTypes: ['区域赛奖牌', 'Codeforces / 洛谷 rating 与题解'], isBenchmarkModel: true, snapshotDate: V, citation: cite('ICPC 官方 / 洛谷', 'https://icpc.global') },
    { id: 'comp_mcm', kind: 'competition', title: '全国大学生数学建模竞赛（国赛）/ MCM', org: '中国工业与应用数学学会 / COMAP', category: '数学建模',
      majors: ['cs', 'econ', 'mat_mech'], paths: ['job', 'baoyan', 'abroad'], hardGate: { graduationYears: [], minDegree: null, minGpaPercent: null, maxRankPercent: null, englishRequirement: null, otherGates: ['3 人组队，9 月国赛 / 2 月美赛'] },
      skills: [{ skillId: 'statistics', weight: 0.25 }, { skillId: 'data_analysis', weight: 0.25 }, { skillId: 'python', weight: 0.2 }, { skillId: 'research_writing', weight: 0.15 }, { skillId: 'teamwork_comm', weight: 0.15 }],
      bonusEvidenceTypes: ['获奖论文', '可复现代码与数据'], isBenchmarkModel: true, snapshotDate: V, citation: cite('全国大学生数学建模竞赛官网', 'https://www.mcm.edu.cn') },
    { id: 'comp_hulianwang', kind: 'competition', title: '中国国际大学生创新大赛（互联网+）', org: '教育部', category: '创新创业',
      majors: ['cs', 'econ', 'chinese', 'mat_mech'], paths: ['job', 'baoyan'], hardGate: { graduationYears: [], minDegree: null, minGpaPercent: null, maxRankPercent: null, englishRequirement: null, otherGates: ['团队项目，需商业计划书 / 路演'] },
      skills: [{ skillId: 'project_mgmt', weight: 0.25 }, { skillId: 'market_research', weight: 0.2 }, { skillId: 'logic_expression', weight: 0.2 }, { skillId: 'teamwork_comm', weight: 0.2 }, { skillId: 'business_analysis', weight: 0.15 }],
      bonusEvidenceTypes: ['商业计划书', '路演视频 / 获奖证明'], isBenchmarkModel: true, snapshotDate: V, citation: cite('全国大学生创业服务网', 'https://cy.ncss.cn') },
    { id: 'comp_tiaozhanbei', kind: 'competition', title: '挑战杯（课外学术科技 / 创业计划）', org: '共青团中央 / 中国科协', category: '学术科技',
      majors: ['cs', 'econ', 'chinese', 'mat_mech'], paths: ['baoyan', 'job'], hardGate: { graduationYears: [], minDegree: null, minGpaPercent: null, maxRankPercent: null, englishRequirement: null, otherGates: ['作品申报，校赛 / 省赛 / 国赛'] },
      skills: [{ skillId: 'research_writing', weight: 0.3 }, { skillId: 'data_analysis', weight: 0.2 }, { skillId: 'logic_expression', weight: 0.2 }, { skillId: 'project_mgmt', weight: 0.15 }, { skillId: 'teamwork_comm', weight: 0.15 }],
      bonusEvidenceTypes: ['学术作品 / 调查报告', '获奖证明'], isBenchmarkModel: true, snapshotDate: V, citation: cite('挑战杯官网', 'https://www.tiaozhanbei.net') },
    { id: 'comp_softcup', kind: 'competition', title: '中国软件杯大学生软件设计大赛', org: '工业和信息化部 / 教育部', category: '软件设计',
      majors: ['cs'], paths: ['job', 'baoyan'], hardGate: { graduationYears: [], minDegree: null, minGpaPercent: null, maxRankPercent: null, englishRequirement: null, otherGates: ['团队作品，企业命题'] },
      skills: [{ skillId: 'spring_boot', weight: 0.25 }, { skillId: 'web_frontend', weight: 0.2 }, { skillId: 'sql_rdbms', weight: 0.2 }, { skillId: 'api_design', weight: 0.15 }, { skillId: 'git_collab', weight: 0.1 }, { skillId: 'teamwork_comm', weight: 0.1 }],
      bonusEvidenceTypes: ['可运行作品 + 源码', '获奖证书'], isBenchmarkModel: true, snapshotDate: V, citation: cite('中国软件杯官网', 'https://www.cnsoftbei.com') },
    { id: 'comp_daguangsai', kind: 'competition', title: '全国大学生广告艺术大赛（大广赛）', org: '中国高等教育学会', category: '文科·创意传播',
      majors: ['chinese', 'econ'], paths: ['job', 'baoyan'], hardGate: { graduationYears: [], minDegree: null, minGpaPercent: null, maxRankPercent: null, englishRequirement: null, otherGates: ['命题创作，平面 / 视频 / 文案 / 策划'] },
      skills: [{ skillId: 'copywriting', weight: 0.3 }, { skillId: 'new_media_ops', weight: 0.25 }, { skillId: 'video_editing', weight: 0.2 }, { skillId: 'content_ops', weight: 0.15 }, { skillId: 'logic_expression', weight: 0.1 }],
      bonusEvidenceTypes: ['参赛作品链接', '获奖证明'], isBenchmarkModel: true, snapshotDate: V, citation: cite('大广赛官网', 'https://www.sun-ada.net') },
    { id: 'comp_jingdian', kind: 'competition', title: '中华经典诵写讲大赛', org: '教育部 / 国家语委', category: '文科·语言文化',
      majors: ['chinese'], paths: ['job', 'baoyan', 'civil_service'], hardGate: { graduationYears: [], minDegree: null, minGpaPercent: null, maxRankPercent: null, englishRequirement: null, otherGates: ['诵读 / 书写 / 讲解 / 篆刻'] },
      skills: [{ skillId: 'language_norm', weight: 0.3 }, { skillId: 'logic_expression', weight: 0.3 }, { skillId: 'official_writing', weight: 0.2 }, { skillId: 'teaching_design', weight: 0.2 }],
      bonusEvidenceTypes: ['参赛视频 / 作品', '获奖证明'], isBenchmarkModel: true, snapshotDate: V, citation: cite('中华经典诵写讲大赛官网', 'https://jingdian.ysyz.edu.cn') },
  ];
  /* ---- 来源注册表（A 官网公开接口定时刷新；遵守 robots·限速≥2000ms·条件 GET） ---- */
  const SOURCES = [
    { id: 'src_tencent', sourceName: '腾讯招聘（2027 届校招）', sourceUrl: 'https://join.qq.com', publishDate: V, verifiedDate: V, trustTier: 'A_OFFICIAL', category: '互联网/AI', fetch: { mode: 'json_api', endpoint: 'https://join.qq.com/api/v1/position/searchPosition', minIntervalMs: 2000 }, hash: null, lastStatus: 'frozen_snapshot' },
    { id: 'src_bytedance', sourceName: '字节跳动招聘', sourceUrl: 'https://jobs.bytedance.com', publishDate: V, verifiedDate: V, trustTier: 'A_OFFICIAL', category: '互联网/AI', fetch: { mode: 'json_api', endpoint: 'https://jobs.bytedance.com/api/v1/search/job/posts', minIntervalMs: 2000 }, hash: null, lastStatus: 'frozen_snapshot' },
    { id: 'src_alibaba', sourceName: '阿里巴巴集团招聘', sourceUrl: 'https://talent.alibaba.com', publishDate: V, verifiedDate: V, trustTier: 'A_OFFICIAL', category: '互联网/AI', fetch: { mode: 'html', endpoint: 'https://talent.alibaba.com/off-campus', minIntervalMs: 2000 }, hash: null, lastStatus: 'frozen_snapshot' },
    { id: 'src_huawei', sourceName: '华为招聘', sourceUrl: 'https://career.huawei.com', publishDate: V, verifiedDate: V, trustTier: 'A_OFFICIAL', category: '智能硬件/制造', fetch: { mode: 'json_api', endpoint: 'https://career.huawei.com/reccampportal/services/portal/portalpub/getJobList', minIntervalMs: 2000 }, hash: null, lastStatus: 'frozen_snapshot' },
    { id: 'src_ncss', sourceName: '教育部 24365 国家大学生就业服务平台', sourceUrl: 'https://www.ncss.cn', publishDate: V, verifiedDate: V, trustTier: 'A_OFFICIAL', category: '综合平台', fetch: { mode: 'html', endpoint: 'https://www.ncss.cn', minIntervalMs: 2000 }, hash: null, lastStatus: 'frozen_snapshot' },
    { id: 'src_jobradar', sourceName: 'JobRadar 合规招聘快照（开源聚合）', sourceUrl: 'https://github.com/lijiaqi-AI-Product-Manager/job_radar', publishDate: V, verifiedDate: V, trustTier: 'B_EXPERIENCE', category: '综合平台', fetch: { mode: 'sqlite_snapshot', endpoint: 'https://github.com/lijiaqi-AI-Product-Manager/job_radar/releases/tag/data-latest', minIntervalMs: 0 }, hash: null, lastStatus: 'frozen_snapshot', note: 'MIT 开源合规聚合：只访问公开可读内容，不绕过登录/验证码/风控；保留岗位原始链接与发布时间。官网/ATS 渠道岗位标 A 级、高校就业网聚合标 B 级；薪资/福利/实习周期仅取 JD 明示，未写留空，绝不臆造。' },
  ];

  /* ---- 大厂官网入口种子：聚合自用户提供的《27届校招秋招实习内推合集》（腾讯文档，guest 可读，2026-11-19 提取）。
   * 众包内推合集本身为 B 级聚合来源；下列各公司官方招聘入口为 A 级。已去除内推码 / 分享参数，仅保留官方入口。
   * 这些是「来源/入口」而非具体岗位 JD——不臆造技能与门槛；具体岗位 JD 由官网公开接口真实抓取（A 级），入口供溯源与生产刷新。 ---- */
  const DOC_V = '2026-11-19';
  const DOC_NOTE = '官网招聘入口·滚动更新；聚合自用户提供的 27 届校招内推合集（腾讯文档），已去除内推 / 分享参数。';
  const SOURCE_PROVENANCE = { name: '27届校招秋招实习内推合集（欢迎大家分享！）', url: 'https://docs.qq.com/smartsheet/DY3pHYkNvb0ZRSHdi?tab=BB08J2', trustTier: 'B_EXPERIENCE', accessedDate: DOC_V, note: '众包内推合集（含个人内推码），作为官网入口聚合来源；具体岗位以各公司官网为准，不臆造技能 / 门槛 / 日期。' };
  const portal = (id, sourceName, sourceUrl, category) => ({ id, sourceName, sourceUrl, publishDate: DOC_V, verifiedDate: DOC_V, trustTier: 'A_OFFICIAL', category, fetch: { mode: 'html', endpoint: sourceUrl, minIntervalMs: 2000 }, hash: null, lastStatus: 'frozen_snapshot', note: DOC_NOTE });
  const PORTALS = [
    portal('src_meituan', '美团招聘', 'https://zhaopin.meituan.com', '互联网/AI'),
    portal('src_jd', '京东校招', 'https://campus.jd.com', '互联网/AI'),
    portal('src_netease', '网易互联网校招', 'https://campus.163.com', '互联网/AI'),
    portal('src_kuaishou', '快手校招', 'https://campus.kuaishou.cn', '互联网/AI'),
    portal('src_bilibili', '哔哩哔哩招聘', 'https://jobs.bilibili.com', '互联网/AI'),
    portal('src_xiaohongshu', '小红书招聘', 'https://job.xiaohongshu.com', '互联网/AI'),
    portal('src_antgroup', '蚂蚁集团招聘', 'https://hrrecommend.antgroup.com', '互联网/AI'),
    portal('src_didi', '滴滴招聘', 'https://app.mokahr.com/campus_apply/didiglobal/96064', '互联网/AI'),
    portal('src_iflytek', '科大讯飞招聘', 'https://iflytek.zhiye.com', '互联网/AI'),
    portal('src_pdd', '拼多多招聘', 'https://careers.pddglobalhr.com', '互联网/AI'),
    portal('src_tme', '腾讯音乐招聘', 'https://join.tencentmusic.com', '互联网/AI'),
    portal('src_ctrip', '携程招聘', 'https://careers.ctrip.com', '互联网/AI'),
    portal('src_lenovo', '联想校招', 'https://talent.lenovo.com.cn', '互联网/AI'),
    portal('src_10jqka', '同花顺校招', 'https://campus.10jqka.com.cn', '互联网/AI'),
    portal('src_eastmoney', '东方财富招聘', 'https://app.mokahr.com/campus_apply/eastmoney/92400', '互联网/AI'),
    portal('src_wind', '万得 Wind 招聘', 'https://www.wind.com.cn', '互联网/AI'),
    portal('src_360', '360 校招', 'https://360campus.zhiye.com', '互联网/AI'),
    portal('src_wps', '金山办公 WPS 招聘', 'https://app.mokahr.com/campus-recruitment/wps/41436', '互联网/AI'),
    portal('src_poizon', '得物招聘', 'https://poizon.jobs.feishu.cn', '互联网/AI'),
    portal('src_jtexpress', '极兔速递招聘', 'https://jtexpress.jobs.feishu.cn', '互联网/AI'),
    portal('src_zuoyebang', '作业帮招聘', 'https://app.mokahr.com/campus_apply/zuoyebang/39595', '互联网/AI'),
    portal('src_huolala', '货拉拉招聘', 'https://app.mokahr.com/campus-recruitment/huolalahr/98660', '互联网/AI'),
    portal('src_glodon', '广联达招聘', 'https://app.mokahr.com/campus-recruitment/glodon/91966', '互联网/AI'),
    portal('src_intsig', '合合信息招聘', 'https://intsig.zhiye.com', '互联网/AI'),
    portal('src_wondershare', '万兴科技招聘', 'https://wondersharecampus.zhiye.com', '互联网/AI'),
    portal('src_yealink', '亿联网络招聘', 'https://yealink.zhiye.com', '互联网/AI'),
    portal('src_iwhalecloud', '浩鲸科技招聘', 'https://iwhalecloud1.zhiye.com', '互联网/AI'),
    portal('src_qunhe', '群核科技（酷家乐）招聘', 'https://app.mokahr.com/campus_apply/qunhemail/2832', '互联网/AI'),
    portal('src_oppo', 'OPPO 校招', 'https://careers.oppo.com', '智能硬件/制造'),
    portal('src_vivo', 'vivo 校招', 'https://hr-campus.vivo.com', '智能硬件/制造'),
    portal('src_tplink', 'TP-Link 普联招聘', 'https://join.tplinkglobal.com', '智能硬件/制造'),
    portal('src_haier', '海尔招聘', 'https://maker.haier.net', '智能硬件/制造'),
    portal('src_cvte', 'CVTE 视源股份招聘', 'https://campus.cvte.com', '智能硬件/制造'),
    portal('src_anker', '安克创新招聘', 'https://anker-in.jobs.feishu.cn', '智能硬件/制造'),
    portal('src_bosch', '博世招聘', 'https://app.mokahr.com/campus_apply/bosch/151492', '智能硬件/制造'),
    portal('src_shein', 'SHEIN 招聘', 'https://app.mokahr.com/campus_apply/shein/2932', '智能硬件/制造'),
    portal('src_cambricon', '寒武纪招聘', 'https://app.mokahr.com/m/recommendation-apply/cambricon/46261', '智能硬件/制造'),
    portal('src_deeproute', '元戎启行招聘', 'https://app.mokahr.com/social-recruitment/deeproute/143885', '智能硬件/制造'),
    portal('src_leihuo', '网易雷火招聘', 'https://xiaozhao.leihuo.netease.com', '游戏/创意'),
    portal('src_kuro', '库洛游戏招聘', 'https://kurogame.jobs.feishu.cn', '游戏/创意'),
    portal('src_lingxi', '灵犀互娱招聘', 'https://go.lingxigames.com', '游戏/创意'),
    portal('src_sgcc', '国家电网招聘', 'https://zhaopin.sgcc.com.cn', '国企/央企/金融'),
    portal('src_cmcc', '中国移动招聘', 'https://job.10086.cn', '国企/央企/金融'),
    portal('src_chinatelecom', '中国电信招聘', 'http://www.chinatelecom.com.cn/zp/', '国企/央企/金融'),
    portal('src_icbc', '中国工商银行招聘', 'https://job.icbc.com.cn', '国企/央企/金融'),
    portal('src_cmb', '招商银行招聘', 'https://career.cmbchina.com', '国企/央企/金融'),
    portal('src_bankcomm', '交通银行招聘', 'https://job.bankcomm.com', '国企/央企/金融'),
    portal('src_crrc', '中国中车招聘', 'https://www.crrcgc.cc', '国企/央企/金融'),
    portal('src_comac', '中国商飞招聘', 'https://zhaopin.comac.cc', '国企/央企/金融'),
    portal('src_ceair', '东方航空招聘', 'https://job.ceair.com', '国企/央企/金融'),
    portal('src_csair', '南方航空招聘', 'https://job.csair.cn', '国企/央企/金融'),
    portal('src_chnenergy', '国家能源集团招聘', 'https://zhaopin.chnenergy.com.cn', '国企/央企/金融'),
    portal('src_cnnc', '中核集团招聘', 'https://cnnc.zhiye.com', '国企/央企/金融'),
    portal('src_casc', '航天科技招聘', 'https://www.casc.com.cn', '国企/央企/金融'),
    portal('src_casic', '航天科工招聘', 'http://www.casic.com.cn', '国企/央企/金融'),
    portal('src_cec', '中国电子招聘', 'https://cec.hotjob.cn', '国企/央企/金融'),
    portal('src_cetc', '中国电科招聘', 'http://www.cetc.com.cn', '国企/央企/金融'),
    portal('src_ctg', '三峡集团招聘', 'https://www.ctg.cn', '国企/央企/金融'),
    portal('src_cosco', '中远海运招聘', 'https://www.coscoshipping.com', '国企/央企/金融'),
    portal('src_baowu', '中国宝武招聘', 'https://campus.51job.com/baowugroup2024/', '国企/央企/金融'),
    portal('src_cnbm', '中国建材招聘', 'https://www.cnbm.com.cn', '国企/央企/金融'),
    portal('src_chinalco', '中铝集团招聘', 'https://www.chinalco.com.cn', '国企/央企/金融'),
    portal('src_chinarailway', '中国国家铁路招聘', 'https://rczp.china-railway.com.cn', '国企/央企/金融'),
    portal('src_crecg', '中国中铁招聘', 'http://www.crecg.com', '国企/央企/金融'),
    portal('src_sinochem', '中国中化招聘', 'https://sinochem.hotjob.cn', '国企/央企/金融'),
    portal('src_cdt', '中国大唐招聘', 'https://zhaopin.china-cdt.com', '国企/央企/金融'),
    portal('src_powerchina', '中国电建招聘', 'https://zhaopin.powerchina.cn', '国企/央企/金融'),
    portal('src_ubiquant', '九坤投资招聘', 'https://app.mokahr.com/campus-recruitment/ubiquantrecruit/37031', '国企/央企/金融'),
    portal('src_iguopin', '国聘（央企招聘平台）', 'https://job.iguopin.com', '综合平台'),
    portal('src_chsi', '学信网就业招聘', 'https://jybzp.chsi.com.cn', '综合平台'),
    portal('src_51job', '前程无忧', 'https://www.51job.com', '综合平台'),
    portal('src_mohrss', '人社部公共就业服务', 'http://job.mohrss.gov.cn', '综合平台'),
  ];
  PORTALS.forEach((p) => SOURCES.push(p));

  /* ---- 全专业统一竞赛中枢（97 项教育部白名单与高认可赛事，归一化 16 专业族 + 时间线 + 双语 CV 映射） ---- */
  const COMP_MAJOR_EXPAND = {
    cs: ['cs', 'math_phys'],
    mat_mech: ['mech_aero', 'ee_auto', 'mat_chem', 'mat_mech'],
    econ: ['econ_fin', 'mgmt_acct', 'econ'],
    chinese: ['chinese_hist', 'media_art', 'fl_trans', 'edu_psych', 'chinese'],
    med: ['med_pharm', 'bio_agri'],
    civil: ['civil_geo'],
    chem: ['mat_chem', 'env_energy'],
    art: ['media_art'],
    geo: ['civil_geo'],
    env: ['env_energy', 'mat_chem'],
    agri: ['bio_agri'],
    law: ['law_pub'],
    edu: ['edu_psych', 'chinese_hist'],
    lang: ['fl_trans', 'chinese_hist'],
  };
  function expandCompMajors(rawMajors = []) {
    const out = new Set();
    for (const m of rawMajors) {
      if (COMP_MAJOR_EXPAND[m]) for (const x of COMP_MAJOR_EXPAND[m]) out.add(x);
      else out.add(m);
    }
    return [...out];
  }
  const COMP_CATEGORY_SCHEDULE = {
    '程序设计竞赛': { signupMonths: [10, 11, 3], finalMonths: [4, 5, 8], estPrepHours: 48, enTag: 'Programming & Algorithmic Competition' },
    '软件设计': { signupMonths: [3, 4], finalMonths: [7, 8], estPrepHours: 64, enTag: 'Collegiate Software System Design Contest' },
    '信息安全': { signupMonths: [3, 4], finalMonths: [7, 8], estPrepHours: 56, enTag: 'National Collegiate Information Security Contest (CTF & Works)' },
    '数学建模': { signupMonths: [1, 7, 8], finalMonths: [2, 9], estPrepHours: 45, enTag: 'Mathematical Contest in Modeling (CUMCM / MCM-ICM)' },
    '统计与数据分析': { signupMonths: [11, 3], finalMonths: [5, 7], estPrepHours: 44, enTag: 'National Collegiate Statistical Modeling & Market Research Contest' },
    '电子与智能硬件': { signupMonths: [3, 4, 5], finalMonths: [7, 8], estPrepHours: 72, enTag: 'National Collegiate Electronics, Embedded & Robotics Contest' },
    '机械与工程实践': { signupMonths: [3, 4], finalMonths: [7, 8, 10], estPrepHours: 60, enTag: 'National Collegiate Mechanical & Engineering Innovation Contest' },
    '土木建筑与水利': { signupMonths: [3, 4], finalMonths: [7, 8, 10], estPrepHours: 56, enTag: 'Collegiate Structural, BIM & Urban-Water Engineering Design Contest' },
    '化学化工': { signupMonths: [3, 4], finalMonths: [7, 8], estPrepHours: 58, enTag: 'National Collegiate Chemical Process & Experiment Innovation Contest' },
    '能源与环境': { signupMonths: [3, 4], finalMonths: [7, 8], estPrepHours: 50, enTag: 'National Collegiate Energy Conservation & Carbon-Neutral Contest' },
    '地质与测绘': { signupMonths: [4, 5], finalMonths: [8, 10], estPrepHours: 46, enTag: 'National Collegiate Geomatics & Geological Skills Contest' },
    '医学生命': { signupMonths: [3, 4], finalMonths: [7, 8, 10], estPrepHours: 54, enTag: 'National Collegiate Biomedical, Clinical & Life Sciences Contest' },
    '农林与生物': { signupMonths: [4, 5], finalMonths: [8, 10], estPrepHours: 52, enTag: 'International Collegiate Smart Agricultural & Bio-Engineering Contest' },
    '经管': { signupMonths: [3, 4, 9], finalMonths: [6, 11], estPrepHours: 40, enTag: 'National Collegiate Finance, Tax & Accounting Case Competition' },
    '创新创业': { signupMonths: [4, 5, 6], finalMonths: [8, 10], estPrepHours: 56, enTag: 'China International College Students Innovation & Entrepreneurship Competition' },
    '学术科技': { signupMonths: [3, 4], finalMonths: [9, 10], estPrepHours: 64, enTag: 'Challenge Cup National Undergraduate Curricular Academic Science Contest' },
    '设计与传媒': { signupMonths: [3, 4, 5], finalMonths: [6, 8], estPrepHours: 42, enTag: 'National Collegiate Digital Media, Visual & Industrial Design Award' },
    '文科·创意传播': { signupMonths: [3, 4, 5], finalMonths: [6, 8], estPrepHours: 40, enTag: 'National Collegiate Advertising Art Contest' },
    '文科·语言文化': { signupMonths: [4, 5], finalMonths: [8, 10], estPrepHours: 36, enTag: 'National Chinese Classics Recitation, Writing & Lecturing Contest' },
    '外语能力': { signupMonths: [5, 9], finalMonths: [10, 12], estPrepHours: 36, enTag: 'National Foreign Language Public Speaking, Translation & Intercultural Contest' },
    '法学与公管': { signupMonths: [3, 9], finalMonths: [5, 11], estPrepHours: 52, enTag: 'National Moot Court & Public Policy Case Competition' },
    '教育与心理': { signupMonths: [4, 9], finalMonths: [7, 11], estPrepHours: 44, enTag: 'National Normal University Teaching Skills & Applied Psychology Contest' },
    '职业技能': { signupMonths: [4, 5], finalMonths: [8, 10], estPrepHours: 45, enTag: 'WorldSkills & Vocational Technical Innovation Competition' },
  };
  const COMP_EN_OVERRIDES = {
    comp_lanqiao: 'Lanqiao Cup National Software and Information Technology Professionals Competition',
    comp_acm: 'ICPC / CCPC International Collegiate Programming Contest',
    comp_mcm: 'CUMCM / COMAP Mathematical Contest in Modeling (MCM/ICM)',
    comp_hulianwang: 'China International College Students Innovation Competition (Internet+)',
    comp_tiaozhanbei: 'Challenge Cup National Undergraduate Academic Science and Technology Contest',
    comp_softcup: '"China Software Cup" College Student Software Design Competition',
    comp_daguangsai: 'National College Mechanical & Advertising Art Design Competition (NCDA-Ad)',
    comp_nuedc: 'National Undergraduate Electronics Design Contest (NUEDC)',
    comp_smartcar: 'National University Students Intelligent Car Race',
    comp_robomaster: 'DJI RoboMaster University Championship (RMUC)',
    comp_tjjm: 'National College Student Statistical Modeling Competition',
    comp_shidiao: 'National College Student Market Survey and Analysis Competition',
    comp_uchallenge: 'FLTRP·ETIC Cup National Foreign Language Proficiency Competition',
    comp_jessup_moot: 'Jessup / Lee & Li Cup National Collegiate Moot Court Competition',
    comp_pub_case: 'China Collegiate Public Policy & Governance Case Competition',
    comp_teach_skill: 'Tin Ka Ping Cup National Teaching Skills Competition for Normal University Students',
    comp_psych_innov: 'National Collegiate Applied Psychology & Counseling Case Innovation Contest',
    comp_yaoxue: 'National Collegiate Pharmaceutical Sciences Innovation Forum & Experiment Contest',
  };
  const COMP_CAHE_SRC = 'https://www.cahe.edu.cn/site/content/16011.html';
  const mkCompExtra = (o) => ({
    id: o.id, kind: 'competition', title: o.t, org: o.org || '', category: o.cat,
    majors: o.majors || [], paths: o.paths || ['job', 'baoyan'],
    hardGate: { graduationYears: [], minDegree: null, minGpaPercent: null, maxRankPercent: null, englishRequirement: null,
      otherGates: [o.gates || '校赛 / 省赛 / 国赛，细则以官网为准'] },
    skills: o.skills.map(([skillId, weight]) => ({ skillId, weight })),
    bonusEvidenceTypes: o.ev || ['参赛作品与说明', '获奖证书'],
    isBenchmarkModel: true, snapshotDate: V,
    citation: o.site ? cite(o.siteName || '大赛官网', o.site) : cite('中国高等教育学会《全国普通高校大学生竞赛分析报告》竞赛目录', COMP_CAHE_SRC),
  });
  const EXTRA_COMPETITIONS_RAW = [
    { id:'comp_nuedc', t:'全国大学生电子设计竞赛（电赛）', org:'教育部高等教育司 / 工业和信息化部人事教育司', cat:'电子与智能硬件', majors:['ee_auto','mech_aero','cs','mat_mech'], paths:['job','baoyan'],
      skills:[['analog_digital',.25],['embedded_c',.2],['mcu',.2],['pcb',.15],['control_system',.1],['teamwork_comm',.1]], gates:'3 人组队，两年一届（奇数年国赛）', ev:['参赛作品与测试报告','获奖证书'], site:'http://nuedc.xjtu.edu.cn', siteName:'全国大学生电子设计竞赛官网' },
    { id:'comp_smartcar', t:'全国大学生智能汽车竞赛', org:'中国自动化学会', cat:'电子与智能硬件', majors:['ee_auto','mech_aero','cs','mat_mech'], paths:['job','baoyan','abroad'],
      skills:[['embedded_c',.2],['mcu',.2],['control_system',.2],['computer_vision',.15],['pcb',.1],['teamwork_comm',.15]], gates:'团队参赛，分竞速 / 创意 / 室外赛', ev:['车模作品与技术报告','获奖证书'], site:'http://www.smartcarrace.com', siteName:'全国大学生智能汽车竞赛官网' },
    { id:'comp_jsjds', t:'中国大学生计算机设计大赛（4C）', org:'教育部高校计算机类教指委', cat:'程序设计竞赛', majors:['cs','media_art','edu_psych','chinese'], paths:['job','baoyan'],
      skills:[['programming_basics',.25],['web_frontend',.2],['data_analysis',.15],['ml_basics',.1],['video_editing',.1],['teamwork_comm',.2]], gates:'校级 - 省级 - 国赛三级，作品赛', ev:['参赛作品与演示视频','获奖证明'], site:'https://jsjds.blcu.edu.cn/', siteName:'中国大学生计算机设计大赛官网' },
    { id:'comp_c4', t:'中国高校计算机大赛（C4，含天梯赛）', org:'全国高等学校计算机教育研究会', cat:'程序设计竞赛', majors:['cs','math_phys'], paths:['job','baoyan'],
      skills:[['programming_basics',.25],['data_structures',.2],['algorithms',.2],['data_analysis',.15],['llm_app_dev',.1],['teamwork_comm',.1]], gates:'多赛道：天梯赛 / 大数据 / 移动应用 / AI 等', ev:['天梯赛成绩 / 赛道获奖','可运行作品与源码'], site:'http://www.c4best.cn/', siteName:'中国高校计算机大赛官网' },
    { id:'comp_ciscn', t:'全国大学生信息安全竞赛', org:'教育部高校网络空间安全专业教指委', cat:'信息安全', majors:['cs','math_phys','law_pub'], paths:['job','baoyan'],
      skills:[['computer_networks',.25],['os',.2],['linux_deploy',.2],['python',.2],['programming_basics',.15]], gates:'作品赛 / 创新实践能力赛（CTF）', ev:['作品 / 漏洞分析报告','CTF 比赛排名'], site:'http://www.ciscn.cn', siteName:'全国大学生信息安全竞赛官网' },
    { id:'comp_tjjm', t:'全国大学生统计建模大赛', org:'中国统计教育学会', cat:'统计与数据分析', majors:['math_phys','econ_fin','mgmt_acct','cs','econ'], paths:['baoyan','job','abroad'],
      skills:[['statistics',.3],['data_analysis',.25],['python',.15],['research_writing',.2],['teamwork_comm',.1]], gates:'3 人组队，论文评审', ev:['参赛论文与代码','获奖证书'], site:'http://tjjmds.ai-learning.net', siteName:'全国大学生统计建模大赛官网' },
    { id:'comp_shidiao', t:'全国大学生市场调查与分析大赛（正大杯）', org:'中国商业统计学会', cat:'统计与数据分析', majors:['econ_fin','mgmt_acct','math_phys','media_art','law_pub','econ'], paths:['job','baoyan'],
      skills:[['market_research',.3],['statistics',.2],['data_analysis',.2],['excel_advanced',.1],['logic_expression',.1],['teamwork_comm',.1]], gates:'知识赛（网考）+ 实践赛团队调研', ev:['调研报告与数据','答辩视频 / 获奖证书'], site:'http://www.china-cssc.org/list-60-1.html', siteName:'中国商业统计学会 · 市调大赛专题' },
    { id:'comp_sanchuan', t:'全国大学生电子商务「创新、创意及创业」挑战赛（三创赛）', org:'全国电子商务产教融合创新联盟', cat:'创新创业', majors:['mgmt_acct','econ_fin','cs','media_art','fl_trans','econ','chinese'], paths:['job','baoyan'],
      skills:[['market_research',.2],['business_analysis',.2],['project_mgmt',.2],['logic_expression',.2],['new_media_ops',.1],['teamwork_comm',.1]], gates:'校赛 - 省赛 - 国赛，团队项目', ev:['商业计划书','项目路演视频'], site:'http://www.3chuang.net', siteName:'三创赛官网' },
    { id:'comp_uchallenge', t:'「外研社·国才杯」「理解当代中国」全国大学生外语能力大赛', org:'北京外国语大学 / 外语教学与研究出版社', cat:'外语能力', majors:['fl_trans','chinese_hist','law_pub','econ_fin','mgmt_acct','edu_psych','chinese','econ','cs','mat_mech'], paths:['job','baoyan','abroad','civil_service'],
      skills:[['english_ielts',.25],['english_cet6',.2],['translation_catti',.2],['logic_expression',.2],['language_norm',.15]], gates:'英语组 / 多语种组，校赛 - 省赛 - 国赛', ev:['演讲 / 笔译口译作品与证书','省赛以上获奖证明'], site:'https://ucc.fltrp.com', siteName:'大赛官网' },
    { id:'comp_gcxl', t:'中国大学生工程实践与创新能力大赛（工创赛）', org:'教育部高等教育司', cat:'机械与工程实践', majors:['mech_aero','ee_auto','env_energy','cs','mat_mech'], paths:['job','baoyan'],
      skills:[['solidworks',.2],['cad_drawing',.15],['mechanics_of_materials',.15],['process_engineering',.15],['project_mgmt',.15],['teamwork_comm',.2]], gates:'校赛 - 省赛 - 国赛，两年一届', ev:['实物作品与技术方案','获奖证书'], site:'http://www.gcxl.edu.cn/', siteName:'工创赛官网' },
    { id:'comp_chengtu', t:'全国大学生先进成图技术与产品信息建模创新大赛', org:'教育部高校工程图学课程教指委', cat:'机械与工程实践', majors:['mech_aero','civil_geo','mat_mech'], paths:['job','baoyan'],
      skills:[['cad_drawing',.35],['solidworks',.35],['bim_revit',.15],['teamwork_comm',.15]], gates:'5 人团队，分机械 / 建筑 / 水利 / 道桥类别', ev:['二维绘图与三维建模作品','获奖证书'], site:'http://www.chengtudasai.com/', siteName:'成图大赛官网' },
    { id:'comp_3dds', t:'全国三维数字化创新设计大赛（3D 大赛）', org:'全国 3D 技术推广服务与教育培训联盟', cat:'机械与工程实践', majors:['mech_aero','media_art','cs','mat_mech'], paths:['job','baoyan'],
      skills:[['solidworks',.3],['cad_drawing',.2],['3d_modeling_dcc',.2],['finite_element',.15],['teamwork_comm',.15]], gates:'开放赛项，数字工业 / 数字人居 / 数字文化等方向', ev:['三维模型与设计说明','获奖证书'], site:'https://3dds.3ddl.net/', siteName:'全国 3D 大赛官网' },
    { id:'comp_robomaster', t:'RoboMaster 机甲大师高校系列赛', org:'共青团中央 / 全国学联（大疆发起）', cat:'电子与智能硬件', majors:['mech_aero','ee_auto','cs','mat_mech'], paths:['job','baoyan','abroad'],
      skills:[['embedded_c',.2],['mcu',.15],['computer_vision',.2],['cpp_modern',.15],['control_system',.15],['teamwork_comm',.15]], gates:'战队制，机械 / 电控 / 视觉 / 算法分工', ev:['机器人作品与开源代码','赛区 / 国赛排名'], site:'https://www.robomaster.com/zh-CN', siteName:'RoboMaster 官网' },
    // 5 Flagship Law / Public Policy / Normal Teaching / Applied Psychology / Pharmaceutical Contests
    { id:'comp_jessup_moot', t:'「理律杯」全国高校模拟法庭竞赛 / Jessup 国际法模拟法庭选拔赛', org:'清华大学法学院 / 理律文教基金会 / ILSA', cat:'法学与公管', majors:['law_pub','fl_trans'], paths:['job','baoyan','abroad','civil_service'],
      skills:[['legal_research',.3],['litigation_arbitration',.25],['contract_review',.15],['logic_expression',.15],['english_cet6',.15]], gates:'书状撰写 + 庭审言词辩论，法学院核心赛事', ev:['起诉状/答辩状书状','庭审辩论晋级与最佳辩手证书'], site:'http://www.moot.tsinghua.edu.cn/', siteName:'理律杯模拟法庭官网' },
    { id:'comp_pub_case', t:'中国公共管理案例大赛 / 城市治理创新案例赛', org:'全国公共管理专业学位教指委 / 高校公管联盟', cat:'法学与公管', majors:['law_pub','mgmt_acct','econ_fin','chinese_hist'], paths:['baoyan','job','civil_service'],
      skills:[['public_policy',.3],['market_research',.2],['research_writing',.2],['data_analysis',.15],['logic_expression',.15]], gates:'实地调研 + 政策分析报告 + 现场案例论辩', ev:['政策案例调研正文','决赛路演答辩证书'], site:'http://www.mpa.org.cn/', siteName:'中国公共管理案例大赛平台' },
    { id:'comp_teach_skill', t:'「田家炳杯」全国师范生教学技能竞赛', org:'全国地方高等师范院校教务处长联席会议 / 浙江师范大学', cat:'教育与心理', majors:['edu_psych','chinese_hist','math_phys','fl_trans'], paths:['job','baoyan','civil_service'],
      skills:[['teacher_cert',.3],['teaching_design',.3],['logic_expression',.2],['language_norm',.2]], gates:'教学设计 + 多媒体课件制作 + 即席讲演 + 模拟授课板书', ev:['完整教案与说课视频','国赛获奖证书'], site:'http://qgsfs.zjnu.edu.cn/', siteName:'全国师范生教学技能竞赛官网' },
    { id:'comp_psych_innov', t:'全国大学生心理辅导课教学创新展示暨应用心理实务大赛', org:'教育部高等学校心理学类专业教学指导委员会', cat:'教育与心理', majors:['edu_psych','med_pharm'], paths:['baoyan','job','abroad'],
      skills:[['psych_assessment',.3],['counseling_eap',.25],['ux_research',.15],['experiment_design',.15],['research_writing',.15]], gates:'心理测量实验设计 / 心理团辅课程录像与现场答辩', ev:['量表数据分析报告或辅导视频','获奖证书'], site:'https://psy.pku.edu.cn/', siteName:'高校心理学教指委赛事专栏' },
    { id:'comp_yaoxue', t:'全国大学生药苑论坛（药学/中药学创新实验成果大赛）', org:'教育部高等学校药学类专业教学指导委员会', cat:'医学生命', majors:['med_pharm','bio_agri','mat_chem'], paths:['baoyan','job','abroad'],
      skills:[['chromatography_ms',.25],['gcp_clinical',.2],['molecular_bio',.2],['experiment_design',.2],['research_writing',.15]], gates:'药学科学实验论文 + 壁报交流 + 现场答辩', ev:['药学创新实验论文与原始图谱','药苑论坛获奖证书'], site:'http://www.cpu.edu.cn/', siteName:'药学类教指委·药苑论坛' },
    // 71 CAHE Directory Contests
    { id:'comp_cat07_medskill', t:'中国大学生医学技术技能大赛', cat:'医学生命', majors:['med'], skills:[['medical_imaging_diag',.25],['clinical_care',.25],['experiment_design',.2],['logic_expression',.15],['teamwork_comm',.15]], gates:'分临床 / 护理 / 预防 / 中医赛道，团队赛', ev:['技能操作考核记录','获奖证书'], site:'https://medu.bjmu.edu.cn/cms/show.action?code=publish_4af037e16e264f60016eaa7dea950ef4&siteid=100001' },
    { id:'comp_cat08_jixie', t:'全国大学生机械创新设计大赛', cat:'机械与工程实践', majors:['mech_aero','cs'], skills:[['solidworks',.3],['cad_drawing',.2],['mechanics_of_materials',.2],['process_engineering',.15],['teamwork_comm',.15]], gates:'团队作品，校赛 - 省赛 - 国赛' },
    { id:'comp_cat09_jiegou', t:'全国大学生结构设计竞赛', cat:'土木建筑与水利', majors:['civil','mech_aero'], skills:[['structural_calc',.3],['mechanics_of_materials',.25],['finite_element',.2],['cad_drawing',.15],['teamwork_comm',.1]], gates:'结构模型设计与加载，团队赛' },
    { id:'comp_cat14_wuliu', t:'全国大学生物流设计大赛', cat:'创新创业', majors:['mgmt_acct','econ_fin','cs'], skills:[['logistics_planning',.25],['supply_erp',.2],['business_analysis',.2],['data_analysis',.2],['teamwork_comm',.15]], gates:'案例分析与方案设计，团队赛', site:'http://www.clpp.org.cn/', siteName:'全国大学生物流设计大赛（中国物流与采购联合会）' },
    { id:'comp_cat16_huacan', t:'两岸新锐设计竞赛·华灿奖', cat:'设计与传媒', majors:['art','chinese_hist'], skills:[['visual_branding',.25],['figma_uiux',.2],['copywriting',.2],['video_editing',.15],['teamwork_comm',.2]], gates:'两岸高校设计作品征集' },
    { id:'comp_cat17_dachuang', t:'全国大学生创新创业训练计划年会展示', cat:'学术科技', majors:['cs','econ','chinese','mat_mech','bio_agri','med_pharm','law_pub'], skills:[['research_writing',.3],['project_mgmt',.25],['logic_expression',.2],['teamwork_comm',.25]], gates:'国家级大创项目展示，需先立项', site:'http://gjcxcy.bjtu.edu.cn/Index.aspx', siteName:'国家级大学生创新创业训练计划平台' },
    { id:'comp_cat18_huagong', t:'全国大学生化工设计竞赛', cat:'化学化工', majors:['mat_chem','env_energy'], skills:[['chem_process_aspen',.3],['process_engineering',.25],['ehs_safety',.15],['cad_drawing',.15],['teamwork_comm',.15]], gates:'按化工装置设计任务书完成作品', ev:['Aspen流程模拟与PID图纸','获奖证书'], site:'http://iche.zju.edu.cn/' },
    { id:'comp_cat23_siemens', t:'“西门子杯”中国智能制造挑战赛', cat:'电子与智能硬件', majors:['ee_auto','mech_aero','cs'], skills:[['plc',.3],['control_system',.25],['industrial_bus',.2],['project_mgmt',.1],['teamwork_comm',.15]], gates:'工程应用赛项，团队赛', site:'http://www.siemenscup-cimc.org.cn/' },
    { id:'comp_cat24_fwwb', t:'中国大学生服务外包创新创业大赛', cat:'软件设计', majors:['cs','mgmt_acct','econ_fin'], skills:[['spring_boot',.2],['web_frontend',.2],['sql_rdbms',.15],['api_design',.15],['project_mgmt',.15],['teamwork_comm',.15]], gates:'企业命题，团队作品', site:'http://www.fwwb.org.cn/' },
    { id:'comp_cat28_milan', t:'米兰设计周 · 中国高校设计学科师生优秀作品展', cat:'设计与传媒', majors:['art','civil_geo'], skills:[['visual_branding',.25],['figma_uiux',.2],['3d_modeling_dcc',.2],['copywriting',.15],['teamwork_comm',.2]], gates:'设计作品征集，分命题 / 自由命题' },
    { id:'comp_cat29_dizhi', t:'全国大学生地质技能竞赛', cat:'地质与测绘', majors:['civil_geo','env_energy'], skills:[['gis_spatial',.3],['gnss_surveying',.2],['experiment_design',.2],['data_analysis',.15],['teamwork_comm',.15]], gates:'地质技能实操与知识竞赛', site:'http://yuanxi.cugb.edu.cn/competition/' },
    { id:'comp_cat30_guangdian', t:'全国大学生光电设计竞赛', cat:'电子与智能硬件', majors:['ee_auto','math_phys','cs'], skills:[['rf_signal_dsp',.25],['analog_digital',.25],['mcu',.2],['pcb',.15],['teamwork_comm',.15]], gates:'光电系统设计，实物作品', site:'http://gd.p.moocollege.com/' },
    { id:'comp_cat31_ic', t:'全国大学生集成电路创新创业大赛', cat:'电子与智能硬件', majors:['ee_auto','cs','mat_chem'], skills:[['fpga_verilog',.35],['semicon_process',.2],['analog_digital',.2],['pcb',.15],['teamwork_comm',.1]], gates:'芯片设计 / 应用赛道，团队赛', site:'http://univ.ciciec.com/' },
    { id:'comp_cat32_jinxiang', t:'全国大学生金相技能大赛', cat:'机械与工程实践', majors:['mat_chem','mech_aero'], skills:[['mat_characterization',.3],['heat_treatment',.3],['materials_science',.25],['teamwork_comm',.15]], gates:'金相制样与组织分析实操', site:'http://www.jxds.tech/' },
    { id:'comp_cat34_ncda', t:'未来设计师 · 全国高校数字艺术设计大赛', cat:'设计与传媒', majors:['art','cs','chinese_hist'], skills:[['figma_uiux',.25],['visual_branding',.25],['video_editing',.2],['3d_modeling_dcc',.15],['teamwork_comm',.15]], gates:'数字艺术设计作品征集', site:'https://www.ncda.org.cn/' },
    { id:'comp_cat35_mechanics', t:'全国周培源大学生力学竞赛', cat:'机械与工程实践', majors:['math_phys','mech_aero','civil_geo'], skills:[['mechanics_of_materials',.45],['cae_cfd_sim',.2],['finite_element',.2],['teamwork_comm',.15]], gates:'个人赛，力学竞赛', ev:['答题与力学分析记录','获奖证书'], site:'http://zpy.cstam.org.cn/index.aspx' },
    { id:'comp_cat36_jixiechuangyi', t:'中国大学生机械工程创新创意大赛', cat:'机械与工程实践', majors:['mech_aero','mat_chem'], skills:[['solidworks',.3],['cnc_cam_mfg',.2],['process_engineering',.2],['mechanics_of_materials',.15],['teamwork_comm',.15]], gates:'机械创新设计作品评审' },
    { id:'comp_cat37_robocup', t:'中国机器人大赛暨 RoboCup 机器人世界杯中国赛', cat:'电子与智能硬件', majors:['cs','ee_auto','mech_aero'], skills:[['ros_slam',.25],['computer_vision',.25],['cpp_modern',.2],['control_system',.15],['teamwork_comm',.15]], gates:'机器人竞技与仿真，团队赛' },
    { id:'comp_cat39_maker', t:'中美青年创客大赛', cat:'创新创业', majors:['cs','econ_fin','mgmt_acct','media_art'], skills:[['project_mgmt',.25],['market_research',.2],['logic_expression',.2],['business_analysis',.15],['teamwork_comm',.2]], gates:'中美青年组队，创客项目', site:'https://chinaus-maker.cscse.edu.cn/' },
    { id:'comp_cat40_raicom', t:'睿抗机器人开发者大赛（RAICOM）', cat:'电子与智能硬件', majors:['cs','ee_auto','mech_aero'], skills:[['ros_slam',.25],['computer_vision',.2],['embedded_c',.2],['control_system',.2],['teamwork_comm',.15]], gates:'机器人开发者赛项，团队赛', site:'https://www.robocom.com.cn/' },
    { id:'comp_cat41_datang', t:'“大唐杯”全国大学生新一代信息通信技术大赛', cat:'电子与智能硬件', majors:['ee_auto','cs'], skills:[['rf_signal_dsp',.3],['computer_networks',.25],['industrial_bus',.2],['embedded_c',.15],['teamwork_comm',.1]], gates:'5G / 通信技术赛项，团队赛' },
    { id:'comp_cat42_huawei', t:'华为 ICT 大赛', cat:'电子与智能硬件', majors:['cs','ee_auto'], skills:[['computer_networks',.35],['linux_deploy',.2],['cloud_k8s',.15],['python',.15],['teamwork_comm',.15]], gates:'ICT 技术赛道，含实践赛', site:'https://e.huawei.com/cn/talent/ict-academy/', siteName:'华为 ICT 大赛官网' },
    { id:'comp_cat43_soc', t:'全国大学生嵌入式芯片与系统设计竞赛', cat:'电子与智能硬件', majors:['ee_auto','cs','mech_aero'], skills:[['embedded_c',.3],['mcu',.25],['fpga_verilog',.2],['pcb',.15],['teamwork_comm',.1]], gates:'芯片与系统设计，团队作品', site:'http://www.socchina.net/' },
    { id:'comp_cat44_culsc', t:'全国大学生生命科学竞赛（CULSC）', cat:'医学生命', majors:['bio_agri','med_pharm','mat_chem'], skills:[['molecular_bio',.25],['bioinformatics',.2],['experiment_design',.25],['research_writing',.15],['teamwork_comm',.15]], gates:'科学探究 / 创新创业赛道', site:'https://www.culsc.cn/' },
    { id:'comp_cat45_wuli', t:'全国大学生物理实验竞赛', cat:'学术科技', majors:['math_phys','ee_auto','mat_chem'], skills:[['experiment_design',.35],['statistics',.2],['data_analysis',.2],['research_writing',.1],['teamwork_comm',.15]], gates:'物理实验设计与教学案例', site:'http://wlsycx.moocollege.com/' },
    { id:'comp_cat46_bim', t:'国际高校 BIM 毕业设计创新大赛', cat:'土木建筑与水利', majors:['civil_geo','mgmt_acct'], skills:[['bim_revit',.35],['cost_bidding',.2],['cad_drawing',.2],['project_mgmt',.15],['teamwork_comm',.1]], gates:'BIM 毕业设计作品', site:'http://gxbsxs.glodonedu.com/' },
    { id:'comp_cat47_shangye', t:'全国高校商业精英挑战赛', cat:'创新创业', majors:['econ_fin','mgmt_acct','fl_trans','law_pub'], skills:[['intl_trade_customs',.25],['business_analysis',.2],['market_research',.2],['english_cet6',.15],['teamwork_comm',.2]], gates:'国际贸易/商业案例分析与谈判', site:'http://cubec.org.cn/' },
    { id:'comp_cat48_xuechuang', t:'“学创杯”全国大学生创业综合模拟大赛', cat:'创新创业', majors:['mgmt_acct','econ_fin','cs'], skills:[['business_analysis',.3],['financial_accounting',.2],['excel_advanced',.2],['project_mgmt',.15],['teamwork_comm',.15]], gates:'创业综合模拟，经营决策', site:'http://www.bster.cn/cyds/index' },
    { id:'comp_cat49_zhineng', t:'中国高校智能机器人创意大赛', cat:'电子与智能硬件', majors:['mech_aero','ee_auto','cs'], skills:[['ros_slam',.2],['computer_vision',.2],['mcu',.2],['solidworks',.15],['teamwork_comm',.25]], gates:'智能机器人创意作品', site:'http://www.robotcontest.cn/' },
    { id:'comp_cat50_haochuangyi', t:'中国好创意暨全国数字艺术设计大赛', cat:'设计与传媒', majors:['media_art','chinese_hist'], skills:[['av_production',.25],['visual_branding',.25],['video_editing',.2],['copywriting',.15],['teamwork_comm',.15]], gates:'数字艺术与创意作品', site:'https://www.cdec.org.cn/' },
    { id:'comp_cat51_robotai', t:'中国机器人及人工智能大赛', cat:'电子与智能硬件', majors:['cs','ee_auto','mech_aero'], skills:[['computer_vision',.25],['deep_learning',.2],['python',.2],['ros_slam',.2],['teamwork_comm',.15]], gates:'机器人及人工智能应用作品' },
    { id:'comp_cat52_jieneng', t:'全国大学生节能减排社会实践与科技竞赛', cat:'能源与环境', majors:['env_energy','mech_aero','mat_chem','ee_auto'], skills:[['eia_carbon',.25],['thermal_storage',.25],['experiment_design',.2],['process_engineering',.15],['teamwork_comm',.15]], gates:'节能减排作品与调研报告', site:'http://www.jienengjianpai.org/' },
    { id:'comp_cat53_21st', t:'“21世纪杯”全国英语演讲比赛', cat:'外语能力', majors:['fl_trans','chinese_hist','law_pub','edu_psych','econ_fin'], skills:[['english_ielts',.25],['foreign_lang_proficiency',.25],['logic_expression',.2],['translation_catti',.15],['language_norm',.15]], gates:'英语演讲，个人赛', ev:['演讲视频','获奖证书'], site:'https://contest.i21st.cn/' },
    { id:'comp_cat54_ican', t:'iCAN 大学生创新创业大赛', cat:'创新创业', majors:['ee_auto','cs','mgmt_acct','mech_aero'], skills:[['project_mgmt',.25],['market_research',.2],['logic_expression',.2],['business_analysis',.15],['teamwork_comm',.2]], gates:'创新创业项目，团队赛', site:'http://www.g-ican.com/home/index' },
    { id:'comp_cat55_gonghang', t:'“工行杯”全国大学生金融科技创新大赛', cat:'创新创业', majors:['econ_fin','mgmt_acct','cs','math_phys'], skills:[['quant_backtest',.2],['financial_modeling',.25],['risk_compliance',.2],['python',.15],['teamwork_comm',.2]], gates:'金融科技方案，团队赛', site:'https://www.gonghangbei.com/' },
    { id:'comp_cat57_kuawenhua', t:'“外教社杯”全国高校学生跨文化能力大赛', cat:'外语能力', majors:['fl_trans','chinese_hist','edu_psych','mgmt_acct'], skills:[['cross_border_bd',.25],['multilingual_loc',.2],['english_ielts',.25],['logic_expression',.2],['teamwork_comm',.1]], gates:'跨文化能力展示，团队赛', site:'https://ict.sflep.com/' },
    { id:'comp_cat58_baidu', t:'百度之星程序设计大赛', cat:'程序设计竞赛', majors:['cs','math_phys'], skills:[['algorithms',.35],['data_structures',.3],['programming_basics',.25],['teamwork_comm',.1]], gates:'个人赛，在线编程', ev:['在线判题记录','获奖证书'], site:'https://star.baidu.com/' },
    { id:'comp_cat59_gongyesheji', t:'全国大学生工业设计大赛', cat:'设计与传媒', majors:['media_art','mech_aero'], skills:[['3d_modeling_dcc',.25],['solidworks',.25],['figma_uiux',.2],['competitive_analysis',.15],['teamwork_comm',.15]], gates:'工业设计作品征集', site:'https://www.cuidc.net/' },
    { id:'comp_cat60_shuili', t:'全国大学生水利创新设计大赛', cat:'土木建筑与水利', majors:['civil_geo','env_energy','mech_aero'], skills:[['water_waste_treat',.25],['structural_calc',.2],['cae_cfd_sim',.2],['project_mgmt',.15],['teamwork_comm',.2]], gates:'水利工程创新设计作品' },
    { id:'comp_cat61_huagongshiyan', t:'全国大学生化工实验大赛', cat:'化学化工', majors:['mat_chem','env_energy'], skills:[['chem_process_aspen',.3],['experiment_design',.3],['ehs_safety',.2],['teamwork_comm',.2]], gates:'化工实验操作与仿真', site:'http://www.cteic.com/higherEducation-199.html' },
    { id:'comp_cat62_huaxueshiyan', t:'全国大学生化学实验创新设计大赛', cat:'化学化工', majors:['mat_chem','bio_agri','med_pharm'], skills:[['chromatography_ms',.25],['mat_characterization',.2],['experiment_design',.3],['research_writing',.15],['teamwork_comm',.1]], gates:'化学实验创新设计作品', site:'https://cid.nju.edu.cn/' },
    { id:'comp_cat63_system', t:'全国大学生计算机系统能力大赛', cat:'程序设计竞赛', majors:['cs','ee_auto'], skills:[['os',.25],['cpp_modern',.25],['data_structures',.2],['linux_deploy',.15],['teamwork_comm',.15]], gates:'计算机系统能力赛项，团队赛', site:'https://compiler.educg.net/' },
    { id:'comp_cat64_huayuan', t:'全国大学生花园设计建造竞赛', cat:'土木建筑与水利', majors:['civil_geo','media_art','bio_agri'], skills:[['urban_planning',.25],['plant_breeding',.2],['cad_drawing',.2],['project_mgmt',.15],['teamwork_comm',.2]], gates:'花园 / 景观设计建造作品', site:'http://www.lalavision.com/hysjjzjs' },
    { id:'comp_cat65_iot', t:'全国大学生物联网设计竞赛', cat:'电子与智能硬件', majors:['cs','ee_auto'], skills:[['embedded_c',.25],['mcu',.2],['computer_networks',.2],['cloud_k8s',.15],['teamwork_comm',.2]], gates:'物联网应用作品', site:'https://developer.huaweicloud.com/college/wulianwang.html', siteName:'全国大学生物联网设计竞赛（华为云）' },
    { id:'comp_cat66_isclab', t:'全国大学生信息安全与对抗技术竞赛', cat:'信息安全', majors:['cs'], skills:[['computer_networks',.25],['os',.2],['linux_deploy',.2],['programming_basics',.2],['teamwork_comm',.15]], gates:'信息安全对抗与技术赛', ev:['靶场 / 对抗记录','获奖证书'], site:'https://www.isclab.org.cn/' },
    { id:'comp_cat67_cehui', t:'全国大学生测绘学科创新创业智能大赛', cat:'地质与测绘', majors:['civil_geo','cs'], skills:[['gnss_surveying',.3],['gis_spatial',.25],['computer_vision',.15],['python',.15],['teamwork_comm',.15]], gates:'测绘技能与创新应用', site:'http://smt.whu.edu.cn/index.htm' },
    { id:'comp_cat69_nengyuan', t:'全国大学生能源经济学术创意大赛', cat:'能源与环境', majors:['env_energy','econ_fin','mgmt_acct'], skills:[['eia_carbon',.25],['econometrics',.25],['statistics',.2],['research_writing',.15],['teamwork_comm',.15]], gates:'能源经济与双碳学术作品', site:'http://energy.qibebt.ac.cn/eneco/contribution/index.html' },
    { id:'comp_cat70_jichuyixue', t:'全国大学生基础医学创新研究暨实验设计论坛（大赛）', cat:'医学生命', majors:['med_pharm','bio_agri'], skills:[['molecular_bio',.25],['epi_biostat',.2],['medical_writing',.2],['experiment_design',.2],['teamwork_comm',.15]], gates:'基础医学创新研究 / 实验设计', site:'http://www.jcyxds.com/' },
    { id:'comp_cat71_shuzimeiti', t:'全国大学生数字媒体科技作品及创意竞赛', cat:'设计与传媒', majors:['media_art','cs','chinese_hist'], skills:[['av_production',.25],['game_ta',.2],['web_frontend',.2],['copywriting',.15],['teamwork_comm',.2]], gates:'数字媒体科技作品', site:'http://mit.caai.cn/' },
    { id:'comp_cat72_shuishou', t:'全国本科院校税收风险管控案例大赛', cat:'经管', majors:['econ_fin','mgmt_acct','law_pub'], skills:[['tax_planning',.3],['cpa_accounting',.25],['risk_compliance',.2],['excel_advanced',.15],['teamwork_comm',.1]], gates:'税收风险管控案例分析' },
    { id:'comp_cat73_qiyemoni', t:'全国企业模拟竞赛大赛', cat:'创新创业', majors:['mgmt_acct','econ_fin'], skills:[['supply_erp',.25],['business_analysis',.25],['financial_accounting',.2],['project_mgmt',.15],['teamwork_comm',.15]], gates:'企业经营模拟对抗', site:'http://www.ibizsim.cn/' },
    { id:'comp_cat74_shapan', t:'全国高等院校数智化企业经营沙盘大赛', cat:'创新创业', majors:['mgmt_acct','econ_fin'], skills:[['supply_erp',.3],['business_analysis',.25],['financial_accounting',.2],['excel_advanced',.15],['teamwork_comm',.1]], gates:'数智化经营沙盘模拟' },
    { id:'comp_cat75_shuzijianzhu', t:'全国数字建筑创新应用大赛', cat:'土木建筑与水利', majors:['civil_geo','mgmt_acct'], skills:[['bim_revit',.3],['cost_bidding',.25],['structural_calc',.2],['project_mgmt',.15],['teamwork_comm',.1]], gates:'数字建筑创新应用作品', site:'http://bisai.ccen.com.cn' },
    { id:'comp_cat76_aialgo', t:'全球校园人工智能算法精英大赛', cat:'程序设计竞赛', majors:['cs','math_phys','ee_auto'], skills:[['deep_learning',.25],['python',.25],['algorithms',.2],['ml_basics',.15],['teamwork_comm',.15]], gates:'AI 算法赛题，团队赛', site:'https://developer.huawei.com/consumer/cn/activity/digixActivity/digixdetail/101655281685926449', siteName:'全球校园人工智能算法精英大赛（华为开发者）' },
    { id:'comp_cat77_nongye', t:'国际大学生智能农业装备创新大赛', cat:'农林与生物', majors:['bio_agri','mech_aero','ee_auto'], skills:[['plant_breeding',.2],['solidworks',.2],['control_system',.2],['computer_vision',.2],['teamwork_comm',.2]], gates:'智能农业装备作品', site:'http://uiaec.ujs.edu.cn' },
    { id:'comp_cat78_keyun', t:'“科云杯”全国大学生财会职业能力大赛', cat:'经管', majors:['mgmt_acct','econ_fin'], skills:[['cpa_accounting',.3],['tax_planning',.2],['financial_accounting',.2],['audit_basics',.15],['excel_advanced',.15]], gates:'财会职业能力赛项', site:'http://match.xmkeyun.com.cn/' },
    { id:'comp_cat79_voc', t:'世界职业院校技能大赛', cat:'职业技能', majors:[], paths:['job'], skills:[['process_engineering',.25],['quality_control',.2],['plc',.2],['cad_drawing',.15],['teamwork_comm',.2]], gates:'面向职业院校学生，本科同学按需了解', site:'https://www.vcsc.org.cn/' },
    { id:'comp_cat80_robotac', t:'全国大学生机器人大赛-RoboTac', cat:'电子与智能硬件', majors:['mech_aero','ee_auto','cs'], skills:[['embedded_c',.2],['mcu',.2],['control_system',.2],['ros_slam',.15],['teamwork_comm',.25]], gates:'机器人竞技赛项，团队赛', site:'http://www.robotac.cn' },
    { id:'comp_cat81_worldskills', t:'世界技能大赛', cat:'职业技能', majors:[], paths:['job'], skills:[['quality_control',.25],['process_engineering',.25],['teamwork_comm',.25],['plc',.15],['cad_drawing',.1]], gates:'面向技能人才，按赛项报名', site:'https://worldskills.org/' },
    { id:'comp_cat82_wscchina', t:'世界技能大赛中国选拔赛', cat:'职业技能', majors:[], paths:['job'], skills:[['quality_control',.25],['process_engineering',.25],['teamwork_comm',.2],['plc',.15],['cad_drawing',.15]], gates:'世赛项目国内选拔', site:'http://worldskillschina.mohrss.gov.cn/' },
    { id:'comp_cat83_brskills', t:'一带一路暨金砖国家技能发展与技术创新大赛', cat:'职业技能', majors:[], paths:['job','baoyan'], skills:[['process_engineering',.2],['programming_basics',.15],['plc',.15],['quality_control',.15],['english_cet6',.1],['teamwork_comm',.25]], gates:'技能发展与技术创新赛项，分赛道', site:'http://www.brskills.com/' },
    { id:'comp_cat84_matibei', t:'码蹄杯全国职业院校程序设计大赛', cat:'职业技能', majors:[], paths:['job'], skills:[['programming_basics',.3],['data_structures',.3],['algorithms',.3],['python',.1]], gates:'面向职业院校学生，本科同学按需了解', site:'https://matiji.net/matibei' },
    // 9 International & Specialized Discipline Benchmark Contests (97 total)
    { id:'comp_kaggle_tianchi', t:'Kaggle / 阿里云天池全球数据科学与大模型算法挑战赛', org:'Google Kaggle / 阿里云天池平台', cat:'程序设计竞赛', majors:['cs','math_phys','econ_fin','bio_agri'], paths:['job','abroad','baoyan'], skills:[['deep_learning',.25],['ml_basics',.25],['python',.25],['data_analysis',.25]], gates:'个人或组队线上榜单赛，Top 5% 奖牌全球大厂与海外名校高度认可', ev:['Leaderboard 排名截图','开源复现方案与特征工程仓库'], site:'https://tianchi.aliyun.com/', siteName:'阿里云天池大赛平台' },
    { id:'comp_cfa_rc', t:'CFA Institute 全球投资分析大赛（Research Challenge）', org:'CFA 协会（特许金融分析师协会）', cat:'经管', majors:['econ_fin','mgmt_acct','math_phys'], paths:['job','abroad','baoyan'], skills:[['financial_modeling',.35],['industry_research',.25],['cpa_accounting',.15],['english_ielts',.15],['logic_expression',.1]], gates:'全英文上市公司深度估值研报 + 英文路演答辩，券商投行高度认可', ev:['全英文估值研报与 DCF 模型','赛区晋级与获奖证明'], site:'https://www.cfainstitute.org/societies/challenge', siteName:'CFA Research Challenge 官网' },
    { id:'comp_igem', t:'国际遗传工程机器大赛（iGEM）', org:'iGEM Foundation', cat:'医学生命', majors:['bio_agri','med_pharm','mat_chem','cs'], paths:['abroad','baoyan','job'], skills:[['molecular_bio',.3],['bioinformatics',.25],['experiment_design',.2],['web_frontend',.1],['english_ielts',.15]], gates:'跨学科合成生物学国际赛事，湿实验 + 干实验建模 + Wiki 网页交付', ev:['Team Wiki 官网记录','金/银/铜牌与单项提名证明'], site:'https://igem.org/', siteName:'iGEM 国际官网' },
    { id:'comp_vet_skill', t:'“雄鹰杯”小动物医师技能大赛 / 全国大学生动物医学专业技能大赛', org:'中国兽医协会 / 高校动物医学教指委', cat:'农林与生物', majors:['bio_agri','med_pharm'], paths:['job','baoyan'], skills:[['vet_clinical',.4],['molecular_bio',.2],['experiment_design',.2],['teamwork_comm',.2]], gates:'临床外科实操 + 病原学检测与病例分析，动医专业核心赛事', ev:['临床实操考核评分与病例报告','获奖证书'], site:'https://www.cvma.org.cn/', siteName:'中国兽医协会赛事专栏' },
    { id:'comp_food_innov', t:'全国大学生食品工程创新大赛 / 生命科学创新食品赛道', org:'中国食品科学技术学会', cat:'农林与生物', majors:['bio_agri','mat_chem'], paths:['job','baoyan'], skills:[['food_qc_haccp',.35],['bioprocess_ferment',.25],['experiment_design',.2],['market_research',.2]], gates:'食品配方工艺研发 + 质量安全控制方案与样品答辩', ev:['工艺配方实验报告与质检记录','获奖证书'], site:'https://www.cifst.org.cn/', siteName:'中国食品科学技术学会' },
    { id:'comp_urban_plan', t:'全国高等学校城乡规划学科城市设计/社会综合实践调研竞赛（专指委）', org:'全国高等学校城乡规划学科专业指导委员会', cat:'土木建筑与水利', majors:['civil_geo','media_art','law_pub'], paths:['baoyan','abroad','job'], skills:[['urban_planning',.35],['gis_spatial',.25],['cad_drawing',.2],['research_writing',.2]], gates:'城乡规划专指委权威作业评优（城市设计 / 社会调研报告 / 乡村规划）', ev:['A1展板图纸集与社会调研报告','专指委佳作奖/一二三等奖'], site:'http://www.planning.org.cn/', siteName:'中国城市规划学会专栏' },
    { id:'comp_env_innov', t:'全国大学生市政环境类创新实践能力大赛', org:'哈尔滨工业大学 / 高校环境科学与工程教指委联盟', cat:'能源与环境', majors:['env_energy','mat_chem','civil_geo'], paths:['job','baoyan'], skills:[['water_waste_treat',.35],['eia_carbon',.25],['experiment_design',.2],['cad_drawing',.2]], gates:'化验赛 + 水处理虚拟仿真与工程工艺设计赛', ev:['水处理工艺设计说明书与仿真成绩','获奖证书'], site:'http://env-contest.hit.edu.cn/', siteName:'市政环境创新大赛平台' },
    { id:'comp_hanjiao_trans', t:'“韩素音国际翻译大赛” / 全国口译大赛（LSCAT）', org:'中国翻译协会 / 中国外文局翻译院', cat:'外语能力', majors:['fl_trans','chinese_hist','law_pub'], paths:['job','abroad','baoyan','civil_service'], skills:[['translation_catti',.4],['foreign_lang_proficiency',.25],['multilingual_loc',.2],['language_norm',.15]], gates:'英/法/俄/日/西/德/阿等多语种笔译与交替传译权威赛事', ev:['参赛译文对照稿 / 口译录音','中国译协获奖证书'], site:'http://www.tac-online.org.cn/', siteName:'中国翻译协会官网' },
    { id:'comp_hr_case', t:'全国大学生人力资源管理综合能力竞赛（精创教育杯）', org:'中国人力资源开发研究会', cat:'经管', majors:['mgmt_acct','edu_psych','law_pub'], paths:['job','baoyan'], skills:[['counseling_eap',.2],['psych_assessment',.2],['business_analysis',.25],['contract_review',.15],['teamwork_comm',.2]], gates:'HR 大数据经营对抗 + 劳动法合规与人才测评实务答辩', ev:['人才盘点与薪酬激励方案书','赛区/国赛获奖证书'], site:'http://www.chrd.com.cn/', siteName:'中国人力资源开发研究会' },
  ];
  function enrichCompetitionRecord(rawComp) {
    const sched = COMP_CATEGORY_SCHEDULE[rawComp.category] || { signupMonths: [3, 9], finalMonths: [6, 11], estPrepHours: 45, enTag: 'National Collegiate Academic & Innovation Competition' };
    const englishTitle = COMP_EN_OVERRIDES[rawComp.id] || `${sched.enTag} (${rawComp.title.replace(/[“”「」]/g, '')})`;
    const majors = expandCompMajors(rawComp.majors || []);
    const topSkills = (rawComp.skills || []).slice().sort((a, b) => b.weight - a.weight).slice(0, 3).map(s => skillName(s.skillId));
    return {
      ...rawComp,
      majors,
      englishTitle,
      signupMonths: sched.signupMonths,
      finalMonths: sched.finalMonths,
      estPrepHours: sched.estPrepHours,
      deliverableTemplate: `围绕「${rawComp.title}」完成${(rawComp.bonusEvidenceTypes || ['参赛作品'])[0]}，重点沉淀 ${topSkills.join(' / ')} 可复核工程指标与本人独立分工证据。`,
    };
  }
  const COMPETITION_CATALOG = [
    ...COMPETITIONS.map(enrichCompetitionRecord),
    ...EXTRA_COMPETITIONS_RAW.map(mkCompExtra).map(enrichCompetitionRecord),
  ];
  const COMP_BY_ID = new Map(COMPETITION_CATALOG.map(c => [c.id, c]));

  /* ---- 统一需求库（岗位 + 竞赛 + 用户粘贴） ---- */
  const REQ_BY_ID = new Map();
  D.jobs.forEach((j) => REQ_BY_ID.set(j.id, Object.assign({ kind: 'job' }, j)));
  COMPETITION_CATALOG.forEach((c) => REQ_BY_ID.set(c.id, c));
  function allRequirements() { return [...REQ_BY_ID.values()]; }
  function setImportedJobs(jobs) {
    for (const [id, req] of REQ_BY_ID) if (req.userImported) REQ_BY_ID.delete(id);
    for (const job of jobs) if (job.userImported && !REQ_BY_ID.has(job.id)) REQ_BY_ID.set(job.id, job);
  }

  /* ---- 竞赛中枢六页联动算法 ---- */
  function searchCompetitions(filters = {}, cp = null) {
    const q = String(filters.q || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
    const cat = filters.category && filters.category !== 'all' ? filters.category : null;
    const maj = filters.major && filters.major !== 'all' ? (majorOf(filters.major) || filters.major) : null;
    const paths = Array.isArray(filters.paths) && filters.paths.length ? filters.paths : null;
    const userMaj = cp?.major || null;
    const list = COMPETITION_CATALOG.filter(comp => {
      if (cat && comp.category !== cat) return false;
      if (maj && comp.majors.length && !comp.majors.includes(maj)) return false;
      if (paths && !paths.some(pk => (comp.paths || []).includes(pk))) return false;
      if (!q.length) return true;
      const hay = [comp.title, comp.englishTitle, comp.org, comp.category, ...(comp.skills || []).map(s => skillName(s.skillId)), ...(comp.bonusEvidenceTypes || [])].join(' ').toLowerCase();
      return q.every(w => hay.includes(w));
    });
    if (userMaj) {
      list.sort((a, b) => Number(!(a.majors || []).includes(userMaj)) - Number(!(b.majors || []).includes(userMaj)));
    }
    return list;
  }
  function recommendCompetitionsForPath(pathKey, cp = {}, limit = 3) {
    const mappedPath = ({ baoyan: 'baoyan', kaoyan: 'baoyan', liuxue: 'abroad', jiuye: 'job' })[pathKey] || pathKey || 'job';
    const userMaj = cp?.major || majorOf(cp?.majorRaw || '');
    const stMap = cp?.personalized === false ? new Map() : skillStatusMap(cp || { completedCourseIds: [], evidences: [] });
    return COMPETITION_CATALOG
      .filter(comp => !/职业院校|技能人才|世赛/.test((comp.hardGate?.otherGates || []).join(' ')))
      .filter(comp => (comp.paths || []).includes(mappedPath) || (mappedPath === 'abroad' && (comp.paths || []).includes('baoyan')))
      .map(comp => {
        const majorFit = userMaj ? ((comp.majors || []).includes(userMaj) ? 1 : (comp.majors || []).length === 0 ? 0.5 : 0) : 0.4;
        const cov = coverageOf(stMap, comp);
        const gapGain = (comp.skills || []).filter(s => (stMap.get(s.skillId) || 'not_learned') !== 'evidenced').length;
        const score = round2(majorFit * 45 + cov.weightedCoverage * 30 + Math.min(3, gapGain) * 8 + ((comp.paths || []).includes(mappedPath) ? 12 : 4));
        return { comp, score, coverage: Math.round(cov.weightedCoverage * 100), majorFit: majorFit >= 1 };
      })
      .filter(x => x.majorFit || !userMaj || x.coverage >= 25)
      .sort((a, b) => b.score - a.score || a.comp.id.localeCompare(b.comp.id))
      .slice(0, limit);
  }
  function recommendCompetitionsForJob(job, cp = {}, limit = 3) {
    if (!job) return [];
    const jobSkills = new Map((job.skills || []).map(s => [s.skillId, s.weight || 0.5]));
    const stMap = cp?.personalized === false ? new Map() : skillStatusMap(cp || { completedCourseIds: [], evidences: [] });
    const userMaj = cp?.major || null;
    return COMPETITION_CATALOG
      .filter(comp => !/职业院校|技能人才|世赛/.test((comp.hardGate?.otherGates || []).join(' ')))
      .map(comp => {
        const matched = (comp.skills || []).filter(s => jobSkills.has(s.skillId));
        if (!matched.length) return null;
        const gapSkills = matched.filter(s => (stMap.get(s.skillId) || 'not_learned') !== 'evidenced');
        const overlapScore = matched.reduce((sum, s) => sum + (s.weight || 0.2) * (jobSkills.get(s.skillId) || 0.5) * (gapSkills.includes(s) ? 1.4 : 0.8), 0);
        const majorBonus = userMaj && (comp.majors || []).includes(userMaj) ? 0.25 : 0;
        return { comp, matchedSkillIds: matched.map(s => s.skillId), gapSkillIds: gapSkills.map(s => s.skillId), score: round3(overlapScore + majorBonus) };
      })
      .filter(Boolean)
      .sort((a, b) => b.score - a.score || b.gapSkillIds.length - a.gapSkillIds.length)
      .slice(0, limit);
  }
  function linkExperienceCompetitions(expItem) {
    if (!expItem) return [];
    const text = [expItem.title, expItem.summary, ...(expItem.keyTakeaways || []), expItem.actionTask?.title].filter(Boolean).join(' ');
    const expSkills = new Set(expItem.mappedSkillIds || []);
    const hits = [];
    for (const comp of COMPETITION_CATALOG) {
      const shortTitle = comp.title.replace(/（.*?）|\(.*?\)|全国大学生|中国大学生|全国高校/g, '').trim();
      const nameHit = (shortTitle.length >= 3 && text.includes(shortTitle)) ||
        (/蓝桥杯/.test(comp.title) && /蓝桥杯/.test(text)) ||
        (/数学建模/.test(comp.title) && /数学建模|数模|美赛|国赛/.test(text)) ||
        (/电子设计/.test(comp.title) && /电赛|电子设计竞赛/.test(text)) ||
        (/挑战杯/.test(comp.title) && /挑战杯/.test(text)) ||
        (/互联网\+/.test(comp.title) && /互联网\+|创新大赛/.test(text)) ||
        (/RoboMaster/i.test(comp.title) && /robomaster|机甲大师/i.test(text)) ||
        (/模拟法庭/.test(comp.title) && /模拟法庭|理律杯|jessup/i.test(text));
      const skillOverlap = (comp.skills || []).filter(s => expSkills.has(s.skillId)).length;
      if (nameHit || skillOverlap >= 3) {
        hits.push({ comp, directMention: nameHit, skillOverlap });
      }
    }
    return hits.sort((a, b) => Number(b.directMention) - Number(a.directMention) || b.skillOverlap - a.skillOverlap).slice(0, 2).map(h => h.comp);
  }
  function mapCompetitionsToAbroadCV(evidences = [], program = null) {
    const out = [];
    const progSkillIds = new Set((program?.coreModules || []).flatMap(m => extractSkillsFromText(m).map(s => s.skillId)));
    for (const ev of evidences || []) {
      if (!ev || verificationOf(ev) === 'rejected') continue;
      const text = (ev.title || '') + ' ' + (ev.description || '');
      const isComp = evidenceKindOf(ev) === 'competition' || /赛|奖|杯|MCM|ICPC|CTF|Moot/i.test(text);
      if (!isComp) continue;
      const matchedComp = COMPETITION_CATALOG.find(c => {
        const core = c.title.replace(/（.*?）|\(.*?\)|全国大学生|中国大学生/g, '').trim();
        return (core.length >= 3 && text.includes(core)) || (c.id === 'comp_mcm' && /数模|数学建模|MCM|ICM/i.test(text)) ||
          (c.id === 'comp_lanqiao' && /蓝桥杯/.test(text)) || (c.id === 'comp_acm' && /ICPC|CCPC|ACM/i.test(text));
      });
      const enTitle = matchedComp ? matchedComp.englishTitle : 'Collegiate Academic & Engineering Competition Entry';
      const relSkills = (ev.skillIds || []).filter(sid => !progSkillIds.size || progSkillIds.has(sid)).slice(0, 3).map(skillName);
      out.push({
        evidenceId: ev.id,
        zhTitle: ev.title,
        englishTitle: enTitle,
        cvBullet: `${enTitle} — Verified Evidence (${ev.id})${relSkills.length ? ' · Demonstrated: ' + relSkills.join(', ') : ''} · Outcome/Metrics: ${(ev.metrics || []).filter(m => m?.verified && m.value != null).map(m => `${m.label}: ${m.value}`).join('; ') || PLACEHOLDER}`,
      });
    }
    return out;
  }
  function buildCompetitionMilestones(targetCompIds = [], now = new Date()) {
    const curYear = now.getFullYear();
    const curMonth = now.getMonth() + 1;
    const milestones = [];
    for (const id of targetCompIds || []) {
      const comp = COMP_BY_ID.get(id);
      if (!comp) continue;
      const nextMonthOf = (months) => {
        const sorted = [...(months || [4])].sort((a, b) => a - b);
        const upcoming = sorted.find(m => m >= curMonth);
        return upcoming != null ? { year: curYear, month: upcoming } : { year: curYear + 1, month: sorted[0] };
      };
      const signup = nextMonthOf(comp.signupMonths);
      const finals = nextMonthOf(comp.finalMonths);
      const pad = n => String(n).padStart(2, '0');
      const weeklyLoad = Math.max(3, Math.min(12, Math.round((comp.estPrepHours || 48) / 8)));
      milestones.push({
        id: 'comp_signup_' + comp.id,
        source: 'competition_target',
        compId: comp.id,
        path: (comp.paths || []).includes('baoyan') ? 'baoyan' : 'jiuye',
        month: `${signup.year}-${pad(signup.month)}`,
        deadline: `${signup.year}-${pad(signup.month)}-20`,
        title: `${comp.title} · 报名与组队立项`,
        hours: Math.max(2, Math.round(weeklyLoad * 0.6)),
        detail: `预计总备赛 ${comp.estPrepHours}h（建议每周投入约 ${weeklyLoad}h）· ${(comp.hardGate?.otherGates || [])[0] || '详见官网通知'}`,
      });
      milestones.push({
        id: 'comp_final_' + comp.id,
        source: 'competition_target',
        compId: comp.id,
        path: (comp.paths || []).includes('baoyan') ? 'baoyan' : 'jiuye',
        month: `${finals.year}-${pad(finals.month)}`,
        deadline: `${finals.year}-${pad(finals.month)}-15`,
        title: `${comp.title} · 作品冲刺与省/国赛节点`,
        hours: weeklyLoad,
        detail: `交付物目标：${comp.deliverableTemplate}`,
      });
    }
    return milestones;
  }

  /* ---- 自进化：djb2 hash 比对（MVP 离线快照核验；生产由官网接口定时刷新） ---- */
  function djb2(str) { let h = 5381; for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0; return h; }
  function snapshotHash(reqs) { return (djb2(JSON.stringify(reqs)) >>> 0).toString(36); }
  function checkUpdate(prevHash) {
    const reqs = allRequirements().filter(req => !req.userImported);
    const hash = snapshotHash(reqs);
    const changed = prevHash != null && prevHash !== hash;
    return { hash, changed, verifiedDate: fmtToday(), count: reqs.length,
      note: changed ? '本地数据快照已变更。各岗位仍显示原有观测时间。' : '本地快照未变更。岗位状态和来源观测时间见各岗位详情。' };
  }
  function fmtToday() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

  /* ---- 路径感知优先级（确定性乘子） ---- */
  function pathPriority(path, gap) {
    const w = gap.maxWeight;
    if (path === 'baoyan') return round2(w * 1.3 + (gap.status === 'evidenced' ? 0.7 : 0));
    return round2(w * 1.0 + (gap.status === 'evidenced' ? 1.2 : 0));
  }

  /* ---- 教育部 2026 本科专业目录（883 专业 → 16 标准专业族）确定性归一引擎 ---- */
  const DEFAULT_MAJOR_FAMILIES = [
    { id:'cs', name:'计算机与智能科学类', shortName:'计算机·AI', legacyMajor:'cs', majorGroup:'理工', aliases:['计算机','计科','软工','网安','人工智能','数据科学','软件工程','具身智能'], keywords:['计算机','软件','人工智能','数据科学','网络工程','信息安全','网络空间安全','物联网','数字媒体技术','智能科学','空间信息','密码','区块链','具身智能'] },
    { id:'ee_auto', name:'电子信息·电气与自动化类', shortName:'电子·电气·自动化', legacyMajor:'mat_mech', majorGroup:'理工', aliases:['电子信息','电气','自动化','通信','微电子','集成电路','光电'], keywords:['电子信息','通信工程','微电子','集成电路','光电','电气工程','自动化','测控','电磁场','电波','柔性电子','智能电网','轨道交通信号','脑机'] },
    { id:'mech_aero', name:'机械·航空·车辆与机器人工程类', shortName:'机械·车辆·航空机器人', legacyMajor:'mat_mech', majorGroup:'理工', aliases:['机械','机电','车辆','机器人','航空航天','船舶'], keywords:['机械','机电','车辆','汽车','机器人','航空','航天','飞行器','船舶','轮机','工业工程','智能制造','增材制造','低空技术','过程装备'] },
    { id:'mat_chem', name:'材料·化学与化工制药类', shortName:'材料·化学·化工', legacyMajor:'mat_mech', majorGroup:'理工', aliases:['材料','化学','化工','高分子','应用化学'], keywords:['材料','高分子','冶金','金属','无机非金属','纳米','化学','化工','精细化工','分子科学','化学生物学','涂料','化妆品技术'] },
    { id:'env_energy', name:'能源动力·环境与碳中和类', shortName:'能动·环境·双碳', legacyMajor:'mat_mech', majorGroup:'理工', aliases:['能动','环境工程','新能源','碳中和','储能','安全工程'], keywords:['能源与动力','新能源','储能','核工程','核技术','碳中和','氢能','环境工程','环境科学','环境生态','给水','环保','资源循环','安全工程','应急技术'] },
    { id:'civil_geo', name:'土木·建筑·城规·水利与测绘地矿类', shortName:'土建·城规·测绘地矿', legacyMajor:'mat_mech', majorGroup:'理工', aliases:['土木','建筑学','城规','城乡规划','给排水','工程造价','测绘','地质','古生物学'], keywords:['土木','建筑学','城乡规划','风景园林','给排水','建环','智能建造','工程管理','工程造价','水利','水务','港口','测绘','遥感','地理信息','地理科学','地质','古生物','采矿','石油工程','海洋科学','大气科学','天文','地球物理'] },
    { id:'math_phys', name:'数学·统计·物理与力学类', shortName:'数学·统计·物理力学', legacyMajor:'cs', majorGroup:'理工', aliases:['数学','应用数学','统计学','应用统计','物理学','理论力学','精算学'], keywords:['数学','数理','统计学','应用统计','精算','物理学','应用物理','量子信息','理论与应用力学','工程力学','系统科学'] },
    { id:'bio_agri', name:'生物科学·农林·动医与食品科学类', shortName:'生科·农林·动医·食品', legacyMajor:'mat_mech', majorGroup:'生命医药', aliases:['生物科学','生物技术','农学','动物医学','动医','林学','园艺','茶学','食品科学'], keywords:['生物科学','生物技术','生物信息','生物工程','生态学','神经科学','农学','园艺','植物保护','茶学','烟草','种子','智慧农业','动物科学','动物医学','兽医','蚕学','蜂学','林学','园林','水产','草业','食品科学','食品质量','粮食','酿酒','葡萄与葡萄酒'] },
    { id:'med_pharm', name:'临床医学·口腔·公卫·药学与护理类', shortName:'临床·口腔·公卫·药护', legacyMajor:'mat_mech', majorGroup:'生命医药', aliases:['临床医学','临床','口腔医学','口医','预防医学','中医学','药学','临床药学','法医学','法医','护理学'], keywords:['基础医学','临床医学','麻醉','医学影像','眼视光','精神医学','儿科学','口腔医学','预防医学','公共卫生','全球健康','中医学','针灸','中西医','药学','药物','中药','法医学','医学检验','康复','护理学','助产','生物医学工程','智能医学','医疗器械'] },
    { id:'econ_fin', name:'经济学·金融·财政与数字经济类', shortName:'经济·金融·财税·国贸', legacyMajor:'econ', majorGroup:'经管', aliases:['经济学','金融学','金融工程','财政学','税收学','国际经济与贸易','国贸','数字经济'], keywords:['经济学','国民经济','数字经济','财政学','税收学','金融学','金融工程','保险学','投资学','金融数学','信用管理','经济与金融','金融科技','国际经济与贸易','贸易经济'] },
    { id:'mgmt_acct', name:'工商管理·财会审计·电商与供应链类', shortName:'工商·财会·电商·供应链', legacyMajor:'econ', majorGroup:'经管', aliases:['工商管理','会计学','财务管理','审计学','市场营销','人力资源管理','信管','电子商务','物流管理','供应链管理'], keywords:['工商管理','市场营销','会计学','财务管理','国际商务','人力资源','审计学','资产评估','文化产业管理','信息管理与信息系统','大数据管理','物流','供应链','采购管理','电子商务','跨境电子商务','旅游管理','酒店管理','会展','农林经济管理'] },
    { id:'law_pub', name:'法学·知识产权·公安与公共管理类', shortName:'法学·知产·公管·政社', legacyMajor:'econ', majorGroup:'经管', aliases:['法学','知识产权','知产','国际法','政治学','社会学','行政管理','行管','公共事业管理','纪检监察'], keywords:['法学','知识产权','监狱学','信用风险管理与法律','国际经贸规则','司法','纪检监察','政治学','外交学','国际事务','社会学','社会工作','人类学','女性学','家政学','民族学','马克思主义','中国共产党','科学社会主义','公安','侦查','治安','边防','禁毒','公共事业管理','行政管理','劳动与社会保障','土地资源管理','城市管理','海关管理','应急管理','养老服务','慈善管理'] },
    { id:'chinese_hist', name:'中国语言文学·历史·哲学与文博类', shortName:'中文·历史·哲学·文博', legacyMajor:'chinese', majorGroup:'人文', aliases:['汉语言文学','中文','汉语国际教育','汉教','历史学','考古学','文物与博物馆学','文博','哲学','图书馆学','档案学'], keywords:['汉语言','中国少数民族语言','古典文献','秘书学','国际中文教育','汉语国际教育','历史学','世界史','考古学','文物与博物馆','文物保护','外国历史','哲学','逻辑学','宗教学','伦理学','图书馆学','档案学'] },
    { id:'fl_trans', name:'外国语言文学·翻译与国际组织类', shortName:'外语·翻译·小语种', legacyMajor:'chinese', majorGroup:'人文', aliases:['英语','商务英语','翻译','日语','法语','德语','俄语','西班牙语','西语','阿拉伯语','阿语'], keywords:['英语','俄语','德语','法语','西班牙语','阿拉伯语','日语','波斯语','朝鲜语','韩语','菲律宾语','梵语','印地语','泰语','乌尔都语','希伯来语','越南语','豪萨语','斯瓦希里语','阿尔巴尼亚语','保加利亚语','波兰语','捷克语','斯洛伐克语','罗马尼亚语','葡萄牙语','瑞典语','塞尔维亚语','土耳其语','希腊语','匈牙利语','意大利语','马来语','缅甸语','柬埔寨语','老挝语','翻译','商务英语','语言学'] },
    { id:'media_art', name:'新闻传播·艺术设计·戏剧影视与音乐美术类', shortName:'新传·设计·影视·美音', legacyMajor:'chinese', majorGroup:'人文', aliases:['新闻学','传播学','广告学','网络与新媒体','视觉传达设计','视传','环境设计','环艺','产品设计','数字媒体艺术','数媒','动画','音乐表演','播音','编导','美术学'], keywords:['新闻学','广播电视','广告学','传播学','编辑出版','网络与新媒体','数字出版','时尚传播','国际新闻','艺术史论','艺术管理','非物质文化遗产','音乐表演','音乐学','作曲','舞蹈','航空服务艺术','流行音乐','表演','戏剧','电影学','影视','录音艺术','播音','动画','美术学','绘画','雕塑','摄影','书法','中国画','实验艺术','跨媒体','漫画','视觉传达','环境设计','产品设计','服装','公共艺术','工艺美术','数字媒体艺术','艺术与科技','陶瓷','包装设计','珠宝','游戏艺术'] },
    { id:'edu_psych', name:'教育学·心理学与体育学类', shortName:'教育·心理·体育', legacyMajor:'chinese', majorGroup:'人文', aliases:['教育学','学前教育','小学教育','教育技术学','特殊教育','心理学','应用心理学','体育教育','运动训练'], keywords:['教育学','科学教育','人文教育','教育技术','艺术教育','学前教育','小学教育','特殊教育','华文教育','融合教育','运动训练','体育教育','社会体育','武术','运动人体科学','运动康复','休闲体育','体能训练','冰雪运动','电子竞技运动','心理学','应用心理学'] },
  ];
  const MAJOR_FAMILIES = (Array.isArray(D.majorFamilies) && D.majorFamilies.length === 16 ? D.majorFamilies : DEFAULT_MAJOR_FAMILIES);
  const MAJOR_FAMILY_BY_ID = new Map(MAJOR_FAMILIES.map(f => [f.id, f]));
  const MOE_MAJORS = Array.isArray(D.moeMajors)
    ? D.moeMajors.map(row => Array.isArray(row)
      ? { code: row[0], name: row[1], familyId: row[2], className: row[3] || '', aliases: row[4] || [] }
      : row)
    : [];
  const MOE_BY_CODE = new Map(MOE_MAJORS.map(m => [String(m.code).toLowerCase(), m]));
  const MOE_BY_EXACT = new Map(MOE_MAJORS.map(m => [String(m.name).toLowerCase(), m]));
  const normMajorStr = s => String(s || '').trim().toLowerCase()
    .replace(/[（）()【】\[\]·•\s]/g, '')
    .replace(/(?:本科|专业|方向|系|学院|大类|实验班|卓越班|拔尖班|基地班)$/g, '');
  const MOE_BY_NORM = new Map(MOE_MAJORS.map(m => [normMajorStr(m.name), m]));
  const MOE_ALIAS_MAP = new Map();
  if (D.majorAliases && typeof D.majorAliases === 'object') {
    for (const [k, v] of Object.entries(D.majorAliases)) {
      MOE_ALIAS_MAP.set(k.toLowerCase(), Array.isArray(v) ? { code: v[0], name: v[1], familyId: v[2] } : v);
    }
  }
  for (const f of MAJOR_FAMILIES) {
    for (const al of (f.aliases || [])) {
      const k = al.toLowerCase();
      if (!MOE_ALIAS_MAP.has(k)) MOE_ALIAS_MAP.set(k, { code: null, name: f.name, familyId: f.id });
    }
  }
  const MOE_SORTED_DESC = [...MOE_MAJORS].sort((a, b) => b.name.length - a.name.length);
  const FAMILY_KW_DESC = MAJOR_FAMILIES
    .flatMap(f => [...(f.aliases || []), ...(f.keywords || [])].map(kw => ({ kw: kw.toLowerCase(), familyId: f.id })))
    .sort((a, b) => b.kw.length - a.kw.length);

  function resolveMajorInfo(majorStr) {
    const raw = String(majorStr || '').trim();
    if (!raw) return null;
    const lower = raw.toLowerCase();
    if (MAJOR_FAMILY_BY_ID.has(lower)) {
      const f = MAJOR_FAMILY_BY_ID.get(lower);
      return { familyId: f.id, code: null, name: f.name, matchType: 'family_id' };
    }
    if (MOE_BY_CODE.has(lower)) {
      const m = MOE_BY_CODE.get(lower);
      return { familyId: m.familyId, code: m.code, name: m.name, matchType: 'moe_code' };
    }
    if (MOE_BY_EXACT.has(lower)) {
      const m = MOE_BY_EXACT.get(lower);
      return { familyId: m.familyId, code: m.code, name: m.name, matchType: 'exact_name' };
    }
    if (MOE_ALIAS_MAP.has(lower)) {
      const a = MOE_ALIAS_MAP.get(lower);
      return { familyId: a.familyId, code: a.code || null, name: a.name || raw, matchType: 'alias' };
    }
    const norm = normMajorStr(raw);
    if (!norm) return null;
    if (MOE_BY_NORM.has(norm)) {
      const m = MOE_BY_NORM.get(norm);
      return { familyId: m.familyId, code: m.code, name: m.name, matchType: 'normalized_name' };
    }
    if (MOE_ALIAS_MAP.has(norm)) {
      const a = MOE_ALIAS_MAP.get(norm);
      return { familyId: a.familyId, code: a.code || null, name: a.name || raw, matchType: 'normalized_alias' };
    }
    for (const m of MOE_SORTED_DESC) {
      if (m.name.length >= 2 && norm.includes(m.name.toLowerCase())) {
        return { familyId: m.familyId, code: m.code, name: m.name, matchType: 'contains_major_name' };
      }
    }
    for (const { kw, familyId } of FAMILY_KW_DESC) {
      if (kw.length >= 2 && norm.includes(kw)) {
        return { familyId, code: null, name: raw, matchType: 'family_keyword' };
      }
    }
    return null;
  }
  function majorOf(majorStr) {
    const raw = String(majorStr || '').trim();
    if (!raw) return null;
    if (['cs', 'mat_mech', 'econ', 'chinese'].includes(raw)) return raw;
    const info = resolveMajorInfo(raw);
    return info ? info.familyId : null;
  }
  function searchMajors(query = '', limit = 24) {
    const q = String(query || '').trim().toLowerCase();
    const source = MOE_MAJORS.length ? MOE_MAJORS : MAJOR_FAMILIES.map(f => ({ code: f.id, name: f.name, familyId: f.id, className: f.shortName, aliases: f.aliases || [] }));
    if (!q) return source.slice(0, limit).map(m => ({ ...m, familyName: MAJOR_FAMILY_BY_ID.get(m.familyId)?.shortName || m.familyId }));
    const scored = [];
    for (const m of source) {
      const nameL = m.name.toLowerCase();
      const codeL = String(m.code || '').toLowerCase();
      const als = (m.aliases || []).map(a => a.toLowerCase());
      let s = 0;
      if (nameL === q || codeL === q) s = 100;
      else if (als.includes(q)) s = 95;
      else if (nameL.startsWith(q) || codeL.startsWith(q)) s = 85;
      else if (als.some(a => a.startsWith(q))) s = 80;
      else if (nameL.includes(q)) s = 70;
      else if (String(m.className || '').toLowerCase().includes(q)) s = 55;
      if (s > 0) scored.push({ ...m, familyName: MAJOR_FAMILY_BY_ID.get(m.familyId)?.shortName || m.familyId, _s: s });
    }
    return scored.sort((a, b) => b._s - a._s || a.name.length - b.name.length || String(a.code).localeCompare(String(b.code))).slice(0, limit);
  }
  function resolveCourseId(name, major) {
    const n = String(name || '').replace(/[《》（）()\s]/g, '').trim();
    if (!n) return null;
    const pool = coursesOfMajor(major);
    let hit = pool.find((c) => c.name === n) || pool.find((c) => n.includes(c.name) || c.name.includes(n));
    if (hit) return hit.id;
    hit = D.courses.find((c) => c.name === n) || D.courses.find((c) => n.includes(c.name) || c.name.includes(n));
    return hit ? hit.id : null;
  }
  const PATH_MAP = { baoyan: 'baoyan', kaoyan: 'kaoyan', liuxue: 'abroad', jiuye: 'job' };
  function gradYearFromGrade(grade) {
    const g = { '大一': 1, '大二': 2, '大三': 3, '大四': 4 }[String(grade || '大三').slice(0, 2)] || 3;
    return 2028 + (3 - g);
  }
  function ccProfileFromState(st) {
    const p = st.profile;
    const major = majorOf(p.major);
    const courseRecords = (p.courses || []).map(c => ({ ...c, id: c.id || resolveCourseId(c.name, major) }));
    const listed = new Set(courseRecords.map(course => course.id));
    const isCompletedStatus = status => ['已通过', '已修', 'completed'].includes(status);
    const completedCourseIds = [...new Set([
      ...(p.completedCourseIds || []).filter(id => !listed.has(id)),
      ...courseRecords.filter(course => isCompletedStatus(course.status)).map(course => course.id),
    ].filter(Boolean))];
    const inProgress = courseRecords.filter(course => ['在修', 'in_progress'].includes(course.status));
    const completedCourseSkillIds = [...new Set(courseRecords.filter(course => isCompletedStatus(course.status))
      .flatMap(course => extractSkillsFromText(course.name).map(skill => skill.skillId)))];
    const inProgressCourseSkillIds = [...new Set(inProgress.flatMap(course => extractSkillsFromText(course.name).map(skill => skill.skillId)))];
    const evidences = (p.evidences || []).map(ev => ({ ...ev, type: canonicalEvidenceType(ev) }));
    for (const [index, achievement] of (p.achievements || []).entries()) {
      if (evidences.some(e => e.id === achievement.id || (!achievement.id && e.title === achievement.title))) continue;
      const materials = Array.isArray(achievement.materials) ? achievement.materials.filter(Boolean) : [];
      const suggestedText = Array.isArray(achievement.suggestedSkills) ? achievement.suggestedSkills.join(' ') : '';
      const text = [achievement.title, achievement.desc, achievement.role, achievement.originalText, suggestedText].filter(Boolean).join(' ');
      const materialUrl = materials.find(line => /^https?:\/\//i.test(String(line).trim()));
      const resolvedUrl = achievement.artifactUrl || (materialUrl ? String(materialUrl).trim() : null);
      const draftEv = { id: achievement.id || 'ev_legacy_' + (djb2(text + '|' + achievement.type) >>> 0).toString(36),
        title: achievement.title || '成果 ' + (index + 1), description: [achievement.role ? '角色：' + achievement.role : '', achievement.desc || ''].filter(Boolean).join(' · '), type: achievement.type,
        courseId: resolveCourseId(achievement.title, major), skillIds: [...new Set(extractSkillsFromText(text).map(s => s.skillId))],
        verificationStatus: achievement.verificationStatus || 'unverified', observedAt: achievement.observedAt || null,
        artifactUrl: resolvedUrl, hasPortfolio: !!(resolvedUrl || materials.length),
        verified: achievement.verificationStatus === 'user_confirmed' || !!achievement.verified,
        metrics: Array.isArray(achievement.metrics) ? achievement.metrics : [] };
      draftEv.type = canonicalEvidenceType(draftEv);
      evidences.push(draftEv);
    }
    if (!hasHardcoreExperience({ evidences })) {
      const designCourseRe = /课程设计|课设|综合.*实践|创新实践|实训|综合实验|近代物理实验|建模竞赛训练|学年论文|毕业设计|毕业论文/;
      for (const [idx, course] of courseRecords.entries()) {
        if (!course?.name || !designCourseRe.test(course.name)) continue;
        if (!isCompletedStatus(course.status) && !['在修', 'in_progress'].includes(course.status)) continue;
        if (evidences.some(e => e.title === course.name || (course.id && e.courseId === course.id))) continue;
        const taught = course.id ? (COURSE_BY_ID.get(course.id)?.teaches || []) : [];
        const extracted = extractSkillsFromText(course.name + ' ' + (course.major || p.major || '')).map(s => s.skillId);
        const skillIds = [...new Set([...taught, ...extracted])];
        if (!skillIds.length) continue;
        const done = isCompletedStatus(course.status);
        evidences.push({
          id: 'ev_cdesign_' + (djb2(course.name + '|' + idx) >>> 0).toString(36),
          title: course.name,
          description: '专业实践与课程设计环节（来自已修课程档案）',
          type: '课设',
          courseId: course.id || null,
          skillIds,
          verificationStatus: done ? 'user_confirmed' : 'unverified',
          observedAt: null,
          artifactUrl: null,
          hasPortfolio: false,
          verified: done,
          metrics: [],
        });
      }
    }
    const graduationDate = /^20\d\d-(?:0[1-9]|1[0-2])$/.test(p.graduationDate || '') ? p.graduationDate : null;
    const graduationYear = graduationDate ? Number(graduationDate.slice(0, 4)) : null;
    return { schemaVersion: EMPLOYMENT_SCHEMA_VERSION, major, majorRaw: p.major || '', degree: DEGREE_RANK[p.degree] ? p.degree : null,
      graduationDate, graduationYear, graduationDateSource: graduationDate ? p.graduationDateSource || 'user_confirmed' : null,
      gpaPercent: typeof p.gpa === 'number' && Number.isFinite(p.gpa) ? p.gpa : null,
      rank: p.rank > 0 && p.rankTotal >= p.rank ? { position: p.rank, total: p.rankTotal } : null,
      inProgressCourseIds: inProgress.map(course => course.id).filter(Boolean), completedCourseSkillIds, inProgressCourseSkillIds,
      preferences: st.jobs?.preferences || {}, personalized: st.jobs?.personalized !== false,
      completedCourseIds, evidences, weeklyHours: p.weeklyHours || 8,
      internWindow: p.intern && p.intern !== '未确定' ? p.intern : null,
      intendedPaths: (st.paths || []).map((k) => PATH_MAP[k]).filter(Boolean),
      targetReqIds: (st.jobs && st.jobs.targetReqIds) || [], isStudentCadre: !!p.isStudentCadre };
  }

  /* ---- Phase3 推荐维度：16 专业族对口 / 双轨交叉破局 / 项目关联 / 薪资归一 / 三档推荐（全部确定性，匹配度≠录取概率） ---- */
  const MAJOR_GROUP = {
    cs: '理工', ee_auto: '理工', mech_aero: '理工', mat_chem: '理工',
    env_energy: '理工', civil_geo: '理工', math_phys: '理工',
    bio_agri: '生命医药', med_pharm: '生命医药',
    econ_fin: '经管', mgmt_acct: '经管', law_pub: '经管',
    chinese_hist: '人文', fl_trans: '人文', media_art: '人文', edu_psych: '人文',
    mat_mech: '理工', econ: '经管', chinese: '人文',
  };
  const DIRECT_MAJOR_EQUIV = {
    cs: ['cs'],
    ee_auto: ['mat_mech'],
    mech_aero: ['mat_mech'],
    mat_chem: ['mat_mech'],
    env_energy: ['mat_mech'],
    civil_geo: ['mat_mech'],
    math_phys: ['cs', 'mat_mech'],
    bio_agri: [],
    med_pharm: [],
    econ_fin: ['econ'],
    mgmt_acct: ['econ'],
    law_pub: [],
    chinese_hist: ['chinese'],
    fl_trans: ['chinese'],
    media_art: ['chinese'],
    edu_psych: ['chinese'],
    mat_mech: ['mech_aero', 'ee_auto', 'mat_chem', 'env_energy', 'civil_geo'],
    econ: ['econ_fin', 'mgmt_acct'],
    chinese: ['chinese_hist', 'fl_trans', 'media_art', 'edu_psych'],
  };
  function majorAlignmentOf(p, req) {
    const ms = req.majors || [];
    if (!p.major || !ms.length) return { level: '依据不足', score: null };
    if (ms.includes(p.major)) return { level: '对口', score: 1 };
    const hasCanonicalTarget = ms.some(m => !['cs', 'mat_mech', 'econ', 'chinese'].includes(m));
    const isLegacyProfile = ['mat_mech', 'econ', 'chinese'].includes(p.major);
    if ((!hasCanonicalTarget || isLegacyProfile) && (DIRECT_MAJOR_EQUIV[p.major] || []).some(eq => ms.includes(eq))) {
      return { level: '对口', score: 1 };
    }
    const g = MAJOR_GROUP[p.major];
    if (g && ms.some((m) => MAJOR_GROUP[m] === g)) return { level: '相关', score: 0.6 };
    return { level: '跨专业', score: 0.25 };
  }
  const CROSSOVER_DIRECTION_BY_MAJOR = {
    law_pub: ['product', 'people', 'finance', 'content'],
    civil_geo: ['product', 'data', 'supply', 'environment'],
    env_energy: ['manufacturing', 'materials', 'data', 'supply'],
    bio_agri: ['healthcare', 'data', 'product', 'commerce'],
    med_pharm: ['data', 'product', 'content', 'commerce'],
    chinese_hist: ['product', 'people', 'education', 'legal'],
    fl_trans: ['product', 'commerce', 'content', 'supply'],
    media_art: ['product', 'software', 'commerce'],
    edu_psych: ['product', 'people', 'content', 'data'],
    math_phys: ['data', 'finance', 'software', 'hardware'],
    mat_chem: ['manufacturing', 'environment', 'healthcare', 'reliability'],
    mech_aero: ['embedded', 'automation', 'data', 'product'],
    ee_auto: ['software', 'data', 'systems', 'product'],
    econ_fin: ['data', 'product', 'legal'],
    mgmt_acct: ['data', 'product', 'legal', 'global'],
    cs: ['product', 'finance', 'embedded'],
  };
  function jobTrackRelationOf(p, req) {
    if (!p?.major || !req) return 'other';
    const ma = majorAlignmentOf(p, req);
    if (ma.level === '对口') return 'direct';
    const fam = jobFamilyOf(req);
    const crossDirs = CROSSOVER_DIRECTION_BY_MAJOR[p.major] || [];
    if (ma.level === '相关' || (fam && crossDirs.includes(fam.directionId))) return 'crossover';
    const title = String(req.title || '').toLowerCase();
    if (/复合|交叉|ai\+|数字化|合规|用户研究|商业分析|海外|本地化|数据运营|产品经理|管培生/.test(title)) return 'crossover';
    return 'other';
  }
  const MATCH_WEIGHTS = { skills: 0.40, project: 0.26, internship: 0.10, direction: 0.08, location: 0.06, jobType: 0.04, salary: 0.02, portfolio: 0.04 };
  function scoreMatchFactors(factors, weights) {
    if (factors.skills == null && factors.project == null && factors.internship == null) return null;
    const active = Object.keys(MATCH_WEIGHTS).filter(key => factors[key] != null);
    const total = active.reduce((sum,key) => sum + weights[key], 0);
    return total ? Math.round(100 * active.reduce((sum,key) => sum + weights[key] * factors[key], 0) / total) : null;
  }
  const TAXONOMY_VERSION = '2026.11.3';
  const CAREER_DIRECTIONS = [
    ['hardware', '硬件与电子电路', 'mat_mech', ['analog_digital', 'pcb', 'mcu', 'fpga_verilog', 'rf_signal_dsp', 'semicon_process'], [
      ['circuits', '硬件开发 / 电路设计', ['硬件工程师', '电路设计', '电源工程', 'pcb', '模拟ic设计', '芯片后端', '数字后端', 'ic设计', 'ic验证', 'fpga', '射频工程师', 'dram设计验证', 'dram design verification', '光学工程', '光电子', '中性原子系统', '芯片设计', '芯片验证', '芯片硅后验证', '芯片架构', '芯片的架构', 'dft工程师']]],
      ['ee_auto', 'math_phys', 'mat_mech'],
    ],
    ['embedded', '嵌入式软硬件', 'mat_mech', ['embedded_c', 'mcu', 'rtos', 'industrial_bus', 'ros_slam'], [
      ['firmware', 'MCU / 固件', ['固件', 'mcu', 'stm32', '单片机', '嵌入式软件']],
      ['drivers', 'BSP / 驱动', ['bsp', '驱动开发', '设备驱动', '电机驱动']],
      ['embedded-linux', 'Embedded Linux / IoT / ROS', ['嵌入式', '物联网', 'iot', 'linux系统', 'ros', 'slam']],
    ], ['ee_auto', 'mech_aero', 'cs', 'mat_mech']],
    ['mechanical', '机械设计与结构', 'mat_mech', ['cad_drawing', 'solidworks', 'mechanics_of_materials', 'finite_element', 'cae_cfd_sim', 'cnc_cam_mfg'], [
      ['mechanical-design', '机械与结构设计', ['机械设计', '结构工程', '结构设计', '仿真工程', 'cae', '传动研发', '热设计', '工业设计', '车辆工程', '气动设计', '总体设计', '液压工程师']],
    ], ['mech_aero', 'mat_mech']],
    ['automation', '自动化与控制', 'mat_mech', ['plc', 'control_system', 'industrial_bus', 'ros_slam', 'power_grid_relay'], [
      ['automation-control', 'PLC / 运动控制 / 电力系统', ['plc', '自动化', '运动控制', '机器人控制', '电机控制', '电气控制', '电气工程', '规控', 'motor and electronic control', '电气设计', '继电保护', '变电', '电网调度', '输配电']],
    ], ['ee_auto', 'mech_aero', 'mat_mech']],
    ['reliability', '测试与可靠性', 'mat_mech', ['quality_control', 'experiment_design', 'analog_digital'], [
      ['hardware-testing', '硬件测试与可靠性', ['硬件测试', '可靠性', '环境试验', 'emc', '电性能测试', 'gtt tvc', '售后技术支持', '技术支持工程师']],
    ], ['ee_auto', 'mech_aero', 'mat_mech']],
    ['manufacturing', '制造 / 工艺 / 设备', 'mat_mech', ['process_engineering', 'quality_control', 'spc_six_sigma', 'cad_drawing', 'cnc_cam_mfg'], [
      ['process', '工艺与制造工程', ['工艺工程', '制造工程', '设备工程', '工艺开发', 'npi', '质量工程', '生产副经理', '检验员',
        '器件工艺研发', '发动机工艺设计', '精益工程师', '精益储干', 'sqe助理工程师', '机电技术员', '机电管培生', 'plant trainee (数字化/ai方向)', '质检员', '商品质检', '质量管理工程师', '设备员', '生产助理']],
    ], ['mech_aero', 'mat_chem', 'mat_mech']],
    ['materials', '电池、材料与精细化工', 'mat_mech', ['battery_materials', 'materials_science', 'experiment_design', 'process_engineering', 'chem_process_aspen', 'mat_characterization', 'chromatography_ms'], [
      ['battery-development', '电池与新材料研发', ['电芯开发', '光伏电池研发', '材料研发', '高分子', '化工研发', '金属材料', '复合材料', '半导体材料', '薄膜工艺']],
      ['materials-chemical', '化学分析与化工合成', ['化学分析', '有机合成', '合成研发', '分析测试', '理化检验', '仪器分析', '催化研发', '涂料研发', '化妆品配方', '日化研发', '化工工艺', '工艺技术员']],
    ], ['mat_chem', 'env_energy', 'mat_mech']],
    ['software', '软件开发', 'cs', ['java', 'golang', 'javascript', 'sql_rdbms', 'redis', 'git_collab', 'api_design'], [
      ['backend', '服务端与全栈', ['后端', '后台开发', '服务端', '全栈', 'java开发', 'go开发', 'golang', '软件开发', '运营开发', '研发工程师']],
      ['frontend', '前端与客户端', ['前端', '客户端', '安卓', 'android', 'ios开发', '小程序开发']],
    ], ['cs', 'math_phys']],
    ['data', '数据与人工智能', 'cs', ['python', 'data_analysis', 'sql_bi', 'statistics', 'ml_basics', 'deep_learning', 'computer_vision', 'ros_slam', 'llm_app_dev', 'ai_agent_workflow', 'math_modeling_opt'], [
      ['data-analysis', '数据工程与分析', ['数据分析', '数据开发', '数据工程', '商业分析', '数据科学', '数据梳理', '统计信息岗', '运筹优化']],
      ['machine-learning', '算法与机器学习', ['算法', '机器学习', '大模型', '深度学习', 'ai工程', 'ai for science', '视觉算法', '3d视觉', '双目视觉', '感知算法', '多模态', '具身智能', '机器人算法', '自动驾驶', '物理ai', '推荐模型建模', '视频世界模型']],
      ['ai-applications', 'AI 应用与评测', ['agent开发', 'agent 开发', 'ai agent', 'ai应用工程师', 'ai评测分析师', 'ai安全', 'ai开发工程师']],
    ], ['cs', 'math_phys']],
    ['systems', '系统与测试', 'cs', ['os', 'cpp_modern', 'computer_networks', 'linux_deploy', 'cloud_k8s', 'software_testing'], [
      ['software-quality', '软件测试与运维', ['软件测试', '测试开发', '运维', '网络安全', '信息安全', 'security engineer', '云计算', '测试与质量管理', 'gms认证测试', 'sre', '运行维护岗']],
      ['systems-development', '系统开发与基础架构', ['高性能计算', '基础架构', '游戏引擎开发', '流媒体开发', 'c++开发', '系统工程', 'ai infra', 'agent infra', '推理极致性能架构']],
    ], ['cs', 'ee_auto']],
    ['product', '产品与数字运营', 'econ', ['competitive_analysis', 'market_research', 'business_analysis', 'growth_ops', 'content_ops', 'ux_research'], [
      ['product-operations', '产品与运营', ['产品经理', '产品运营', '用户运营', '市场运营', '内容运营', '产品策划', '商家产品', '电商运营', '跨境电商', '类目运营', '游戏策划', '游戏发行', '行业运营', '运营管理', '客群运营', '客服系统运营', '项目管理', '项目实习生-产品', '平台产品经理', '业务管理运营', '策略运营', '垂类运营', '社群运营', '直播运营', '模型运营', '技术运营', '抖店运营', '广告产品实习', 'product operations', 'kol运营']],
      ['brand-marketing', '品牌、市场与用户研究', ['市场营销', '市场实习生', '市场研究', '用户研究', '品牌公关', '公关', '品牌传播', '品牌策划', '营销管培生', '社媒运营', '商务拓展', '客户成功', '解决方案', '产品商务', '项目实习生-市场', '医药代表', '城市经理', '商务专员', '营销实习生', '营销策划', '产品营销', 'brand marketing', '消费者市场洞察', '品牌宣传', '品牌管理实习']],
    ], ['mgmt_acct', 'econ_fin', 'econ']],
    ['content', '内容、设计与文博传播', 'chinese', ['copywriting', 'new_media_ops', 'video_editing', 'language_norm', 'figma_uiux', 'visual_branding', '3d_modeling_dcc', 'av_production', 'archival_museum', 'ancient_philology'], [
      ['editorial', '编辑、策展与新媒体', ['编辑', '文案', '内容策划', '新媒体', '创作', '编导实习生', '漫剧发行运营', '内容培训生', '视频设计师', '音频策划', '文化交流', '摄影师', '实习拍剪', '直播中控', '舆情分析师', '舆情管理专员', '记者', '编校', '出版', '策展', '文博', '档案管理', '图书管理员']],
      ['visual-design', '视觉、UI/UX与数字艺术', ['视觉设计', '交互设计', '技术美术', '角色设计', 'ui设计', '创意设计', '品牌设计', '游戏动效设计', '动画', '平面设计', '原画', '3d设计师', '活动产品设计', '服装设计', '包装设计', '环境艺术设计', '舞美设计']],
    ], ['chinese_hist', 'media_art', 'chinese']],
    ['finance', '财务、投资与精算风控', 'econ', ['financial_accounting', 'audit_basics', 'financial_modeling', 'valuation', 'industry_research', 'cpa_accounting', 'tax_planning', 'risk_compliance', 'quant_backtest', 'actuarial_pricing'], [
      ['finance-accounting', '财务、会计与审计税务', ['审计岗位', '审计专员', '审计实习生', '财务管理岗', '财务实习生', '费用会计', '税务咨询顾问', '税务专员', '应收实习生', '费用实习生', '财经线', '会计', '财务部', '财务管理', '资金管理']],
      ['finance-investment', '投研、量化估值与风险管理', ['投资分析', '投资助理', '投资专员', '投资研究岗', '金融风险管理', '金融合规', '风险管理岗', '精算定价', '内控与风险管理', '投资银行类', '投资者关系', '产业研究', '生态研究', '车险', '基金运营', '基金经理', '财富管理', '账户投资', '精算岗', '信用销售交易', '衍生品销售', '量化研究', '行研实习生']],
      ['bank-insurance', '银行柜面与保险业务', ['柜员','保单运营','核保管家','银行柜面','团体保险业务','客户经理（银行）','核保','理赔专员']],
    ], ['econ_fin', 'mgmt_acct', 'math_phys', 'econ']],
    ['legal', '法务、合规与公共事务', 'law_pub', ['legal_research', 'contract_review', 'bar_exam', 'ip_compliance', 'public_policy', 'litigation_arbitration', 'risk_compliance'], [
      ['law-compliance', '法务、知识产权与政务合规', ['法务', '法律顾问', '合规专员', '合规管理', '资质合规', '知识产权', '专利代理', '专利工程', '商标专员', '诉讼专员', '涉外法务', '数据合规', '政策研究', '政务专员', '党务专员', '纪检专员', '社会工作']],
    ], ['law_pub']],
    ['people', '人力资源与组织支持', 'econ', ['project_mgmt', 'teamwork_comm', 'office_advanced', 'market_research'], [
      ['people-operations', '招聘与人力运营', ['人力资源', '人力运营', '人事行政实习', '招聘专员', '招聘实习生', '校园招聘中台', '人力管培生', 'ai-hr培训生', 'hr信息智能化', 'hrbp', 'hr学习与发展', '组织发展岗', '人员管理岗', '培训管理岗']],
      ['office-administration', '行政与组织文化', ['行政管理', '行政实习生', '活动行政', '企业文化', '秘书', '公共事务']],
    ], ['mgmt_acct', 'law_pub', 'edu_psych', 'econ']],
    ['education', '教学、教研与心理发展', 'chinese', ['teaching_design', 'teacher_cert', 'logic_expression', 'language_norm', 'psych_assessment', 'counseling_eap', 'teamwork_comm'], [
      ['education-training', '学科教学、教研与培训', ['一对一教师', '校招教师', '主讲教师', '主讲老师', '教研实习生', '学业管理助教', '培训设计与教研', '培训讲师', '讲师运营', '课程顾问', '课教师', '英语教师', '数学教师', '物理教师', '化学教师', '生物教师', '政治教师', '历史教师', '地理教师', '语文教师', '体育教师', '音乐教师', '美术教师', '思维教师', '故事会教师', '博文赏析教师', '托福教师', '助教实习生', '雅思直通车导师']],
      ['psych-counseling', '心理咨询、测评与学生发展', ['心理教师', '心理老师', '心理咨询', '心理辅导', '生涯规划师', '人才测评', '特教老师']],
    ], ['edu_psych', 'chinese_hist', 'fl_trans', 'math_phys', 'chinese']],
    ['global', '外语翻译、出海与国际业务', 'fl_trans', ['translation_catti', 'cross_border_bd', 'multilingual_loc', 'foreign_lang_proficiency', 'intl_trade_customs', 'english_ielts'], [
      ['global-language', '多语种翻译与出海本地化', ['翻译', '口译', '笔译', '本地化', '海外运营', '海外推广', '海外市场', '海外客户', '外贸业务', '单证员', '关务', '小语种', '阿拉伯语', '西班牙语', '俄语', '法语', '德语', '日语', '韩语', '葡萄牙语', '意大利语', '越南语', '泰语', '涉外商务']],
    ], ['fl_trans', 'econ_fin', 'mgmt_acct']],
    ['civil', '土木建筑、规划与测绘工程', 'civil_geo', ['bim_revit', 'cost_bidding', 'gis_spatial', 'urban_planning', 'structural_calc', 'gnss_surveying', 'cad_drawing'], [
      ['civil-architecture', '建筑、规划、造价与测绘市政', ['土木工程', '建筑设计', '方案设计', '城乡规划', '城市规划', '国土空间', '给排水', '工程造价', '预算员', '成本工程师', '建筑结构', 'bim工程师', '暖通工程', '岩土工程', '工程测量', '测绘工程', '遥感工程师', 'gis开发', '地理信息', '地质工程', '景观设计', '园林设计', '水利工程', '施工管理', '工程管理', '监理工程师']],
    ], ['civil_geo']],
    ['environment', '能源动力、环保与双碳EHS', 'env_energy', ['eia_carbon', 'thermal_storage', 'water_waste_treat', 'pv_wind_grid', 'ehs_safety', 'experiment_design'], [
      ['environmental-energy', '环境工程、储能双碳与EHS', ['环境工程', '环评工程师', '环境监测', '水处理', '污水处理', '固废处理', '碳核算', '碳资产', 'esg顾问', 'esg实习', '储能系统', '热管理工程', '热能工程', '风电工程', '光伏工程', '核电工程', 'ehs工程师', '安全工程师']],
    ], ['env_energy', 'mat_chem', 'civil_geo']],
    ['commerce', '销售与门店经营', 'econ', ['store_operations','marketing'], [
      ['store-retail', '门店经营与零售服务', ['储备店长','储备店经理','店长','门店实习生','店员','导购','零售管理','merchandise operations']],
      ['sales-services', '销售与客户拓展', ['客户经理','渠道经理','销售顾问','销售代表','销售工程师','销售跟单','销售管培生','销售培训生','销售大区管理','销售郎培生','销售实习生','销售助理','机构销售岗','大客户服务管理','电话销售','软件销售','医药推广','医药信息沟通','招商实习生']],
    ], ['mgmt_acct', 'econ_fin', 'econ']],
    ['supply', '采购与物流', 'econ', ['supplier_sourcing','logistics_planning','supply_erp','intl_trade_customs'], [
      ['procurement-logistics', '采购、物流与供应链计划', ['采购开发工程师','采购商务','外协采购','采购运营','供应链计划','物流规划','采购专员','物流专员','supply chain intern','关务专员','仓储管理']],
    ], ['mgmt_acct', 'econ_fin', 'econ']],
    ['healthcare', '医疗、药学与公共卫生', 'med_pharm', ['clinical_care','clinical_research','gcp_clinical','pharmacovigilance','medical_writing','epi_biostat','medical_imaging_diag'], [
      ['care-delivery', '临床诊疗、医学检验与护理康复', ['住院医师','执业医师','临床医师','口腔医师','中医师','护士','护理师','口腔健康管理','医学检验','影像技师','康复治疗师','验光师','公共卫生医师','预防医学']],
      ['pharma-clinical', '医药研发、临床监查与注册PV', ['临床研究方向','临床药理','制剂研究','制剂分析','临床科研主管','临床监查员','临床协调员','药品注册','医疗器械注册','药物警戒','医学信息沟通','医学撰写','医学编辑','医学科研','药师','执业药师','药物分析']],
    ], ['med_pharm', 'bio_agri']],
    ['agriculture', '现代农林、生物与食品科学', 'bio_agri', ['animal_health','vet_clinical','molecular_bio','bioinformatics','plant_breeding','bioprocess_ferment','food_qc_haccp'], [
      ['animal-production', '动物医学、畜牧与水产健康', ['生猪养殖','兽医','宠物医师','动物医院','饲养技术员','畜牧技术员','水产技术员','动保技术']],
      ['agri-biotech', '生物技术、现代农艺与食品研发', ['生物研发','分子生物','细胞培养','发酵工程','蛋白纯化','生信分析','生物信息','食品研发','风味研发','食品检验','品控研发','育种研发','农艺师','植保专员','茶艺研发']],
    ], ['bio_agri', 'med_pharm']],
  ].map(([id, name, domain, skillIds, families, domains]) => ({ id, name, domain, domains: domains || [domain], skillIds,
    families: families.map(([familyId, familyName, roles]) => ({ id: familyId, directionId: id, name: familyName, roles })) }));
  function directionMatchesMajor(direction, majorId) {
    if (!majorId || !direction) return false;
    return direction.domain === majorId || (direction.domains || []).includes(majorId);
  }
  const JOB_FAMILIES = CAREER_DIRECTIONS.flatMap(direction => direction.families);
  const FAMILY_BY_ID = new Map(JOB_FAMILIES.map(family => [family.id, family]));
  // Ambiguous titles need an independent duty in the job description.
  const DUTY_RULES = [
    [/保险运营/, /保单全周期运营|维护保单台账/, 'bank-insurance'],
    [/业务经理|食品事业管培生/, /完成销售目标|食品销售管培生/, 'sales-services'],
    [/信息管理岗|本部技术岗|企划岗/, /品牌宣传运营|负责.{0,12}品牌宣传|制定营销企划方案/, 'brand-marketing'],
    [/ai运营专员/, /搭建.{0,25}(?:工作流|智能体)/i, 'ai-applications'],
    [/行政工程师|预算管理方向/, /研发费用预算|财务预算编制/, 'finance-accounting'],
    [/管培生|储备干部/, /门店业绩目标|门店销售管理|管理门店日常运营/, 'store-retail'],
    [/采购|npm team/i, /采购寻源|供应商开发|purchasing activities|maintain purchasing view/i, 'procurement-logistics'],
    [/组训岗/, /组织发展.{0,30}增员|训练辅导/, 'people-operations'],
    [/理赔策略/, /物流行业解决方案/, 'procurement-logistics'],
    [/注册专员/, /原料药|药品注册|制剂研发|医疗器械注册/, 'pharma-clinical'],
    [/\bcra\b|\bcrc\b/i, /临床试验|临床研究|临床监查|受试者/, 'pharma-clinical'],
    [/法务|合规|专利/, /合同审查|法律检索|诉讼|专利撰写|知识产权/, 'law-compliance'],
    [/造价|预算|bim/i, /工程量清单|广联达|revit|施工图预算/i, 'civil-architecture'],
    [/环评|环保|水处理|ehs/i, /环境影响评价|污水处理|安全生产|碳排放/i, 'environmental-energy'],
    [/运营实习生.*crm/i, /负责CRM系统的日常配置与维护/i, 'software-quality'],
    [/运营专员|业务运营实习生/, /运营报表|运营计划|运营策略/, 'product-operations'],
    [/分析师助理|助理研究员/, /财务报告|投研|估值模型|证券研究报告|投资、交易类辅助/, 'finance-investment'],
  ];
  const LEARNING_RESOURCES = {
    mcu: ['ST 的 STM32 技术文档', 'https://www.st.com/en/microcontrollers-microprocessors/stm32-32-bit-arm-cortex-mcus/documentation.html'],
    industrial_bus: ['Modbus 规范与实施指南', 'https://www.modbus.org/modbus-specifications'],
    rtos: ['FreeRTOS 文档', 'https://www.freertos.org/Documentation/00-Overview'],
    java: ['Dev.java 教程', 'https://dev.java/learn/'],
    python: ['Python 官方教程', 'https://docs.python.org/zh-cn/3/tutorial/index.html'],
    git_collab: ['Git 官方参考', 'https://git-scm.com/docs'],
    sql_rdbms: ['PostgreSQL 官方文档', 'https://www.postgresql.org/docs/'],
  };
  function jobFamilyOf(req) {
    if (req.jobFamilyId && FAMILY_BY_ID.has(req.jobFamilyId)) return FAMILY_BY_ID.get(req.jobFamilyId);
    const title = String(req.title || '').toLowerCase();
    let best = null;
    let length = 0;
    for (const family of JOB_FAMILIES) for (const alias of family.roles) {
      if (alias.length > length && (isAscii(alias)
        ? new RegExp('(?<![a-z])' + escapeRegExp(alias) + '(?![a-z])').test(title)
        : title.includes(alias))) {
        best = family;
        length = alias.length;
      }
    }
    if (best) return best;
    const duties = String(req.jdText || '').split(/【任职要求】|【岗位要求】|任职资格[：:]/,1)[0];
    for (const [titlePattern, dutyPattern, familyId] of DUTY_RULES) {
      if (titlePattern.test(title) && dutyPattern.test(duties)) return FAMILY_BY_ID.get(familyId);
    }
    return null;
  }
  function careerDirections(p, reqs, now = new Date()) {
    const signals = matchProfileSignals(p, now);
    const prefs = p.preferences || {};
    const intentText = String(prefs.otherDirection || '').trim().toLowerCase();
    const intentSkillIds = intentText ? new Set(extractSkillsFromText(intentText).map(s => s.skillId)) : new Set();
    const familiarity = (map, ids) => {
      const denom = Math.min(3.5, ids.length || 1);
      return Math.min(1, ids.reduce((sum, id) => sum + (map.get(id) || 0), 0) / denom);
    };
    const jobsByDirection = Map.groupBy(distinctPostings(reqs.filter(req => req.kind==='job'),now).filter(req=>!jobFreshness(req,now).ended),
      req => jobFamilyOf(req)?.directionId);
    const hasStrongEvidence = signals.project.size >= 3 || signals.internship.size >= 2;
    const majorWeight = hasStrongEvidence ? 0.10 : 0.20;
    return CAREER_DIRECTIONS.map(direction => {
      const { id, skillIds } = direction;
      const related = jobsByDirection.get(id) || [];
      let intentBoost = null;
      if (intentText) {
        const hitRole = direction.families.some(f => f.roles.some(r => r.length >= 2 && intentText.includes(r.toLowerCase())));
        const hitSkills = skillIds.filter(sid => intentSkillIds.has(sid)).length;
        if (hitRole || hitSkills >= 2) intentBoost = 1;
        else if (hitSkills === 1) intentBoost = 0.7;
      }
      const interest = prefs.primaryDirectionId === id ? 1 : prefs.secondaryDirectionIds?.includes(id) ? 0.8 : intentBoost;
      const majorPrior = p.major && (directionMatchesMajor(direction, p.major) ? 1 : MAJOR_GROUP[p.major] === MAJOR_GROUP[direction.domain] ? 0.55 : 0.2);
      const cityFit = related.length && prefs.cities?.length ? related.filter(req => req.locations?.some(city => prefs.cities.includes(city))).length / related.length : null;
      const typeFit = related.length && prefs.jobTypes?.length ? related.filter(req => prefs.jobTypes.includes(jobTypeOf(req))).length / related.length : null;
      const factors = [[majorWeight, majorPrior], [0.22, signals.exposure.size ? familiarity(signals.exposure, skillIds) : null],
        [0.32, signals.project.size ? familiarity(signals.project, skillIds) : null], [0.14, signals.internship.size ? familiarity(signals.internship, skillIds) : null],
        [0.14, interest], [0.04, cityFit], [0.04, typeFit]].filter(([, value]) => value != null);
      const weights = factors.reduce((sum, [weight]) => sum + weight, 0);
      return { ...direction, score: weights ? Math.round(100 * factors.reduce((sum, [weight, value]) => sum + weight * value, 0) / weights) : null,
        signals: skillIds.filter(skill => signals.exposure.has(skill)), gaps: skillIds.filter(skill => !signals.exposure.has(skill)),
        count: related.length, excluded: prefs.excludedDirectionIds?.includes(id) || false };
    }).sort((a, b) => Number(a.excluded) - Number(b.excluded) || (b.score ?? -1) - (a.score ?? -1) || b.count - a.count);
  }
  // Primary disciplines for exploration. A student outside these disciplines can
  // still reach any category through recorded courses, work or explicit interest.
  const ATLAS_MAJORS = {
    commerce: /市场营销|零售|连锁经营|工商管理|国际商务|电子商务/,
    supply: /物流|供应链|采购|交通运输|工业工程|国际经济与贸易/,
    healthcare: /临床医学|护理|药学|药物|制药|口腔医学|医学检验|预防医学|中医学|法医学|康复|基础医学|生物医学/,
    agriculture: /农学|畜牧|动物医学|动物科学|兽医|养殖|园艺|植物保护|茶学|林学|水产|食品科学|生物科学|生物技术/,
    hardware: /电子(?!商务)|通信|集成电路|物理|电气|光电|微电子/,
    embedded: /电子(?!商务)|通信|自动化|机电|物联网|机器人工程|计算机|具身智能/,
    mechanical: /机械|机电|车辆工程|工业设计|力学|航空|航天|飞行器|船舶/,
    automation: /自动化|控制|机器人工程|电气|机电|智能电网/,
    reliability: /质量|测控|可靠性|电子(?!商务)|仪器/,
    manufacturing: /制造|机械|工业工程|材料|机电/,
    materials: /材料|化学|化工|新能源|高分子|冶金/,
    software: /计算机|软件|网络工程|信息安全|物联网/,
    data: /统计|数学|数据|人工智能|计算机|计量|精算|具身智能/,
    systems: /计算机|软件|网络工程|网络空间安全|计算机网络|信息安全/,
    product: /营销|电子商务|工商管理|市场|传播|信息管理|心理学|数字经济/,
    content: /中文|汉语|文学|历史|哲学|考古|文物|博物馆|新闻|传播|广告|新媒体|视觉传达|艺术设计|设计学|平面设计|交互设计|产品设计|环境设计|动画|美术|数字媒体|音乐|播音|编导/,
    finance: /金融|经济|会计|审计|财务|精算|统计|财政|税收|数字经济/,
    legal: /法学|知识产权|国际法|政治学|行政管理|公共事业管理|社会学|公安|纪检监察/,
    people: /人力资源|行政管理|公共管理|劳动与社会保障|应用心理学|社会工作/,
    education: /教育|师范|汉语|数学|英语|心理学|体育教育/,
    global: /英语|翻译|商务英语|日语|法语|德语|俄语|西班牙语|阿拉伯语|韩语|朝鲜语|葡萄牙语|外语|国际经济与贸易|国际事务/,
    civil: /土木|建筑学|城乡规划|风景园林|给排水|工程造价|工程管理|水利|测绘|遥感|地理信息|地质|古生物/,
    environment: /能源与动力|环境工程|环境科学|新能源|储能|碳中和|核工程|安全工程|生态学/,
  };
  // These directions share tools or skills with other roles. Only independent
  // evidence of the work should introduce a new node for another discipline.
  const ATLAS_SUPPORTING_SKILLS = {
    people: ['market_research'],
    education: ['language_norm'],
    reliability: ['experiment_design','analog_digital'],
    software: ['git_collab','sql_rdbms'],
  };
  const ATLAS_SPECIALIST_SKILLS = {
    reliability: ['spc_six_sigma'],
    software: ['spring_boot','web_frontend','database_design'],
  };
  const DATA_WORK = [
    {label:'数据开发', role:/数据开发|数据工程(?:师)?|数仓开发|data engineer(?:ing)?\b/i,
      task:/\bETL\b|数仓(?:建设|开发|建模|分层)|数据仓库|数据管[道线]|离线数据开发|数据平台(?:及工具)?研发|(?:Airflow|DataWorks)\s*(?:任务)?调度|数据任务调度|(?:Spark|Hive)\s*(?:离线作业|数据加工|任务调度)|\bSpark\b\s*(?:和|与|、|[/+])\s*\bHive\b/i},
    {label:'数据分析', role:/数据分析|经营分析|商业分析|data analyst/i,
      task:/经营指标|指标分析|业务(?:数据)?分析|经营分析|汇总销售报表|报表(?:分析|输出|审核)|分析看板|(?:搭建|维护|制作)(?:业务|运营|销售)?看板|分析用户留存|转化漏斗|用户行为分析/i},
    {label:'算法与建模', role:/算法(?:工程师?|实习生)|推荐算法|机器学习工程师|machine learning engineer/i,
      task:/模型(?:训练|微调|蒸馏|评估)|(?:训练|微调)(?:推荐|分类|预测|语言|视觉)模型|特征工程|推荐模型(?:建模|优化)|离线评估/i},
  ];
  function dataWorkDuties(jd) {
    // Keep short unheaded JDs, and allow the duties to follow qualifications.
    const parts = String(jd || '').split(/(?:^|[\r\n]|(?=【))\s*[【\[]?(岗位职责|工作职责|职位职责|工作内容|岗位要求|任职要求|职位要求|任职资格|加分项|团队介绍|公司介绍|responsibilities|qualifications|requirements|preferred qualifications)[】\]:：\s]+/i);
    const duties = [parts[0]];
    for (let i=1;i<parts.length;i+=2) {
      if (/职责|工作内容|responsibilities/i.test(parts[i])) duties.push(parts[i+1]);
    }
    return duties.join('\n');
  }
  function positiveDataWork(text) {
    return text.split(/[,，。；;\n]|但是|但(?=负责|参与|完成)/)
      .filter(clause=>!/(?:未曾|没有|从未|未|无需|不)(?:负责|涉及|参与|要求|承担|使用|做过)/.test(clause)).join('，');
  }
  function rankDataWork(profile, matches) {
    if (profile.personalized === false) return matches;
    const signals = new Map();
    for (const evidence of profile.evidences || []) {
      if (verificationOf(evidence) === 'rejected') continue;
      const text = positiveDataWork([evidence.title,evidence.description].filter(Boolean).join('，'));
      for (const work of DATA_WORK) {
        const tasks = text.match(new RegExp(work.task.source,'gi')) || [];
        const role = work.role.exec(text)?.[0];
        if (!tasks.length && !role) continue;
        const strength = (tasks.length ? 2 : 0) + Number(hasVerifiedEvidence(evidence));
        if (strength > (signals.get(work)?.strength ?? -1)) {
          signals.set(work,{work,hasTask:tasks.length>0,examples:new Map(),strength});
        }
        const signal = signals.get(work);
        if (strength === signal.strength) {
          for (const term of tasks.length ? tasks : [role]) {
            if (!signal.examples.has(term.toLowerCase())) signal.examples.set(term.toLowerCase(),
              {term,title:evidence.title || '档案经历'});
          }
        }
      }
    }
    if (!signals.size) return matches;
    const ranked = matches.map(match=>{
      const job = match.req;
      const duties = positiveDataWork(dataWorkDuties(job.jdText));
      const reasons = [];
      let relevance = 0, sharedTasks = 0;
      for (const signal of signals.values()) {
        const role = signal.work.role.exec(job.title)?.[0];
        const terms = duties.match(new RegExp(signal.work.task.source,'gi')) || [];
        const sameTask = signal.hasTask && terms.find(term=>signal.examples.has(term.toLowerCase()));
        const task = sameTask || terms[0];
        if (!role && !task) continue;
        const example = (sameTask && signal.examples.get(sameTask.toLowerCase())) || signal.examples.values().next().value;
        const weight = (task ? 8 : 0) + (role ? 4 : 0) + signal.strength + Number(Boolean(sameTask));
        if (task && signal.hasTask) sharedTasks++;
        relevance = Math.max(relevance,weight);
        reasons.push({weight,reason:'《' + example.title + '》中的“' + example.term + '”与' +
          (task ? '岗位原文' : '职位名称') + '中的“' + (task || role) + '”关联到' + signal.work.label + '。'});
      }
      const workReason = reasons.sort((a,b)=>b.weight-a.weight).map(item=>item.reason).join(' ');
      return {...match, sharedTasks, relevance, workReason};
    });
    return ranked.sort((a,b)=>Number(a.freshness.ended)-Number(b.freshness.ended)
      || Number(a.eligibility.status==='FAIL')-Number(b.eligibility.status==='FAIL')
      || b.sharedTasks-a.sharedTasks || b.relevance-a.relevance || compareMatches(a,b));
  }
  const ATLAS_TASKS = {
    people: /简历初筛|筛选(?:候选人)?简历|面试安排|安排候选人面试|办理(?:员工)?入职|薪酬核算|招聘流程|人力资源管理|招聘实习|人事助理/,
    education: /教案设计|编写教案|课程试讲|辅导学生|批改(?:学生)?作业|教学设计/,
    reliability: /来料检验|抽检报告|可靠性试验|失效分析|质量检验/,
    content: /撰写推文|公众号排版|剪辑短视频|视频剪辑|校对稿件/,
    data: /汇总销售报表|清洗(?:业务)?数据|分析用户留存|构建预测模型/,
    software: /开发(?:后端|前端|服务端|业务接口)|实现(?:后端|前端|服务端|业务接口)|数据库(?:原理|系统设计)/,
    supply: /询价比价|采购寻源|供应商评估/,
  };
  function atlasEvidence(direction, observations) {
    const wanted = new Set([...direction.skillIds, ...(ATLAS_SPECIALIST_SKILLS[direction.id] || [])]);
    for (const id of ATLAS_SUPPORTING_SKILLS[direction.id] || []) wanted.delete(id);
    const taskPattern = ATLAS_TASKS[direction.id];
    const kinds = new Set();
    let best = null;
    for (const item of observations) {
      const text = direction.id==='data' ? positiveDataWork(item.text) : item.text;
      const task = taskPattern?.exec(text)?.[0] || (direction.id==='data' &&
        DATA_WORK.map(work=>work.task.exec(text)?.[0] || work.role.exec(text)?.[0]).find(Boolean));
      const skills = [...new Set(item.skills.filter(id=>wanted.has(id) && !GENERIC_SKILL_IDS.has(id)))];
      if (!task && !skills.length) continue;
      kinds.add(item.kind);
      const detail = task || skills.slice(0,2).map(skillName).join('、');
      const reason = item.source + '「' + item.label + '」 · ' + detail;
      const rank = item.priority * 10 + (task ? 3 : Math.min(2,skills.length));
      if (!best || rank > best.rank || (rank === best.rank && reason.localeCompare(best.reason,'zh-CN') < 0)) {
        best = {rank, reason};
      }
    }
    return {rank:best?.rank || 0, reason:best?.reason || '', kinds:kinds.size};
  }
  function careerAtlas(p, reqs, courses = [], now = new Date()) {
    const personal = p.personalized !== false;
    const profile = personal ? p : {completedCourseIds:[], evidences:[], preferences:{}};
    const dirs = careerDirections(profile, reqs, now);
    const observations = [];
    for (const course of personal ? courses : []) {
      if (!['已通过','已修','completed','在修','in_progress'].includes(course.status)) continue;
      const id = course.id || resolveCourseId(course.name, p.major);
      const skills = [...(COURSE_BY_ID.get(id)?.teaches || []), ...extractSkillsFromText(course.name).map(s=>s.skillId)];
      const inProgress = ['在修','in_progress'].includes(course.status);
      observations.push({label:course.name, text:course.name || '', skills, kind:'course',
        source:inProgress?'在修课程':'已修课程', priority:inProgress?1:3});
    }
    for (const id of profile.completedCourseIds) {
      const course = COURSE_BY_ID.get(id);
      if (course) observations.push({label:course.name, text:course.name, skills:course.teaches || [], kind:'course', source:'已修课程', priority:3});
    }
    for (const ev of profile.evidences) {
      if (verificationOf(ev) === 'rejected') continue;
      if (String(ev.id || '').startsWith('ev_cdesign_')) {
        if (!observations.some(item=>item.kind==='course' && item.label===ev.title)) {
          observations.push({label:ev.title, text:ev.title || '', skills:extractSkillsFromText(ev.title || '').map(s=>s.skillId),
            kind:'course', source:'课程实践', priority:1});
        }
        continue;
      }
      const text = [ev.title, ev.description].filter(Boolean).join(' ');
      const skills = [...(ev.skillIds || []), ...extractSkillsFromText(text).map(s=>s.skillId)];
      const confirmed = hasVerifiedEvidence(ev);
      observations.push({label:ev.title || ev.type || '档案经历', text, skills, kind:'experience',
        source:confirmed ? (ev.type || '经历') : '待确认经历', priority:confirmed?4:2});
    }
    return dirs.map(dir => {
      const evidence = atlasEvidence(dir, observations);
      const major = personal && ATLAS_MAJORS[dir.id]?.test(p.majorRaw || '');
      const chosen = personal && (profile.preferences?.primaryDirectionId === dir.id || profile.preferences?.secondaryDirectionIds?.includes(dir.id));
      const related = !!(major || chosen || evidence.kinds);
      const reason = evidence.reason || (major ? '与所学专业相关' : chosen ? '已设为求职意向' : '');
      return {...dir, related, reason, evidenceKinds:evidence.kinds, evidenceRank:evidence.rank};
    }).sort((a,b)=>Number(a.excluded)-Number(b.excluded) || Number(b.related)-Number(a.related)
      || b.evidenceRank-a.evidenceRank || b.evidenceKinds-a.evidenceKinds || (b.score ?? -1)-(a.score ?? -1) || b.count-a.count);
  }
  const jobTypeOf = req => req.jobType || (req.kind === 'competition' ? 'competition'
    : /实习/.test(req.experience || req.recruitmentType || '') ? 'intern'
      : /社招|正式岗位/.test(req.experience || req.recruitmentType || '') ? 'social' : 'campus');
  const sourceReliability = req => ({ A_OFFICIAL: 1, B_EXPERIENCE: 0.7 }[req.citation?.trustTier] || 0.35);
  const LINK_LABEL = { job_detail: '打开原岗位', project_page: '打开招聘项目', job_list: '打开岗位列表',
    company_career_home: '打开企业招聘官网', school_notice: '打开高校招聘公告', aggregator_page: '打开聚合来源', unknown: '打开来源页面' };
  const STATUS_LABELS = { confirmed_active: '来源明确在招', observed_active: '快照观测到岗位', unknown: '招聘状态待确认',
    stale: '观测已陈旧 · 可能失效', expired: '已过投递截止日期', closed: '已确认下架', archived: '历史归档' };
  const dayMs = 86400000;
  const dateValue = (value, endOfDay = false) => Date.parse(/^\d{4}-\d\d-\d\d$/.test(value || '')
    ? value + (endOfDay ? 'T23:59:59.999+08:00' : 'T00:00:00+08:00') : value || '');
  function sourceSnapshotOf(req) {
    if (req.sourceSnapshot) return req.sourceSnapshot;
    const date = req.snapshotDate || null;
    const tencent = /^tx_/.test(req.id);
    return { sourceId: tencent ? 'src_tencent' : null, snapshotAt: date, lastSeenAt: tencent ? date : null,
      status: tencent ? 'observed_active' : 'unknown', linkScope: tencent
        ? req.postUrl === 'https://join.qq.com' ? 'company_career_home' : /\/post\.html\?query=p_\d+$/.test(req.postUrl || '') ? 'job_detail' : 'unknown'
        : 'unknown' };
  }
  function jobFreshness(req, now = new Date()) {
    const snapshot = sourceSnapshotOf(req);
    const nowMs = now.getTime();
    const observed = dateValue(snapshot.lastSeenAt);
    const sourceObserved = dateValue(snapshot.sourceLastOkAt);
    const deadline = dateValue(snapshot.applyEndAt, true);
    const ageDays = Number.isFinite(observed) && observed <= nowMs ? (nowMs - observed) / dayMs : null;
    let status = Object.hasOwn(STATUS_LABELS, snapshot.status) ? snapshot.status : 'unknown';
    if (!['closed', 'archived'].includes(status) && Number.isFinite(deadline) && deadline < nowMs) status = 'expired';
    const ended = ['closed', 'archived', 'expired'].includes(status);
    const staleDays = status === 'confirmed_active' ? 21 : 14;
    if (!ended && (ageDays > staleDays || (Number.isFinite(sourceObserved) && nowMs - sourceObserved > 14 * dayMs))) status = 'stale';
    else if (!ended && ageDays == null && ['observed_active', 'confirmed_active'].includes(status)) status = 'unknown';
    const statusFactor = { confirmed_active: 1, observed_active: 0.85, unknown: 0.5, stale: 0.25 }[status] || 0;
    return { ...snapshot, status, label: STATUS_LABELS[status], ended, ageDays,
      score: round3(sourceReliability(req) * (ageDays == null ? 0.5 : Math.exp(-ageDays / 21)) * statusFactor) };
  }
  function postingIdentity(req) {
    const separate = 'record:'+req.id;
    const source = req.sourceSnapshot;
    if((req.kind&&req.kind!=='job')||req.userImported||source?.linkScope!=='job_detail'||!req.jdHash||!URL.canParse(req.postUrl)) return separate;
    const url = new URL(req.postUrl);
    if(!['https:','http:'].includes(url.protocol)||url.username||url.password) return separate;
    const id = source.sourceJobId;
    let posting = url.origin+url.pathname+url.search;
    // Cross-portal matches require the same provider ID in both source metadata and the job-detail link.
    if(source.sourceId?.startsWith('beisen-')&&/^\/(?:campus|intern|social)\/detail\/?$/i.test(url.pathname)&&
      /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id||'')&&url.searchParams.get('jobAdId')===id) posting='beisen:'+id;
    if(source.sourceId?.startsWith('hotjob-')&&/(?:^|\.)hotjob\.cn$/i.test(url.hostname)&&/\/pb\/posDetail\.html$/i.test(url.pathname)&&
      /^[a-f0-9]{24}$/i.test(id||'')&&url.searchParams.get('postId')===id) posting='hotjob:'+id;
    return 'posting:'+JSON.stringify([posting,req.title,req.jdHash,[...new Set(req.locations||[])].sort(),jobTypeOf(req)]);
  }
  function distinctPostings(items, now = new Date(), posting = item=>item) {
    const groups = new Map();
    const observedAt = source => Math.max(dateValue(source.lastSeenAt)||0,dateValue(source.closedAt)||0);
    for (const item of items) {
      const req=posting(item),key=postingIdentity(req),previous=groups.get(key);
      if(!previous){ groups.set(key,{item,req}); continue; }
      const recent=jobFreshness(req,now), prior=jobFreshness(previous.req,now);
      const order=observedAt(recent)-observedAt(prior)||sourceReliability(req)-sourceReliability(previous.req)||
        Number(recent.ended)-Number(prior.ended)||recent.score-prior.score||previous.req.id.localeCompare(req.id);
      if(order>0) groups.set(key,{item,req});
    }
    return [...groups.values()].map(group=>group.item);
  }
  function matchProfileSignals(p, now) {
    const exposure = new Map();
    const project = new Map();
    const internship = new Map();
    const portfolio = new Map();
    const evidenceRefs = new Map();
    const put = (map, key, value) => map.set(key, Math.max(value, map.get(key) || 0));
    for (const id of p.inProgressCourseIds || []) for (const skill of COURSE_BY_ID.get(id)?.teaches || []) put(exposure, skill, 0.15);
    for (const skill of p.inProgressCourseSkillIds || []) put(exposure, skill, 0.15);
    for (const id of p.completedCourseIds) for (const skill of COURSE_BY_ID.get(id)?.teaches || []) put(exposure, skill, 0.25);
    for (const skill of p.completedCourseSkillIds || []) put(exposure, skill, 0.25);
    const coldStart = !hasHardcoreExperience(p);
    for (const evidence of p.evidences) {
      const verification = VERIFICATION_FACTOR[verificationOf(evidence)];
      if (!verification) continue;
      const kind = evidenceKindOf(evidence);
      const typeWeight = kind === 'coursework' && coldStart
        ? 0.68
        : (EVIDENCE_TYPE_WEIGHT[kind] ?? EVIDENCE_TYPE_WEIGHT.other);
      const age = dateValue(evidence.observedAt);
      const freshness = Number.isFinite(age) ? Math.max(0.65, 1 - Math.max(0, now.getTime() - age) / (1460 * dayMs)) : 0.95;
      const strength = verification * clamp(evidence.quality ?? 0.92, 0, 1) * freshness * typeWeight;
      for (const id of evidence.skillIds) {
        if (kind === 'internship') {
          put(exposure, id, strength);
          put(project, id, strength);
          put(internship, id, strength);
        } else if (kind === 'coursework') {
          put(exposure, id, Math.min(coldStart ? 0.72 : 0.42, strength));
          put(project, id, strength * (coldStart ? 0.92 : 0.85));
        } else {
          put(exposure, id, strength);
          put(project, id, strength);
        }
        if (evidence.hasPortfolio || evidence.artifactUrl) {
          put(portfolio, id, kind === 'coursework' ? strength * (coldStart ? 0.85 : 0.6) : strength);
        }
        evidenceRefs.set(id, [...(evidenceRefs.get(id) || []), evidence.id]);
      }
    }
    const completeness = [p.major, p.graduationYear, p.degree, p.completedCourseIds.length, project.size || internship.size,
      p.evidences.some(hasVerifiedEvidence)].filter(Boolean).length / 6;
    return { exposure, project, internship, portfolio, evidenceRefs, completeness };
  }
  function employmentEvidenceMappings(profile, now = new Date()) {
    if (profile.personalized===false) return [];
    const mappings=[];
    const courseSkills=(courseIds,explicitIds)=>[...new Set([
      ...courseIds.flatMap(id=>COURSE_BY_ID.get(id)?.teaches||[]),...explicitIds,
    ])];
    for (const [status,ids,extra] of [
      ['completed',profile.completedCourseIds||[],profile.completedCourseSkillIds||[]],
      ['in_progress',profile.inProgressCourseIds||[],profile.inProgressCourseSkillIds||[]],
    ]) {
      for(const skillId of courseSkills(ids,extra)){
        const known = ids.filter(id=>COURSE_BY_ID.get(id)?.teaches.includes(skillId)).map(courseName);
        mappings.push({ skillId, source:'course', status, contribution:'exposure',
          titles:known.length?known:[status==='completed'?'已完成的课程':'在修课程'] });
      }
    }
    for(const evidence of profile.evidences){
      const status=verificationOf(evidence);
      if(status==='rejected') continue;
      const observed=dateValue(evidence.observedAt);
      const ageDays=Number.isFinite(observed)&&observed<=now.getTime()?Math.floor((now.getTime()-observed)/dayMs):null;
      for(const skillId of evidence.skillIds) mappings.push({
        skillId,source:'evidence',status,contribution:'practice', title:evidence.title, type:evidence.type||'成果',
        artifact:!!evidence.artifactUrl, ageDays, evidenceId:evidence.id,
      });
    }
    return mappings.filter(mapping=>SKILL_BY_ID.has(mapping.skillId));
  }
  function matchFactors(p, signals, req, major) {
    const uniqueSkills = dedupeSkillsById(req.skills);
    const total = uniqueSkills.reduce((sum, skill) => sum + skill.weight, 0);
    const fit = (map, forceZero = false) => total && (map.size || (forceZero && signals.exposure.size))
      ? uniqueSkills.reduce((sum, skill) => sum + skill.weight * (map.get(skill.skillId) || 0), 0) / total
      : null;
    const prefs = p.preferences || {};
    const salary = salaryMonthlyOf(req);
    const family = jobFamilyOf(req);
    const roleDirection = family ? prefs.primaryDirectionId === family.directionId ? 1
      : prefs.secondaryDirectionIds?.includes(family.directionId) ? 0.85
        : prefs.excludedDirectionIds?.includes(family.directionId) ? 0 : null : null;
    return { skills: fit(signals.exposure), project: fit(signals.project, true), internship: fit(signals.internship, true),
      direction: roleDirection ?? major.score, location: prefs.cities?.length && req.locations?.length
        ? Number(req.locations.some(city => prefs.cities.includes(city))) : null,
      jobType: prefs.jobTypes?.length ? Number(prefs.jobTypes.includes(jobTypeOf(req))) : null,
      salary: prefs.salaryMin > 0 && salary != null ? Math.min(1, salary / prefs.salaryMin) : null,
      portfolio: fit(signals.portfolio) };
  }
  const TIER_META = {
    priority: { label: '优先投递', color: '#1E3F32', bg: '#E6EFEA' },
    worth: { label: '值得尝试', color: '#9a6b15', bg: '#f6ecd9' },
    challenge: { label: '挑战岗位', color: '#C84B31', bg: '#f7e3dd' },
  };
  function recommendTierOf(m) {
    if (m.freshness.ended) return { tier: 'challenge', reason: m.freshness.label + '。可保留作历史分析。' };
    if (m.eligibility.status === 'FAIL') return { tier: 'challenge', reason: '明确门槛未满足（' + m.eligibility.failed[0].label + '）。' };
    if (m.matchScore == null || m.confidence < 0.4) return { tier: 'challenge', reason: '匹配依据不足。补充档案成果，或查看原文确认招聘条件。' };
    const related = m.coveredSkillIds.slice(0, 3).map(skillName).join('、');
    const evidence = (related ? '已覆盖 ' + related + ' 等 ' + m.coveredSkillIds.length + ' 项技能' : '暂无可显示的岗位技能覆盖')
      + (m.evidenceRefs.length ? '，关联 ' + m.evidenceRefs.length + ' 条成果。' : '。');
    if (m.eligibility.status === 'PASS' && m.matchScore >= 75 && m.confidence >= 0.6 &&
      ['confirmed_active', 'observed_active'].includes(m.freshness.status))
      return { tier: 'priority', reason: evidence + ' 已核对的资格符合，建议优先核实官网后投递。' };
    if (m.matchScore >= 55) return { tier: 'worth', reason: evidence + (m.eligibility.status === 'UNKNOWN' ? ' 投递前先核验资格。' : ' 复核招聘状态和待补证据。') };
    return { tier: 'challenge', reason: evidence + ' 按反推路线补齐重点缺口。' };
  }
  function jobApplicationPlan(match, profile) {
    const {req, eligibility, freshness} = match;
    if (req.kind !== 'job' || profile.personalized === false) return null;
    const stage = freshness.ended ? 'historical' : eligibility.status === 'FAIL' ? 'blocked'
      : !['confirmed_active','observed_active'].includes(freshness.status) ? 'verify_source'
      : eligibility.status === 'UNKNOWN' ? 'verify_eligibility' : match.tier === 'challenge' ? 'prepare' : 'apply';
    if (stage === 'historical' || stage === 'blocked') return {stage, profileFields:[], materials:[], practice:null};

    const gate = req.hardGate || {};
    const checkableFromProfile = {graduation:!!gate.graduationYears?.length,degree:!!gate.minDegree,gpa:true,rank:true};
    const profileFields = eligibility.pending.map(check=>check.key).filter(key=>checkableFromProfile[key]===true);
    const requirements = new Map(jobRequirementsOf(req).map(item=>[item.skillId,item]));
    const rank = skillId => ({required:0,preferred:1,contextual:2})[requirements.get(skillId)?.importance] ?? 3;
    const targetSkills = new Set(req.skills.map(skill=>skill.skillId));
    const evidence = new Map(profile.evidences.map(item=>[item.id,item]));
    const materials = buildGroundedBullets(profile,req.id).flatMap(bullet=>{
      const item = evidence.get(bullet.evidenceId);
      const skillIds = [...new Set(item.skillIds.filter(skillId=>targetSkills.has(skillId)))].sort((a,b)=>rank(a)-rank(b));
      if (!skillIds.length) return [];
      return [{...bullet,title:item.title,confirmed:hasVerifiedEvidence(item),skillIds,
        requirement:requirements.get(skillIds[0])||null}];
    }).sort((a,b)=>Number(b.confirmed)-Number(a.confirmed)||rank(a.skillIds[0])-rank(b.skillIds[0])||b.skillIds.length-a.skillIds.length);
    const gap = computeGaps(profile,[req.id]).filter(item=>item.status!=='evidenced').sort((a,b)=>rank(a.skillId)-rank(b.skillId))[0];
    const practice = gap ? {gap,task:roadmapTaskOf(gap),requirement:requirements.get(gap.skillId)||null} : null;
    return {stage, profileFields, materials:materials.slice(0,2), practice};
  }
  const TIER_ORDER = { priority: 0, worth: 1, challenge: 2 };
  function compareMatches(a, b) {
    return Number(a.freshness.ended) - Number(b.freshness.ended)
      || Number(a.eligibility.status === 'FAIL') - Number(b.eligibility.status === 'FAIL')
      || TIER_ORDER[a.tier] - TIER_ORDER[b.tier]
      || (b.matchScore ?? -1) - (a.matchScore ?? -1) || b.confidence - a.confidence
      || b.freshness.score - a.freshness.score || a.req.id.localeCompare(b.req.id);
  }
  function rankWithMatchWeights(results, weights) {
    const keys = Object.keys(MATCH_WEIGHTS);
    if (Object.keys(weights).length !== keys.length ||
      keys.some(key => !Number.isFinite(weights[key]) || weights[key] <= 0) ||
      Math.abs(keys.reduce((sum,key) => sum + weights[key], 0) - 1) > 1e-9) {
      throw new Error('Match weights must be positive and sum to 1');
    }
    return results.map(result => {
      const next = { ...result, matchScore:scoreMatchFactors(result.factors,weights) };
      const { tier, reason } = recommendTierOf(next);
      return { ...next, tier, tierReason:reason };
    }).sort(compareMatches);
  }
  function projectReviewProfile(p) {
    const directionIds = new Set(CAREER_DIRECTIONS.map(direction => direction.id));
    const prefs = p.preferences || {};
    const knownSkills = ids => [...new Set((ids || []).filter(id => SKILL_BY_ID.has(id)))];
    return {
      major: MAJOR_GROUP[p.major] ? p.major : null,
      graduationYear: Number.isInteger(p.graduationYear) ? p.graduationYear : null,
      degree: DEGREE_LABEL[p.degree] ? p.degree : null,
      completedCourseIds: p.completedCourseIds.filter(id => COURSE_BY_ID.has(id)),
      inProgressCourseIds: (p.inProgressCourseIds || []).filter(id => COURSE_BY_ID.has(id)),
      completedCourseSkillIds: knownSkills(p.completedCourseSkillIds),
      inProgressCourseSkillIds: knownSkills(p.inProgressCourseSkillIds),
      evidences: p.evidences.filter(evidence => verificationOf(evidence) !== 'rejected').map((evidence, index) => ({
        id: 'review_evidence_' + index,
        skillIds: knownSkills(evidence.skillIds),
        type: canonicalEvidenceType(evidence),
        verificationStatus: verificationOf(evidence),
      })).filter(evidence => evidence.skillIds.length),
      preferences: {
        primaryDirectionId: directionIds.has(prefs.primaryDirectionId) ? prefs.primaryDirectionId : null,
        secondaryDirectionIds: (prefs.secondaryDirectionIds || []).filter(id => directionIds.has(id)),
        excludedDirectionIds: (prefs.excludedDirectionIds || []).filter(id => directionIds.has(id)),
        jobTypes: (prefs.jobTypes || []).filter(type => ['campus','intern','social'].includes(type)),
      },
    };
  }
  function projectEmploymentMatchProfile(p) {
    const enabled=p.personalized!==false;
    if(!enabled) p={completedCourseIds:[],evidences:[],preferences:{}};
    const projected=projectReviewProfile(p);
    const knownCities=new Set(D.jobs.flatMap(job=>job.locations||[]));
    const rank=p.rank;
    return {...projected,personalized:enabled,
      gpaPercent:Number.isFinite(p.gpaPercent)&&p.gpaPercent>=0&&p.gpaPercent<=100?p.gpaPercent:null,
      rank:rank&&Number.isInteger(rank.position)&&Number.isInteger(rank.total)&&rank.position>0&&rank.position<=rank.total
        ?{position:rank.position,total:rank.total}:null,
      preferences:{...projected.preferences,cities:[...new Set((p.preferences?.cities||[]).filter(city=>knownCities.has(city)))],
        salaryMin:Number.isFinite(p.preferences?.salaryMin)&&p.preferences.salaryMin>0?p.preferences.salaryMin:null},
      evidences:p.evidences.flatMap(evidence=>{
        const verificationStatus=verificationOf(evidence);
        const skillIds=[...new Set(evidence.skillIds.filter(id=>SKILL_BY_ID.has(id)))];
        if(verificationStatus==='rejected'||!skillIds.length) return [];
        const observed=dateValue(evidence.observedAt);
        return [{skillIds,verificationStatus,type:canonicalEvidenceType(evidence),
          hasPortfolio:!!(evidence.hasPortfolio||evidence.artifactUrl),quality:clamp(evidence.quality??0.92,0,1),
          observedAt:Number.isFinite(observed)?new Date(observed).toISOString():null}];
      }),
    };
  }
  const PILOT_ANSWERS = {
    directionUseful:['yes','no','unsure'],
    scoreMeaning:['hiring_chance','verified_qualification','profile_alignment','unsure'],
    explanationEvidence:['yes','no','unsure'],
    roadmapActionable:['yes','no','unsure'],
  };
  function employmentPilotResponse(pilot) {
    if(pilot?.version!==1 || pilot.catalogHash!==snapshotHash(D.jobs) || pilot.matchVersion!==MATCH_VERSION ||
      !Number.isFinite(Date.parse(pilot.reviewedAt||''))) return null;
    const ids=pilot.topJobIds;
    if(!Array.isArray(ids)||ids.length>5||new Set(ids).size!==ids.length||
      ids.some(id=>!JOB_BY_ID.has(id))) return null;
    const answers=Object.fromEntries(Object.entries(PILOT_ANSWERS).filter(([key,allowed])=>allowed.includes(pilot.answers?.[key]))
      .map(([key])=>[key,pilot.answers[key]]));
    const topJobTrust=Object.fromEntries(ids.filter(id=>['yes','no','unsure'].includes(pilot.topJobTrust?.[id]))
      .map(id=>[id,pilot.topJobTrust[id]]));
    return {version:1,catalogHash:pilot.catalogHash,matchVersion:MATCH_VERSION,reviewedAt:pilot.reviewedAt,
      topJobIds:ids.slice(),answers,topJobTrust};
  }
  function buildEmploymentReview(p, feedback, now = new Date(), { caseId, relevance, pilot } = {}) {
    const projection = projectReviewProfile(p);
    const catalog = D.jobs;
    const postings=distinctPostings(allRequirements().filter(req=>req.kind==='job'&&!req.userImported),now)
      .filter(req=>!jobFreshness(req,now).ended);
    const active=forwardMatch(projection,postings,now).all;
    const remainder = active.slice(20);
    const remainingSlots = Math.min(20,remainder.length);
    const selections = [...active.slice(0,20), ...Array.from({ length:remainingSlots },
      (_, index) => remainder[Math.floor(index * remainder.length / remainingSlots)])];
    const candidates = selections.map(({ req }) => ({ jobId:req.id, title:req.title, company:req.org }))
      .sort((a,b) => (djb2(a.jobId) >>> 0) - (djb2(b.jobId) >>> 0) || a.jobId.localeCompare(b.jobId));
    const labels = Object.fromEntries(candidates.map(candidate => [candidate.jobId, { grade:null, explanationMatches:null }]));
    const studentFeedback = Object.fromEntries(catalog.flatMap(job => {
      const useful = feedback?.[job.id];
      const relevant = relevance?.[job.id];
      const response = {};
      if (useful === 'yes' || useful === 'no') response.explanationUseful = useful === 'yes';
      if (relevant === 'yes' || relevant === 'no') response.roleRelevant = relevant === 'yes';
      return Object.keys(response).length ? [[job.id,response]] : [];
    }));
    const pilotResponse=employmentPilotResponse(pilot);
    return {
      format:'course-compass-employment-review-v1', asOf:now.toISOString(), catalogHash:snapshotHash(catalog),
      matchVersion:MATCH_VERSION, taxonomyVersion:TAXONOMY_VERSION,
      cases:[{ caseId, projection, candidates, labels, studentFeedback, ...(pilotResponse?{pilot:pilotResponse}:{}) }],
    };
  }
  /* 薪资归一：仅把 JD 中明确写出的薪资折算成「月薪口径」用于同单位排序/筛选；展示保留原始单位与原文，未写=null（绝不臆造）。
   * 日薪按国家月计薪天数 21.75 折算；年薪÷12；月薪原值。 */
  function salaryParse(text) {
    if (!text) return null;
    const lines = String(text).split(/[\n。；;]/);
    const candidates = lines.map(line => {
      if (/薪资面议|薪酬面议|无薪/.test(line)) return '';
      const label = /(?:综合薪资|薪资待遇|薪酬待遇|薪资范围|月薪范围|日薪范围|无责底薪|基本工资|实习薪资|应届生月薪|薪资|薪酬|工资|日薪|月薪|年薪)[】\]）)]?\s*(?:[:：]|为|约|是)?\s*(?=\d)/.exec(line);
      if (label && !/(?:不|无|最低|最高|每月租金)$/.test(line.slice(0,label.index))) return { line: line.trim(),
        value: line.slice(label.index + label[0].length).split(/[、；;]|(?:另有|另享|餐补|餐费|住宿补贴|津贴)/)[0] };
      return /^\s*\d[^，、]*(?:元\/(?:天|日|月)|[Kk千]\/月|万\/(?:年|月))\s*(?:[·•]\s*\d{1,2}\s*薪)?\s*$/.test(line)
        && !/不低于|不超过|最低|最高|起薪/.test(line) ? { line: line.trim(), value: line.trim() } : null;
    }).filter(Boolean);
    if (!candidates.length) return null;
    const num = '(\\d{1,3}(?:[,]\\d{3})+(?:\\.\\d+)?|\\d+(?:\\.\\d+)?)';
    const range = firstUnit => num + '(?:\\s*' + firstUnit + ')?\\s*[-－~～至—–]\\s*' + num;
    const pats = [
      { re: new RegExp(range('元(?:/天|/日)?') + '\\s*(?:元/天|元/日|/天|/日)'), unit: 'day', mul: 1 },
      { re: new RegExp(num + '\\s*(?:元/天|元/日)'), unit: 'day', mul: 1, single: true },
      { re: new RegExp(range('[Kk千](?:/月)?') + '\\s*[Kk千]/月'), unit: 'month', mul: 1000 },
      { re: new RegExp(range('万(?:/月)?') + '\\s*万/月'), unit: 'month', mul: 10000 },
      { re: new RegExp(range('元(?:/月)?') + '\\s*元/月'), unit: 'month', mul: 1 },
      { re: new RegExp(num + '\\s*[Kk千]/月'), unit: 'month', mul: 1000, single: true },
      { re: new RegExp(range('万(?:/年)?') + '\\s*万/年'), unit: 'year', mul: 10000 },
      { re: new RegExp(num + '\\s*元/月'), unit: 'month', mul: 1, single: true },
    ];
    for (const p of pats) {
      const hit = candidates.find(candidate => p.re.test(candidate.value));
      if (!hit) continue;
      const m = hit.value.match(p.re);
      const a = Number(m[1].replaceAll(',', '')) * p.mul, b = p.single ? a : Number(m[2].replaceAll(',', '')) * p.mul;
      const lo = Math.min(a, b), hi = Math.max(a, b);
      let monthlyMin, monthlyMax;
      if (p.unit === 'day') { monthlyMin = round3(lo * 21.75); monthlyMax = round3(hi * 21.75); }
      else if (p.unit === 'year') { monthlyMin = round3(lo / 12); monthlyMax = round3(hi / 12); }
      else { monthlyMin = lo; monthlyMax = hi; }
      const mm = hit.line.match(/[·•]?\s*(\d{1,2})\s*薪/);
      return { min: lo, max: hi, unit: p.unit, months: mm ? parseInt(mm[1]) : null, raw: m[0].trim(),
        sourceSpan: hit.line, monthlyMin, monthlyMax };
    }
    return null;
  }
  function salaryMonthlyOf(req) { const s = req.salary; if (!s || typeof s !== 'object') return null; return s.monthlyMax != null ? s.monthlyMax : (s.monthlyMin != null ? s.monthlyMin : null); }
  function salaryTextOf(req) { const s = req.salary; if (!s) return '薪资未公开'; return typeof s === 'string' ? s : (s.raw || '薪资未公开'); }

  const JOB_TERM_LABELS = {
    internshipSchedule: '实习时长与出勤', mealsAndHousing: '餐饮与住宿', subsidies: '其他补贴',
    conversion: '转正与留用', otherBenefits: '其他福利',
  };
  const durationNumber = '[0-9一二两三四五六七八九十]+(?:[.．][0-9]+)?(?:\\s*(?:[-－至–—~～]|到)\\s*[0-9一二两三四五六七八九十]+)?';
  const termDuration = new RegExp(`实习(?!经历|经验|生|证明|薪|工资|津贴|补贴|待遇|留用)[^，,、]{0,16}${durationNumber}\\s*(?:个\\s*)?(?:月|周)|${durationNumber}\\s*(?:个\\s*)?(?:月|周)(?:以上|及以上)?\\s*(?:的)?实习(?:时间|期|$)`, 'i');
  const termAttendance = new RegExp(`(?:每周|一周|每(?:个)?星期)[^，,、]{0,16}${durationNumber}\\s*(?:天|(?:个\\s*)?工作日)|${durationNumber}\\s*days?\\s*(?:per|a|/)\\s*week`, 'i');
  const termRules = {
    mealsAndHousing: /餐补|饭补|餐饮补贴|餐费补贴|食堂补贴|就餐积分|包吃|包住|工作餐|房补|住房补贴|住宿补贴|员工宿舍|(?:提供|安排|解决|自理|无|不包)\s*(?:员工)?(?:住宿|食宿)|住宿自理|meal allowance|housing allowance/i,
    subsidies: /实习(?:补贴|津贴)|岗位补贴|交通(?:补贴|津贴)|通勤补贴|通讯补贴|高温补贴|internship stipend|commuting allowance/i,
    conversion: /(?:转正|留用)(?:的)?机会|(?:表现.{0,10}|优秀者|考核合格者|可申请|有望|机会)(?:可|有机会)?(?:转正|留用)|实习留用.{0,50}(?:唯一|必经)|(?:通过|参加).{0,6}转正考核|conversion opportunity/i,
    otherBenefits: /五险一金|六险[一二]金|带薪年假|(?:定期|年度|健康)体检|商业意外险/i,
  };
  function jobTermsOf(req) {
    const terms = Object.fromEntries(Object.keys(JOB_TERM_LABELS).map(key=>[key,[]]));
    if(req.kind==='competition'||!req.jdText) return terms;
    const intern = jobTypeOf(req)==='intern';
    for(const clause of req.jdText.matchAll(/[^\r\n。；;]+/g)){
      const sourceSpan = clause[0].trim();
      if(!sourceSpan||sourceSpan.length>350) continue;
      const start = clause.index + clause[0].indexOf(sourceSpan);
      const source = {sourceSpan,sourceOffset:[start,start+sourceSpan.length],parser:'rules'};
      const add = key => {
        if(terms[key].length<6&&!terms[key].some(item=>item.sourceSpan===sourceSpan)) terms[key].push(source);
      };
      if(termDuration.test(sourceSpan)||((intern||/实习|出勤|到岗/.test(sourceSpan))&&termAttendance.test(sourceSpan)))
        add('internshipSchedule');
      for(const [key,pattern] of Object.entries(termRules)) if(pattern.test(sourceSpan)) add(key);
    }
    return terms;
  }

  function jobRequirementsOf(req) {
    if (!req.jdText) return [];
    const found = new Map();
    for (const clause of req.jdText.matchAll(/[^\r\n。；;]+/g)) {
      const span = clause[0].trim();
      const start = clause.index + clause[0].indexOf(span);
      const importance = /优先|加分|更佳|preferred/i.test(span) ? 'preferred'
        : /必须|熟悉|精通|掌握|要求|must|required/i.test(span) ? 'required' : 'contextual';
      for (const skill of extractSkillsFromText(span)) {
        const key = skill.skillId;
        const entry = found.get(key);
        if (entry && ['required', 'preferred', 'contextual'].indexOf(entry.importance) <= ['required', 'preferred', 'contextual'].indexOf(importance)) continue;
        found.set(key, { id: req.id + ':skill:' + key, type: 'skill', skillId: key, textSpan: span, importance, hardGate: false,
          sourceOffset: [start, start + span.length], parser: 'rules', reviewStatus: 'unreviewed' });
      }
    }
    const model = req.modelRequirements;
    if (model?.jdHash === req.jdHash && req.jdHash && model.taxonomyVersion === TAXONOMY_VERSION && Array.isArray(model.items)) {
      for (const candidate of model.items) {
        const rule = found.get(candidate.skillId);
        if (!rule || !['required','preferred','contextual'].includes(candidate.importance) || candidate.confidence < 0.6 ||
          !Array.isArray(candidate.sourceOffset) || typeof candidate.textSpan !== 'string' ||
          req.jdText.slice(...candidate.sourceOffset) !== candidate.textSpan ||
          !extractSkillsFromText(candidate.textSpan).some(skill => skill.skillId === candidate.skillId)) continue;
        found.set(candidate.skillId, { ...rule, textSpan: candidate.textSpan, sourceOffset: candidate.sourceOffset,
          importance: candidate.importance, parser: 'local_model', confidence: candidate.confidence });
      }
    }
    return [...found.values()];
  }
  const JD_FACT_LABELS = {
    responsibilities: '岗位职责', hardRequirements: '明确任职条件', tools: '工具与平台',
    protocols: '协议与标准', domain: '业务领域', experience: '经验要求', softSkills: '通用能力',
    bonus: '加分条件', salary: '薪资原句', location: '地点原句', postedDate: '发布日期原句',
  };
  function jobFactsOf(req) {
    const facts = Object.fromEntries(Object.keys(JD_FACT_LABELS).map(key=>[key,[]]));
    const jd = req.jdText || '';
    const salary = salaryParse(jd);
    const headings = [
      ['responsibilities',/^(?:岗位职责|工作职责|职位职责|工作内容|responsibilities|what you will do)$/i],
      ['hardRequirements',/^(?:任职要求|职位要求|任职资格|资格要求|招聘条件|任职条件|qualifications|requirements)$/i],
      ['bonus',/^(?:加分项|加分条件|优先条件|preferred qualifications|nice to have)$/i],
    ];
    const rules = [
      ['hardRequirements', /(?:本科|专科|硕士|博士|学历|毕业|在校生|20\d{2}\s*届|bachelor|master.?s degree|phd|graduate in 20\d{2})/i],
      ['tools', /\b(?:Docker|Kubernetes|Git|Jenkins|Selenium|Playwright|MATLAB|STM32CubeIDE|Keil|SolidWorks|AutoCAD|Simulink|Flask|Linux|ROS\s*2?)\b/i],
      ['protocols', /\b(?:CAN\s*FD|Modbus|EtherCAT|AUTOSAR|TCP\/IP|UDS|ISO\s*26262|ISO\s*9001)\b|CAN\s*总线/i],
      ['domain', /(?:业务领域|业务方向|所属行业|industry domain)\s*[:：]/i],
      ['experience', /(?:经验|实习经历|项目经历|experience|internship background)/i],
      ['softSkills', /(?:团队协作|协调能力|沟通能力|学习能力|表达能力|communication skills|teamwork)/i],
      ['bonus', /(?:优先|加分|更佳|preferred|nice.to.have)/i],
      ['location', /^(?:工作地点|工作城市|职位地点|location)\s*[:：]/i],
      ['postedDate', /^(?:发布日期|发布时间|发布于|posted on|date posted)\s*[:：]?\s*\d{4}/i],
    ];
    const add = (key, sourceSpan, start) => {
      if (facts[key].length>=6 || facts[key].some(item=>item.sourceSpan===sourceSpan)) return;
      facts[key].push({ sourceSpan, sourceOffset:[start,start+sourceSpan.length], parser:'rules' });
    };
    let section = null;
    for(const line of jd.matchAll(/[^\r\n]+/g)){
      const raw = line[0].trim();
      if(!raw) continue;
      const heading = raw.match(/^(?:【([^】]+)】|[#*]*\s*([^：:]{2,35})\s*[：:]\s*)(.*)$/);
      const name = (heading ? heading[1] || heading[2] : raw).trim();
      const matchedHeading = headings.find(([,pattern])=>pattern.test(name));
      if(matchedHeading) section = matchedHeading[0];
      else if (/^【[^】]+】|^#{1,6}\s/.test(raw)) section = null;
      if(matchedHeading && !heading?.[3]?.trim()) continue;
      const body = (matchedHeading ? heading[3] : raw).trim();
      if(!body) continue;
      const base = line.index + line[0].lastIndexOf(body);
      for(const clause of body.matchAll(/[^。；;]+/g)){
        const span = clause[0].trim();
        if(!span || span.length>350) continue;
        const start = base + clause.index + clause[0].indexOf(span);
        if(section==='responsibilities'||section==='bonus') add(section,span,start);
        if(section===null && /^(?:(?:\d+[、.)．]|[-*])\s*)?(?:负责|参与|承担|协助|支持|构建|跟踪)/.test(span))
          add('responsibilities',span,start);
        for(const [key,pattern] of rules) {
          if(!pattern.test(span)) continue;
          if(key==='hardRequirements' && (section==='responsibilities'||section==='bonus'||/优先|加分|更佳|preferred|nice.to.have/i.test(span))) continue;
          add(key,span,start);
        }
      }
    }
    if(salary) add('salary',salary.sourceSpan,jd.indexOf(salary.sourceSpan));
    return {...facts,...jobTermsOf(req)};
  }
  function buildDomainPack(familyId, reqs, now = new Date()) {
    const family = FAMILY_BY_ID.get(familyId);
    if (!family) return null;
    const jobs = distinctPostings(reqs.filter(req=>req.kind==='job'&&!req.userImported&&req.jdText&&jobFamilyOf(req)?.id===familyId),now)
      .filter(req=>!jobFreshness(req,now).ended);
    const entries = new Map();
    for(const job of jobs) for(const item of jobRequirementsOf({...job,modelRequirements:null})){
      if (['teamwork_comm','logic_expression','office_advanced','project_mgmt','programming_basics'].includes(item.skillId)) continue;
      const entry=entries.get(item.skillId)||{skillId:item.skillId,skillName:skillName(item.skillId),required:0,preferred:0,contextual:0,examples:[]};
      entry[item.importance]++;
      const url = job.postUrl;
      if(entry.examples.length<2 && /^https?:\/\//i.test(url||'') && job.sourceSnapshot?.linkScope==='job_detail')
        entry.examples.push({jobId:job.id,url,sourceSpan:item.textSpan});
      entries.set(item.skillId,entry);
    }
    const skills=[...entries.values()].filter(entry=>entry.examples.length).map(entry=>{
      const mentions=entry.required+entry.preferred+entry.contextual;
      const category=jobs.length>=3 && entry.required>=2 && entry.required/jobs.length>=0.35 ? 'required'
        :entry.preferred>0 && entry.preferred>=entry.required ? 'preferred'
        :mentions>=2 ? 'common' : 'observed';
      const resource=LEARNING_RESOURCES[entry.skillId];
      return {...entry,mentions,category,resource:resource?{name:resource[0],url:resource[1]}:null};
    }).sort((a,b)=>b.required-a.required||b.mentions-a.mentions||a.skillId.localeCompare(b.skillId));
    return {taxonomyVersion:TAXONOMY_VERSION,familyId,name:family.name,asOf:now.toISOString(),sampleSize:jobs.length,skills};
  }
  function makeImportedJob(input, p) {
    const jdText = String(input.jdText || '').trim();
    if (!jdText || jdText.length > 18000) throw new Error('请粘贴岗位原文，长度上限 18,000 字。');
    const core = parseJdCore(p, jdText);
    const sourceUrl = input.sourceUrl && /^https?:\/\//i.test(input.sourceUrl) ? input.sourceUrl : null;
    const id = 'import_' + (djb2(jdText + '|' + sourceUrl) >>> 0).toString(36);
    const locMatch = jdText.match(/(?:工作城市|工作地点|办公地点|实习地点|地点|Base)\s*[：:]\s*([^\n。；;]{2,30})/i);
    const knownCities = [...new Set(D.jobs.flatMap(j => j.locations || []))];
    const locations = locMatch ? knownCities.filter(c => locMatch[1].includes(c)) : [];
    return { id, kind: 'job', schemaVersion: EMPLOYMENT_SCHEMA_VERSION, userImported: true,
      title: input.title || core.jobTitle, org: input.org || '企业未填写', jobType: input.jobType || 'campus',
      category: '手动导入', locations, skills: core.skills.map(({ skillId, weight }) => ({ skillId, weight })),
      jdText, salary: salaryParse(jdText), postUrl: sourceUrl, hardGate: extractHardGateObject(jdText, {}),
      sourceSnapshot: { sourceId: 'user_import', linkScope: 'unknown', status: 'unknown', snapshotAt: new Date().toISOString() },
      citation: { sourceName: '个人导入 · 来源待核验', sourceUrl, trustTier: 'C_UNVERIFIED' } };
  }

  function parseJobLeads(text) {
    const rows = text.replace(/^\uFEFF/, '').split(/\r?\n/).map((line,index)=>({ line:line.trim(), number:index+1 }))
      .filter(row=>row.line);
    const leads = [];
    const invalidRows = [];
    for (const row of rows) {
      const fields = row.line.split('\t').map(field=>field.trim());
      if (row===rows[0] && fields.length===2 && /^(?:招聘岗位|岗位名称|岗位)$/.test(fields[0]) &&
        /^(?:投递链接|网址|链接|招聘链接)$/.test(fields[1])) continue;
      const [title, address] = fields;
      if (fields.length!==2 || !title || title.length>240 || address.length>1800 ||
        !/^https?:\/\//i.test(address) || !URL.canParse(address)) {
        invalidRows.push(row.number);
        continue;
      }
      const url = new URL(address);
      if (!['https:','http:'].includes(url.protocol) || url.username || url.password) {
        invalidRows.push(row.number);
        continue;
      }
      leads.push({ title, url:url.href });
    }
    return { leads, invalidRows };
  }

  // Public reference projects. Skills describe the proposed exercise, not every feature of the repository.
  const PRACTICE_PROJECTS = [
    {
      id: 'petclinic', repo: 'spring-projects/spring-petclinic', license: 'Apache-2.0',
      skills: ['java','spring_boot','sql_rdbms','database_design','software_testing'], hours: 6, setup: 'JDK 与 Maven 或 Gradle',
      baseline: '按 README 启动应用，用样例数据打开宠物主人列表，再查看一条详情。',
      trace: '从主人详情请求追到控制器、数据查询和页面模板，画出请求与数据流。',
      change: '给主人列表增加一个可组合的查询条件，并补充查询结果和空列表用例。',
      proof: '提交前后请求示例、测试结果及一张数据流图。',
      question: '查询条件增加后，如何验证旧行为仍然可用，哪些字段值得加索引？',
    },
    {
      id: 'fastapi', repo: 'fastapi/full-stack-fastapi-template', license: 'MIT',
      skills: ['python','api_design','sql_rdbms','database_design','linux_deploy','web_frontend','software_testing'], hours: 8, setup: 'Docker Compose',
      baseline: '依照 README 启动开发环境，在 API 文档中走通现有 Items 的创建和读取。',
      trace: '梳理 Items 路由、数据模型、数据库会话和前端调用的位置。',
      change: '给 Items 查询加分页边界校验和空结果用例，或在前端补充翻页和加载失败状态。',
      proof: '保存改动前后请求、分页边界测试及一段演示录像。',
      question: '翻页结果如何保持稳定排序？客户端怎样区分空结果和请求失败？',
    },
    {
      id: 'sqlmodel', repo: 'fastapi/sqlmodel', license: 'MIT',
      skills: ['python','sql_rdbms','database_design','software_testing'], hours: 3, setup: 'Python 与 SQLite',
      baseline: '运行文档里的入门 CRUD 示例，确认本地 SQLite 能完成一次写入和查询。',
      trace: '标出模型定义、会话与查询结果分别由哪一层负责。',
      change: '用公开样例或自造数据加一张关联表，覆盖无关联记录和重复数据场景。',
      proof: '保存表结构图、两组查询结果和可重复运行的测试。',
      question: '为什么把数据校验放在当前层？会话和事务的生命周期如何选？',
    },
    {
      id: 'react', repo: 'mdn/todo-react', license: 'MPL-2.0',
      skills: ['javascript','web_frontend','software_testing'], hours: 3, setup: 'Node.js 与浏览器',
      baseline: '按 README 安装依赖并打开待办页面，验证新增、编辑和筛选。',
      trace: '从表单事件追到列表状态和筛选结果，整理组件职责。',
      change: '增加本地持久化，补充页面刷新、空列表及无效存储内容的恢复用例。',
      proof: '保留可操作演示、刷新前后截图和边界用例结果。',
      question: '为什么把状态放在当前组件？恢复损坏状态时如何避免覆盖有效数据？',
    },
    {
      id: 'playwright', repo: 'microsoft/playwright-examples', license: 'MIT',
      skills: ['javascript','web_frontend','software_testing'], hours: 3, setup: 'Node.js 与 Playwright 浏览器',
      baseline: '选择仓库中一个示例，按官方说明运行单个已有测试并查看报告。',
      trace: '定位测试配置、页面操作、断言和失败产物。',
      change: '给自己可控制的演示页面增加一条用户流程和一条边界用例。',
      proof: '提交用例、一次通过的报告，以及演示页面故意出错时的失败记录。',
      question: '这个断言能捕捉哪类回归？如何降低测试偶发失败？',
    },
    {
      id: 'pandas', repo: 'pandas-dev/pandas', license: 'BSD-3-Clause',
      skills: ['python','data_analysis','statistics'], hours: 3, setup: 'Python 与 pandas',
      baseline: '使用发布版 pandas 运行官方入门示例，读取、聚合并导出样例 CSV。',
      trace: '写清数据字段、缺失值处理、分组口径及输出格式。',
      change: '给数据分析流程增加去重、缺失值处理和一项分组指标，并对照两种处理策略。',
      proof: '保留可重复运行的脚本、数据字典和前后对照表。',
      question: '为什么选这个缺失值策略？分组结果受哪些数据质量问题影响？',
    },
    {
      id: 'scikit', repo: 'scikit-learn/scikit-learn', license: 'BSD-3-Clause',
      skills: ['python','ml_basics','statistics','data_analysis','experiment_design'], hours: 4, setup: 'Python 与 scikit-learn',
      baseline: '使用发布版 scikit-learn 复现官方分类示例，保存训练／测试分割方式和评估输出。',
      trace: '串起预处理、训练、预测与评估，说明哪些步骤仅使用训练数据。',
      change: '用同一份数据和随机种子比较两种简单模型，并记录分类错误的典型样例。',
      proof: '保留环境和数据说明、混淆矩阵以及误判分析。',
      question: '如何发现数据泄漏？在类别不平衡时为什么选择当前评价指标？',
    },
    {
      id: 'zephyr', repo: 'zephyrproject-rtos/zephyr', license: 'Apache-2.0',
      skills: ['embedded_c','rtos','software_testing'], hours: 5, setup: 'Zephyr SDK、west 与 QEMU',
      baseline: '按官方入门文档配置 SDK，使用支持的 QEMU 目标运行入门样例。',
      trace: '找出入口、线程配置、事件传递和日志输出的位置。',
      change: '实现周期任务与消息队列，设置超时用例，并记录仿真下的任务行为。',
      proof: '提交仿真目标、运行日志、关键配置和队列时序图。',
      question: '队列满时采取了什么措施？仿真和硬件环境有哪些需要分别验证的行为？',
    },
    {
      id: 'stm32', repo: 'STMicroelectronics/STM32CubeF4', license: '子组件各自授权',
      skills: ['embedded_c','mcu','software_testing'], hours: 5, hardware: true, setup: '匹配的 STM32F4 开发板与调试工具',
      baseline: '核对板型、子模块和目标组件许可，烧录对应板型的 GPIO 或 UART 示例。',
      trace: '理清初始化、引脚映射、中断或串口接收与数据输出之间的关系。',
      change: '加入串口命令和异常输入处理，验证正常、超长和非法输入场景。',
      proof: '提交板型及接线说明、串口日志或录屏，以及实测用例。',
      question: '出现接收丢失时，如何区分时钟、缓冲区和中断处理问题？',
    },
  ];
  const PRACTICE_MODES = {
    review: { label: '只读代码', steps: ['选定文档版本并核对许可。', '沿入口追踪核心流程，记下输入、输出和一个边界条件。', '记录读码结论与待验证项。'] },
    smoke: { label: '最小跑通', steps: ['记录环境和仓库版本。', '走通一条核心流程，保存实际输入、输出和启动记录。', '记录一个失败场景及排查过程。'] },
    full: { label: '本地改造', steps: ['走通原始流程并保存复现记录。', '完成一项与岗位技能相关的改造。', '运行验证用例，记录改造前后差异。'] },
  };
  const PRACTICE_FOCUS = {
    backend: { label: '后端与数据库', ids: ['petclinic','fastapi','sqlmodel'] },
    frontend: { label: '前端交互', ids: ['fastapi','react'] },
    testing: { label: '测试与质量', ids: ['playwright'] },
    data: { label: '数据与机器学习', ids: ['pandas','scikit'] },
    firmware: { label: '嵌入式与固件', ids: ['zephyr','stm32'] },
  };
  function jobPracticePlan(req, profile, options = {}) {
    if (req.kind !== 'job' || profile.personalized === false) return null;
    const hours = [2,4,8,16].includes(options.hours) ? options.hours
      : ([2,4,8,16].find(value => value >= profile.weeklyHours) || 16);
    const mode = Object.hasOwn(PRACTICE_MODES, options.mode) ? options.mode : 'smoke';
    const focus = Object.hasOwn(PRACTICE_FOCUS, options.focus) ? options.focus : 'any';
    const preferredIds = PRACTICE_FOCUS[focus]?.ids || [];
    const requirements = jobRequirementsOf(req);
    const strengths = skillStatusMap(profile);
    const weight = { required: 3, preferred: 2, contextual: 1 };
    const candidates = PRACTICE_PROJECTS.filter(project => !project.hardware || options.hardware || mode === 'review')
      .map(project => {
        const matches = requirements.filter(requirement => project.skills.includes(requirement.skillId))
          .map(requirement => ({ ...requirement, name: skillName(requirement.skillId), status: STATUS_MAP[strengths.get(requirement.skillId) || 'not_learned'] }))
          .sort((a,b)=>weight[b.importance]-weight[a.importance]);
        const relevance = matches.reduce((sum, skill) => sum + weight[skill.importance], 0);
        const practice = matches.filter(skill => skill.status !== 'VERIFIED').length;
        const estimatedHours = mode === 'review' ? 2 : project.hours + (mode === 'full' ? 4 : 0);
        return { ...project, matches, relevance, practice, estimatedHours, withinBudget: estimatedHours <= hours,
          preferred: preferredIds.includes(project.id),
          url: 'https://github.com/' + project.repo };
      }).filter(project => project.relevance > 0)
      .sort((a,b)=>Number(b.withinBudget)-Number(a.withinBudget)||b.relevance-a.relevance||
        b.practice-a.practice||Number(b.preferred)-Number(a.preferred)||a.estimatedHours-b.estimatedHours||a.id.localeCompare(b.id));
    const projects = candidates.slice(0,3);
    const selected = projects.find(project => project.id === options.projectId) || projects[0] || null;
    const evidenceSkills = new Set(selected ? selected.matches.map(skill => skill.skillId) : requirements.map(skill => skill.skillId));
    const evidenceIds = new Set(profile.evidences.filter(item => item.skillIds.some(id => evidenceSkills.has(id))).map(item => item.id));
    const evidence = buildGroundedBullets(profile, req.id).filter(item => evidenceIds.has(item.evidenceId)).slice(0,3);
    return { hours, mode, focus, steps: PRACTICE_MODES[mode].steps, projects, selected, evidence, requirementCount: requirements.length };
  }

  function inspectPracticePaths(paths) {
    const groups = [
      ['运行说明', /^(?:readme|getting[_-]started)(?:\.[a-z0-9]+)?$/i],
      ['依赖与构建', /^(?:package\.json|pyproject\.toml|requirements(?:-[\w-]+)?\.txt|pom\.xml|build\.gradle(?:\.kts)?|cmakelists\.txt|cargo\.toml|go\.mod)$/i],
      ['入口候选', /^(?:index\.html|(?:main|app|server|index)\.(?:c|cc|cpp|py|go|rs|[cm]?js|jsx|ts|tsx)|\w+application\.java)$/i],
      ['路由与数据候选', /(?:^|\/)(?:api|routes|controllers|repositories|models|migrations)\/|(?:^|\/)(?:router|routes|schema|model|database)\.[a-z0-9]+$/i],
      ['验证与运行环境', /(?:^|\/)(?:tests?|__tests__|specs?|\.github\/workflows)\/|(?:^|\/)(?:dockerfile|(?:docker-)?compose\.ya?ml|.+[._](?:test|spec)\.[a-z0-9]+)$/i],
    ];
    const candidates=[];
    for(const rawPath of paths){
      const [, ...segments] = rawPath.split('/');
      if(!segments.length || segments.some(part => !part || /[\r\n]/.test(part) ||
        /^(?:\.|node_modules$|dist$|build$|target$|vendor$|__pycache__$)/i.test(part) && part!=='.github')) continue;
      const path = segments.join('/');
      if(path.length<=240) candidates.push({path, name:segments.at(-1), depth:segments.length});
    }
    candidates.sort((a,b)=>a.depth-b.depth||a.path.localeCompare(b.path));
    return groups.map(([label,pattern],index)=>({
      label, files:[...new Set(candidates.filter(file=>pattern.test(index<3?file.name:file.path)).map(file=>file.path))].slice(0,5),
    })).filter(group=>group.files.length);
  }

  /* ---- 八维结构化字段精准匹配矩阵（第一层确定性对表：为前端透视与第二层千问大模型提供结构化事实） ---- */
  const FIELD_STATUS_META = {
    matched: { label: '匹配', icon: '✓', tone: 'green' },
    partial: { label: '待核/部分', icon: '◐', tone: 'amber' },
    mismatch: { label: '存在差距', icon: '✗', tone: 'red' },
    unknown: { label: '未披露', icon: '○', tone: 'muted' },
  };
  function fieldMatchOf(p, req, match) {
    const m = match || forwardMatch(p, [req]).all[0];
    const g = req.hardGate || {};
    const prefs = p.preferences || {};
    const type = jobTypeOf(req);
    const typeLabel = { campus: '校招应届', intern: '在校实习', social: '社招/全职', competition: '学科竞赛' }[type] || '待核验';
    const stMap = skillStatusMap(p);
    const reqMap = new Map(jobRequirementsOf(req).map(item => [item.skillId, item]));
    const decorateSkill = s => {
      const stateKey = stMap.get(s.skillId) || 'not_learned';
      const reqInfo = reqMap.get(s.skillId);
      return {
        skillId: s.skillId,
        name: skillName(s.skillId),
        weight: s.weight,
        state: stateKey,
        status: STATUS_MAP[stateKey],
        statusLabel: STATUS_LABEL[STATUS_MAP[stateKey]],
        importance: reqInfo?.importance || 'contextual',
        textSpan: reqInfo?.textSpan || null,
        isGeneric: GENERIC_SKILL_IDS.has(s.skillId),
      };
    };
    const allSkills = dedupeSkillsById(req.skills).map(decorateSkill);
    const coreSkills = allSkills.filter(s => !s.isGeneric)
      .sort((a, b) => ({ required: 0, preferred: 1, contextual: 2 }[a.importance] - { required: 0, preferred: 1, contextual: 2 }[b.importance]) || b.weight - a.weight);
    const softSkills = allSkills.filter(s => s.isGeneric);
    const evidencedCore = coreSkills.filter(s => s.state === 'evidenced');
    const learnedCore = coreSkills.filter(s => s.state === 'learned_unverified');
    const missingCore = coreSkills.filter(s => s.state === 'not_learned');
    const coveredSoft = softSkills.filter(s => s.state !== 'not_learned');

    // 1. 学历门槛
    const degreeStatus = g.degreeUnrestricted ? 'matched'
      : DEGREE_LABEL[g.minDegree] ? (p.degree == null ? 'partial' : (DEGREE_RANK[p.degree] >= DEGREE_RANK[g.minDegree] ? 'matched' : 'mismatch'))
      : 'unknown';
    const degreeField = {
      key: 'degree', label: '学历门槛', status: degreeStatus,
      jobValue: g.degreeUnrestricted ? '学历不限' : DEGREE_LABEL[g.minDegree] ? DEGREE_LABEL[g.minDegree] + '及以上' : req.degree || '原文未明示',
      profileValue: DEGREE_LABEL[p.degree] || '档案待确认学历',
    };

    // 2. 招聘类型与届别
    const gYears = (g.graduationYears || []).map(Number);
    const prefTypes = prefs.jobTypes || [];
    let idStatus = 'partial';
    if (gYears.length && p.graduationYear != null && !gYears.includes(p.graduationYear)) idStatus = 'mismatch';
    else if (type === 'social' && p.graduationYear != null && p.graduationYear >= 2027) idStatus = 'mismatch';
    else if (prefTypes.length && type !== 'competition' && !prefTypes.includes(type)) idStatus = 'partial';
    else if (gYears.length && p.graduationYear != null) idStatus = 'matched';
    else if (type === 'intern' && p.graduationYear != null && p.graduationYear >= 2026) idStatus = 'matched';
    const identityField = {
      key: 'identity', label: '类型与届别', status: idStatus,
      jobValue: typeLabel + (gYears.length ? ' · ' + gYears.map(y => y + '届').join('/') : ''),
      profileValue: (p.graduationYear ? p.graduationYear + '届' : '届别待填')
        + (prefTypes.length ? ' · 倾向' + prefTypes.map(k => ({ campus: '校招', intern: '实习', social: '社招' }[k] || k)).join('/') : ''),
    };

    // 3. 方向与专业对口
    const family = jobFamilyOf(req);
    const dir = CAREER_DIRECTIONS.find(d => d.id === family?.directionId) || null;
    const ma = m?.majorAlignment || majorAlignmentOf(p, req);
    const dirStatus = dir && prefs.excludedDirectionIds?.includes(dir.id) ? 'mismatch'
      : (dir && (prefs.primaryDirectionId === dir.id || prefs.secondaryDirectionIds?.includes(dir.id))) || ma.level === '对口' ? 'matched'
      : ma.level === '相关' ? 'partial'
      : ma.level === '跨专业' ? 'mismatch' : 'unknown';
    const directionField = {
      key: 'direction', label: '方向与专业', status: dirStatus,
      jobValue: family ? (dir ? dir.name + ' · ' : '') + family.name : req.category || '综合方向',
      profileValue: (p.majorRaw || (p.major ? (MAJOR_FAMILY_BY_ID.get(p.major)?.shortName || { cs: '计算机类', mat_mech: '材料机械类', econ: '经管类', chinese: '人文类' }[p.major] || p.major) : '专业待填')) + '（' + ma.level + '）',
    };

    // 4. 工作城市与远程
    const locs = req.locations || [];
    const prefCities = prefs.cities || [];
    const locStatus = prefCities.length
      ? (req.remote || locs.some(c => prefCities.includes(c)) ? 'matched' : locs.length ? 'mismatch' : 'unknown')
      : (locs.length || req.remote ? 'matched' : 'unknown');
    const locationField = {
      key: 'location', label: '城市与办公', status: locStatus,
      jobValue: (locs.length ? locs.slice(0, 4).join(' / ') : '地点未明示') + (req.remote ? ' · 可远程' : ''),
      profileValue: prefCities.length ? '意向 ' + prefCities.slice(0, 4).join(' / ') : '城市不限',
    };

    // 5. 核心硬技能
    const coreCovered = evidencedCore.length + learnedCore.length;
    const coreStatus = !coreSkills.length
      ? (coveredSoft.length ? 'matched' : 'partial')
      : (missingCore.length === 0 || coreCovered / coreSkills.length >= 0.65) ? 'matched'
      : coreCovered > 0 ? 'partial' : 'mismatch';
    const coreField = {
      key: 'coreSkills', label: '核心硬技能', status: coreStatus,
      jobValue: coreSkills.length
        ? coreSkills.slice(0, 4).map(s => s.name).join('、') + (coreSkills.length > 4 ? ' 等' + coreSkills.length + '项' : '')
        : '侧重通用沟通与执行素养',
      profileValue: coreSkills.length
        ? `已证 ${evidencedCore.length} · 已学 ${learnedCore.length} · 缺口 ${missingCore.length}`
        : `通用素养覆盖 ${coveredSoft.length}/${softSkills.length}`,
    };

    // 6. 项目与实习成果支撑（真实项目/竞赛/科研/实习为主，课设仅作冷启动兜底）
    const reqSkillSet = new Set((req.skills || []).map(s => s.skillId));
    const linkedEv = (p.evidences || []).filter(ev => verificationOf(ev) !== 'rejected' && (ev.skillIds || []).some(id => reqSkillSet.has(id)));
    const hardcoreLinked = linkedEv.filter(ev => evidenceKindOf(ev) !== 'coursework');
    const confirmedHardcore = hardcoreLinked.filter(hasVerifiedEvidence);
    const courseworkLinked = linkedEv.filter(ev => evidenceKindOf(ev) === 'coursework');
    const confirmedCoursework = courseworkLinked.filter(hasVerifiedEvidence);
    const isColdStartProfile = !hasHardcoreExperience(p);
    const evStatus = confirmedHardcore.length > 0 || (isColdStartProfile && type === 'intern' && confirmedCoursework.length > 0)
      ? 'matched'
      : (hardcoreLinked.length > 0 || courseworkLinked.length > 0) ? 'partial' : 'mismatch';
    const evidenceField = {
      key: 'evidence', label: '成果与作品', status: evStatus,
      jobValue: req.bonusEvidenceTypes?.length ? req.bonusEvidenceTypes.slice(0, 2).join(' / ') : (type === 'intern' ? '课程设计 / 自研项目 / 竞赛或实习交付' : '自研项目 / 学科竞赛 / 实习交付物'),
      profileValue: hardcoreLinked.length
        ? `关联 ${hardcoreLinked.length} 段实战经历（已核验 ${confirmedHardcore.length} 段）`
        : courseworkLinked.length
          ? (!isColdStartProfile
            ? `仅关联 ${courseworkLinked.length} 段课设/作业（权重较低，建议补实战项目）`
            : `已接入 ${courseworkLinked.length} 项课程设计/课设支撑（零项目阶段核心依据${courseworkLinked.some(e => e.hasPortfolio || e.artifactUrl) ? ' · 含作品材料' : ''}）`)
          : isColdStartProfile && learnedCore.length
            ? `已有 ${learnedCore.length} 项相关课程基础，可将对应课程设计/实验接入档案提升匹配`
            : '暂无直接关联实战成果（建议先接入课程设计，或通过 B站体系课+自研项目补齐）',
    };

    // 7. 实习排期与时间预算（含多线发展时间冲突检测）
    const terms = jobTermsOf(req);
    const schedSpan = req.internshipPeriod || terms.internshipSchedule?.[0]?.sourceSpan?.slice(0, 38) || null;
    const daysMatch = (schedSpan || req.jdText || '').match(/(?:每周(?:出勤|实习|到岗)?|一周|出勤|工作)?\s*([1-6])(?:\s*[-~～至到]\s*([1-6]))?\s*天/);
    const reqDays = daysMatch ? Number(daysMatch[2] || daysMatch[1]) : null;
    const nonJobPaths = (p.intendedPaths || []).filter(path => !/就业|求职/.test(path));
    const highAttendance = reqDays != null && reqDays >= 4;
    const lowHoursConflict = reqDays != null && reqDays >= 3 && (p.weeklyHours || 8) < reqDays * 4;
    const multiPathConflict = nonJobPaths.length >= 1 && highAttendance && (p.weeklyHours || 8) < 20;
    const schedStatus = type !== 'intern' ? 'matched'
      : (multiPathConflict || (highAttendance && (p.weeklyHours || 8) < 12 && !p.internWindow)) ? 'mismatch'
      : lowHoursConflict ? 'partial'
      : schedSpan ? (p.internWindow ? 'matched' : 'partial')
      : (p.internWindow ? 'partial' : 'unknown');
    const schedWarn = multiPathConflict
      ? ` · 与多线目标(${nonJobPaths.join('/')})存在高出勤(${reqDays}天/周)时间冲突`
      : lowHoursConflict ? ` · 学时偏紧(建议 ≥${reqDays * 4}h/周)` : '';
    const scheduleField = {
      key: 'schedule', label: '排期与投入', status: schedStatus,
      jobValue: schedSpan || (type === 'intern' ? '出勤与实习周期未明示' : '按校招批次全职到岗'),
      profileValue: (p.internWindow ? p.internWindow + '可实习 · ' : '') + `每周可投入 ${p.weeklyHours || 8}h` + schedWarn,
    };

    // 8. 薪资与待遇保障
    const monthly = salaryMonthlyOf(req);
    const benefitTags = Object.entries(terms).filter(([k, q]) => k !== 'internshipSchedule' && q.length).map(([k]) => JOB_TERM_LABELS[k]);
    const compStatus = prefs.salaryMin > 0
      ? (monthly == null ? 'unknown' : monthly >= prefs.salaryMin ? 'matched' : 'mismatch')
      : (req.salary || benefitTags.length ? 'matched' : 'unknown');
    const compensationField = {
      key: 'compensation', label: '薪资与福利', status: compStatus,
      jobValue: (req.salary ? salaryTextOf(req) + (monthly ? `（约${Math.round(monthly)}元/月）` : '') : '薪资未公开')
        + (benefitTags.length ? ' · ' + benefitTags.slice(0, 2).join('/') : ''),
      profileValue: prefs.salaryMin > 0 ? `期望 ≥ ${prefs.salaryMin} 元/月` : '未设薪资下限',
    };

    const fields = [degreeField, identityField, directionField, locationField, coreField, evidenceField, scheduleField, compensationField]
      .map(f => ({ ...f, ...FIELD_STATUS_META[f.status] }));
    const counts = { matched: 0, partial: 0, mismatch: 0, unknown: 0 };
    for (const f of fields) counts[f.status]++;
    const headlineParts = [`${counts.matched}/8 维匹配`];
    if (coreSkills.length) headlineParts.push(`硬技能 ${coreCovered}/${coreSkills.length}`);
    if (missingCore.length) headlineParts.push(`待补 ${missingCore.slice(0, 2).map(s => s.name).join('、')}`);
    else if (counts.mismatch === 0) headlineParts.push('无硬性冲突');
    return {
      fields,
      counts,
      coreSkills,
      softSkills,
      evidencedCore,
      learnedCore,
      missingCore,
      headline: headlineParts.join(' · '),
    };
  }

  /* ---- 实战经验情报精排引擎 (intel-rank-2.0：六维匹配 + MMR多样性重排 + 4槽位周报) ---- */
  const INTEL_RANK_VERSION = 'intel-rank-2.0';
  const INTEL_HALF_LIFE_DAYS = {
    camp_policy: 21,
    interview_exp: 45,
    offer_retro: 60,
    project_guide: 180,
    pitfall: 180,
  };
  const SCHOOL_TIER_INDEX = {
    non_double_first_class: 1,
    double_first_class: 2,
    '211': 2,
    '985': 3,
    qingbei: 4,
    overseas: 3,
  };
  const TIER_ZH = {
    non_double_first_class: '双非院校',
    double_first_class: '双一流',
    '211': '211院校',
    '985': '985院校',
    qingbei: '顶尖名校',
    overseas: '海外高校',
  };
  const MAJOR_ZH = {
    cs: '计算机/AI类',
    ee_auto: '电子/电气/自动化类',
    mech_aero: '机械/车辆/机器人工程类',
    mat_chem: '材料/化学/化工类',
    env_energy: '能动/环境/双碳类',
    civil_geo: '土建/城规/测绘地矿类',
    math_phys: '数学/统计/物理类',
    bio_agri: '生科/农林/动医/食品类',
    med_pharm: '临床/口腔/药学/公卫类',
    econ_fin: '经济/金融/财税类',
    mgmt_acct: '工商/财会/供应链类',
    law_pub: '法学/知产/公管类',
    chinese_hist: '中文/历史/哲学/文博类',
    fl_trans: '外语/翻译/国际组织类',
    media_art: '新传/设计/影视/美音类',
    edu_psych: '教育/心理/体育类',
    mat_mech: '机械/自动化/硬件类',
    econ: '经管/商科类',
    chinese: '人文/新媒体类',
  };
  const START_ZH = {
    zero_internship: '零实习起步',
    has_internship: '已有实习进阶',
    has_project: '已有项目/竞赛',
    career_switch: '跨专业转型',
  };

  function inferSchoolTierFromName(schoolName) {
    const s = String(schoolName || '').trim();
    if (!s || /演示|未命名|待填/.test(s)) return 'unknown';
    if (/清北|清华|北京大学/.test(s)) return 'qingbei';
    if (/中外合[办作]|西交利物浦|西浦|宁波诺丁汉|宁诺|香港中文大学[（(]深圳|港中深|昆山杜克|上海纽约|北师港浸/.test(s)) return 'sino_foreign';
    if (/海本|海外本科|美本|英本|澳本|加本/.test(s)) return 'overseas';
    if (/\b985\b|复旦|上海交通|浙江大学|中国科学技术|南京大学|哈尔滨工业|西安交通|北京航空|同济|华中科技|东南大学|武汉大学|中山大学|厦门大学|北京理工|天津大学|南开|山东大学|四川大学|吉林大学|中南大学|大连理工|重庆大学|电子科技|西北工业|华南理工|中国农业|北京师范|华东师范|中国人民大学|中国海洋|中央民族|西北农林/.test(s)) {
      return '985';
    }
    if (/\b211\b|北京邮电|西安电子|南京航空|南京理工|武汉理工|上海财经|中央财经|中南财经|对外经济|西南财经|华中师范|东北师范|陕西师范|西南交通|北京交通|河海|江南大学|东华|苏州大学|暨南|华北电力|中国矿业|中国石油|中国地质|合肥工业|福州大学|郑州大学|云南大学|新疆大学|上海大学|北京工业|北京科技|北京化工|中国传媒|北京外国语|上海外国语/.test(s)) {
      return '211';
    }
    if (/双一流|南方科技|上海科技|中国科学院大学|南京邮电|南京信息工程|杭州电子.*双一流|宁波大学|湘潭大学|山西大学|河南大学/.test(s)) {
      return 'double_first_class';
    }
    return 'non_double_first_class';
  }

  function peerBaselineOfProfile(p = {}) {
    const pctVal = rankPercent(p);
    const rankBucket = pctVal == null ? 'unknown'
      : pctVal <= 10 ? 'top10%'
      : pctVal <= 30 ? '10%-30%' : '>30%';
    const hasIntern = (p.evidences || []).some(e => canonicalEvidenceType(e) === '实习' && verificationOf(e) !== 'rejected');
    const startingState = hasIntern ? 'has_internship'
      : hasHardcoreExperience(p) ? 'has_project' : 'zero_internship';
    return {
      schoolTier: inferSchoolTierFromName(p.school || p.schoolLabel || ''),
      majorFamily: p.major || 'unknown',
      rankBucket,
      startingState,
    };
  }

  function jaccardSet(arrA, arrB) {
    if (!arrA?.length || !arrB?.length) return 0;
    const setA = new Set(arrA);
    let inter = 0;
    const union = new Set(arrA);
    for (const x of arrB) {
      if (setA.has(x)) inter++;
      union.add(x);
    }
    return union.size ? inter / union.size : 0;
  }

  function experienceSimilarity(a, b) {
    const famSim = jaccardSet(a.familyIds, b.familyIds);
    const skillSim = jaccardSet(a.mappedSkillIds, b.mappedSkillIds);
    const orgSim = (a.targetOrgs?.length && b.targetOrgs?.some(o => a.targetOrgs.includes(o))) ? 1 : 0;
    const clusterSim = (a.corroborationCluster && a.corroborationCluster === b.corroborationCluster) ? 1 : 0;
    return Math.min(1, 0.40 * clusterSim + 0.35 * skillSim + 0.15 * famSim + 0.10 * orgSim);
  }

  function rankExperienceIntel(p = {}, paths = [], items = null, userPrefs = {}, nowInput = new Date()) {
    const now = nowInput instanceof Date ? nowInput : new Date(nowInput);
    const sourceItems = Array.isArray(items) ? items : (D.experienceIntel?.items || []);
    const prefs = p.preferences || {};
    const dismissed = new Set(userPrefs?.dismissedIds || []);
    const readSet = new Set(userPrefs?.readIds || []);
    const tagWeights = userPrefs?.tagWeights || {};
    const userPeer = peerBaselineOfProfile(p);
    const excludedDirs = new Set(prefs.excludedDirectionIds || []);

    // Compute active skill gaps once for O(1) per-card lookup
    let targetIds = (p.targetReqIds || p.targetJobIds || []).filter(id => REQ_BY_ID.has(id));
    if (!targetIds.length && p.personalized !== false) {
      const topMatches = forwardMatch(p, allRequirements().filter(r => r.kind === 'job'), now).all
        .filter(m => m.eligibility.status !== 'FAIL' && !m.freshness.ended)
        .slice(0, 5);
      targetIds = topMatches.map(m => m.req.id);
    }
    const rawGaps = targetIds.length ? computeGaps(p, targetIds) : [];
    const gapWeightById = new Map();
    for (const g of rawGaps) {
      if (g.status === 'evidenced') continue;
      gapWeightById.set(g.skillId, g.status === 'learned_unverified' ? 0.75 : 1.0);
    }

    const month = now.getUTCMonth() + 1;
    const scored = [];

    for (const item of sourceItems) {
      if (!item || item.trustTier === 'C_CLUE' || item.livenessStatus === 'source_removed') continue;
      if ((item.guidanceScore ?? 0) < 0.55 && item.trustTier !== 'A_OFFICIAL') continue;
      if (dismissed.has(item.id)) continue;
      if (excludedDirs.size && item.directionIds?.length && item.directionIds.every(d => excludedDirs.has(d))) continue;

      const why = [];

      // 1. Path & Direction Match M_path ∈ [0, 1] (weight 25)
      const majorDirs = p.major ? CAREER_DIRECTIONS.filter(d => directionMatchesMajor(d, p.major)).map(d => d.id) : [];
      let mPath = 0.65;
      if (paths.length > 0) {
        const hitPaths = (item.paths || []).filter(k => paths.includes(k));
        if (hitPaths.length > 0) {
          mPath = 0.78;
          if (prefs.primaryDirectionId && item.directionIds?.includes(prefs.primaryDirectionId)) {
            mPath = 1.0;
            const dObj = CAREER_DIRECTIONS.find(d => d.id === prefs.primaryDirectionId);
            if (dObj) why.push('首选方向·' + dObj.name);
          } else if (prefs.secondaryDirectionIds?.some(id => item.directionIds?.includes(id))) {
            mPath = 0.92;
          } else if (hitPaths.includes('jiuye') && item.directionIds?.length && majorDirs.length) {
            if (item.directionIds.some(d => majorDirs.includes(d))) {
              mPath = 0.98;
              const hitDirObj = CAREER_DIRECTIONS.find(d => majorDirs.includes(d.id) && item.directionIds.includes(d.id));
              if (hitDirObj) why.push('专业对口方向·' + hitDirObj.name);
            } else {
              mPath = 0.25;
            }
          } else {
            const pLabels = { baoyan: '保研', kaoyan: '考研', liuxue: '留学', jiuye: '就业' };
            why.push('关注路径·' + hitPaths.map(k => pLabels[k] || k).join('/'));
          }
        } else {
          mPath = 0.18;
        }
      } else if (item.directionIds?.length && majorDirs.length) {
        mPath = item.directionIds.some(d => majorDirs.includes(d)) ? 0.88 : 0.45;
      }

      // 2. Peer Baseline Similarity M_peer ∈ [0, 1] (weight 22)
      const ab = item.authorBaseline || {};
      const peerParts = [];
      let peerMatchedDesc = [];
      if (ab.majorFamily && ab.majorFamily !== 'unknown' && userPeer.majorFamily !== 'unknown') {
        const sameMaj = ab.majorFamily === userPeer.majorFamily;
        peerParts.push(sameMaj ? 1.0 : (ab.startingState === 'career_switch' ? 0.80 : 0.25));
        if (sameMaj && MAJOR_ZH[ab.majorFamily]) peerMatchedDesc.push(MAJOR_ZH[ab.majorFamily]);
      }
      if (ab.schoolTier && ab.schoolTier !== 'unknown' && userPeer.schoolTier !== 'unknown') {
        const diff = Math.abs((SCHOOL_TIER_INDEX[ab.schoolTier] || 2) - (SCHOOL_TIER_INDEX[userPeer.schoolTier] || 2));
        const tierScore = diff === 0 ? 1.0 : diff === 1 ? 0.75 : 0.20;
        peerParts.push(tierScore);
        if (diff === 0 && TIER_ZH[ab.schoolTier]) peerMatchedDesc.push(TIER_ZH[ab.schoolTier]);
      }
      if (ab.startingState && ab.startingState !== 'unknown') {
        const sameStart = ab.startingState === userPeer.startingState;
        peerParts.push(sameStart ? 1.0 : (userPeer.startingState === 'zero_internship' && ab.startingState === 'has_project' ? 0.65 : 0.45));
        if (sameStart && START_ZH[ab.startingState]) peerMatchedDesc.push(START_ZH[ab.startingState]);
      }
      if (ab.rankBucket && ab.rankBucket !== 'unknown' && userPeer.rankBucket !== 'unknown' && item.paths?.includes('baoyan')) {
        const sameRank = ab.rankBucket === userPeer.rankBucket;
        peerParts.push(sameRank ? 1.0 : 0.50);
        if (sameRank) peerMatchedDesc.push('排名' + ab.rankBucket);
      }
      const mPeer = peerParts.length ? peerParts.reduce((a, b) => a + b, 0) / peerParts.length : 0.58;
      if (peerMatchedDesc.length) {
        why.unshift('同起点·' + peerMatchedDesc.slice(0, 2).join('·'));
      }

      // 3. Skill & Evidence Gap Overlap M_gap ∈ [0, 1] (weight 20)
      let mGap = 0.50;
      if (item.mappedSkillIds?.length) {
        const hitGapSkills = item.mappedSkillIds.filter(id => gapWeightById.has(id));
        if (hitGapSkills.length > 0) {
          const sumW = hitGapSkills.reduce((s, id) => s + (gapWeightById.get(id) || 0), 0);
          mGap = Math.min(1.0, sumW / 1.4);
          why.push('补齐缺口·' + hitGapSkills.slice(0, 2).map(skillName).join('/'));
        } else {
          const statusMap = skillStatusMap(p);
          const knownOverlap = item.mappedSkillIds.filter(id => statusMap.get(id) && statusMap.get(id) !== 'not_learned');
          mGap = knownOverlap.length ? 0.62 : 0.25;
        }
      }

      // 4. Guidance Quality Q_guide ∈ [0, 1] (weight 15)
      const qGuide = clamp(Number(item.guidanceScore) || 0.7, 0, 1);
      if ((item.corroborationCount || 1) >= 3) {
        why.push(`多源印证·${item.corroborationCount}篇提及`);
      } else if (item.trustTier === 'A_OFFICIAL') {
        why.push('A级官方指南');
      }

      // 5. Time Decay F_time ∈ [0, 1] (weight 10)
      const pubMs = Date.parse(item.citation?.publishedAt || item.citation?.verifiedAt || '');
      const ageDays = Number.isFinite(pubMs) ? Math.max(0, (now.getTime() - pubMs) / 86400000) : 30;
      const halfLife = INTEL_HALF_LIFE_DAYS[item.category] || 60;
      const batchFactor = item.livenessStatus === 'archived_past_batch' ? 0.55 : 1.0;
      const fTime = Math.pow(2, -ageDays / halfLife) * batchFactor;

      // 6. Calendar Stage Resonance U_stage ∈ [0, 1] (weight 8)
      let uStage = 0.55;
      if ([2, 3, 4].includes(month) && (item.paths?.includes('jiuye') || item.paths?.includes('baoyan'))) uStage = 1.0;
      else if ([5, 6, 7].includes(month) && (item.paths?.includes('baoyan') || item.category === 'interview_exp')) uStage = 0.95;
      else if ([8, 9, 10].includes(month)) uStage = 1.0;
      else if ([11, 12, 1].includes(month) && (item.category === 'project_guide' || item.category === 'offer_retro' || item.category === 'interview_exp')) uStage = 0.92;

      // 7. Local Zero-Knowledge Feedback & Workload Fatigue
      let bPref = 0;
      bPref += Number(tagWeights['cat:' + item.category] || 0);
      bPref += Number(tagWeights['plat:' + item.platform] || 0);
      if (ab.schoolTier || ab.startingState) {
        bPref += Number(tagWeights[`peer:${ab.schoolTier || 'unknown'}:${ab.startingState || 'unknown'}`] || 0);
      }
      if (item.corroborationCluster) {
        bPref += Number(tagWeights['cluster:' + item.corroborationCluster] || 0);
      }
      for (const sid of item.mappedSkillIds || []) {
        bPref += Number(tagWeights['skill:' + sid] || 0);
      }
      bPref = clamp(bPref, -15, 12);

      let pFatigue = readSet.has(item.id) ? 8 : 0;
      if ((p.weeklyHours || 8) < 6 && (item.actionTask?.estimatedHours || 0) > 6) {
        pFatigue += 5;
      }

      const rawScore = clamp(
        25 * mPath + 22 * mPeer + 20 * mGap + 15 * qGuide + 10 * fTime + 8 * uStage + bPref - pFatigue,
        0,
        100
      );

      if (!why.length) {
        why.push(item.category === 'pitfall' ? '通用防坑保护' : '当季高频实操参考');
      }

      scored.push({
        ...item,
        score: Math.round(rawScore),
        rawScore: round2(rawScore),
        why: [...new Set(why)].slice(0, 4),
        factors: {
          path: round2(mPath),
          peer: round2(mPeer),
          gap: round2(mGap),
          quality: round2(qGuide),
          freshness: round2(fTime),
          stage: round2(uStage),
          prefBonus: round2(bPref),
          fatiguePenalty: round2(pFatigue),
        },
      });
    }

    scored.sort((a, b) => b.rawScore - a.rawScore || a.id.localeCompare(b.id));

    // Stage 3: MMR Diversity Re-ranking on Top-30 candidates (lambda = 0.72)
    const lambda = 0.72;
    const pool = scored.slice(0, 30);
    const tail = scored.slice(30);
    const selected = [];
    while (pool.length > 0) {
      let bestIdx = 0;
      let bestMmr = -Infinity;
      for (let i = 0; i < pool.length; i++) {
        const cand = pool[i];
        const maxSim = selected.length
          ? Math.max(...selected.map(sel => experienceSimilarity(cand, sel)))
          : 0;
        const mmr = lambda * (cand.rawScore / 100) - (1 - lambda) * maxSim;
        if (mmr > bestMmr) {
          bestMmr = mmr;
          bestIdx = i;
        }
      }
      const [picked] = pool.splice(bestIdx, 1);
      picked.mmrScore = round3(bestMmr);
      selected.push(picked);
    }
    return [...selected, ...tail];
  }

  function buildWeeklyDigest(rankedItems = [], paths = []) {
    const chosen = [];
    const usedIds = new Set();
    const take = (slotKey, slotLabel, pred) => {
      const hit = rankedItems.find(it => !usedIds.has(it.id) && pred(it));
      if (hit) {
        usedIds.add(hit.id);
        chosen.push({ slotKey, slotLabel, item: hit });
      }
    };
    take('policy_window', '窗口与官方指南', it => it.trustTier === 'A_OFFICIAL' || it.category === 'camp_policy');
    take('peer_breakthrough', '同起点破局复盘', it => (it.factors?.peer ?? 0) >= 0.7 && ['offer_retro', 'interview_exp'].includes(it.category));
    take('gap_playbook', '缺口实战与面经', it => (it.factors?.gap ?? 0) >= 0.55 || ['project_guide', 'interview_exp'].includes(it.category));
    take('pitfall_guard', paths.length > 1 ? '多线协同与避坑' : '求职升学避坑', it => it.category === 'pitfall' || !usedIds.has(it.id));

    for (const it of rankedItems) {
      if (chosen.length >= 4) break;
      if (!usedIds.has(it.id)) {
        usedIds.add(it.id);
        chosen.push({ slotKey: 'featured', slotLabel: '本周精选攻略', item: it });
      }
    }
    return chosen;
  }

  function experiencesForPath(pathKey, p = {}, items = null, userPrefs = {}, now = new Date()) {
    const ranked = rankExperienceIntel(p, [pathKey], items, userPrefs, now);
    return ranked.filter(it => it.paths?.includes(pathKey)).slice(0, 2);
  }

  function experiencesForJob(job, p = {}, items = null, userPrefs = {}, now = new Date()) {
    if (!job) return [];
    const family = jobFamilyOf(job);
    const jobSkillSet = new Set((job.skills || []).map(s => s.skillId));
    const orgName = String(job.org || job.orgLabel || '');
    const ranked = rankExperienceIntel(p, ['jiuye'], items, userPrefs, now);
    return ranked
      .filter(it => it.paths?.includes('jiuye'))
      .map(it => {
        let boost = 0;
        if (orgName && it.targetOrgs?.some(o => orgName.includes(o) || o.includes(orgName))) boost += 25;
        if (family && it.familyIds?.includes(family.id)) boost += 18;
        else if (family && it.directionIds?.includes(family.directionId)) boost += 10;
        const skHits = (it.mappedSkillIds || []).filter(id => jobSkillSet.has(id)).length;
        boost += skHits * 8;
        return { item: it, jobRelevance: boost + it.rawScore * 0.5 };
      })
      .filter(x => x.jobRelevance >= 35)
      .sort((a, b) => b.jobRelevance - a.jobRelevance)
      .slice(0, 3)
      .map(x => x.item);
  }

  const ABROAD_MATCH_VERSION = 'abroad-match-1.0';
  const CASE_SIM_VERSION = 'case-sim-1.0';
  const COURSE_PREREQ_TAGS = {
    math_calculus: /微积分|高等数学|数学分析|工程数学|管理数学|calculus|mathematical analysis/i,
    math_linear_algebra: /线性代数|高等代数|矩阵论|linear algebra/i,
    math_prob_stat: /概率|统计|计量经济学|生物统计|心理与教育统计|probability|statistics|econometrics/i,
    prog_basic: /程序设计|编程|C语言|C\+\+|\b(?:python|java|programming)\b/i,
    cs_core: /数据结构|算法设计|操作系统|计算机网络|数据库原理|计算机组成|分布式微服务|data structures|operating systems|computer networks|database systems/i,
    ee_control_core: /模拟电路|数字电路|模拟电子|数字电子|电路原理|信号与系统|自动控制|控制工程|单片机|嵌入式|电力电子|机电控制|control systems|circuits|embedded systems/i,
    econ_fin_core: /微观经济学|宏观经济学|金融学|公司金融|投资学|金融工程|财务会计|中级财务会计|财务管理|会计学|成本管理会计|microeconomics|macroeconomics|finance|accounting/i,
    research_methods: /社会调查|研究方法|学术写作|实验设计|试验设计|统计建模|市场调查|市场调研|文献检索|实验心理学|实证研究|research methods|experimental design/i,
    law_core: /法理学|宪法学|民法|刑法|行政法|商法|知识产权法|民事诉讼法|国际经济法|国际公法|constitutional law|civil law|criminal law|international law/i,
    med_bio_core: /解剖学|生理学|病理学|药理学|生物化学|分子生物学|细胞生物学|微生物学|诊断学|流行病学|卫生统计学|anatomy|physiology|biochemistry|molecular biology|pharmacology/i,
    arch_design_core: /建筑设计|城乡规划|风景园林|造型基础|设计构成|工程制图|BIM|视觉识别|交互设计|三维数字建模|architectural design|urban planning|interaction design/i,
    chem_mat_core: /无机化学|有机化学|物理化学|分析化学|仪器分析|材料科学基础|化工原理|高分子化学|环境化学|organic chemistry|physical chemistry|materials science|chemical engineering/i,
  };
  const VALID_ABROAD_MAJORS = new Set([
    'cs', 'ee_auto', 'mech_aero', 'mat_chem', 'env_energy', 'civil_geo', 'math_phys',
    'bio_agri', 'med_pharm', 'econ_fin', 'mgmt_acct', 'law_pub',
    'chinese_hist', 'fl_trans', 'media_art', 'edu_psych',
    'mat_mech', 'econ', 'chinese', 'other',
  ]);
  const ABROAD_MAJOR_EQUIV = {
    cs: ['cs'],
    ee_auto: ['ee_auto', 'mat_mech'],
    mech_aero: ['mech_aero', 'mat_mech'],
    mat_chem: ['mat_chem', 'mat_mech'],
    env_energy: ['env_energy', 'mat_mech'],
    civil_geo: ['civil_geo', 'mat_mech'],
    math_phys: ['math_phys', 'cs'],
    bio_agri: ['bio_agri', 'mat_mech'],
    med_pharm: ['med_pharm', 'bio_agri'],
    econ_fin: ['econ_fin', 'econ'],
    mgmt_acct: ['mgmt_acct', 'econ'],
    law_pub: ['law_pub', 'econ'],
    chinese_hist: ['chinese_hist', 'chinese'],
    fl_trans: ['fl_trans', 'chinese'],
    media_art: ['media_art', 'chinese'],
    edu_psych: ['edu_psych', 'chinese'],
    mat_mech: ['mat_mech', 'ee_auto', 'mech_aero', 'mat_chem', 'env_energy', 'civil_geo'],
    econ: ['econ', 'econ_fin', 'mgmt_acct'],
    chinese: ['chinese', 'chinese_hist', 'fl_trans', 'media_art', 'edu_psych'],
  };
  const knownAbroadNumber = value => typeof value === 'number' && Number.isFinite(value);
  const clampAbroad = value => Math.min(1, Math.max(0, value));
  const positiveAdmission = item => ['offer', 'conditional_offer'].includes(item.outcome);
  function normalizeAbroadMajor(majorStr) {
    if (!majorStr) return null;
    if (VALID_ABROAD_MAJORS.has(majorStr)) return majorStr;
    return majorOf(majorStr) || 'other';
  }
  function abroadMajorMatches(userMajor, allowedList = []) {
    if (!userMajor || !allowedList?.length) return false;
    if (allowedList.includes(userMajor)) return true;
    const equivs = ABROAD_MAJOR_EQUIV[userMajor] || [];
    return equivs.some(m => allowedList.includes(m));
  }
  function resolveAbroadTier(profile = {}, abroadPrefs = {}) {
    if (abroadPrefs?.schoolTier) return abroadPrefs.schoolTier;
    if (profile?.schoolTier) return profile.schoolTier;
    const inferred = inferSchoolTierFromName(profile?.school || profile?.schoolLabel || '');
    return inferred !== 'unknown' ? inferred : undefined;
  }

  function auditPrerequisites(courses, program) {
    const rows = (program.prereqCourseTags || []).map(tag => ({ tag, completed: [], inProgress: [] }));
    for (const record of courses || []) {
      const course = typeof record === 'string' ? { id: record, status: 'completed' } : record;
      const name = course.name || COURSE_BY_ID.get(course.id)?.name || '';
      const status = ['已通过', '已修', 'completed'].includes(course.status) ? 'completed'
        : ['在修', 'in_progress'].includes(course.status) ? 'inProgress' : null;
      if (!status) continue;
      for (const row of rows) {
        if (COURSE_PREREQ_TAGS[row.tag]?.test(name) && !row[status].includes(name)) row[status].push(name);
      }
    }
    const missing = rows.filter(row => !row.completed.length && !row.inProgress.length).map(row => row.tag);
    const pending = rows.filter(row => !row.completed.length && row.inProgress.length).map(row => row.tag);
    const coverage = rows.length ? (rows.length - missing.length - 0.5 * pending.length) / rows.length : 1;
    return { rows, missing, pending, coverage };
  }

  function evaluateAbroadProgram(profile = {}, abroadPrefs = {}, program, now = new Date(), cases = []) {
    const tier = resolveAbroadTier(profile, abroadPrefs);
    const gpa = abroadPrefs.gpa ?? profile.gpa;
    const normalizedMajor = normalizeAbroadMajor(profile.major);
    const rules = program.tierGpaRules || {};
    const minimum = tier && tier !== 'unknown' && knownAbroadNumber(rules[tier]) ? rules[tier] : null;
    const courseRecords = profile.courses || [];
    const listedIds = new Set(courseRecords.map(course => course.id));
    const courses = [...courseRecords, ...(profile.completedCourseIds || []).filter(id => !listedIds.has(id))];
    const audit = auditPrerequisites(courses, program);
    const isAligned = abroadMajorMatches(normalizedMajor, program.allowedMajors || []);
    const lang = abroadPrefs.language || {};
    const verifiedLanguage = (knownAbroadNumber(program.ieltsOverall) && lang.ieltsOverall >= program.ieltsOverall &&
      (!knownAbroadNumber(program.ieltsSubMin) || lang.ieltsSubMin >= program.ieltsSubMin)) ||
      (knownAbroadNumber(program.toeflOverall) && lang.toeflOverall >= program.toeflOverall) ||
      (program.langPolicy === 'cet6_accepted' && lang.cet6Accepted === true);
    const gradTest = abroadPrefs.meetsGreGmat === true || program.greGmatPolicy !== 'required';
    const blocked = [];
    const conditions = [];
    const unknown = [];
    if (tier && (rules.blockedTiers || []).includes(tier)) blocked.push('院校认可名单不覆盖当前本科梯度');
    if (program.prereqMode === 'strict_ects' && audit.coverage < 0.5 &&
        normalizedMajor && program.allowedMajors?.length && !isAligned) blocked.push('课表缺少严格先修项目的核心课程');
    if (minimum !== null && knownAbroadNumber(gpa) && gpa < minimum - 3) blocked.push('均分低于当前院校梯度要求的缓冲线');
    if (minimum !== null && knownAbroadNumber(gpa) && gpa < minimum) conditions.push('均分需达到 ' + minimum);
    if (!tier || tier === 'unknown' || !knownAbroadNumber(gpa) || minimum === null) unknown.push('院校梯度或适用均分要求待核实');
    if (audit.coverage < 1 && program.prereqMode !== 'cross_major_friendly') conditions.push('先修课待补齐或核实');
    if (program.prereqMode === 'strict_ects') conditions.push('严格 ECTS 学分须按官网逐项复核');
    if (!verifiedLanguage) conditions.push(program.langPolicy === 'conditional_allowed'
      ? '项目允许先申请，语言条件仍待完成' : '递交前核实并补齐语言要求');
    if (!gradTest) conditions.push('GRE 或 GMAT 要求待满足');
    if (program.greGmatPolicy === 'unknown') conditions.push('GRE 或 GMAT 要求待核实');
    const season = abroadRoundStatus(program, now);
    if (season.status === 'closed' || season.status === 'archived') blocked.push('项目当前申请季已关闭或归档');
    const status = blocked.length ? 'FAIL' : unknown.length ? 'UNKNOWN' : conditions.length ? 'CONDITIONAL' : 'PASS';
    const samples = cases.filter(item => item.programId === program.id && item.undergradTier === tier &&
      positiveAdmission(item) && knownAbroadNumber(item.gpaPercent)).map(item => item.gpaPercent).sort((a, b) => a - b);
    const mid = Math.floor(samples.length / 2);
    const median = samples.length ? (samples[mid] + samples[Math.floor((samples.length - 1) / 2)]) / 2 : null;
    let gpaFactor = 0.5;
    if (minimum !== null && knownAbroadNumber(gpa)) {
      if (gpa < minimum) gpaFactor = clampAbroad(0.55 - 0.12 * (minimum - gpa));
      else if (median === null) gpaFactor = 0.55;
      else if (median > minimum && gpa < median) gpaFactor = 0.55 + 0.25 * (gpa - minimum) / (median - minimum);
      else gpaFactor = Math.min(1, 0.8 + 0.1 * Math.max(0, gpa - median));
    }
    const factors = {
      list: (rules.blockedTiers || []).includes(tier) ? 0 : minimum === null ? 0.5 : 1,
      gpa: gpaFactor, prereq: audit.coverage, lang: verifiedLanguage ? 1 : program.langPolicy === 'conditional_allowed' ? 0.5 : 0,
      gre: program.greGmatPolicy === 'unknown' ? 0.5 : gradTest ? 1 : 0, exp: hasHardcoreExperience(profile) ? 1 : 0.5,
      budget: knownAbroadNumber(abroadPrefs.budgetRmb) && knownAbroadNumber(program.estTotalRmbPerYear)
        ? Number(abroadPrefs.budgetRmb >= program.estTotalRmbPerYear) : 0.5,
      time: season.status === 'open' ? 1 : ['closed','archived'].includes(season.status) ? 0 : 0.5,
    };
    const weights = { list: 24, gpa: 24, prereq: 18, lang: 12, gre: 6, exp: 10, budget: 4, time: 2 };
    const score = Math.round(Object.keys(weights).reduce((sum, key) => sum + weights[key] * factors[key], 0));
    let band = 'reach';
    if (status === 'FAIL') band = 'blocked';
    else if (status === 'PASS' && median !== null && gpa >= Math.max(minimum, median + 1.5) &&
        factors.prereq >= 0.85 && factors.list >= 0.85) band = 'safety';
    else if (minimum !== null && gpa >= minimum && score >= 68 && status !== 'UNKNOWN') band = 'match';
    return { program, score, band, factors, audit, minimum, median, sampleCount: samples.length,
      eligibility: { status, reasons: [...blocked, ...unknown, ...conditions] } };
  }

  function matchAbroadPrograms(profile, prefs, programs, now = new Date(), cases = []) {
    const byProgram = new Map();
    for (const item of cases) {
      if (!byProgram.has(item.programId)) byProgram.set(item.programId, []);
      byProgram.get(item.programId).push(item);
    }
    return programs.map(program => evaluateAbroadProgram(profile, prefs, program, now, byProgram.get(program.id)))
      .sort((a, b) => Number(a.band === 'blocked') - Number(b.band === 'blocked') ||
        b.score - a.score || a.program.id.localeCompare(b.program.id));
  }

  function similarAbroadCases(profile = {}, cases = [], { programId, offerLimit = 3, cautionLimit = 2, minSimilarity = 0 } = {}) {
    const userTier = resolveAbroadTier(profile, {});
    const userMajor = normalizeAbroadMajor(profile.major);
    const pool = programId ? cases.filter(item => item.programId === programId) : cases;
    const ranked = pool.map(item => {
      const tier = userTier && userTier !== 'unknown' && item.undergradTier !== 'unknown'
        ? Number(userTier === item.undergradTier) : 0;
      const gpa = knownAbroadNumber(profile.gpa) && knownAbroadNumber(item.gpaPercent)
        ? Math.exp(-Math.abs(profile.gpa - item.gpaPercent) / 4) : 0;
      const sameMaj = userMajor && item.majorFamily !== 'other'
        ? (userMajor === item.majorFamily ? 1 : abroadMajorMatches(userMajor, [item.majorFamily]) ? 0.85 : 0) : 0;
      const soft = item.highlights?.length && hasHardcoreExperience(profile) ? 1 : 0;
      return { ...item, similarity: Math.round(35 * tier + 30 * gpa + 25 * sameMaj + 10 * soft) };
    }).filter(item => item.similarity >= minSimilarity)
      .sort((a, b) => b.similarity - a.similarity || a.id.localeCompare(b.id));
    return { offers: ranked.filter(positiveAdmission).slice(0, offerLimit),
      cautions: ranked.filter(item => ['reject', 'waitlist'].includes(item.outcome)).slice(0, cautionLimit) };
  }

  function abroadRoundStatus(program, now = new Date()) {
    if (program.livenessStatus === 'archived') return { status:'archived', round:null };
    const today = now.toISOString().slice(0, 10);
    const rounds = (program.rounds || []).filter(round => /^\d{4}-\d{2}-\d{2}$/.test(round.deadline))
      .sort((left, right) => left.deadline.localeCompare(right.deadline));
    const upcoming = rounds.filter(round => round.deadline >= today);
    const open = upcoming.find(round => round.openDate && round.openDate <= today);
    const round = open || upcoming[0] || null;
    if (!round) return { status:rounds.length || program.livenessStatus === 'closed_season' ? 'closed' : 'unknown', round };
    return { status:open ? 'open' : round.openDate ? 'upcoming' : 'unconfirmed', round,
      daysRemaining:Math.round((Date.parse(round.deadline) - Date.parse(today)) / 86400000) };
  }

  function buildAbroadMilestones(program, now = new Date()) {
    const {status, round:nextRound} = abroadRoundStatus(program, now);
    if (status === 'closed' || status === 'archived') return [];
    const base = { source: 'abroad_deadline', programId: program.id, hours: 0 };
    const apply = {
      ...base, id: 'abroad_apply_' + program.id,
      title: program.titleZh + ' · 网申',
      detail: nextRound ? nextRound.round + ' · 官网截止日' : '申请截止日待向院校核实',
      deadline: nextRound?.deadline ?? null,
    };
    const requiresLanguageBeforeSubmission = program.langPolicy === 'required_at_submit' || program.langPolicy === 'cet6_accepted';
    const language = {
      ...base, id: 'abroad_language_' + program.id,
      title: program.titleZh + ' · 语言成绩',
      detail: requiresLanguageBeforeSubmission ? '递交前须备妥合格成绩，具体出分安排以考试机构为准'
        : program.langPolicy === 'conditional_allowed' ? '可先递交，语言条件的最晚提交日以录取通知为准'
          : '语言递交要求与截止日待向院校核实',
      deadline: requiresLanguageBeforeSubmission ? apply.deadline : null,
    };
    return [apply, language];
  }

  function buildAbroadOutline(profile, program) {
    const modules = (program.coreModules || []).filter(value => typeof value === 'string');
    const moduleSkills = new Map(modules.map(name => [name, new Set(extractSkillsFromText(name).map(skill => skill.skillId))]));
    const seen = new Set();
    const materials = [];
    for (const item of Array.isArray(profile.evidences) ? profile.evidences : []) {
      if (!item || typeof item.id !== 'string' || !item.id || seen.has(item.id) || !hasVerifiedEvidence(item)) continue;
      if (typeof item.title !== 'string' || !item.title.trim()) continue;
      seen.add(item.id);
      const skills = Array.isArray(item.skillIds) ? item.skillIds : [];
      const relatedModules = modules.filter(name => skills.some(id => moduleSkills.get(name).has(id)));
      const metrics = (Array.isArray(item.metrics) ? item.metrics : []).filter(metric =>
        metric?.verified === true && typeof metric.label === 'string' &&
        (knownAbroadNumber(metric.value) || (typeof metric.value === 'string' && metric.value.trim())));
      materials.push({ evidenceId: item.id, title: item.title, relatedModules,
        metrics: metrics.length ? metrics.map(metric => metric.label + '：' + metric.value) : ['[待补充实测数据]'] });
    }
    materials.sort((a,b) => b.relatedModules.length - a.relatedModules.length);
    const compBullets = mapCompetitionsToAbroadCV(profile.evidences || [], program);
    const records = profile.courses || [];
    const listed = new Set(records.map(course => course.id));
    const audit = auditPrerequisites([...records, ...(profile.completedCourseIds || []).filter(id => !listed.has(id))], program);
    const verifiedCourses = [...new Set(audit.rows.flatMap(row => row.completed))];
    const lines = [
      '# SOP / PS 与 Academic CV 提纲', '', '目标项目：' + program.titleZh,
      '', '## SOP / PS', '1. 申请动机：[补充个人动机与目标]',
      '2. 课程准备：' + (verifiedCourses.join('、') || '[补充可核验课程]'),
      '3. 经历与项目关联：',
      ...materials.map(item => '- ' + item.title + '（evidenceId: ' + item.evidenceId + '）' +
        (item.relatedModules.length ? ' → ' + item.relatedModules.join('、') : '') + ' · ' + item.metrics.join('；')),
      ...(materials.length ? [] : ['- [补充可核验经历]']),
      '4. 学习计划：[结合官网课程说明补充]', '', '## Academic CV',
      ...materials.map(item => '- ' + item.title + '（evidenceId: ' + item.evidenceId + '） · ' + item.metrics.join('；')),
      ...(compBullets.length ? ['', '### Honors & Competitions (English CV Ready)', ...compBullets.map(c => '- ' + c.cvBullet)] : []),
      ...(materials.length ? [] : ['- [补充可核验经历]']),
    ];
    return { programId: program.id, verifiedCourses, materials, compBullets, markdown: lines.join('\n') + '\n' };
  }

  function buildAbroadComparison(matches, now = new Date()) {
    const ordered = [...matches].sort((a,b) => {
      const deadline = item => buildAbroadMilestones(item.program, now)[0]?.deadline || '9999';
      return Number(a.band === 'blocked') - Number(b.band === 'blocked') ||
        deadline(a).localeCompare(deadline(b)) || b.score - a.score || a.program.id.localeCompare(b.program.id);
    });
    return ordered.map(({program, eligibility, band}) => ({
      programId: program.id, title: program.titleZh, band, status: eligibility.status,
      nextDeadline: buildAbroadMilestones(program, now)[0]?.deadline ?? null,
      action: eligibility.reasons[0] || '核对官网本轮材料清单后安排递交',
    }));
  }

  /* ---- 简历解析乱码拦截守卫与防误判技能提取 ---- */
  function assessExtractedTextQuality(text = '') {
    const s = String(text || '');
    const nonSpace = s.replace(/\s+/g, '');
    if (!nonSpace.length) {
      return { charCount: 0, garbleRatio: 1, cjkRatio: 0, qualityScore: 0, isGarbled: true, reason: '未提取到可读文字' };
    }
    let bad = 0;
    let cjk = 0;
    for (let i = 0; i < nonSpace.length; i++) {
      const code = nonSpace.charCodeAt(i);
      if (code === 0xFFFD || code === 0x25AF || code === 0x25A1 || code === 0x25A0 ||
          (code >= 0xE000 && code <= 0xF8FF) || (code < 32 && code !== 9 && code !== 10 && code !== 13)) {
        bad++;
      } else if (code >= 0x4E00 && code <= 0x9FFF) {
        cjk++;
      }
    }
    // Detect CMap cipher-shifted ASCII runs (e.g. "klUVmnopqrsBtTuvwxyz{F}" or punctuation soup "!#$%&'()#)")
    const cipherRuns = (s.match(/[A-Za-z]{2}[▯□\uFFFD\uE000-\uF8FF][A-Za-z]{2}|[!"#$%&'()*+,-./:;<=>?@[\\\]^_`{|}~]{6,}|(?:kl|mn|op|qr|st|uv|wx|yz){3,}/gi) || []);
    bad += cipherRuns.reduce((sum, m) => sum + m.length, 0);
    const garbleRatio = Math.min(1, bad / nonSpace.length);
    const cjkRatio = cjk / nonSpace.length;
    const isGarbled = garbleRatio > 0.015 || cipherRuns.length >= 2 || (nonSpace.length >= 30 && cjkRatio < 0.05 && !/\b(?:education|experience|skills|university|project|intern)\b/i.test(s));
    const qualityScore = Math.max(0, Math.min(100, Math.round((1 - Math.min(1, garbleRatio * 12)) * (cjkRatio >= 0.08 ? 100 : 72))));
    return {
      charCount: nonSpace.length,
      garbleRatio: round3(garbleRatio),
      cjkRatio: round3(cjkRatio),
      qualityScore,
      isGarbled,
      reason: isGarbled ? '检测到 PDF 内嵌子集字体编码异常（CMap 偏移乱码），已拦截错误技能反推' : '文本提取质量正常',
    };
  }

  function extractFilenameHints(fileName = '') {
    const base = String(fileName || '').replace(/\.(?:pdf|docx|doc|txt|md)$/i, '').trim();
    if (!base) return { roleHint: '', majorHint: '' };
    const tokens = base.split(/[_\-—·\s（）()【】\[\]]+/).map(t => t.trim()).filter(Boolean);
    const ROLE_RE = /(?:算法|后端|前端|全栈|嵌入式|硬件|机械|结构|电气|自动化|测试|运维|数据|产品|运营|市场|品牌|视觉|交互|设计|财务|审计|投研|量化|法务|合规|知识产权|临床|医药|研发|生信|农艺|建筑|规划|造价|环评|储能|翻译|海外|教研|教师|心理|咨询|管培)[^\s_\-]{0,14}?(?:工程师|实习生|研究员|分析师|专员|经理|助理|顾问|设计师|开发|方向|岗)?$/;
    const STOP_RE = /^(?:个人简历|中文简历|英文简历|简历|校招|秋招|春招|暑期实习|日常实习|应届|本科|硕士|202\d届|\d{4,}|v\d+|final|resume|cv)$/i;
    let roleHint = '';
    let majorHint = '';
    for (const tok of tokens) {
      if (STOP_RE.test(tok)) continue;
      if (!roleHint && ROLE_RE.test(tok) && tok.length >= 3 && tok.length <= 26) {
        roleHint = tok.replace(/(?:中文|英文)?简历$/g, '');
      }
      if (!majorHint && tok.length >= 2 && tok.length <= 18) {
        const mInfo = resolveMajorInfo(tok);
        if (mInfo && mInfo.matchType !== 'family_keyword') majorHint = mInfo.name;
      }
    }
    return { roleHint, majorHint };
  }

  const EXPLICIT_ROLE_NOUN_RE = /(?:工程师|开发|算法|研究员|分析师|产品经理|运营|设计师|测试|运维|架构|法务|律师|合规|审计|会计|投研|量化|教师|教研|翻译|造价|规划师|临床|药师|兽医|实习生|\bintern\b|\bengineer\b|\bresearcher\b|\banalyst\b|\bdesigner\b)/i;
  const AMBIGUOUS_DESIGN_TITLE_RE = /(?:模块设计|系统设计|方案设计|架构设计|实验设计|程序设计|课程设计|毕业设计|逻辑设计|接口设计|数据库设计)/;

  function inferEntryJobFamilyAndSkills(entry = {}, domainPackFn = null) {
    const title = String(entry.title || '').trim();
    const role = String(entry.role || '').trim();
    const desc = String(entry.desc || entry.description || '').trim();
    const combined = [title, role, desc].filter(Boolean).join('\n');
    const quality = assessExtractedTextQuality(combined);
    if (quality.isGarbled) {
      return { quality, family: null, extractedSkills: [], derivedSkills: [] };
    }
    const extracted = extractSkillsFromText(combined).filter(s => !GENERIC_SKILL_IDS.has(s.skillId));
    const seen = new Set(extracted.map(s => s.skillId));
    const extractedSkills = [];
    for (const s of extracted) {
      if (!extractedSkills.some(x => x.skillId === s.skillId)) {
        extractedSkills.push({ skillId: s.skillId, name: skillName(s.skillId), source: 'text', defaultChecked: true });
      }
    }
    // Anti-misclassification guard: ONLY infer jobFamily when type is internship or role/title has an explicit job role noun,
    // and never map generic engineering phrases like "模块设计" to visual-design!
    const roleProbe = role || (entry.type === '实习实践' || entry.type === '实习' || EXPLICIT_ROLE_NOUN_RE.test(title) ? title : '');
    let family = null;
    if (roleProbe && !(AMBIGUOUS_DESIGN_TITLE_RE.test(roleProbe) && !/视觉|交互|UI|平面|原画|美术|动画/i.test(roleProbe))) {
      family = jobFamilyOf({ title: roleProbe, jdText: '' });
    }
    const derivedSkills = [];
    if (family) {
      const pack = typeof domainPackFn === 'function' ? domainPackFn(family.id) : buildDomainPack(family.id, allRequirements());
      const pool = (pack?.skills || []).filter(s => ['required', 'preferred', 'common'].includes(s.category) && !GENERIC_SKILL_IDS.has(s.skillId));
      const fallbackDirSkills = (CAREER_DIRECTIONS.find(d => d.id === family.directionId)?.skillIds || []).filter(id => !GENERIC_SKILL_IDS.has(id));
      const candidateIds = pool.length ? pool.map(s => s.skillId) : fallbackDirSkills;
      for (const sid of candidateIds) {
        if (seen.has(sid) || !SKILL_BY_ID.has(sid)) continue;
        seen.add(sid);
        derivedSkills.push({ skillId: sid, name: skillName(sid), source: 'derived', defaultChecked: false });
        if (derivedSkills.length >= 3) break;
      }
    }
    return { quality, family, extractedSkills: extractedSkills.slice(0, 8), derivedSkills };
  }

  /* ============================================================================
   * 国内升学（保研 & 考研）四大同构确定性引擎簇 (Postgrad Isomorphic Engines v1.0)
   * - tuimian-gate-1.0 : 本校推免遴选权首检（含2025新增67所备案校）+ 综测滑块推演 + 五大单列专项雷达
   * - baoyan-match-1.0 : 夏令营/预推免/九推八维精算 + 优营含金量验真（非铁优营禁入保底档）+ 撞期防踏空审计
   * - kaoyan-match-1.0 & escape-pod-1.0 : 统考剩余真名额剪刀差 + 六维排雷 + 四科拆解 + 同考纲平替逃生舱
   * - dual-hedge-1.0 & postgrad-case-sim-1.0 : 保研边缘人双线同源沙盘 + 双样本案例相似度引擎
   * ============================================================================ */
  const TUIMIAN_GATE_VERSION = 'tuimian-gate-1.0';
  const BAOYAN_MATCH_VERSION = 'baoyan-match-1.0';
  const KAOYAN_MATCH_VERSION = 'kaoyan-match-1.0';
  const ESCAPE_POD_VERSION = 'escape-pod-1.0';
  const DUAL_HEDGE_VERSION = 'dual-hedge-1.0';
  const POSTGRAD_CASE_SIM_VERSION = 'postgrad-case-sim-1.0';

  const NEWLY_APPROVED_2025_TUIMIAN_SET = new Set([
    '北京电子科技学院', '北京物资学院', '北京联合大学', '北京第二外国语学院',
    '天津职业技术师范大学', '天津美术学院',
    '河北地质大学', '河北科技大学', '河北北方学院', '华北理工大学',
    '内蒙古医科大学', '内蒙古民族大学',
    '辽宁石油化工大学', '沈阳体育学院', '沈阳音乐学院', '大连大学',
    '北华大学', '长春师范大学', '齐齐哈尔大学', '哈尔滨体育学院',
    '上海电力大学', '上海应用技术大学', '上海工程技术大学', '海军军医大学',
    '常州大学', '南京财经大学', '苏州科技大学',
    '浙江农林大学', '浙江财经大学', '西湖大学', '宁波诺丁汉大学',
    '皖南医学院', '安徽建筑大学', '闽南师范大学',
    '东华理工大学', '景德镇陶瓷大学',
    '齐鲁工业大学', '青岛农业大学', '山东第一医科大学',
    '郑州轻工业大学', '河南医药大学',
    '武汉纺织大学', '武汉轻工大学', '江汉大学', '湖南工商大学',
    '广东药科大学', '广州美术学院', '广东财经大学', '佛山大学', '香港中文大学（深圳）', '香港中文大学(深圳)',
    '桂林医科大学', '广西民族大学', '海南医科大学',
    '四川美术学院', '陆军军医大学',
    '成都信息工程大学', '四川音乐学院', '成都大学',
    '贵州民族大学', '云南中医药大学', '西藏农牧大学',
    '陕西中医药大学', '西安邮电大学', '空军军医大学',
    '兰州财经大学', '北方民族大学', '塔里木大学', '喀什大学',
  ]);

  const TRADITIONAL_TUIMIAN_COLLEGES_RE = /(?:外交学院|国际关系学院|北京协和医学院|中央音乐学院|中国音乐学院|中央美术学院|中央戏剧学院|北京电影学院|北京舞蹈学院|上海音乐学院|上海戏剧学院|上海海关学院|上海体育大学|北京体育大学|中国美术学院|鲁迅美术学院|湖北美术学院|西安美术学院|星海音乐学院|武汉音乐学院|西安音乐学院|哈尔滨音乐学院|浙江音乐学院|中国戏曲学院|北京印刷学院|北京建筑大学|北京信息科技大学|北方工业大学|首都经济贸易大学|首都医科大学|首都师范大学|天津医科大学|天津中医药大学|天津师范大学|天津财经大学|天津科技大学|天津工业大学|天津理工大学|天津外国语大学|天津商业大学|石家庄铁道大学|燕山大学|河北大学|河北工业大学|河北师范大学|河北农业大学|河北医科大学|河北经贸大学|山西大学|太原理工大学|山西医科大学|山西师范大学|山西财经大学|中北大学|东北财经大学|中国医科大学|大连医科大学|沈阳药科大学|大连海事大学|辽宁大学|沈阳农业大学|沈阳建筑大学|沈阳工业大学|沈阳航空航天大学|大连交通大学|大连外国语大学|东北电力大学|长春理工大学|吉林农业大学|吉林师范大学|长春中医药大学|哈尔滨医科大学|东北林业大学|东北农业大学|黑龙江大学|哈尔滨理工大学|哈尔滨师范大学|东北石油大学|黑龙江中医药大学|上海理工大学|上海海事大学|上海海洋大学|上海中医药大学|上海师范大学|上海对外经贸大学|华东政法大学|上海政法学院|南京医科大学|南京中医药大学|南京邮电大学|南京信息工程大学|南京林业大学|南京工业大学|南京审计大学|江苏大学|扬州大学|南通大学|江苏师范大学|徐州医科大学|浙江工业大学|浙江师范大学|浙江理工大学|杭州电子科技大学|温州医科大学|浙江中医药大学|浙江工商大学|中国计量大学|杭州师范大学|宁波大学|安徽大学|安徽医科大学|安徽师范大学|安徽农业大学|安徽工业大学|安徽理工大学|安徽财经大学|福州大学|福建师范大学|福建农林大学|福建医科大学|福建中医药大学|华侨大学|集美大学|南昌大学|江西师范大学|江西农业大学|江西财经大学|华东交通大学|江西理工大学|山东师范大学|山东农业大学|山东科技大学|青岛大学|青岛科技大学|青岛理工大学|济南大学|山东财经大学|山东中医药大学|曲阜师范大学|烟台大学|聊城大学|郑州大学|河南大学|河南农业大学|河南师范大学|河南理工大学|河南科技大学|河南工业大学|华北水利水电大学|河南中医药大学|新乡医学院|湖北大学|武汉科技大学|三峡大学|长江大学|湖北工业大学|武汉工程大学|湖北中医药大学|中南民族大学|湘潭大学|长沙理工大学|湖南农业大学|中南林业科技大学|湖南师范大学|湖南中医药大学|南华大学|湖南科技大学|吉首大学|华南师范大学|华南农业大学|南方医科大学|广州医科大学|广东工业大学|广东外语外贸大学|广州大学|深圳大学|汕头大学|广州中医药大学|南方科技大学|上海科技大学|中国科学院大学|中国社会科学院大学|广西师范大学|广西医科大学|桂林电子科技大学|桂林理工大学|西南政法大学|重庆医科大学|重庆邮电大学|重庆交通大学|重庆师范大学|重庆工商大学|四川农业大学|成都理工大学|西南石油大学|成都中医药大学|四川师范大学|西南科技大学|西南民族大学|贵州师范大学|贵州医科大学|遵义医科大学|昆明理工大学|云南师范大学|云南农业大学|云南民族大学|昆明医科大学|西北大学|西安理工大学|西安建筑科技大学|陕西科技大学|西安科技大学|西安工业大学|西安外国语大学|西北政法大学|西安石油大学|延安大学|西北师范大学|兰州交通大学|兰州理工大学|甘肃农业大学|青海大学|青海师范大学|青海民族大学|宁夏医科大学|石河子大学|新疆医科大学|新疆农业大学|新疆师范大学|国防科技大学)/;

  const NON_TUIMIAN_HINT_RE = /(?:独立学院|职业技术大学|职业大学|职业学院|专科|专修|分校|仁爱学院|津桥学院|城市学院|漓江学院|天华学院|贤达学院|南国商学院|毅伟|东莞理工|嘉兴大学|南京工程学院|盐城工学院|淮阴工学院|常熟理工|金陵科技|宁波工程学院|浙大城市学院|浙大宁波理工|温州理工|湖州师范|绍兴文理|台州学院|丽水学院|衢州学院|皖西学院|宿州学院|滁州学院|蚌埠学院|池州学院|铜陵学院|黄山学院|莆田学院|龙岩学院|三明学院|武夷学院|宁德师范|厦门理工|福建江夏|山东交通学院|德州学院|滨州学院|临沂大学|泰山学院|济宁学院|菏泽学院|枣庄学院|潍坊学院|黄淮学院|洛阳理工|南阳理工|安阳工学院|新乡学院|许昌学院|商丘师范|周口师范|信阳学院|湖北文理|黄冈师范|湖北理工|湖北科技学院|荆楚理工|武汉商学院|长沙学院|湖南工学|邵阳学院|怀化学院|永州|湘南学院|衡阳师范|肇庆学院|惠州学院|韶关学院|嘉应学院|茂名|广东石油化工|五邑大学|仲恺农业|广东金融学院|广东技术师范|桂林航天|百色学院|河池学院|玉林师范|重庆文理|重庆三峡|重庆科技|长江师范|宜宾学院|泸州|内江师范|乐山师范|绵阳师范|攀枝花学院|西昌学院|宝鸡文理|渭南师范|榆林学院|咸阳师范|商洛学院|安康学院|西安财经大学|西安文理)/;

  function normalizeSchoolText(raw) {
    return String(raw || '').trim().replace(/\s+/g, '').replace(/\(/g, '（').replace(/\)/g, '）');
  }

  function resolveDomesticUniversity(schoolName, universities = D.postgrad?.universities || []) {
    const clean = normalizeSchoolText(schoolName);
    if (!clean || /演示|未命名|待填|示例/.test(clean)) {
      return {
        matched: false,
        id: null,
        nameZh: clean,
        tier: 'unknown',
        hasTuimianQual: null,
        isNewlyApproved2025: false,
        estTuimianRateLow: null,
        estTuimianRateHigh: null,
        hasGuoyouPlan: false,
        hasEngSpecialPlan: false,
        nationalLineZone: 'zone_a',
        gradingStyleHint: 'moderate',
      };
    }

    // 1. Exact or alias match against catalog universities
    if (Array.isArray(universities) && universities.length) {
      const exact = universities.find(u =>
        normalizeSchoolText(u.nameZh) === clean ||
        normalizeSchoolText(u.shortName) === clean ||
        (clean.length >= 4 && normalizeSchoolText(u.nameZh).startsWith(clean))
      );
      if (exact) {
        return {
          matched: true,
          ...exact,
          isNewlyApproved2025: NEWLY_APPROVED_2025_TUIMIAN_SET.has(normalizeSchoolText(exact.nameZh)),
        };
      }
    }

    // 2. Independent colleges (e.g. 某某大学某某学院, excluding regular secondary college suffixes)
    if (/.+大学.+学院$/.test(clean) && !/中国科学院大学|中国社会科学院大学/.test(clean)) {
      return {
        matched: true,
        id: null,
        nameZh: clean,
        tier: 'regular_undergrad',
        hasTuimianQual: false,
        isNewlyApproved2025: false,
        estTuimianRateLow: 0,
        estTuimianRateHigh: 0,
        hasGuoyouPlan: false,
        hasEngSpecialPlan: false,
        nationalLineZone: 'zone_a',
        gradingStyleHint: 'moderate',
      };
    }

    // 3. Newly approved 2025 67 universities
    for (const name of NEWLY_APPROVED_2025_TUIMIAN_SET) {
      if (clean === name || (clean.length >= 4 && name.includes(clean))) {
        return {
          matched: true,
          id: null,
          nameZh: name,
          tier: 'provincial_key',
          hasTuimianQual: true,
          isNewlyApproved2025: true,
          estTuimianRateLow: 0.015,
          estTuimianRateHigh: 0.038,
          hasGuoyouPlan: false,
          hasEngSpecialPlan: false,
          nationalLineZone: /内蒙古|广西|海南|贵州|云南|西藏|甘肃|宁夏|新疆|塔里木|喀什/.test(name) ? 'zone_b' : 'zone_a',
          gradingStyleHint: 'moderate',
        };
      }
    }

    // 4. Explicit non-tuimian regular colleges
    if (NON_TUIMIAN_HINT_RE.test(clean)) {
      return {
        matched: true,
        id: null,
        nameZh: clean,
        tier: 'regular_undergrad',
        hasTuimianQual: false,
        isNewlyApproved2025: false,
        estTuimianRateLow: 0,
        estTuimianRateHigh: 0,
        hasGuoyouPlan: false,
        hasEngSpecialPlan: false,
        nationalLineZone: 'zone_a',
        gradingStyleHint: 'moderate',
      };
    }

    // 5. Tier heuristics aligned with inferSchoolTierFromName
    const abroadTier = inferSchoolTierFromName(clean);
    if (abroadTier === 'qingbei') {
      return { matched: true, id: null, nameZh: clean, tier: 'c9', hasTuimianQual: true, isNewlyApproved2025: false, estTuimianRateLow: 0.48, estTuimianRateHigh: 0.60, hasGuoyouPlan: true, hasEngSpecialPlan: true, nationalLineZone: 'zone_a', gradingStyleHint: 'strict_dry' };
    }
    if (/复旦|上海交通|浙江大学|中国科学技术|南京大学|哈尔滨工业|西安交通/.test(clean)) {
      return { matched: true, id: null, nameZh: clean, tier: 'c9', hasTuimianQual: true, isNewlyApproved2025: false, estTuimianRateLow: 0.31, estTuimianRateHigh: 0.43, hasGuoyouPlan: true, hasEngSpecialPlan: true, nationalLineZone: 'zone_a', gradingStyleHint: 'strict_dry' };
    }
    if (abroadTier === '985') {
      return { matched: true, id: null, nameZh: clean, tier: '985', hasTuimianQual: true, isNewlyApproved2025: false, estTuimianRateLow: 0.21, estTuimianRateHigh: 0.32, hasGuoyouPlan: true, hasEngSpecialPlan: true, nationalLineZone: /兰州/.test(clean) ? 'zone_b' : 'zone_a', gradingStyleHint: 'strict_dry' };
    }
    if (abroadTier === '211' || abroadTier === 'double_first_class') {
      return { matched: true, id: null, nameZh: clean, tier: abroadTier === '211' ? '211' : 'double_first_class', hasTuimianQual: true, isNewlyApproved2025: false, estTuimianRateLow: 0.12, estTuimianRateHigh: 0.21, hasGuoyouPlan: false, hasEngSpecialPlan: false, nationalLineZone: /云南|广西|贵州|海南|宁夏|新疆|青海|西藏|内蒙古|石河子|延边/.test(clean) ? 'zone_b' : 'zone_a', gradingStyleHint: 'moderate' };
    }
    if (TRADITIONAL_TUIMIAN_COLLEGES_RE.test(clean)) {
      return { matched: true, id: null, nameZh: clean, tier: 'provincial_key', hasTuimianQual: true, isNewlyApproved2025: false, estTuimianRateLow: 0.04, estTuimianRateHigh: 0.09, hasGuoyouPlan: false, hasEngSpecialPlan: false, nationalLineZone: 'zone_a', gradingStyleHint: 'moderate' };
    }
    if (/学院$/.test(clean)) {
      return { matched: false, id: null, nameZh: clean, tier: 'regular_undergrad', hasTuimianQual: false, isNewlyApproved2025: false, estTuimianRateLow: 0, estTuimianRateHigh: 0, hasGuoyouPlan: false, hasEngSpecialPlan: false, nationalLineZone: 'zone_a', gradingStyleHint: 'moderate' };
    }
    return { matched: false, id: null, nameZh: clean, tier: 'provincial_key', hasTuimianQual: null, isNewlyApproved2025: false, estTuimianRateLow: 0.04, estTuimianRateHigh: 0.08, hasGuoyouPlan: false, hasEngSpecialPlan: false, nationalLineZone: 'zone_a', gradingStyleHint: 'moderate' };
  }

  function extractPostgradRankInfo(profile = {}) {
    if (profile.rank && typeof profile.rank === 'object' && profile.rank.position > 0 && profile.rank.total > 0) {
      return {
        position: profile.rank.position,
        total: profile.rank.total,
        ratio: profile.rank.position / profile.rank.total,
        pct: round2((profile.rank.position / profile.rank.total) * 100),
      };
    }
    if (typeof profile.rank === 'number' && profile.rank > 0 && typeof profile.rankTotal === 'number' && profile.rankTotal >= profile.rank) {
      return {
        position: profile.rank,
        total: profile.rankTotal,
        ratio: profile.rank / profile.rankTotal,
        pct: round2((profile.rank / profile.rankTotal) * 100),
      };
    }
    if (typeof profile.rankPercent === 'number' && profile.rankPercent > 0 && profile.rankPercent <= 100) {
      return {
        position: null,
        total: null,
        ratio: profile.rankPercent / 100,
        pct: round2(profile.rankPercent),
      };
    }
    return { position: null, total: null, ratio: null, pct: null };
  }

  function normalizePostgradMajorFamily(majorStr = '') {
    if (!majorStr) return 'cs';
    if (MAJOR_FAMILY_BY_ID.has(majorStr)) return majorStr;
    const info = resolveMajorInfo(majorStr);
    if (info?.familyId && MAJOR_FAMILY_BY_ID.has(info.familyId)) return info.familyId;
    const legacy = majorOf(majorStr);
    const mapLegacy = { cs: 'cs', mat_mech: 'mech_aero', econ: 'econ_fin', chinese: 'chinese_hist' };
    return mapLegacy[legacy] || legacy || 'cs';
  }

  function isLawBachelorMajor(majorStr = '') {
    const s = String(majorStr || '').trim();
    if (!s) return false;
    const info = resolveMajorInfo(s);
    if (info?.code && /^0301/.test(info.code)) return true;
    return /^(?:法学|知识产权|监狱学|信用风险管理与法律防控|国际经贸规则|司法警察学|社区矫正|纪检监察)$/.test(s);
  }

  function isClinicalFiveYearMajor(majorStr = '') {
    const s = String(majorStr || '').trim();
    if (!s) return false;
    const info = resolveMajorInfo(s);
    if (info?.code && /^100[2356]/.test(info.code)) return true;
    return /临床医学|口腔医学|中医学|中西医临床|麻醉学|医学影像学|眼视光医学|精神医学|儿科学/.test(s);
  }

  function computePostgradEvidenceBonus(profile = {}, alpha = 0.85) {
    const list = [
      ...(Array.isArray(profile.evidences) ? profile.evidences : []),
      ...(Array.isArray(profile.achievements) ? profile.achievements : []),
    ];
    const seen = new Set();
    let rawPoints = 0;
    const matchedHighlights = [];
    for (const item of list) {
      if (!item || typeof item !== 'object') continue;
      const key = String(item.id || item.title || '').trim();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      const text = [item.title, item.type, item.description, item.desc].filter(Boolean).join(' ');
      if (/国一|国家一等|国奖|金奖|ACM.*(?:金|银|铜)|SCI|CCF-[ABC]|一作论文|挑战杯.*国|互联网\+.*国/.test(text)) {
        rawPoints += 0.14;
        matchedHighlights.push(item.title || '国家级竞赛/高水平论文');
      } else if (/省一|省奖|大创|国家级立项|蓝桥杯|数学建模|电赛|智能车|统计建模|市调|模拟法庭|竞赛|科研/.test(text)) {
        rawPoints += 0.06;
        matchedHighlights.push(item.title || '省部级竞赛/科研训练');
      } else if (hasVerifiedEvidence(item)) {
        rawPoints += 0.025;
      }
    }
    const clampedAlpha = Math.min(1, Math.max(0.7, Number.isFinite(Number(alpha)) ? Number(alpha) : 0.85));
    // Effective rank percentile shift thanks to comprehensive bonus weight (1 - alpha)
    const rankShiftRatio = Math.min(0.06, rawPoints * ((1 - clampedAlpha) / 0.15) * 0.18);
    return {
      alpha: round2(clampedAlpha),
      rawPoints: round3(Math.min(0.4, rawPoints)),
      rankShiftRatio: round3(rankShiftRatio),
      matchedHighlights: matchedHighlights.slice(0, 4),
    };
  }

  function evaluateTuimianGate(profile = {}, opts = {}, postgradData = D.postgrad || {}) {
    const schoolInfo = resolveDomesticUniversity(profile.school || profile.schoolLabel || '', postgradData.universities || []);
    const rankInfo = extractPostgradRankInfo(profile);
    const fam = normalizePostgradMajorFamily(profile.major || '');
    const bonus = computePostgradEvidenceBonus(profile, opts.compWeightAlpha ?? 0.85);
    const specialTracksAll = postgradData.specialTracks || [];

    if (schoolInfo.hasTuimianQual === false) {
      return {
        version: TUIMIAN_GATE_VERSION,
        status: 'NO_SCHOOL_QUALIFICATION',
        hasTuimianQual: false,
        isNewlyApproved2025: false,
        schoolInfo,
        rankInfo,
        refRate: 0,
        cutoffRank: 0,
        rankGap: null,
        effectiveRankRatio: rankInfo.ratio,
        bonus,
        matchedSpecialTracks: [],
        headline: '本校暂未列入教育部本科推免生遴选资格高校名录',
        detail: `经核对教育部公开推免高校名单，「${schoolInfo.nameZh || '当前院校'}」暂不设校内推免名额（外校夏令营与预推免最终均须以取得本校推免资格为前提）。无需耗费精力海投夏令营，建议直接切换至【考研统考真名额选校】或【高性价比留学】赛道！`,
      };
    }

    const customRate = typeof opts.customSchoolTuimianRate === 'number' && opts.customSchoolTuimianRate > 0 && opts.customSchoolTuimianRate < 0.9
      ? opts.customSchoolTuimianRate
      : null;
    const baseLow = schoolInfo.estTuimianRateLow ?? 0.05;
    const baseHigh = schoolInfo.estTuimianRateHigh ?? 0.10;
    const stemBoost = ['math_phys', 'cs', 'ee_auto', 'bio_agri', 'mat_chem'].includes(fam) ? 0.01 : 0;
    const refRate = round3(customRate ?? Math.min(0.75, (baseLow + baseHigh) / 2 + stemBoost));
    const effectiveRatio = rankInfo.ratio != null ? Math.max(0.001, rankInfo.ratio - bonus.rankShiftRatio) : null;
    const cutoffRank = rankInfo.total ? Math.max(1, Math.round(rankInfo.total * refRate)) : null;
    const effectiveRankPos = rankInfo.total && effectiveRatio != null ? Math.max(1, Math.round(rankInfo.total * effectiveRatio)) : rankInfo.position;
    const rankGap = cutoffRank != null && effectiveRankPos != null ? effectiveRankPos - cutoffRank : null;

    let status = 'UNKNOWN_RANK';
    if (effectiveRatio != null) {
      if (effectiveRatio <= refRate * 0.88) status = 'SAFE_IN_ZONE';
      else if (effectiveRatio <= refRate + 0.06) status = 'BORDERLINE_FIGHT';
      else if (effectiveRatio <= 0.35) status = 'SPECIAL_ONLY';
      else status = 'OUT_OF_RANGE';
    }

    const matchedSpecialTracks = specialTracksAll.filter(sp => {
      if (Array.isArray(sp.eligibleFamilies) && sp.eligibleFamilies.length && !sp.eligibleFamilies.includes(fam)) return false;
      if (effectiveRatio != null && effectiveRatio > 0.45 && sp.id !== 'sp_zhijiao') return false;
      return true;
    }).map(sp => ({
      ...sp,
      priority: status === 'BORDERLINE_FIGHT' || status === 'SPECIAL_ONLY' ? 'high' : 'normal',
    }));

    const newlyTag = schoolInfo.isNewlyApproved2025
      ? '（🎉 教育部教学厅函〔2025〕20号新增推免备案高校，切勿轻信“本校不能保研”的过时传言！）'
      : '';

    let headline = '待补充专业排名以精算本校保研名次差';
    let detail = `参考本院系推免率约 ${(refRate * 100).toFixed(1)}%${newlyTag}。填入当前排名与专业总人数后，可精确测算普通推免线与五大单列专项机会。`;
    if (status === 'SAFE_IN_ZONE') {
      headline = `稳在推免圈内 · 预估截线前 ${(refRate * 100).toFixed(1)}%${cutoffRank ? `（约前 ${cutoffRank} 名）` : ''}`;
      detail = `你当前排位前 ${rankInfo.pct}%${bonus.rankShiftRatio > 0 ? `（计入综测加分等效前 ${(effectiveRatio * 100).toFixed(1)}%）` : ''}${newlyTag}，处于安全区——核心策略是盯紧预推免开闸与锁定至少 1 个「铁优营」兜底。`;
    } else if (status === 'BORDERLINE_FIGHT') {
      headline = `处于推免临界博弈区 · ${rankGap != null ? (rankGap <= 0 ? `仅领先截线 ${Math.abs(rankGap)} 名` : `距截线仅差约 ${rankGap} 名`) : '擦线区间'}`;
      detail = `本院普通推免参考线约前 ${(refRate * 100).toFixed(1)}%${newlyTag}，你当前位于前 ${rankInfo.pct}%。建议三管齐下：① 冲白名单竞赛拉综测分；② 同步申报国优/工程硕博/国防补偿单列指标；③ 开启【边缘双线沙盘】75%+重合度无损兼顾统考！`;
    } else if (status === 'SPECIAL_ONLY') {
      headline = `普通推免线外 · 但符合 ${matchedSpecialTracks.length} 项单列专项推免条件`;
      detail = `普通名额参考线约前 ${(refRate * 100).toFixed(1)}%，你当前前 ${rankInfo.pct}%；但研支团、国防科工补偿与部分工程硕博单列通道放宽至前 30%，建议重点排查单列专项并同步主攻统考/留学。`;
    } else if (status === 'OUT_OF_RANGE') {
      headline = '距推免门槛较远 · 建议果断聚焦统考真名额选校或留学';
      detail = `当前排名前 ${rankInfo.pct}% 超出常规及专项推免区间（约前 30%），尽早放弃保研幻想可多抢出 4–6 个月黄金备考/实习窗口。`;
    }

    return {
      version: TUIMIAN_GATE_VERSION,
      status,
      hasTuimianQual: schoolInfo.hasTuimianQual !== false,
      isNewlyApproved2025: schoolInfo.isNewlyApproved2025,
      schoolInfo,
      rankInfo,
      refRate,
      cutoffRank,
      rankGap,
      effectiveRankRatio: effectiveRatio,
      bonus,
      matchedSpecialTracks,
      headline,
      detail,
    };
  }

  function mapTierForPostgrad(schoolInfo = {}) {
    if (schoolInfo.tier && schoolInfo.tier !== 'unknown') {
      return schoolInfo.tier === 'research_inst' ? 'c9' : schoolInfo.tier;
    }
    return 'provincial_key';
  }

  function checkCrossMajorCompatibility(userMajorStr, userFam, program) {
    const mode = program.crossMajorAllowed || 'same_discipline_group';
    if (mode === 'illegal_for_law_grad') {
      if (isLawBachelorMajor(userMajorStr)) {
        return { allowed: false, reason: '教育部硬性规定：法学类本科毕业生不得报考 035101 法律（非法学），请改报 035102 法律（法学）或法学学硕' };
      }
      return { allowed: true, reason: '035101 法律（非法学）专为非法学本科跨考设立，全国联考零压分' };
    }
    if (program.majorCode === '035102' && userMajorStr && !isLawBachelorMajor(userMajorStr)) {
      return { allowed: false, reason: '教育部硬性规定：035102 法律（法学）仅限法学类本科毕业生报考，非法学专业请改报 035101 法律（非法学）' };
    }
    if (mode === 'clinical_five_year_only') {
      if (userMajorStr && !isClinicalFiveYearMajor(userMajorStr)) {
        return { allowed: false, reason: '临床/口腔/中医专硕（规培四证合一）硬性要求全日制对应五年制医学学士本科毕业，不可跨专业报考' };
      }
      return { allowed: true, reason: '符合医学专硕科班学籍要求' };
    }
    if (mode === 'strict_related_only' && userMajorStr && userFam !== program.majorFamily) {
      const equiv = ABROAD_MAJOR_EQUIV[userFam] || [];
      if (!equiv.includes(program.majorFamily)) {
        return { allowed: false, reason: '该院系专业严控本科学科背景，原则上不接收大跨度跨门类生源' };
      }
    }
    return { allowed: true, reason: null };
  }

  function evaluateBaoyanBatch(profile = {}, prefs = {}, batch, program, university, cases = [], now = new Date()) {
    const gate = evaluateTuimianGate(profile, prefs, { universities: university ? [university] : [] });
    const userSchool = resolveDomesticUniversity(profile.school || '', D.postgrad?.universities || []);
    const userTier = prefs.schoolTier || mapTierForPostgrad(userSchool);
    const rankInfo = extractPostgradRankInfo(profile);
    const userFam = normalizePostgradMajorFamily(profile.major || '');
    const cet6 = prefs.cet6Score ?? profile.cet6Score ?? null;
    const crossCheck = checkCrossMajorCompatibility(profile.major || '', userFam, program);

    const blocked = [];
    const conditions = [];
    const unknown = [];

    if (userSchool.hasTuimianQual === false || gate.hasTuimianQual === false) {
      blocked.push('本科所在院校暂不具备教育部推免生遴选资格');
    }
    if (!crossCheck.allowed) {
      blocked.push(crossCheck.reason);
    }
    const barMap = batch.tierRankBar || {};
    if ((barMap.blockedTiers || []).includes(userTier)) {
      blocked.push('往年入营底线显示该批次强卡双一流/更高院校梯度');
    }
    const tierBar = typeof barMap[userTier] === 'number' ? barMap[userTier] : null;
    if (tierBar != null && rankInfo.ratio != null) {
      if (rankInfo.ratio > tierBar + 0.06) {
        blocked.push(`当前排名（前 ${rankInfo.pct}%）超出该院对应本科梯度入营参考线（约前 ${(tierBar * 100).toFixed(0)}%）`);
      } else if (rankInfo.ratio > tierBar) {
        conditions.push(`排名擦线（参考线前 ${(tierBar * 100).toFixed(0)}%），建议凭强科研/竞赛或兼报该院直博/工程硕博突围`);
      }
    } else if (rankInfo.ratio == null) {
      unknown.push('填写本科排名与总人数后可精确核验入营 Bar');
    }

    if (batch.seasonMode === 'cancelled_shifted_to_pre' && batch.stage === 'summer_camp') {
      conditions.push('⚠️ 该院已取消夏令营考核或将主力指标全部后移至 8–9 月预推免，请直接盯紧预推免批次');
    }
    if (batch.youyingValidity === 'lecture_only' || batch.seasonMode === 'lecture_no_offer') {
      conditions.push('📢 纯宣讲/学术体验营：不发放拟录取效力优营，切勿耗费过多差旅精力');
    } else if (batch.youyingValidity === 'ranked_waitlist') {
      conditions.push('⚠️ 往年优营存在超发排位，拿到优营后仍须确认序位并保留铁优营兜底');
    }

    if (batch.minCet6Score != null) {
      if (cet6 == null) conditions.push(`要求大学英语六级 ≥ ${batch.minCet6Score} 分（待确认成绩）`);
      else if (cet6 < batch.minCet6Score) conditions.push(`当前六级（${cet6}）未达该批次要求（≥ ${batch.minCet6Score}）`);
    }
    if (batch.codingTestPolicy === 'hard_gate_acm') {
      conditions.push('💻 设硬性上机编程淘汰线，须提前按 ACM/力扣中等偏上强度备战');
    }

    const status = blocked.length ? 'FAIL' : unknown.length ? 'UNKNOWN' : conditions.length ? 'CONDITIONAL' : 'PASS';

    const fTier = (barMap.blockedTiers || []).includes(userTier) ? 0
      : userTier === 'c9' ? 1 : userTier === '985' ? 0.92 : ['211', 'double_first_class'].includes(userTier) ? 0.78 : 0.58;
    let fRank = 0.55;
    if (tierBar != null && rankInfo.ratio != null) {
      if (rankInfo.ratio <= tierBar * 0.65) fRank = 1.0;
      else if (rankInfo.ratio <= tierBar) fRank = 0.75 + 0.25 * (tierBar - rankInfo.ratio) / Math.max(0.01, tierBar * 0.35);
      else fRank = Math.max(0, 0.55 - (rankInfo.ratio - tierBar) * 6);
    }
    const fCet6 = batch.minCet6Score == null ? 0.88 : cet6 == null ? 0.6 : cet6 >= batch.minCet6Score + 40 ? 1 : cet6 >= batch.minCet6Score ? 0.82 : 0.25;
    const fMajor = userFam === program.majorFamily ? 1 : (ABROAD_MAJOR_EQUIV[userFam] || []).includes(program.majorFamily) ? 0.75 : 0.45;
    const evBonus = computePostgradEvidenceBonus(profile, 0.85);
    const fResearch = Math.min(1, 0.45 + evBonus.rawPoints * 2.2);
    const hasCodingSkill = (profile.selfSkills || []).some(id => ['python', 'java', 'cpp_modern', 'algorithms', 'data_structures'].includes(id)) ||
      (profile.courses || []).some(c => /数据结构|算法|程序设计|C\+\+/.test(c.name || ''));
    const fCoding = batch.codingTestPolicy === 'none' ? 0.85 : hasCodingSkill ? 0.9 : 0.45;
    const fDegree = program.degreeType === 'direct_phd' || program.degreeType === 'eng_special' || program.degreeType === 'guoyou_master' ? 0.92 : 0.78;
    const today = now.toISOString().slice(0, 10);
    const fWindow = !batch.deadlineDate || batch.deadlineDate >= today ? 0.9 : 0.5;

    const factors = {
      tier: round2(fTier),
      rank: round2(fRank),
      cet6: round2(fCet6),
      courses: round2(fMajor),
      researchComp: round2(fResearch),
      coding: round2(fCoding),
      degreeFlex: round2(fDegree),
      window: round2(fWindow),
    };
    const score = Math.round(
      26 * fTier + 26 * fRank + 12 * fCet6 + 12 * fMajor +
      12 * fResearch + 6 * fCoding + 4 * fDegree + 2 * fWindow
    );

    // Constitutional rule (REQ-PGR-05): NON-iron_offer batches can NEVER enter 'safety'!
    let band = 'reach';
    if (status === 'FAIL') {
      band = 'blocked';
    } else if (
      batch.youyingValidity === 'iron_offer' &&
      batch.seasonMode !== 'lecture_no_offer' &&
      rankInfo.ratio != null &&
      tierBar != null &&
      rankInfo.ratio <= tierBar * 0.72 &&
      score >= 76
    ) {
      band = 'safety';
    } else if (
      batch.youyingValidity !== 'lecture_only' &&
      batch.seasonMode !== 'lecture_no_offer' &&
      score >= 66 &&
      status !== 'UNKNOWN'
    ) {
      band = 'match';
    }

    return {
      version: BAOYAN_MATCH_VERSION,
      batch,
      program,
      university,
      score,
      band,
      tierBar,
      factors,
      eligibility: {
        status,
        reasons: [...blocked, ...unknown, ...conditions],
      },
    };
  }

  function matchBaoyanBatches(profile = {}, prefs = {}, catalog = D.postgrad || {}, now = new Date()) {
    const uniMap = new Map((catalog.universities || []).map(u => [u.id, u]));
    const progMap = new Map((catalog.programs || []).map(p => [p.id, p]));
    const cases = catalog.cases || [];
    const results = [];
    for (const batch of catalog.baoyanBatches || []) {
      const prog = progMap.get(batch.programId);
      if (!prog) continue;
      const uni = uniMap.get(prog.universityId) || null;
      results.push(evaluateBaoyanBatch(profile, prefs, batch, prog, uni, cases, now));
    }
    return results.sort((a, b) =>
      Number(a.band === 'blocked') - Number(b.band === 'blocked') ||
      b.score - a.score ||
      a.batch.id.localeCompare(b.batch.id)
    );
  }

  function auditBaoyanBoard(boardItems = [], matchedList = []) {
    const byId = new Map(matchedList.map(m => [m.batch.id, m]));
    const picked = boardItems.map(item => ({ item, match: byId.get(item.batchId || item) })).filter(x => x.match);
    const warnings = [];
    const conflicts = [];

    for (let i = 0; i < picked.length; i++) {
      for (let j = i + 1; j < picked.length; j++) {
        const b1 = picked[i].match.batch;
        const b2 = picked[j].match.batch;
        if (b1.campStartDate && b1.campEndDate && b2.campStartDate && b2.campEndDate) {
          if (b1.campStartDate <= b2.campEndDate && b2.campStartDate <= b1.campEndDate) {
            conflicts.push({
              code: 'DATE_CONFLICT',
              batchIds: [b1.id, b2.id],
              message: `参营考核撞车：「${picked[i].match.university?.shortName || ''}${picked[i].match.program.majorName}」(${b1.campStartDate}~${b1.campEndDate}) 与 「${picked[j].match.university?.shortName || ''}${picked[j].match.program.majorName}」(${b2.campStartDate}~${b2.campEndDate}) 时间重叠！`,
            });
          }
        }
      }
    }

    if (picked.length > 0) {
      const hasIronOffer = picked.some(x => x.match.batch.youyingValidity === 'iron_offer' && x.match.band !== 'blocked');
      if (!hasIronOffer) {
        warnings.push({
          code: 'NO_IRON_SAFETY_OFFER',
          severity: 'danger',
          message: '九推踏空高危预警：当前参营清单全部为「超发排位优营 / 仅加分 / 纯宣讲营」，尚无任何「💎 铁优营」兜底！建议至少补充 1–2 个中坚 985/211 铁优营或本校保底。',
        });
      }
      const hasCancelledSummer = picked.some(x => x.match.batch.seasonMode === 'cancelled_shifted_to_pre' && x.match.batch.stage === 'summer_camp');
      if (hasCancelledSummer) {
        warnings.push({
          code: 'SHIFTED_TO_PRE_TUIMIAN',
          severity: 'warn',
          message: '清单内含已取消夏令营选拔、重心后移至 8–9 月预推免的院系，请务必跟进其预推免报名窗口。',
        });
      }
    }

    return { pickedCount: picked.length, conflicts, warnings };
  }

  function decomposeKaoyanTargetScores(kaoyan, university = null, customTotal = null, deltas = {}) {
    const is300Scale = kaoyan.subjPoliticsCode === '199' || (kaoyan.admittedScoreMedian && kaoyan.admittedScoreMedian <= 265 && kaoyan.subjPro2Code === 'none');
    const baseTarget = customTotal != null
      ? Number(customTotal)
      : (kaoyan.admittedScoreMedian ? kaoyan.admittedScoreMedian + 5 : (is300Scale ? 215 : 355));

    if (is300Scale) {
      const mgmt = Math.min(200, Math.max(100, Math.round(baseTarget * 0.67) + Number(deltas.mathOrPro1 || 0)));
      const lang = Math.min(100, Math.max(40, baseTarget - mgmt));
      const warnings = [];
      if (lang > 86) warnings.push('英语二超过 86 分容错极低，建议提升 199 管综数学/逻辑得分率');
      if (mgmt > 175) warnings.push('199 管综超过 175 分接近极限，建议评估一志愿分位压力');
      return {
        scale: 300,
        targetTotal: baseTarget,
        subjects: [
          { key: 'mathOrPro1', code: kaoyan.subjMathOrPro1Code || '199', label: '管理类综合能力', full: 200, score: mgmt },
          { key: 'lang', code: kaoyan.subjLangCode || '204', label: '外国语', full: 100, score: lang },
        ],
        warnings,
      };
    }

    const dryPenalty = university?.gradingStyleHint === 'strict_dry' ? -2 : 0;
    let politics = Math.round(Math.min(78, Math.max(58, baseTarget * 0.195 + dryPenalty))) + Number(deltas.politics || 0);
    let lang = Math.round(Math.min(82, Math.max(55, baseTarget * 0.205 + dryPenalty))) + Number(deltas.lang || 0);
    politics = Math.min(90, Math.max(45, politics));
    lang = Math.min(92, Math.max(45, lang));
    const remaining = Math.max(120, baseTarget - politics - lang);
    let mathOrPro1 = Math.round(remaining * 0.495) + Number(deltas.mathOrPro1 || 0);
    mathOrPro1 = Math.min(148, Math.max(55, mathOrPro1));
    let pro2 = baseTarget - politics - lang - mathOrPro1;

    const warnings = [];
    if (university?.gradingStyleHint === 'strict_dry' && politics >= 78) {
      warnings.push(`${university.province || '旱区'}公共课主观题阅卷偏严，政治预设 ≥78 分风险较高，建议分摊至数学或专业课`);
    }
    if (kaoyan.subjLangCode === '201' && lang >= 82) {
      warnings.push('考研英语一全国高分极少，预设 ≥82 分难度极大');
    }
    if (kaoyan.subjPro2Code === '408' && pro2 >= 128) {
      warnings.push('统考 408 覆盖四门硬核主干课，≥128 分属顶尖高分段，请确保留足 400+ 小时刷真题');
    }
    if (pro2 > 146 || pro2 < 60) {
      warnings.push('当前科目调配导致专业课目标分超出合理区间，请回调弱势科目预期或重新评估目标校梯度');
    }

    return {
      scale: 500,
      targetTotal: baseTarget,
      subjects: [
        { key: 'politics', code: kaoyan.subjPoliticsCode, label: '思想政治理论', full: 100, score: politics },
        { key: 'lang', code: kaoyan.subjLangCode, label: kaoyan.subjLangCode === '201' ? '英语（一）' : kaoyan.subjLangCode === '204' ? '英语（二）' : `外语(${kaoyan.subjLangCode})`, full: 100, score: lang },
        { key: 'mathOrPro1', code: kaoyan.subjMathOrPro1Code, label: ({ '301': '数学（一）', '302': '数学（二）', '303': '数学（三）', '396': '经济类综合能力' })[kaoyan.subjMathOrPro1Code] || `业务课一(${kaoyan.subjMathOrPro1Code})`, full: 150, score: mathOrPro1 },
        { key: 'pro2', code: kaoyan.subjPro2Code, label: `${kaoyan.subjPro2Code} ${kaoyan.subjPro2Name}`, full: 150, score: pro2 },
      ],
      warnings,
    };
  }

  function evaluateKaoyanProgram(profile = {}, prefs = {}, kaoyan, program, university, now = new Date()) {
    const userFam = normalizePostgradMajorFamily(profile.major || '');
    const crossCheck = checkCrossMajorCompatibility(profile.major || '', userFam, program);
    const courseRecords = profile.courses || [];
    const listedIds = new Set(courseRecords.map(c => c.id));
    const courses = [...courseRecords, ...(profile.completedCourseIds || []).filter(id => !listedIds.has(id))];
    const syllabusAudit = auditPrerequisites(courses, { prereqCourseTags: kaoyan.prereqCourseTags || [] });

    const baseExamHours = kaoyan.subjPro2Code === '408' ? 520 : kaoyan.isNationalUnifiedPro ? 420 : 340;
    const estimatedNewStudyHours = Math.round(baseExamHours * (1 - 0.55 * syllabusAudit.coverage));

    const annualTuition = program.tuitionRmbPerYear ?? 8000;
    const annualRent = program.dormPolicy === 'none_self_rent' ? (program.estRentRmbPerYear || 24000) : 0;
    const annualStipend = program.stipendRmbPerYear ?? 6000;
    const duration = program.durationYears || 3;
    const totalNetCostRmb = Math.max(0, Math.round((annualTuition + annualRent - annualStipend) * duration));

    const riskFlags = [];
    if (kaoyan.netUnifiedQuota <= 3) {
      riskFlags.push({
        code: 'TINY_NET_QUOTA_RISK',
        level: 'danger',
        label: `推免吃满极危 · 统考仅剩 ${kaoyan.netUnifiedQuota} 人`,
        detail: `目录总拟招 ${kaoyan.catalogTotalQuota} 人，推免已占 ${kaoyan.actualTuimianAdmitted ?? (kaoyan.catalogTotalQuota - kaoyan.netUnifiedQuota)} 人，容错率极低！`,
      });
    } else if (kaoyan.netUnifiedQuota <= 6) {
      riskFlags.push({
        code: 'LOW_NET_QUOTA_WARN',
        level: 'warn',
        label: `小名额波动预警 · 统考净剩 ${kaoyan.netUnifiedQuota} 人`,
        detail: '小规模招生专业极易出现隔年爆热（大小年），务必绑定同考纲逃生舱。',
      });
    }
    if (program.dormPolicy === 'none_self_rent') {
      riskFlags.push({
        code: 'NO_CAMPUS_DORM_COST_WARN',
        level: 'warn',
        label: `不提供校内住宿 · 租房约 +¥${(annualRent / 10000).toFixed(1)}万/年`,
        detail: `读研 ${duration} 年含学费与周边租房扣除基础助学金后，预计净支出约 ¥${(totalNetCostRmb / 10000).toFixed(1)} 万。`,
      });
    }
    if (kaoyan.subjectChangedRecent) {
      riskFlags.push({
        code: 'SUBJECT_CHANGED_ALERT',
        level: 'warn',
        label: '近年考纲突变预警',
        detail: kaoyan.subjectChangeNote || '近年初试专业课发生重大调整，旧复试线参考权重下降。',
      });
    }
    if (kaoyan.firstChoiceProtection === 'weak_prefers_transfer' || (kaoyan.retestRatio && kaoyan.retestRatio >= 1.65)) {
      riskFlags.push({
        code: 'HIGH_ELIMINATION_OR_TRANSFER_BIAS',
        level: 'danger',
        label: kaoyan.firstChoiceProtection === 'weak_prefers_transfer' ? '一志愿保护偏弱 · 调剂竞争激烈' : `高差额复试淘汰 (${kaoyan.retestRatio}:1)`,
        detail: '复试刷人比例偏高或往年偏好接收高梯度调剂生源，初试务必冲过 P75 安全线。',
      });
    }
    if (kaoyan.admittedScoreMedian != null && kaoyan.collegeRetestLine != null && (kaoyan.admittedScoreMedian - kaoyan.collegeRetestLine) >= 22) {
      const gap = kaoyan.admittedScoreMedian - kaoyan.collegeRetestLine;
      riskFlags.push({
        code: 'SCORE_ILLUSION_GAP',
        level: 'warn',
        label: `擦线炮灰差 +${gap}分`,
        detail: `院复试线仅 ${kaoyan.collegeRetestLine} 分，但实际拟录取中位分高达 ${kaoyan.admittedScoreMedian} 分，切勿按复试线定目标！`,
      });
    }

    const blocked = [];
    const conditions = [];
    if (!crossCheck.allowed) blocked.push(crossCheck.reason);
    if (prefs.onlyGuaranteedDorm && program.dormPolicy === 'none_self_rent') {
      conditions.push('该专业明确不提供校内宿舍（与你当前住宿筛选偏好冲突）');
    }
    if (syllabusAudit.coverage < 0.4 && program.crossMajorAllowed !== 'any_major' && program.crossMajorAllowed !== 'illegal_for_law_grad') {
      conditions.push('本科已修课程对该考纲覆盖较低，零基础跨考需预留充足首轮强化时间');
    }

    const status = blocked.length ? 'FAIL' : conditions.length ? 'CONDITIONAL' : 'PASS';

    const quotaFactor = kaoyan.netUnifiedQuota <= 2 ? 0.35 : kaoyan.netUnifiedQuota <= 5 ? 0.70 : kaoyan.netUnifiedQuota >= 20 ? 1.0 : 0.88;
    const protFactor = kaoyan.firstChoiceProtection === 'strong' ? 1.0 : kaoyan.firstChoiceProtection === 'weak_prefers_transfer' ? 0.35 : 0.75;
    const medianNorm = kaoyan.admittedScoreMedian
      ? (kaoyan.subjPoliticsCode === '199' ? clamp(1 - (kaoyan.admittedScoreMedian - 175) / 85, 0.25, 1) : clamp(1 - (kaoyan.admittedScoreMedian - 290) / 130, 0.25, 1))
      : 0.65;
    const costFactor = totalNetCostRmb <= 30000 ? 1.0 : totalNetCostRmb <= 75000 ? 0.78 : 0.45;
    const majorAlignFactor = userFam === program.majorFamily || program.crossMajorAllowed === 'illegal_for_law_grad' ? 1.0
      : (ABROAD_MAJOR_EQUIV[userFam] || []).includes(program.majorFamily) ? 0.8 : 0.55;

    const score = Math.round(
      24 * quotaFactor +
      22 * syllabusAudit.coverage +
      20 * protFactor +
      16 * medianNorm +
      10 * majorAlignFactor +
      8 * costFactor
    );

    let band = 'match';
    if (status === 'FAIL') {
      band = 'blocked';
    } else if (
      kaoyan.netUnifiedQuota <= 3 ||
      (kaoyan.admittedScoreMedian >= 375 && kaoyan.subjPoliticsCode !== '199') ||
      ['c9', '985'].includes(university?.tier) && kaoyan.admittedScoreMedian >= 362
    ) {
      band = 'reach';
    } else if (
      kaoyan.netUnifiedQuota >= 12 &&
      kaoyan.firstChoiceProtection === 'strong' &&
      medianNorm >= 0.62 &&
      score >= 72
    ) {
      band = 'safety';
    }

    const decomposition = decomposeKaoyanTargetScores(kaoyan, university);

    return {
      version: KAOYAN_MATCH_VERSION,
      kaoyan,
      program,
      university,
      score,
      band,
      syllabusAudit,
      estimatedNewStudyHours,
      totalNetCostRmb,
      riskFlags,
      decomposition,
      eligibility: {
        status,
        reasons: [...blocked, ...conditions],
      },
    };
  }

  function matchKaoyanPrograms(profile = {}, prefs = {}, catalog = D.postgrad || {}, now = new Date()) {
    const uniMap = new Map((catalog.universities || []).map(u => [u.id, u]));
    const progMap = new Map((catalog.programs || []).map(p => [p.id, p]));
    // Keep latest examYear record per program
    const latestByProg = new Map();
    for (const k of catalog.kaoyanAdmissions || []) {
      const prev = latestByProg.get(k.programId);
      if (!prev || k.examYear > prev.examYear) latestByProg.set(k.programId, k);
    }
    const results = [];
    for (const kaoyan of latestByProg.values()) {
      const prog = progMap.get(kaoyan.programId);
      if (!prog) continue;
      const uni = uniMap.get(prog.universityId) || null;
      results.push(evaluateKaoyanProgram(profile, prefs, kaoyan, prog, uni, now));
    }
    return results.sort((a, b) =>
      Number(a.band === 'blocked') - Number(b.band === 'blocked') ||
      b.score - a.score ||
      a.program.id.localeCompare(b.program.id)
    );
  }

  function mathDownwardCompat(fromCode, toCode) {
    if (fromCode === toCode) return 1.0;
    if (fromCode === '301' && toCode === '302') return 0.96; // 数一无缝降维数二
    if (fromCode === '301' && toCode === '303') return 0.88;
    if (fromCode === '303' && toCode === '302') return 0.85;
    if (fromCode === '303' && toCode === '396') return 0.72;
    if (fromCode === '302' && toCode === '301') return 0.32; // 数二升数一需补概率与三重积分，切换成本高
    return 0.15;
  }

  function langDownwardCompat(fromCode, toCode) {
    if (fromCode === toCode) return 1.0;
    if (fromCode === '201' && toCode === '204') return 1.0; // 英一100%无缝降维英二
    if (fromCode === '204' && toCode === '201') return 0.72;
    return 0.2;
  }

  function pro2DownwardCompat(fromKaoyan, toKaoyan) {
    if (fromKaoyan.subjPro2Code === toKaoyan.subjPro2Code && fromKaoyan.isNationalUnifiedPro) return 1.0;
    if (fromKaoyan.subjPro2Code === toKaoyan.subjPro2Code && fromKaoyan.subjPro2Name === toKaoyan.subjPro2Name) return 0.92;
    if (fromKaoyan.subjPro2Code === '408' && /数据结构|计算机|操作系统|程序设计/.test(toKaoyan.subjPro2Name)) return 0.94; // 408无缝降维单双科自命题
    if (fromKaoyan.subjPro2Name === toKaoyan.subjPro2Name) return 0.88;
    const tagSim = jaccardSet(fromKaoyan.prereqCourseTags || [], toKaoyan.prereqCourseTags || []);
    return 0.65 * tagSim;
  }

  function recommendEscapePods(primaryEntry, allMatchedKaoyan = [], limit = 3) {
    if (!primaryEntry?.kaoyan || !primaryEntry?.program) return [];
    const k0 = primaryEntry.kaoyan;
    const p0 = primaryEntry.program;
    const pinnedSet = new Set(k0.escapePodProgramIds || []);

    const scored = [];
    for (const cand of allMatchedKaoyan) {
      if (!cand?.kaoyan || cand.program.id === p0.id || cand.band === 'blocked') continue;
      const kj = cand.kaoyan;
      const pj = cand.program;
      if (kj.netUnifiedQuota < 8 || kj.firstChoiceProtection === 'weak_prefers_transfer') continue;

      const cPro2 = pro2DownwardCompat(k0, kj);
      const cMath = mathDownwardCompat(k0.subjMathOrPro1Code, kj.subjMathOrPro1Code);
      const cLang = langDownwardCompat(k0.subjLangCode, kj.subjLangCode);
      const cFam = p0.majorFamily === pj.majorFamily ? 1.0 : 0.3;
      const rawCompat = 0.45 * cPro2 + 0.30 * cMath + 0.15 * cLang + 0.10 * cFam + (pinnedSet.has(pj.id) ? 0.08 : 0);
      if (rawCompat < 0.58) continue;

      const switchReasons = [];
      if (k0.subjPro2Code === kj.subjPro2Code && kj.isNationalUnifiedPro) switchReasons.push(`同考统考 ${kj.subjPro2Code} 零重学成本`);
      else if (k0.subjPro2Code === '408' && cPro2 >= 0.9) switchReasons.push(`408 可直接降维覆盖其《${kj.subjPro2Name}》`);
      else if (cPro2 >= 0.85) switchReasons.push(`专业课《${kj.subjPro2Name}》核心书目高度同源`);
      if (k0.subjMathOrPro1Code === '301' && kj.subjMathOrPro1Code === '302') switchReasons.push('数一可无损降维转考数二');
      else if (cMath === 1) switchReasons.push(`业务课一同为 ${kj.subjMathOrPro1Code}`);
      switchReasons.push(`统考净剩 ${kj.netUnifiedQuota} 人 · ${kj.firstChoiceProtection === 'strong' ? '强保护一志愿' : '复试规范'}`);

      scored.push({
        version: ESCAPE_POD_VERSION,
        compatibility: Math.min(100, Math.round(rawCompat * 100)),
        switchSummary: switchReasons.join('；'),
        entry: cand,
      });
    }

    return scored
      .sort((a, b) => b.compatibility - a.compatibility || b.entry.kaoyan.netUnifiedQuota - a.entry.kaoyan.netUnifiedQuota)
      .slice(0, limit);
  }

  function evaluateDualHedge(profile = {}, prefs = {}, catalog = D.postgrad || {}, now = new Date()) {
    const tuimianGate = evaluateTuimianGate(profile, prefs, catalog);
    const baoyanRanked = matchBaoyanBatches(profile, prefs, catalog, now);
    const kaoyanRanked = matchKaoyanPrograms(profile, prefs, catalog, now);

    const kaoyanByProg = new Map(kaoyanRanked.map(k => [k.program.id, k]));
    const bestBatchByProg = new Map();
    for (const b of baoyanRanked) {
      if (b.band === 'blocked' || b.batch.youyingValidity === 'lecture_only') continue;
      const prev = bestBatchByProg.get(b.program.id);
      if (!prev || (b.batch.stage === 'pre_tuimian' && prev.batch.stage !== 'pre_tuimian') || b.score > prev.score) {
        bestBatchByProg.set(b.program.id, b);
      }
    }

    const dualTargets = [];
    for (const [progId, byEntry] of bestBatchByProg.entries()) {
      const kyEntry = kaoyanByProg.get(progId);
      if (!kyEntry || kyEntry.band === 'blocked') continue;
      if (kyEntry.kaoyan.netUnifiedQuota < 6 || kyEntry.kaoyan.firstChoiceProtection === 'weak_prefers_transfer') continue;

      const quotaBonus = kyEntry.kaoyan.netUnifiedQuota >= 15 ? 1.0 : 0.82;
      const overlapRatio = kyEntry.kaoyan.isNationalUnifiedPro ? 0.82 : 0.76;
      const dualScore = Math.round(
        0.35 * byEntry.score +
        0.35 * quotaBonus * kyEntry.score +
        0.30 * (overlapRatio * 100)
      );
      dualTargets.push({
        program: byEntry.program,
        university: byEntry.university,
        baoyanEntry: byEntry,
        kaoyanEntry: kyEntry,
        overlapPercent: Math.round(overlapRatio * 100),
        dualScore,
        rationale: `进可冲 ${byEntry.batch.stage === 'pre_tuimian' ? '8–9月预推免' : '夏令营'}，退可 10 月无缝一志愿统考同院（统考净剩 ${kyEntry.kaoyan.netUnifiedQuota} 人，专业课复习复用率 ${Math.round(overlapRatio * 100)}%）`,
      });
    }

    dualTargets.sort((a, b) => b.dualScore - a.dualScore || a.program.id.localeCompare(b.program.id));

    const fam = normalizePostgradMajorFamily(profile.major || '');
    const sharedModulesByFam = {
      cs: ['高等数学 & 线性代数核心题型', '数据结构与算法上机（兼顾夏令营机试与408/专业课）', '操作系统与计算机网络核心问答', '六级/考研英语长难句与口语自我介绍'],
      ee_auto: ['高等数学 & 线性代数', '信号与系统 / 自动控制原理 / 模数电主干推导', '嵌入式/电赛课设复盘问答', '英语阅读与文献翻译'],
      law_pub: ['法理学与宪法学核心框架', '民法学与刑法学主干法条案例分析', '课程论文/模拟法庭陈述材料', '英语阅读与法学双语词汇'],
      econ_fin: ['微积分/线性代数/概率统计（或396数学逻辑）', '宏微观经济学与公司金融/货币银行学', '实证计量小论文复盘', '英语听说读写'],
      med_pharm: ['生理学·生物化学·病理学主干机制（兼顾预推免问答与306西综）', '内外科临床见习病例分析', '医学专业英语文献精读'],
    };
    const sharedCore = sharedModulesByFam[fam] || [
      '业务课一基础（数学或学科基础理论主干）',
      '本专业 2–3 门核心主干课知识图谱（同时作为预推免面试抽题与统考专业课一轮复习）',
      '英语阅读理解与 3 分钟中英文学术自我介绍',
    ];

    const year = now.getUTCFullYear() + (now.getUTCMonth() >= 10 ? 1 : 0);
    const decisionGates = [
      {
        id: 'dual_gate_0715',
        date: `${year}-07-15`,
        title: '边缘双线锚点① · 大三下期末出分重算名次',
        detail: '核对最新教务排名与综测加分：若挺进安全区则主攻预推免；若拉大至截线 5 名以外则将 75% 时间切入统考强化。',
      },
      {
        id: 'dual_gate_0918',
        date: `${year}-09-18`,
        title: '边缘双线锚点② · 本校推免资格公示止损日',
        detail: '进名单 → 全力决战预推免与 9·28 九推；未递补进名单 → 当日零内耗启动考研政治与历年真题套卷（数学/英语/专业课已在暑期完成首轮！）。',
      },
      {
        id: 'dual_gate_1020',
        date: `${year}-10-20`,
        title: '边缘双线锚点③ · 结合10月推免实招核验统考真名额并锁定一志愿',
        detail: '在 10/24 研招网报名截止前，核查目标专业扣除当年推免接收后的统考剩余真名额，若有推免吃满则一键切至同考纲逃生舱。',
      },
    ];

    return {
      version: DUAL_HEDGE_VERSION,
      tuimianGate,
      sharedOverlapPercent: 78,
      moduleSplit: {
        sharedCore,
        baoyanLightOnly: ['基于已有课设/竞赛整理一页式入营简历与 5 页项目 PPT（控制在总精力 15% 内）'],
        deferAfterSept18: ['考研思想政治理论选择题速刷与肖四/肖八大题背诵', '目标统考院校近 10 年真题全真限时套卷'],
      },
      dualTargets: dualTargets.slice(0, 12),
      decisionGates,
    };
  }

  function similarPostgradCases(profile = {}, cases = [], { programId = null, track = null, applicantGroupId = null, posLimit = 4, cautionLimit = 4, minSimilarity = 0 } = {}) {
    if (applicantGroupId) {
      const portfolio = cases.filter(c => c.applicantGroupId === applicantGroupId)
        .sort((a, b) => a.id.localeCompare(b.id));
      return { positives: portfolio, cautions: [], portfolio };
    }
    const userSchool = resolveDomesticUniversity(profile.school || '', D.postgrad?.universities || []);
    const userTier = mapTierForPostgrad(userSchool);
    const rankInfo = extractPostgradRankInfo(profile);
    const userFam = normalizePostgradMajorFamily(profile.major || '');

    const pool = cases.filter(c =>
      (!programId || c.programId === programId) &&
      (!track || c.track === track)
    );

    const POS_SET = new Set(['baoyan_iron_offer', 'baoyan_waitlist_admitted', 'kaoyan_first_admitted', 'kaoyan_transfer_admitted']);
    const ranked = pool.map(item => {
      const tierSim = item.undergradTier === userTier ? 1
        : (['211', 'double_first_class'].includes(item.undergradTier) && ['211', 'double_first_class'].includes(userTier)) ? 0.9
        : (['c9', '985'].includes(item.undergradTier) && ['c9', '985'].includes(userTier)) ? 0.85 : 0.35;
      const rankSim = rankInfo.pct != null && item.rankPercent != null
        ? Math.exp(-Math.abs(rankInfo.pct - item.rankPercent) / 8)
        : 0.65;
      const famSim = item.majorFamily === userFam ? 1 : (ABROAD_MAJOR_EQUIV[userFam] || []).includes(item.majorFamily) ? 0.75 : 0.3;
      const softSim = item.highlights?.length && hasHardcoreExperience(profile) ? 1 : 0.5;
      const similarity = Math.round(35 * tierSim + 30 * rankSim + 25 * famSim + 10 * softSim);
      return { ...item, similarity };
    }).filter(x => x.similarity >= minSimilarity)
      .sort((a, b) => b.similarity - a.similarity || a.id.localeCompare(b.id));

    return {
      version: POSTGRAD_CASE_SIM_VERSION,
      positives: ranked.filter(x => POS_SET.has(x.outcome)).slice(0, posLimit),
      cautions: ranked.filter(x => !POS_SET.has(x.outcome)).slice(0, cautionLimit),
      portfolio: [],
    };
  }

  function buildPostgradMilestones(postgradState = {}, catalog = D.postgrad || {}, now = new Date()) {
    const milestones = [];
    const uniMap = new Map((catalog.universities || []).map(u => [u.id, u]));
    const progMap = new Map((catalog.programs || []).map(p => [p.id, p]));
    const batchMap = new Map((catalog.baoyanBatches || []).map(b => [b.id, b]));
    const year = now.getUTCFullYear() + (now.getUTCMonth() >= 10 ? 1 : 0);

    for (const item of postgradState.baoyanBoard || []) {
      const bId = typeof item === 'string' ? item : item?.batchId;
      const b = batchMap.get(bId);
      if (!b) continue;
      const p = progMap.get(b.programId);
      const u = p ? uniMap.get(p.universityId) : null;
      const label = `${u?.shortName || ''}·${p?.majorName || '保研批次'} (${b.stage === 'pre_tuimian' ? '预推免' : b.stage === 'summer_camp' ? '夏令营' : '推免'})`;
      if (b.deadlineDate) {
        milestones.push({
          id: 'pgr_by_ddl_' + b.id,
          source: 'postgrad_deadline',
          path: 'baoyan',
          programId: b.programId,
          title: label + ' · 报名截止',
          detail: b.youyingValidity === 'iron_offer' ? '💎 铁优营批次 · 请提前备妥排名证明与代表作' : '注意核对优营效力与参营考核时间',
          deadline: b.deadlineDate,
          hours: 3,
        });
      }
    }

    if ((postgradState.baoyanBoard || []).length > 0) {
      milestones.push({
        id: 'pgr_jiutui_0928',
        source: 'postgrad_deadline',
        path: 'baoyan',
        title: '全国研招网推免服务系统开放（9·28 九推决战）',
        detail: '核查手里铁优营与候补递补序位，严防确认死线过期踏空',
        deadline: `${year}-09-28`,
        hours: 4,
      });
    }

    const primaryId = postgradState.kaoyanShortlist?.primaryProgramId;
    if (primaryId && progMap.has(primaryId)) {
      const p = progMap.get(primaryId);
      const u = uniMap.get(p.universityId);
      milestones.push(
        {
          id: 'pgr_ky_reg_' + primaryId,
          source: 'postgrad_deadline',
          path: 'kaoyan',
          programId: primaryId,
          title: `考研正式报名锁定一志愿：${u?.shortName || ''}·${p.majorName}`,
          detail: '报名截止前核对 10 月推免实际占用后的统考净名额；若有突变可启用同考纲逃生舱',
          deadline: `${year}-10-20`,
          hours: 2,
        },
        {
          id: 'pgr_ky_exam_' + primaryId,
          source: 'postgrad_deadline',
          path: 'kaoyan',
          programId: primaryId,
          title: `全国硕士研究生统考初试：${u?.shortName || ''}·${p.majorName}`,
          detail: '两天四科硬仗，按拆解目标分配速稳扎稳打',
          deadline: `${year}-12-20`,
          hours: 16,
        }
      );
    }

    if (postgradState.enableDualGates || postgradState.mode === 'dual_hedge') {
      for (const g of evaluateDualHedge({}, {}, catalog, now).decisionGates) {
        milestones.push({
          id: 'pgr_' + g.id,
          source: 'postgrad_deadline',
          path: 'baoyan',
          title: g.title,
          detail: g.detail,
          deadline: g.date,
          hours: 2,
        });
      }
    }

    return milestones;
  }

  function collectGroundedPostgradMaterials(profile = {}) {
    const seen = new Set();
    const materials = [];
    const rawList = [
      ...(Array.isArray(profile.evidences) ? profile.evidences : []),
      ...(Array.isArray(profile.achievements) ? profile.achievements : []),
    ];
    for (const item of rawList) {
      if (!item || typeof item.id !== 'string' || !item.id || seen.has(item.id)) continue;
      const title = String(item.title || '').trim();
      if (!title) continue;
      seen.add(item.id);
      const metrics = (Array.isArray(item.metrics) ? item.metrics : [])
        .filter(m => m?.verified === true && m.label && m.value !== undefined && String(m.value).trim() !== '')
        .map(m => `${m.label}：${m.value}`);
      const desc = String(item.description || item.desc || '').trim();
      const hasUnfilledPlaceholder = /\[待补充/.test(desc) || !metrics.length;
      materials.push({
        evidenceId: item.id,
        title,
        type: item.type || '项目',
        desc: desc || '[待补充项目过程描述]',
        metrics: hasUnfilledPlaceholder && !metrics.length ? ['[待补充实测数据]'] : metrics,
      });
    }
    const verifiedCourses = (profile.courses || [])
      .filter(c => ['已通过', '已修', 'completed'].includes(c.status))
      .map(c => c.name || courseName(c.id))
      .filter(Boolean)
      .slice(0, 8);
    return { materials, verifiedCourses };
  }

  function buildPostgradColdEmail(profile = {}, program, university = null, labSignal = null) {
    const { materials, verifiedCourses } = collectGroundedPostgradMaterials(profile);
    const rankInfo = extractPostgradRankInfo(profile);
    const uniName = university?.nameZh || '贵校';
    const labName = labSignal?.groupOrDirection || `${program.collegeName}${program.majorName}方向`;
    const topics = (labSignal?.researchTopics || []).slice(0, 3).join('、') || program.majorName;

    const lines = [
      `# 保研有据套磁邮件草稿 & 一页式学术简历提纲`,
      ``,
      `**邮件标题建议**：【2027推免自荐】${profile.school || '[本科院校]'}-${profile.major || '[本科专业]'}-[本人姓名]${rankInfo.pct != null ? `-排名前${rankInfo.pct}%` : ''}-向往${labName}`,
      ``,
      `## 正文草稿（严守事实边界 · 零夸大吹嘘）`,
      `尊敬的老师，您好！`,
      ``,
      `我是${profile.school || '[本科院校]'}${profile.major || '[本科专业]'}专业的本科生，目前前五/六学期成绩排名为 ${rankInfo.position && rankInfo.total ? `${rankInfo.position}/${rankInfo.total}（前 ${rankInfo.pct}%）` : '[待填入教务排名/总人数]'}${profile.gpa != null ? `，均分 ${profile.gpa}` : ''}，预计可顺利取得本校推荐免试资格。`,
      ``,
      `通过学院官网与近期学术发表了解到课题组在 **${topics}** 方向的研究工作。在精读了课题组近期代表作后，我对 [请阅读导师近2年1篇代表作摘要后填入具体契合思考] 十分感兴趣，希望能有机会在 ${uniName}${program.collegeName}（${program.majorCode} ${program.majorName}）攻读研究生。`,
      ``,
      `本科期间我已扎实修读了 **${verifiedCourses.join('、') || '[待补充已修核心专业课]'}** 等主干课程，并围绕相关方向完成了以下可核验实践：`,
      ...(materials.length
        ? materials.map((m, idx) => `${idx + 1}. **${m.title}**（绑定证据 \`${m.evidenceId}\`）：${m.desc.slice(0, 110)}；核心量化结果：${m.metrics.join('；')}。`)
        : ['1. [待从经历工坊补充至少 1 段可核验课设/科研/竞赛经历，指标处保留 [待补充实测数据]]']),
      ``,
      `随信附上我的个人简历、成绩单与代表项目代码/文档链接。冒昧致信，恳请老师拨冗审阅，不知课题组今年是否还有推免/预推免招生名额？非常期待能得到向您进一步汇报请教的机会！`,
      ``,
      `祝老师科研工作顺利！`,
    ];

    return {
      programId: program.id,
      labId: labSignal?.id || null,
      verifiedCourses,
      materials,
      markdown: lines.join('\n') + '\n',
    };
  }

  function buildKaoyanRetestKit(profile = {}, program, university = null, kaoyan = null) {
    const { materials, verifiedCourses } = collectGroundedPostgradMaterials(profile);
    const uniName = university?.nameZh || '目标院校';
    const lines = [
      `# 考研复试逆袭弹药包（一页纸陈述提纲 + 项目深挖防穿帮问答卡）`,
      ``,
      `**报考目标**：${uniName} · ${program.collegeName} · ${program.majorCode} ${program.majorName}（初复试权重 ${kaoyan?.initVsRetestWeight || '以当年复试方案为准'}）`,
      ``,
      `## 一、 3–5 分钟复试个人陈述（PPT 四页黄金结构）`,
      `1. **第一页 · 学业底盘与初试专业素养**：本科就读于 ${profile.school || '[本科院校]'} ${profile.major || '[本科专业]'}，重点修读 ${verifiedCourses.join('、') || '[待补充核心专业课]'}。`,
      `2. **第二/三页 · 本科代表性动手项目/竞赛实证（复试导师最看重！）**：`,
      ...(materials.length
        ? materials.map(m => `   - **${m.title}**（\`${m.evidenceId}\`）：本人负责模块与工程闭环 → 实测指标：${m.metrics.join('；')}`)
        : ['   - [待关联本科毕业设计选题或课程设计，缺失指标保留 [待补充实测数据]，严禁编造未做过的实验]']),
      `3. **第四页 · 研究生阶段读研规划**：结合本专业培养方向，入学前半年拟补齐的文献阅读与工具链计划。`,
      ``,
      `## 二、 复试评委高频追问「防穿帮」自检卡`,
      ...(materials.length
        ? materials.slice(0, 3).map((m, i) => [
            `### 追问点 ${i + 1}：针对《${m.title}》`,
            `- **必问问题 A**：“在这个项目里，哪一部分代码/实验是你独立完成的？遇到了什么最棘手的 Bug 或瓶颈？”`,
            `- **必问问题 B**：“你提到的成效指标（${m.metrics.join('；')}）是在什么测试集或工况下测出来的？对比基线方法提升了多少？”`,
          ].join('\n'))
        : [`- **冷启动策略**：若暂无科研竞赛，请立即将《毕业设计开题》或 1 门核心专业课大作业整理出可运行演示与流程图，坦诚展示工程动手诚意。`]),
    ];

    return {
      programId: program.id,
      verifiedCourses,
      materials,
      markdown: lines.join('\n') + '\n',
    };
  }

  /* ==================== Universal Curriculum Parser (Isomorphic) ==================== */
  const CC_CURRICULUM_PARSER = (() => {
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

    const CURRICULUM_PARSER_VERSION = 'curriculum-parser-2.0';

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

    function normalizeCurriculumCourseKey(name) {
      return String(name || '')
        .normalize('NFKC')
        .trim()
        .toLowerCase()
        .replace(/\s+/g, '')
        .replace(/[（(]/g, '(')
        .replace(/[）)]/g, ')');
    }

    function cleanCourseNameText(raw) {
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

    function joinCellFragments(parts) {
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

    function normalizeCategoryLabel(rawCat, note = '', tableTitle = '') {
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

    function inferRequiredType(cat, rawNature, note) {
      const combo = `${rawNature || ''} ${note || ''} ${cat || ''}`.replace(/\s+/g, '');
      if (/限选/.test(combo)) return '限选';
      if (/选修|挑战性|高阶|跨学科|素质拓展/.test(combo) && !/必修/.test(rawNature || '')) return '选修';
      if (/必修|学科基础|专业核心|实践环节/.test(combo)) return '必修';
      return '必修';
    }

    function isLikelyNonCourseName(name, { hasCode = false, fromStructuredTable = false } = {}) {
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

    function parseCreditValue(raw) {
      const s = String(raw || '').replace(/\s+/g, '').replace(/学分$/, '');
      if (!CREDIT_RE.test(s)) return null;
      const v = Number(s);
      return Number.isFinite(v) && v > 0 && v <= 30 ? v : null;
    }

    function parseTermValue(raw) {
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

    function extractCurriculumMetadata(fullText, fileName = '') {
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
    function parseCurriculumPdfPages(pages, { fileName = '', knownCourses = [] } = {}) {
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

    function parseCurriculumDocxXml(documentXml, { fileName = '', knownCourses = [] } = {}) {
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

    function parseCurriculumText(text, { fileName = '', knownCourses = [] } = {}) {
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
    return { CURRICULUM_PARSER_VERSION, normalizeCurriculumCourseKey, cleanCourseNameText, joinCellFragments, normalizeCategoryLabel, inferRequiredType, isLikelyNonCourseName, parseCreditValue, parseTermValue, extractCurriculumMetadata, parseCurriculumPdfPages, parseCurriculumDocxXml, parseCurriculumText };
  })();

  window.CC = {
    ...CC_CURRICULUM_PARSER,
    TUIMIAN_GATE_VERSION,
    BAOYAN_MATCH_VERSION,
    KAOYAN_MATCH_VERSION,
    ESCAPE_POD_VERSION,
    DUAL_HEDGE_VERSION,
    POSTGRAD_CASE_SIM_VERSION,
    NEWLY_APPROVED_2025_TUIMIAN_SET,
    resolveDomesticUniversity,
    extractPostgradRankInfo,
    normalizePostgradMajorFamily,
    evaluateTuimianGate,
    evaluateBaoyanBatch,
    matchBaoyanBatches,
    auditBaoyanBoard,
    decomposeKaoyanTargetScores,
    evaluateKaoyanProgram,
    matchKaoyanPrograms,
    recommendEscapePods,
    evaluateDualHedge,
    similarPostgradCases,
    buildPostgradMilestones,
    buildPostgradColdEmail,
    buildKaoyanRetestKit,
    ABROAD_MATCH_VERSION,
    CASE_SIM_VERSION,
    inferSchoolTierFromName,
    normalizeAbroadMajor,
    abroadMajorMatches,
    abroadRoundStatus,
    buildAbroadComparison,
    buildAbroadOutline,
    buildAbroadMilestones,
    COURSE_PREREQ_TAGS, auditPrerequisites, evaluateAbroadProgram, matchAbroadPrograms, similarAbroadCases,
    DATA: D, SKILL_BY_ID, COURSE_BY_ID, JOB_BY_ID, REQ_BY_ID, PLACEHOLDER, STATUS_LABEL,
    COMPETITIONS, COMPETITION_CATALOG, COMP_BY_ID,
    searchCompetitions, recommendCompetitionsForPath, recommendCompetitionsForJob,
    mapCompetitionsToAbroadCV, linkExperienceCompetitions, buildCompetitionMilestones,
    SOURCES, SOURCE_PROVENANCE, allRequirements,
    sourcesByCategory: () => SOURCES.reduce((acc, s) => { const k = s.category || '其他'; (acc[k] = acc[k] || []).push(s); return acc; }, {}),
    normalizeSkill, extractSkillsFromText, dedupeSkillsById, skillStatusMap, reverseStatusOf, checkHardGate, evaluateEligibility, coverageOf,
    forwardMatch, compareMatches, rankWithMatchWeights, computeGaps, simulateGapImpact, analyzeTargets, topoSortCourses, buildUpgradePlan, matchCourseByText,
    roadmapTasksOf, reviewRoadmapEvidence,
    majorAlignmentOf, jobTrackRelationOf, recommendTierOf, jobApplicationPlan, TIER_META, MAJOR_GROUP, MAJOR_ZH,
    MAJOR_FAMILIES, MAJOR_FAMILY_BY_ID, MOE_MAJORS, resolveMajorInfo, searchMajors,
    salaryParse, salaryMonthlyOf, salaryTextOf, hasVerifiedEvidence,
    fieldMatchOf, GENERIC_SKILL_IDS, FIELD_STATUS_META,
    buildGroundedBullets, parseJdCore, extractJobTitle, extractGates, extractDeliverables, jobRequirementsOf, jobFactsOf, JD_FACT_LABELS,
    jobTermsOf, JOB_TERM_LABELS,
    makeImportedJob, setImportedJobs, parseJobLeads,
    jobTypeOf, sourceSnapshotOf, jobFreshness, postingIdentity, distinctPostings, jobFamilyOf, careerDirections, careerAtlas, rankDataWork, CAREER_DIRECTIONS, JOB_FAMILIES, FAMILY_BY_ID, LEARNING_RESOURCES, buildEmploymentReview, buildDomainPack,
    employmentEvidenceMappings, employmentPilotResponse, PILOT_ANSWERS, projectEmploymentMatchProfile,
    jobPracticePlan, inspectPracticePaths, PRACTICE_MODES, PRACTICE_FOCUS,
    EVIDENCE_TYPE_WEIGHT, canonicalEvidenceType, evidenceKindOf, hasHardcoreExperience,
    SELF_STUDY_CATALOG, selfStudyFor, buildColdStartCourseworkGuide, extractHardGateObject,
    assessExtractedTextQuality, extractFilenameHints, inferEntryJobFamilyAndSkills,
    EMPLOYMENT_SCHEMA_VERSION, MATCH_VERSION, TAXONOMY_VERSION, MATCH_WEIGHTS, DEGREE_LABEL, ELIGIBILITY_LABEL, LINK_LABEL, STATUS_LABELS,
    INTEL_RANK_VERSION, peerBaselineOfProfile, rankExperienceIntel, buildWeeklyDigest, experiencesForPath, experiencesForJob,
    coursesOfMajor, skillName, courseName, rankPercent, pathPriority,
    djb2, snapshotHash, checkUpdate, majorOf, resolveCourseId, ccProfileFromState, gradYearFromGrade, PATH_MAP,
  };
})();
