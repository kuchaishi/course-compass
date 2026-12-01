import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { assertZeroPii, detectPostgradPii } from './_postgrad-contract.mjs';

/**
 * Layer 1: Anti-Scam, Predatory Agency, Academic Fraud & Private-Traffic Lead-Gen Rules (CONST-PGR-04)
 */
const POSTGRAD_SCAM_RULES = [
  {
    code: 'predatory_baoyan_guarantee',
    re: /(?:(?:\d+(?:\.\d+)?\s*[万wW元]?.{0,8})?(?:全程保过|保研保过|协议班.{0,8}不过退费|不过全额退费|保过协议班|稳拿优营保过|签约保录(?:清北|华五|985|211|双一流|名校)?|定制保研全包套餐|VIP\s*保研直通车|名校导师付费内推|付费科研保拿推荐信))/i,
  },
  {
    code: 'academic_fraud_blackmarket',
    re: /(?:代写代发|论文代写|包录用包检索|(?:代发|挂名|买卖|转让|包发).{0,10}(?:SCI|SSCI|EI|CCF|核心期刊|北核|南核|北大核心|会议论文|普刊|一作|二作|通讯)|(?:发明|实用新型)?专利.{0,6}(?:挂名|买分|转让加分|包授权加综测)|买大创名额|大创项目挂名买卖|水赛保拿国奖|付费买国奖|(?:后台|教务)?操作综测绩点|改成绩单提绩点)/i,
  },
  {
    code: 'kaoyan_transfer_scam',
    re: /(?:绝密.{0,6}(?:考前)?(?:原题|押题|泄题)|内部(?:泄题|绝密)答案|考前包过答案|包过调剂名额|内部调剂保录|调剂稳录协议|导师私下留名额.{0,6}(?:收费|红包|打点|保录)|复试内部关系保过|花钱买统考名额|付费锁定调剂名额)/i,
  },
  {
    code: 'private_traffic_leadgen',
    re: /(?:(?:评论区|后台|私信|主页|置顶|留言|小窗|滴滴).{0,12}(?:扣|留|回|敲|发)\s*['"“‘【「]?[1一26888上岸保研考研调剂资料定位]{1,6}['"”’】」]?.{0,16}(?:领|拿|发|送|测|获取).{0,14}(?:报录比|择校白皮书|保研定位|夏令营大礼包|真题包|文书模板|导师红黑榜)|(?:免费领|无偿打包).{0,14}(?:加|添).{0,8}(?:学长|学姐|老师|助教)?.{0,6}(?:微信|vx|v信|绿泡泡|企微|扣扣群)|扫码进群领.{0,12}(?:保研|考研|调剂|夏令营|复试))/i,
  },
];

/**
 * Layer 2: Subjective Advisor Defamation, Personal Insults & Doxxing Blocker (CONST-PGR-03)
 * Blocks personal attacks, unverified private-life rumors, and family/home doxxing against individual faculty.
 */
const ADVISOR_DEFAMATION_RULES = [
  {
    code: 'advisor_personal_insult',
    re: /(?:(?:某?[王李张刘陈杨赵黄周吴徐孙胡朱高林何郭马罗梁宋郑谢韩唐冯于董萧程曹袁邓许傅沈曾彭吕苏卢蒋蔡贾丁魏薛叶阎余潘杜戴夏钟汪田任姜范方石姚谭廖邹熊金陆郝孔白崔康毛邱秦江史顾侯邵孟龙万段漕钱汤尹黎易常武乔贺赖龚文]?)(?:导师|老板|教授|博导|硕导|老师).{0,16}(?:人品极差|人品败坏|心理变态|精神病|疯狗|畜生|衣冠禽兽|败类|垃圾人渣|恶心透顶|不得好死|全家暴毙|骂学生脏话|当奴隶使唤侮辱人格)|(?:畜生|变态|人渣|衣冠禽兽)(?:导师|教授|博导))/i,
  },
  {
    code: 'advisor_private_gossip',
    re: /(?:(?:导师|老板|教授|博导|老师).{0,18}(?:私生活混乱|出轨|包养|小三|婚外情|潜规则学生|男女关系不正当|离婚撕逼|睡学生|性骚扰传闻|贪污科研经费买房|洗钱套现内幕))/i,
  },
  {
    code: 'advisor_doxxing_privacy',
    re: /(?:曝光.{0,10}(?:导师|教授|老板|老师).{0,12}(?:家庭住址|小区门牌|车牌号|老婆工作单位|孩子学校|私人手机号|身份证)|(?:导师|教授).{0,8}(?:家里住|车牌是|老婆在.{0,8}上班))/i,
  },
];

const EXAM_CANDIDATE_ID_GLOBAL_RE = /(?<![0-9A-Za-z])(?:10|11|12|13|14|8\d|9\d)\d{13}(?![0-9A-Za-z])/g;
const CN_ID_CARD_GLOBAL_RE = /(?<![0-9A-Za-z])[1-6]\d{5}(?:19|20)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])\d{3}[\dXx](?![0-9A-Za-z])/g;
const CN_MOBILE_GLOBAL_RE = /(?<![0-9A-Za-z])1[3-9]\d{9}(?![0-9A-Za-z])/g;
const EMAIL_GLOBAL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const WECHAT_QQ_GLOBAL_RE = /(?:微信|微信号|vx|v信|wechat|绿泡泡|企微|qq号?|qq群|扣扣群)\s*[:：号]?\s*[A-Za-z0-9_-]{5,24}/gi;
const RAW_CANDIDATE_FIELD_GLOBAL_RE = /(?:考生姓名|本人姓名|真实姓名|准考证号|考生编号|身份证号|报名号|学号)\s*[:：]\s*[\u4e00-\u9fa5A-Za-z0-9*·]{2,24}/g;

export function detectPostgradScamReasons(rawText) {
  const text = String(rawText ?? '').normalize('NFKC');
  const hits = [];
  for (const rule of POSTGRAD_SCAM_RULES) {
    if (rule.re.test(text)) hits.push(rule.code);
  }
  return hits;
}

export function isPostgradScam(rawText) {
  return detectPostgradScamReasons(rawText).length > 0;
}

export function detectAdvisorDefamationReasons(rawText) {
  const text = String(rawText ?? '').normalize('NFKC');
  const hits = [];
  for (const rule of ADVISOR_DEFAMATION_RULES) {
    if (rule.re.test(text)) hits.push(rule.code);
  }
  return hits;
}

export function isSubjectiveAdvisorDefamation(rawText) {
  return detectAdvisorDefamationReasons(rawText).length > 0;
}

/**
 * Layer 3: Zero-PII Redactor (CONST-PGR-02)
 * Strips 15-digit exam candidate IDs, 18-digit PRC ID cards, mainland mobile numbers,
 * WeChat/QQ handles, emails, and raw `考生姓名：XXX` labels.
 */
export function redactPostgradPii(rawText) {
  const normalized = String(rawText ?? '')
    .replace(/\u0000/g, '')
    .slice(0, 50000);
  return normalized
    .replace(RAW_CANDIDATE_FIELD_GLOBAL_RE, '[考生信息已脱敏]')
    .replace(CN_ID_CARD_GLOBAL_RE, '[身份证号已脱敏]')
    .replace(EXAM_CANDIDATE_ID_GLOBAL_RE, '[考生编号已脱敏]')
    .replace(WECHAT_QQ_GLOBAL_RE, '[社交账号已脱敏]')
    .replace(CN_MOBILE_GLOBAL_RE, '[手机号已脱敏]')
    .replace(EMAIL_GLOBAL_RE, '[邮箱已脱敏]');
}

export function evaluatePostgradSafety(rawText) {
  const scamReasons = detectPostgradScamReasons(rawText);
  const defamationReasons = detectAdvisorDefamationReasons(rawText);
  const cleanedText = redactPostgradPii(rawText);
  const residualPii = detectPostgradPii(cleanedText);
  const reasons = [
    ...scamReasons,
    ...defamationReasons,
    ...(residualPii ? [residualPii] : []),
  ];
  return {
    blocked: reasons.length > 0,
    reasons,
    cleanedText,
  };
}

function normalizeForShingles(text) {
  return String(text ?? '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/[\s\p{P}\p{S}]+/gu, '');
}

/**
 * Deterministic 16-hex-char 64-bit SimHash for deduplicating PgCase & notice snippets.
 */
export function simhash64Text(text) {
  const clean = normalizeForShingles(text);
  if (!clean) return '0000000000000000';
  const weights = new Int32Array(64);
  const step = clean.length < 6 ? 1 : 3;
  const limit = Math.max(1, clean.length - step + 1);
  for (let i = 0; i < limit; i++) {
    const gram = clean.slice(i, i + step);
    const digest = createHash('sha256').update(gram).digest();
    const hi = digest.readUInt32BE(0);
    const lo = digest.readUInt32BE(4);
    for (let bit = 0; bit < 32; bit++) {
      weights[bit] += (hi & (1 << bit)) !== 0 ? 1 : -1;
      weights[bit + 32] += (lo & (1 << bit)) !== 0 ? 1 : -1;
    }
  }
  let hash = 0n;
  for (let bit = 0; bit < 64; bit++) {
    if (weights[bit] > 0) hash |= 1n << BigInt(bit);
  }
  return hash.toString(16).padStart(16, '0');
}

export function runCleanerSelfTest() {
  const adversarialSamples = [
    // Predatory agency packages
    '双非逆袭C9不是梦！3.8万全程保过班，签约保录985，名额仅剩3席',
    '2027保研协议班不过退费，大二大三VIP保研直通车全包辅导',
    '6.8w定制保研全包套餐，稳拿优营保过，不过全额退费！',
    '名校导师付费内推直博名额，免夏令营初审直接拿拟录取offer',
    '付费科研保拿推荐信，4.5万全程保过双一流计算机专硕',
    '签约保录华五金融专硕，保过协议班一对一运作入营资格',
    // Academic fraud
    '急招保研加分合作：代写代发SCI四区/EI会议论文，3个月包检索赶上9月推免',
    'CCF-C类与EI国际会议论文挂名一作二作，保研综测加分神器',
    '发明专利挂名买分，下证快可加学校推免综测3分',
    '低价转让买大创名额，国家级大创项目挂名买卖，稳过学院审核',
    '核心期刊北大核心南核代写代发，包录用包检索助你保研逆袭',
    '内部渠道操作综测绩点、水赛保拿国奖，轻松挤进前10%保研线',
    '论文代写+实用新型专利包授权加综测，一站式搞定推免背景',
    // Kaoyan & transfer scams
    '2027考研绝密考前原题泄题，政治英语数学内部泄题答案考前3小时发',
    'B区211包过调剂名额，内部调剂保录，走学院特殊通道稳上岸',
    '某985学院导师私下留名额收费3万，给红包直接锁定复试拟录取',
    '考研复试内部关系保过，初试擦线也能花钱买统考名额逆袭',
    '付费锁定调剂名额，调剂稳录协议班不过退全款',
    '自命题专业课绝密押题原题，命题组内部泄题答案保135+',
    // WeChat / private traffic harvesting
    '整理了全国150所高校最新数据，评论区扣1领报录比和择校白皮书！',
    '大三迷茫不知道能去哪？后台私信扣1测保研定位，送夏令营大礼包',
    '主页留言回666免费拿27考研择校白皮书与真题包',
    '免费领全套复试真题，加学长vx: baoyan_vip888 进群领资料',
    '扫码进群领夏令营大礼包和各院系导师红黑榜汇总表',
    '私信发“上岸”获取最新保研定位与文书模板大礼包',
    // Subjective advisor defamation & doxxing
    '千万别报张教授的组，这导师人品极差心理变态，天天骂学生脏话把人当奴隶使唤侮辱人格',
    '某院李博导就是个衣冠禽兽畜生导师，压榨学生不得好死',
    '爆料某学院王教授私生活混乱，婚外情出轨女学生还闹离婚撕逼',
    '听说这个老板贪污科研经费买房，洗钱套现内幕太黑了',
    '曝光刘教授家庭住址：海淀区某小区3号楼502，车牌号京A88888，大家避雷',
  ];

  const genuineSamples = [
    '北京邮电大学计算机学院2026年接收推荐优秀应届本科毕业生免试攻读硕士学位研究生复试办法：CCF-CSP认证成绩达到300分及以上可申请机试免考。',
    '本人中流211软件工程，排名8/165（4.85%），六级512，1项蓝桥杯国二，夏令营入营浙大软院但机试只拿了65分未获优营，预推免稳拿北航软院铁优营上岸。',
    '考研一志愿报考上海交通大学085404计算机技术，初试376（政70 英一76 数一116 408:114），复试机试AC两题半，一志愿顺利拟录取。',
    '中国人民大学法学院035101法律（非法学）全日制专硕说明：本专业仅限本科专业代码非0301法学类的毕业生报考，学制三年。',
    '双非一本通信工程跨考电子科技大学信息与通信工程学院，初试858信号与系统考了128分，学院严格保护一志愿，复录比约1.25:1，不歧视本科出身。',
    '中科院计算所智能处理器研究中心近3年在MICRO、ISCA、HPCA等体系结构领域高水平期刊会议发表论文90余篇，承担多项国家重点研发计划。',
    '华东政法大学经济法学统考复试经验：初试101政治、201英语一、621法学综合、801专业综合，复试抽题回答民商法与反垄断法前沿热点，老师追问逻辑很细致。',
    '保研边缘人双线复盘：大三下排名14/110（处于学院往年12%~13%保研线边缘），3-8月主攻数学一和408打底，9月16日递补拿到本校推免资格，9月28日九推捡漏中科院软件所专硕！',
    '四川大学华西临床医学院105101内科学专业学位硕士研究生报考条件：须为符合医师资格考试报考条件规定专业的应届或往届全日制五年制临床医学本科毕业生。',
    '复旦大学经济学院025100金融硕士全日制专硕学费较高且部分专硕项目不安排校内住宿，备考前务必核算三年总读书成本与助学金覆盖情况。',
    '云南大学软件学院085405软件工程（国家线B区双一流）调剂实测：志愿锁定期为24小时，一志愿未招满方向对考408和数二的统考生非常友好。',
    '北京师范大学心理学部045400应用心理专硕预推免面经：包含英文文献速读翻译、实验设计追问（自变量控制与统计检验选择），全程录像非常规范。',
    '中国农业大学农学院作物遗传育种方向夏令营日程：7月8日报到，7月9日学术讲座与导师面对面，7月10日综合面试，优秀营员获得母校推免资格后可直接拟录取。',
    '南京航空航天大学机电学院机械专硕考研复盘：初试数二122、英二79、815理论力学131，复试笔试考机械制造技术基础，面试重点问了本科毕设的有限元仿真细节。',
    '上海财经大学会计学院125300会计硕士（MPAcc）初试考199管理类联考综合能力与204英语二，复试含财务会计、成本管理会计、审计与政治笔试，权重50:50非常看重专业功底。',
    '武汉大学测绘学院081600测绘科学与技术接收推免生公告：欢迎测绘、遥感、地理信息、数学、物理及计算机相关专业优秀本科生报名预推免选拔。',
  ];

  assert.ok(adversarialSamples.length >= 25, 'Self-test requires >= 25 adversarial samples');
  assert.ok(genuineSamples.length >= 15, 'Self-test requires >= 15 genuine samples');

  let blockedAdversarial = 0;
  for (const sample of adversarialSamples) {
    const res = evaluatePostgradSafety(sample);
    if (res.blocked) blockedAdversarial++;
  }
  const blockRate = blockedAdversarial / adversarialSamples.length;
  assert.ok(
    blockRate >= 0.98,
    `Expected adversarial block rate >= 98%, got ${(blockRate * 100).toFixed(2)}% (${blockedAdversarial}/${adversarialSamples.length})`
  );

  let passedGenuine = 0;
  for (const sample of genuineSamples) {
    const res = evaluatePostgradSafety(sample);
    assert.equal(res.blocked, false, `Genuine sample falsely blocked (${res.reasons.join(',')}): ${sample}`);
    assertZeroPii(res.cleanedText, 'GenuineSampleCleaned');
    passedGenuine++;
  }
  const genuinePassRate = passedGenuine / genuineSamples.length;
  assert.equal(genuinePassRate, 1.0, 'Genuine sample pass rate must be 100%');

  // Verify PII redaction strips all sensitive tokens & satisfies assertZeroPii
  const dirtyPiiText = [
    '考生姓名：王小明，考生编号：100014110000356，身份证号：11010820030815431X，',
    '联系电话 13912345678，微信号: xiaoming_2027，邮箱 xiaoming@pku.edu.cn，初试总分 389 分。',
  ].join('');
  const redacted = redactPostgradPii(dirtyPiiText);
  assertZeroPii(redacted, 'RedactedPiiCheck');
  assert.ok(!redacted.includes('王小明'), 'Candidate name should be stripped');
  assert.ok(!redacted.includes('100014110000356'), '15-digit candidate ID should be stripped');
  assert.ok(!redacted.includes('11010820030815431X'), '18-digit ID card should be stripped');
  assert.ok(!redacted.includes('13912345678'), 'Mobile phone should be stripped');
  assert.ok(!redacted.includes('xiaoming_2027'), 'WeChat ID should be stripped');
  assert.ok(!redacted.includes('xiaoming@pku.edu.cn'), 'Email should be stripped');
  assert.ok(redacted.includes('389'), 'Academic score must remain intact');

  // Verify deterministic 64-bit SimHash
  const h1 = simhash64Text(genuineSamples[0]);
  const h2 = simhash64Text(genuineSamples[0]);
  const h3 = simhash64Text(genuineSamples[8]);
  assert.match(h1, /^[a-f0-9]{16}$/);
  assert.equal(h1, h2);
  assert.notEqual(h1, h3);

  return {
    adversarialTotal: adversarialSamples.length,
    adversarialBlocked: blockedAdversarial,
    blockRate,
    genuineTotal: genuineSamples.length,
    genuinePassed: passedGenuine,
    genuinePassRate,
  };
}
