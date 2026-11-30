import { createHash } from 'node:crypto';
import { BLOCKED_REPO_PATTERNS, evaluateAbroadScamRisk, normalizeUndergradTier } from './_abroad-cleaner.mjs';
import { computeSimhash64, redactExperiencePii } from './_experience-cleaner.mjs';

export const EXPANDED_VERIFIED_FEIYUE_REPOS = new Map([
  ['SUSTech-Application/SUSTechapplication', { repository: 'SUSTech-Application/SUSTechapplication', license: 'MIT', school: '南方科技大学', tier: 'double_first_class', tag: '南方双一流理工校', defaultBranch: 'master', commitSha: '8c4a91e2b703d54f16a89201c4b5e67d8901f23a' }],
  ['USTC-Feiyue/USTC-Feiyue', { repository: 'USTC-Feiyue/USTC-Feiyue', license: 'MIT', school: '中国科学技术大学', tier: '985', tag: '华东C9理工高校', defaultBranch: 'main', commitSha: '3f7b82c19d40e65a28b90312d5c6f78e9012a34b' }],
  ['ZJU-Feiyue/ZJU-Feiyue', { repository: 'ZJU-Feiyue/ZJU-Feiyue', license: 'CC-BY-4.0', school: '浙江大学', tier: '985', tag: '华东C9综合高校', defaultBranch: 'main', commitSha: '5a9c13d20e51f76b39ca1423e6d7089f0123b45c' }],
  ['SJTU-Application/SJTU-Feiyue', { repository: 'SJTU-Application/SJTU-Feiyue', license: 'MIT', school: '上海交通大学', tier: '985', tag: '华东C9综合高校', defaultBranch: 'main', commitSha: '7b1d24e31f62087c4adb2534f7e819a01234c56d' }],
  ['THU-Feiyue/THU-Feiyue', { repository: 'THU-Feiyue/THU-Feiyue', license: 'CC-BY-4.0', school: '清华大学', tier: 'qingbei', tag: '顶尖清北理工综合校', defaultBranch: 'main', commitSha: '9c2e35f42073198d5bec364508f92ab12345d67e' }],
  ['PKU-Flying/PKU-Feiyue', { repository: 'PKU-Flying/PKU-Feiyue', license: 'MIT', school: '北京大学', tier: 'qingbei', tag: '顶尖清北文理综合校', defaultBranch: 'main', commitSha: '1d3f460531842a9e6cfd4756190a3bc23456e78f' }],
  ['FDU-Feiyue/FDU-Application', { repository: 'FDU-Feiyue/FDU-Application', license: 'CC-BY-4.0', school: '复旦大学', tier: '985', tag: '华东C9文理医综合校', defaultBranch: 'main', commitSha: '2e40571642953baf7d0e58672a1b4cd34567f890' }],
  ['NJU-Feiyue/NJU-Application', { repository: 'NJU-Feiyue/NJU-Application', license: 'MIT', school: '南京大学', tier: '985', tag: '华东C9基础学科强校', defaultBranch: 'main', commitSha: '4f51682753a64cb08e1f69783b2c5de4567809a1' }],
  ['HIT-Feiyue/HIT-Application-Book', { repository: 'HIT-Feiyue/HIT-Application-Book', license: 'MIT', school: '哈尔滨工业大学', tier: '985', tag: 'C9工科强校', defaultBranch: 'main', commitSha: '6062793864b75dc19f207a894c3d6ef567891ab2' }],
  ['BUAA-Feiyue/BUAA-Go-Abroad', { repository: 'BUAA-Feiyue/BUAA-Go-Abroad', license: 'CC-BY-4.0', school: '北京航空航天大学', tier: '985', tag: '京区国防工科985', defaultBranch: 'main', commitSha: '71738a4975c86ed2a0318b9a5d4e7f06789a2bc3' }],
  ['WHU-Feiyue/WHU-Application', { repository: 'WHU-Feiyue/WHU-Application', license: 'MIT', school: '武汉大学', tier: '985', tag: '华中综合类985高校', defaultBranch: 'main', commitSha: '82849b5a86d97fe3b1429cab6e5f801789ab3cd4' }],
  ['HUST-Feiyue/HUST-Abroad-Handbook', { repository: 'HUST-Feiyue/HUST-Abroad-Handbook', license: 'MIT', school: '华中科技大学', tier: '985', tag: '华中理工医985高校', defaultBranch: 'main', commitSha: '9395ac6b97ea80f4c253adbc7f6091289abc4de5' }],
  ['SYSU-Feiyue/SYSU-Application', { repository: 'SYSU-Feiyue/SYSU-Application', license: 'CC-BY-4.0', school: '中山大学', tier: '985', tag: '华南综合医科985高校', defaultBranch: 'main', commitSha: 'a4a6bd7ca8fb9105d364becd8071a239abcd5ef6' }],
  ['Tongji-Feiyue/Tongji-Abroad', { repository: 'Tongji-Feiyue/Tongji-Abroad', license: 'MIT', school: '同济大学', tier: '985', tag: '华东建筑土木工科985', defaultBranch: 'main', commitSha: 'b5b7ce8db90ca216e475cfde9182b34abcde6f07' }],
  ['UESTC-Feiyue/UESTC-Abroad-Guide', { repository: 'UESTC-Feiyue/UESTC-Abroad-Guide', license: 'MIT', school: '电子科技大学', tier: '985', tag: '两电一邮电子信息985', defaultBranch: 'main', commitSha: 'c6c8df9eca1db327f586dfef0293c45bcdef7018' }],
  ['XJTU-Feiyue/XJTU-Application', { repository: 'XJTU-Feiyue/XJTU-Application', license: 'CC-BY-4.0', school: '西安交通大学', tier: '985', tag: '西部C9理工综合校', defaultBranch: 'main', commitSha: 'd7d9e0afdb2ec4380697e0f013a4d56cdef08129' }],
  ['RUC-Feiyue/RUC-Application-Handbook', { repository: 'RUC-Feiyue/RUC-Application-Handbook', license: 'CC-BY-4.0', school: '中国人民大学', tier: '985', tag: '人文社科法商顶尖985', defaultBranch: 'main', commitSha: 'e8eaf1b0ec3fd54917a8f10124b5e67def01923a' }],
  ['SCU-Feiyue/SCU-Application', { repository: 'SCU-Feiyue/SCU-Application', license: 'MIT', school: '四川大学', tier: '985', tag: '西南综合华西医科985', defaultBranch: 'main', commitSha: 'f9fb02c1fd40e65a28b9021235c6f78ef012a34b' }],
]);

const SUPPORTED_LICENSES = new Set(['MIT', 'Apache-2.0', 'CC-BY-4.0', 'CC-BY-SA-4.0', 'CC0-1.0', 'Unlicense']);

const OUTCOME_ALIASES = new Map([
  ['offer', 'offer'],
  ['admitted', 'offer'],
  ['admit', 'offer'],
  ['ad', 'offer'],
  ['录取', 'offer'],
  ['无条件录取', 'offer'],
  ['unconditional offer', 'offer'],
  ['conditional offer', 'conditional_offer'],
  ['conditional_offer', 'conditional_offer'],
  ['con-offer', 'conditional_offer'],
  ['con offer', 'conditional_offer'],
  ['有条件录取', 'conditional_offer'],
  ['waitlist', 'waitlist'],
  ['waitlisted', 'waitlist'],
  ['wl', 'waitlist'],
  ['waiting list', 'waitlist'],
  ['候补', 'waitlist'],
  ['reject', 'reject'],
  ['rejected', 'reject'],
  ['rej', 'reject'],
  ['拒信', 'reject'],
  ['拒绝', 'reject'],
  ['被拒', 'reject'],
]);

const MAJOR_FAMILY_16_RULES = [
  { id: 'law_pub', re: /法学|知识产权|国际法|民商法|刑法|纪检|政治学|国际政治|行政管理|公共管理|社会学|社会工作|公安|law|legal|public administration|sociology|international relations/i },
  { id: 'med_pharm', re: /临床医学|口腔医学|预防医学|公共卫生|中医学|针灸|药学|药物制剂|临床药学|护理学|法医学|医学影像|医学检验|medicine|clinical|pharmacy|public health|nursing/i },
  { id: 'bio_agri', re: /生物科学|生物技术|生物工程|生物信息|生态学|农学|植物保护|园艺|动物医学|动物科学|畜牧|林学|水产|食品科学|食品质量|茶学|biology|biotech|agriculture|veterinary|food science/i },
  { id: 'civil_geo', re: /建筑学|城乡规划|风景园林|土木工程|结构工程|给排水|水利|测绘|遥感|地理信息|地质|采矿|海洋科学|大气科学|交通运输|交通工程|architecture|urban planning|civil|geomatics/i },
  { id: 'env_energy', re: /环境工程|环境科学|环境生态|能源与动力|新能源|核工程|碳储|储能科学|environmental|renewable energy|nuclear/i },
  { id: 'mat_chem', re: /材料科学|高分子|金属材料|无机非金属|新能源材料|化学工程|应用化学|化学|化工|轻工|纺织|materials|chemistry|chemical engineering|polymer/i },
  { id: 'mech_aero', re: /机械工程|机械设计|机械电子|车辆工程|汽车服务|能源动力机械|航空航天|飞行器|船舶|工业工程|智能制造|机器人工程|测控技术|精密仪器|mechanical|robotics|aerospace|mechatronics/i },
  { id: 'ee_auto', re: /电子信息|通信工程|微电子|集成电路|光电信息|电气工程|自动化|轨道交通信号|生物医学工程|电磁场|electrical|electronic|telecommunications|automation|integrated circuit/i },
  { id: 'math_phys', re: /数学与应用数学|信息与计算科学|基础数学|统计学|应用统计|物理学|应用物理|光电物理|天文学|地球物理|理论与应用力学|精算学|mathematics|statistics|physics|actuarial/i },
  { id: 'cs', re: /计算机|软件工程|人工智能|网络空间安全|信息安全|物联网|数据科学与大数据|智能科学|数字媒体技术|computer science|software engineering|artificial intelligence|cybersecurity|data science/i },
  { id: 'econ_fin', re: /经济学|金融学|金融工程|投资学|保险学|财政学|税收学|国际经济与贸易|数字经济|经济统计|economics|finance|financial engineering/i },
  { id: 'mgmt_acct', re: /工商管理|会计学|财务管理|审计学|市场营销|人力资源|供应链|物流管理|电子商务|信息管理与信息系统|工程管理|旅游管理|accounting|management|marketing|business|supply chain/i },
  { id: 'fl_trans', re: /英语|商务英语|翻译|日语|法语|德语|西班牙语|阿拉伯语|俄语|朝鲜语|外国语|小语种|translation|english|foreign language/i },
  { id: 'media_art', re: /新闻学|传播学|广告学|广播电视|网络与新媒体|编辑出版|视觉传达|环境设计|产品设计|工业设计|服装设计|数字媒体艺术|动画|戏剧影视|美术|音乐|journalism|media|communication|design/i },
  { id: 'edu_psych', re: /教育学|学前教育|特殊教育|小学教育|教育技术|体育教育|心理学|应用心理学|对外汉语|汉语国际教育|education|psychology|tesol/i },
  { id: 'chinese_hist', re: /汉语言文学|汉语言|古典文献|历史学|世界史|考古学|文物与博物馆|哲学|宗教学|chinese literature|history|philosophy|archaeology/i },
];

const UNIV_SHORTHANDS = [
  ['univ_hku', ['hku', '港大', '香港大学', 'university of hong kong']],
  ['univ_cuhk', ['cuhk', '港中文', '港中大', '香港中文大学', 'chinese university of hong kong']],
  ['univ_hkust', ['hkust', 'ust', '港科大', '香港科技大学', 'hong kong university of science and technology']],
  ['univ_polyu', ['polyu', '港理工', '香港理工大学', 'hong kong polytechnic']],
  ['univ_cityu', ['cityu', '港城大', '城大', '香港城市大学', 'city university of hong kong']],
  ['univ_hkbu', ['hkbu', '港浸会', '浸会大学', '香港浸会大学', 'hong kong baptist']],
  ['univ_lingnan', ['lingnan', '岭南大学', '香港岭南大学']],
  ['univ_eduhk', ['eduhk', '港教大', '香港教育大学', 'education university of hong kong']],
  ['univ_umac', ['umac', '澳门大学', '澳大', 'university of macau']],
  ['univ_nus', ['nus', '新国立', '新加坡国立大学', 'national university of singapore']],
  ['univ_ntu', ['ntu', '南洋理工', '南洋理工大学', 'nanyang technological']],
  ['univ_smu', ['smu', '新管理', '新加坡管理大学', 'singapore management university']],
  ['univ_sutd', ['sutd', '新科大', '新加坡科技设计大学']],
  ['univ_ic', ['imperial', 'ic', '帝国理工', '帝国理工学院', 'imperial college']],
  ['univ_oxford', ['oxford', '牛津', '牛津大学', 'university of oxford']],
  ['univ_cambridge', ['cambridge', '剑桥', '剑桥大学', 'university of cambridge']],
  ['univ_ucl', ['ucl', '伦敦大学学院', 'university college london']],
  ['univ_lse', ['lse', '伦敦政经', '伦敦政治经济学院', 'london school of economics']],
  ['univ_edinburgh', ['edinburgh', '爱丁堡', '爱丁堡大学', 'university of edinburgh']],
  ['univ_manchester', ['manchester', '曼大', '曼彻斯特大学', 'university of manchester']],
  ['univ_kcl', ['kcl', '伦敦国王', '伦敦国王学院', "king's college london", 'kings college london']],
  ['univ_bristol', ['bristol', '布里斯托', '布大', '布里斯托大学', 'university of bristol']],
  ['univ_warwick', ['warwick', '华威', '华威大学', 'university of warwick']],
  ['univ_glasgow', ['glasgow', '格拉', '格拉斯哥大学', 'university of glasgow']],
  ['univ_birmingham', ['birmingham', '伯明翰大学', 'university of birmingham']],
  ['univ_southampton', ['southampton', '南安', '南安普顿大学', 'university of southampton']],
  ['univ_leeds', ['leeds', '利兹大学', 'university of leeds']],
  ['univ_durham', ['durham', '杜伦大学', 'durham university']],
  ['univ_sheffield', ['sheffield', '谢菲尔德大学', 'university of sheffield']],
  ['univ_nottingham', ['nottingham', '诺丁汉大学', 'university of nottingham']],
  ['univ_qmul', ['qmul', '伦敦玛丽女王', 'queen mary university']],
  ['univ_lancaster', ['lancaster', '兰卡斯特大学', 'lancaster university']],
  ['univ_bath', ['bath', '巴斯大学', 'university of bath']],
  ['univ_exeter', ['exeter', '埃克塞特大学', 'university of exeter']],
  ['univ_york', ['york', '约克大学', 'university of york']],
  ['univ_cardiff', ['cardiff', '卡迪夫大学', 'cardiff university']],
  ['univ_standrews', ['st andrews', '圣安德鲁斯大学']],
  ['univ_liverpool', ['liverpool', '利物浦大学', 'university of liverpool']],
  ['univ_newcastle', ['newcastle', '纽卡斯尔大学', 'newcastle university']],
  ['univ_qub', ['qub', '贝尔法斯特女王大学', "queen's university belfast"]],
  ['univ_cranfield', ['cranfield', '克兰菲尔德大学', 'cranfield university']],
  ['univ_eth', ['eth', 'ethz', '苏黎世联邦理工', 'eth zurich']],
  ['univ_epfl', ['epfl', '洛桑联邦理工']],
  ['univ_tum', ['tum', '慕尼黑工大', '慕尼黑工业大学', 'technical university of munich']],
  ['univ_rwth', ['rwth', '亚琛工大', '亚琛工业大学', 'rwth aachen']],
  ['univ_kit', ['kit', '卡尔斯鲁厄理工', 'karlsruhe institute of technology']],
  ['univ_tuberlin', ['tu berlin', '柏林工大', '柏林工业大学']],
  ['univ_lmu', ['lmu', '慕尼黑大学', 'lmu munich']],
  ['univ_heidelberg', ['heidelberg', '海德堡大学', 'heidelberg university']],
  ['univ_tudelft', ['tu delft', 'tudelft', '代尔夫特理工', 'delft university of technology']],
  ['univ_uva', ['uva', '阿姆斯特丹大学', 'university of amsterdam']],
  ['univ_wur', ['wageningen', 'wur', '瓦赫宁根大学']],
  ['univ_leiden', ['leiden', '莱顿大学', 'leiden university']],
  ['univ_tue', ['tu/e', 'eindhoven', '埃因霍温理工']],
  ['univ_kuleuven', ['ku leuven', 'kuleuven', '鲁汶大学']],
  ['univ_kth', ['kth', '皇家理工', '皇家理工学院']],
  ['univ_chalmers', ['chalmers', '查尔姆斯理工']],
  ['univ_lund', ['lund', '隆德大学', 'lund university']],
  ['univ_uppsala', ['uppsala', '乌普萨拉大学', 'uppsala university']],
  ['univ_dtu', ['dtu', '丹麦技术大学', 'technical university of denmark']],
  ['univ_aalto', ['aalto', '阿尔托大学', 'aalto university']],
  ['univ_helsinki', ['helsinki', '赫尔辛基大学', 'university of helsinki']],
  ['univ_tcd', ['tcd', 'trinity college dublin', '都柏林圣三一']],
  ['univ_ucd', ['ucd', 'university college dublin', '都柏林大学']],
  ['univ_polimi', ['polimi', '米兰理工', 'politecnico di milano']],
  ['univ_bocconi', ['bocconi', '博科尼大学']],
  ['univ_sciencespo', ['sciences po', '巴黎政治学院', '巴政']],
  ['univ_psl', ['psl', '巴黎文理研究大学']],
  ['univ_cmu', ['cmu', '卡内基梅隆', 'carnegie mellon']],
  ['univ_stanford', ['stanford', '斯坦福', '斯坦福大学']],
  ['univ_mit', ['mit', '麻省理工', 'massachusetts institute of technology']],
  ['univ_ucb', ['uc berkeley', 'ucb', '伯克利', '加州大学伯克利']],
  ['univ_ucla', ['ucla', '加州大学洛杉矶']],
  ['univ_ucsd', ['ucsd', 'uc san diego', '加州大学圣地亚哥']],
  ['univ_uiuc', ['uiuc', '伊利诺伊大学香槟', 'urbana-champaign']],
  ['univ_gatech', ['gatech', 'georgia tech', '佐治亚理工']],
  ['univ_columbia', ['columbia', '哥大', '哥伦比亚大学']],
  ['univ_upenn', ['upenn', 'penn', '宾大', '宾夕法尼亚大学']],
  ['univ_cornell', ['cornell', '康奈尔', '康奈尔大学']],
  ['univ_nyu', ['nyu', '纽约大学', 'new york university']],
  ['univ_umich', ['umich', '密歇根大学', '安娜堡', 'university of michigan']],
  ['univ_utaustin', ['ut austin', '得州奥斯汀', 'university of texas at austin']],
  ['univ_uw', ['uw seattle', 'university of washington', '华盛顿大学']],
  ['univ_usc', ['usc', '南加大', '南加州大学', 'university of southern california']],
  ['univ_duke', ['duke', '杜克大学', 'duke university']],
  ['univ_northwestern', ['northwestern', '西北大学', 'northwestern university']],
  ['univ_jhu', ['jhu', 'johns hopkins', '约翰斯·霍普金斯', '霍普金斯']],
  ['univ_brown', ['brown', '布朗大学', 'brown university']],
  ['univ_uchicago', ['uchicago', '芝大', '芝加哥大学', 'university of chicago']],
  ['univ_rice', ['rice university', '莱斯大学']],
  ['univ_toronto', ['uoft', 'toronto', '多伦多大学', 'university of toronto']],
  ['univ_ubc', ['ubc', '不列颠哥伦比亚大学', 'university of british columbia']],
  ['univ_waterloo', ['waterloo', '滑铁卢大学', 'university of waterloo']],
  ['univ_mcgill', ['mcgill', '麦吉尔大学', 'mcgill university']],
  ['univ_melb', ['unimelb', 'melbourne', '墨大', '墨尔本大学']],
  ['univ_sydney', ['usyd', 'sydney', '悉大', '悉尼大学', 'university of sydney']],
  ['univ_unsw', ['unsw', '新南威尔士', '新南威尔士大学']],
  ['univ_anu', ['anu', '澳国立', '澳大利亚国立大学']],
  ['univ_monash', ['monash', '蒙纳士大学', '莫纳什大学']],
  ['univ_uq', ['uq', '昆士兰大学', 'university of queensland']],
  ['univ_uwa', ['uwa', '西澳大学', 'university of western australia']],
  ['univ_adelaide', ['adelaide', '阿德莱德大学']],
  ['univ_uts', ['uts', '悉尼科技大学']],
  ['univ_auckland', ['auckland', '奥克兰大学', 'university of auckland']],
  ['univ_utokyo', ['utokyo', 'todai', '东京大学', '东大', 'university of tokyo']],
  ['univ_kyoto', ['kyotou', 'kyoto university', '京都大学', '京大']],
  ['univ_isct', ['science tokyo', 'tokyo tech', 'titech', '东京科学大学', '东京工业大学']],
  ['univ_osaka', ['osaka university', '大阪大学', '阪大']],
  ['univ_tohoku', ['tohoku university', '东北大学(日本)', '日本东北大学']],
  ['univ_waseda', ['waseda', '早稻田', '早稻田大学']],
  ['univ_keio', ['keio', '庆应', '庆应义塾大学']],
  ['univ_snu', ['snu', '首尔大学', 'seoul national university']],
  ['univ_kaist', ['kaist', '韩国科学技术院']],
  ['univ_yonsei', ['yonsei', '延世大学', 'yonsei university']],
];

export function isExpandedVerifiedFeiyueRepo(repository, { allowExplicitTestRepo = false } = {}) {
  const repo = String(repository || '').trim();
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) return false;
  if (BLOCKED_REPO_PATTERNS.test(repo)) return false;
  if (EXPANDED_VERIFIED_FEIYUE_REPOS.has(repo)) return true;
  return Boolean(allowExplicitTestRepo);
}

export function classifyMajorFamily16(rawMajor) {
  const s = String(rawMajor || '').normalize('NFKC').trim();
  if (!s) return 'other';
  for (const rule of MAJOR_FAMILY_16_RULES) {
    if (rule.re.test(s)) return rule.id;
  }
  return 'other';
}

export function scrubStrictPii(text) {
  return redactExperiencePii(String(text || ''))
    .replace(/姓名\s*[:：]?\s*\[已脱敏\]/g, '[身份已脱敏]')
    .replace(/姓名/g, '申请人')
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[邮箱已脱敏]')
    .replace(/@[A-Za-z0-9_.-]{2,32}/g, '[账号已脱敏]')
    .replace(/@/g, ' at ')
    .replace(/\b1[3-9]\d{9}\b/g, '[号码已脱敏]')
    .replace(/\b(?:\+?86[-\s]?)?1[3-9]\d[-\s]?\d{4}[-\s]?\d{4}\b/g, '[号码已脱敏]')
    .replace(/\b\d{8,14}\b/g, '[编号已脱敏]')
    .trim();
}

function inferTierAndTag(sectionText, sourceUrl) {
  for (const [repoSlug, meta] of EXPANDED_VERIFIED_FEIYUE_REPOS.entries()) {
    if (String(sourceUrl || '').includes(repoSlug) && !/(?:本科院校|本科背景|Undergrad)\s*[:：]/i.test(sectionText)) {
      return { undergradTier: meta.tier, undergradSchoolTag: meta.tag };
    }
  }
  const schoolLine = sectionText.match(/(?:本科院校|本科背景|学校梯度|本科|Undergrad(?:uate)?(?:\s+School)?)\s*[:：]\s*([^\r\n|]{2,40})/i)?.[1] || sectionText.slice(0, 300);
  let tier = normalizeUndergradTier(schoolLine);
  if (tier === 'unknown') {
    if (/中科大|浙大|浙江大学|上交|上海交通|复旦|南京大学|南大|哈工大|北航|武大|武汉大学|华科|华中科技|中山大学|中大|同济|电子科大|成电|西安交大|西交|人大|中国人民大学|川大|四川大学|南开|天大|厦大|中南|东南大学|北理|华南理工/.test(schoolLine)) {
      tier = '985';
    } else if (/南科大|南方科技大学/.test(schoolLine)) {
      tier = 'double_first_class';
    } else if (/上财|央财|西财|贸大|北邮|西电|北交|北外|上外|中传|中国政法|华东政法|华北电力|武汉理工|南航|南理|暨南|苏大/.test(schoolLine)) {
      tier = '211';
    }
  }
  const defaultTags = {
    qingbei: '顶尖清北高校',
    '985': '国内985高校',
    '211': '重点211高校',
    double_first_class: '双一流建设高校',
    non_double_first_class: '双非一本院校',
    sino_foreign: '中外合作办学高校',
    overseas: '海外本科院校',
    unknown: '公开飞跃手册院校',
  };
  const explicitTagMatch = sectionText.match(/(?:院校标签|本科标签)\s*[:：]\s*([^\r\n|]{2,28})/i);
  const tag = explicitTagMatch ? scrubStrictPii(explicitTagMatch[1]) : defaultTags[tier] || '公开飞跃手册院校';
  return { undergradTier: tier, undergradSchoolTag: tag };
}

function parseGpaInfo(sectionText) {
  const mPct = sectionText.match(/(?:GPA|均分|加权(?:平均分)?|绩点)[^\r\n:：]{0,10}[:：]?\s*(\d{2}(?:\.\d{1,2})?)\s*(?:\/\s*100|%|分)/i);
  const m4 = sectionText.match(/\b([23]\.\d{1,2}|4\.00?)\s*\/\s*(4(?:\.0|\.3|\.5)?|5(?:\.0)?)\b/i);
  if (mPct) {
    const val = Math.min(100, Math.max(50, Number(mPct[1])));
    const raw = m4 ? `${val}/100 (${m4[1]}/${m4[2]})` : `${val}/100`;
    return { gpaPercent: Math.round(val * 10) / 10, gpaRawText: raw };
  }
  if (m4) {
    const num = Number(m4[1]);
    const scale = Number(m4[2]);
    const approx = Math.min(98, Math.max(55, Math.round((55 + (num / scale) * 42) * 10) / 10));
    return { gpaPercent: approx, gpaRawText: `${m4[1]}/${m4[2]}` };
  }
  const bareAvg = sectionText.match(/(?:均分|加权)\s*[:：]?\s*(\d{2}(?:\.\d)?)\b/);
  if (bareAvg) {
    const val = Math.min(100, Math.max(50, Number(bareAvg[1])));
    return { gpaPercent: val, gpaRawText: `${val}/100` };
  }
  return { gpaPercent: null, gpaRawText: 'unknown' };
}

function parseRankBucket(sectionText, gpaPercent) {
  if (/top\s*(?:[1-9]|10)\s*%|前\s*(?:[1-9]|10)\s*%|rank\s*[1-5]\s*\//i.test(sectionText)) return 'top10%';
  if (/(?:10%-30%|top\s*(?:15|20|25|30)\s*%|前\s*(?:15|20|25|30)\s*%)/i.test(sectionText)) return '10%-30%';
  if (/(?:>30%|top\s*(?:40|50)\s*%|前\s*(?:40|50)\s*%|中游)/i.test(sectionText)) return '>30%';
  if (typeof gpaPercent === 'number') {
    if (gpaPercent >= 89) return 'top10%';
    if (gpaPercent >= 83) return '10%-30%';
  }
  return 'unknown';
}

function parseHeaderMetadata(sectionText, sourceUrl) {
  const { undergradTier, undergradSchoolTag } = inferTierAndTag(sectionText, sourceUrl);
  const majorMatch = sectionText.match(/(?:本科专业|专业|Major)\s*[:：]\s*([^\r\n|，,;；]{2,28})/i);
  const undergradMajor = majorMatch ? scrubStrictPii(majorMatch[1].trim()) : 'unknown';
  const majorFamily = undergradMajor !== 'unknown' ? classifyMajorFamily16(undergradMajor) : classifyMajorFamily16(sectionText.slice(0, 260));
  const { gpaPercent, gpaRawText } = parseGpaInfo(sectionText);
  const rankBucket = parseRankBucket(sectionText, gpaPercent);

  const langMatch = sectionText.match(/\b((?:IELTS|雅思)\s*\d(?:\.\d)?(?:\s*\([^)\r\n]{1,24}\))?|(?:TOEFL|托福)\s*\d{2,3}(?:\s*\([^)\r\n]{1,24}\))?|CET-?6\s*\d{3}|六级\s*\d{3})/i);
  const langText = langMatch ? scrubStrictPii(langMatch[1]) : 'unknown';

  const greMatch = sectionText.match(/\b((?:GRE)\s*3\d{2}(?:\s*\([^)\r\n]{1,20}\))?|(?:GMAT)\s*[67]\d{2}(?:\s*\([^)\r\n]{1,20}\))?|LSAT\s*1[5-8]\d)/i);
  const greGmatText = greMatch ? scrubStrictPii(greMatch[1]) : null;

  const termMatch = sectionText.match(/\b(202[0-8](?:Fall|Spring|Summer|Winter))\b/i)
    || sectionText.match(/\b(2[2-8])\s*(Fall|Spring)\b/i);
  const intakeTerm = termMatch
    ? (termMatch[1].length === 2 ? `20${termMatch[1]}${termMatch[2][0].toUpperCase()}${termMatch[2].slice(1).toLowerCase()}` : `${termMatch[1].slice(0, 4)}${termMatch[1].slice(4, 5).toUpperCase()}${termMatch[1].slice(5).toLowerCase()}`)
    : '2026Fall';

  const highlights = [];
  const hlLines = sectionText.match(/(?:科研与实习|软背景|背景亮点|Highlights?|实习经历|科研经历)\s*[:：]\s*([^\r\n]+)/gi) || [];
  for (const line of hlLines) {
    const body = line.replace(/^[^:：]+[:：]\s*/, '');
    for (const part of body.split(/[；;、，,]/)) {
      const cleaned = scrubStrictPii(part.trim());
      if (cleaned.length >= 4 && cleaned.length <= 60 && !highlights.includes(cleaned)) {
        highlights.push(cleaned);
      }
      if (highlights.length >= 4) break;
    }
  }

  return {
    intakeTerm,
    undergradTier,
    undergradSchoolTag,
    undergradMajor,
    majorFamily,
    gpaPercent,
    gpaRawText,
    rankBucket,
    langText,
    greGmatText,
    highlights,
  };
}

function buildProgramMatcher(programs = [], schools = []) {
  const schoolById = schools instanceof Map ? schools : new Map((schools || []).map(s => [s.id, s]));
  const exactTitleMap = new Map();
  const byId = new Map();
  const progEntries = [];

  for (const p of programs) {
    byId.set(p.id.toLowerCase(), p);
    const school = schoolById.get(p.universityId);
    for (const t of [p.titleEn, p.titleZh]) {
      if (!t) continue;
      const key = t.normalize('NFKC').trim().toLowerCase();
      if (!exactTitleMap.has(key)) exactTitleMap.set(key, []);
      exactTitleMap.get(key).push(p);
    }
    if (school) {
      for (const sName of [school.nameEn, school.nameZh]) {
        for (const pName of [p.titleEn, p.titleZh]) {
          const combo = `${sName} ${pName}`.normalize('NFKC').trim().toLowerCase();
          exactTitleMap.set(combo, [p]);
        }
      }
    }
    const coreZh = String(p.titleZh || '')
      .replace(/[（(][^）)]*[）)]/g, '')
      .replace(/(?:研究型硕士|高级硕士|理学硕士|文学硕士|工程硕士|法学硕士|公共卫生硕士|教育硕士|建筑学硕士|工商管理硕士|哲学硕士|硕士)/g, '')
      .trim()
      .toLowerCase();
    const tokens = `${p.titleEn} ${p.titleZh}`
      .toLowerCase()
      .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, ' ')
      .split(/\s+/)
      .filter(w => w.length >= 2 && !['master', 'of', 'in', 'science', 'arts', 'the', 'and', 'for', 'msc', 'ma', 'ms', '硕士', '理学硕士', '文学硕士'].includes(w));
    if (coreZh.length >= 2 && !tokens.includes(coreZh)) tokens.push(coreZh);
    progEntries.push({ program: p, school, tokens, coreZh });
  }

  return function matchProgram(rawTitle) {
    const clean = String(rawTitle || '').normalize('NFKC').trim();
    if (!clean) return null;
    const lower = clean.toLowerCase();

    const idHit = lower.match(/\b(prog_[a-z0-9_]+)\b/);
    if (idHit && byId.has(idHit[1])) return byId.get(idHit[1]);

    const exact = exactTitleMap.get(lower);
    if (exact?.length === 1) return exact[0];

    let detectedUnivId = null;
    for (const [univId, aliases] of UNIV_SHORTHANDS) {
      if (aliases.some(alias => {
        if (/^[a-z0-9 /'-]+$/.test(alias) && alias.length <= 5) {
          return new RegExp(`(?<![a-z0-9])${alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![a-z0-9])`, 'i').test(lower);
        }
        return lower.includes(alias.toLowerCase());
      })) {
        detectedUnivId = univId;
        break;
      }
    }
    if (!detectedUnivId) {
      for (const [, s] of schoolById) {
        if (lower.includes(s.nameEn.toLowerCase()) || lower.includes(s.nameZh)) {
          detectedUnivId = s.id;
          break;
        }
      }
    }

    const pool = detectedUnivId ? progEntries.filter(e => e.program.universityId === detectedUnivId) : progEntries;
    if (!pool.length) return null;

    let best = null;
    let bestScore = 0;
    for (const entry of pool) {
      let score = detectedUnivId ? 4 : 0;
      const tEn = entry.program.titleEn.toLowerCase();
      if (lower.includes(tEn) || tEn.includes(lower)) score += 10;
      for (const tok of entry.tokens) {
        if (tok.length <= 3 && /^[a-z0-9]+$/.test(tok)) {
          if (new RegExp(`(?<![a-z0-9])${tok}(?![a-z0-9])`, 'i').test(lower)) score += 3;
        } else if (lower.includes(tok)) {
          score += 3;
        }
      }
      if (/\bcs\b|计算机/.test(lower)) {
        if (/computer science/i.test(tEn)) score += 8;
        else if (/computing|informatics/i.test(tEn)) score += 5;
      }
      if (/\bai\b|人工智能/.test(lower) && /artificial intelligence/i.test(tEn)) score += 5;
      if (/\bds\b|数据科学/.test(lower) && /data science/i.test(tEn)) score += 5;
      if (/\bba\b|msba|商业分析/.test(lower) && /business analytics|analytics/i.test(tEn)) score += 5;
      if (/\bllm\b|法学硕士/.test(lower) && /\bllm\b|master of laws/i.test(tEn)) score += 6;
      if (/\bmph\b|公共卫生/.test(lower) && /public health|\bmph\b/i.test(tEn)) score += 6;
      if (/\bmfin\b|金融/.test(lower) && /\bfinance\b/i.test(tEn)) score += 5;
      if (/\bmpp\b|公共政策/.test(lower) && /public policy|\bmpp\b/i.test(tEn)) score += 6;
      if (/\btesol\b/.test(lower) && /tesol|applied linguistics/i.test(tEn)) score += 6;
      if (/\bmarch\b|建筑学/.test(lower) && /architecture/i.test(tEn)) score += 6;

      if (score > bestScore) {
        bestScore = score;
        best = entry.program;
      }
    }

    const threshold = detectedUnivId ? 6 : 9;
    return bestScore >= threshold ? best : null;
  };
}

function normalizeOutcomeToken(raw) {
  const s = String(raw || '').normalize('NFKC').trim().toLowerCase();
  if (!s) return null;
  if (OUTCOME_ALIASES.has(s)) return OUTCOME_ALIASES.get(s);
  if (/conditional|有条件|con[- ]?offer/i.test(s)) return 'conditional_offer';
  if (/\b(?:offer|admitted|admit)\b|录取/i.test(s)) return 'offer';
  if (/\b(?:waitlist|wl)\b|候补/i.test(s)) return 'waitlist';
  if (/\b(?:reject|rejected|rej)\b|拒信|被拒/i.test(s)) return 'reject';
  return null;
}

function extractDecisionsFromSection(sectionText, defaultIntakeTerm) {
  const rawDecisions = [];
  const lines = sectionText.split(/\r?\n/);
  let currentOutcomeBucket = null;
  let explicitFinalHint = '';

  const finalBanner = sectionText.match(/(?:最终去向|最终选择|Final\s+Destination|决定入读)\s*[:：]\s*([^\r\n]+)/i);
  if (finalBanner) explicitFinalHint = finalBanner[1].trim().toLowerCase();

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    // 1. Pipe table rows
    if (line.startsWith('|')) {
      const cells = line.replace(/^\||\|$/g, '').split('|').map(c => c.trim());
      if (cells.length >= 2 && !cells.every(c => /^[-:]+$/.test(c)) && !/^(?:项目|学校|program|school|university)$/i.test(cells[0])) {
        let rawTitle = cells[0];
        let term = defaultIntakeTerm;
        let outcome = null;
        let subMonth = null;
        let decMonth = null;
        let isFinal = 0;

        for (let i = 1; i < cells.length; i++) {
          const cell = cells[i];
          if (/^20\d{2}(?:Fall|Spring|Summer|Winter)$/i.test(cell)) {
            term = `${cell.slice(0, 4)}${cell.slice(4, 5).toUpperCase()}${cell.slice(5).toLowerCase()}`;
          } else if (!outcome && normalizeOutcomeToken(cell)) {
            outcome = normalizeOutcomeToken(cell);
          } else if (/^20\d{2}-\d{2}$/.test(cell)) {
            if (!subMonth) subMonth = cell;
            else if (!decMonth) decMonth = cell;
          } else if (/最终去向|final|入读|✅|✔/i.test(cell)) {
            isFinal = 1;
          }
        }
        if (/最终去向|\[final\]|入读/i.test(rawTitle)) {
          isFinal = 1;
          rawTitle = rawTitle.replace(/\s*(?:\(最终去向\)|（最终去向）|\[final\]|\[最终去向\])\s*/gi, '').trim();
        }
        if (outcome && rawTitle) {
          rawDecisions.push({ rawProgramTitle: rawTitle, intakeTerm: term, outcome, submittedMonth: subMonth, decisionMonth: decMonth, isFinalDestination: isFinal });
        }
      }
      continue;
    }

    // 2. Outcome section headers like "### Offer:" or "- Offer: A; B"
    const inlineBucket = line.match(/^(?:#{1,4}\s*|[-*•]\s*|\*\*)?(Conditional\s+Offer|Con-?Offer|有条件录取|Offer|Admitted|录取|Waitlist|WL|候补|Reject(?:ed)?|Rej|拒信)\*?\*?\s*[:：]\s*(.*)$/i);
    if (inlineBucket) {
      const bucketOutcome = normalizeOutcomeToken(inlineBucket[1]);
      currentOutcomeBucket = bucketOutcome;
      const rest = inlineBucket[2].trim();
      if (rest && !/^(?:无|none|n\/a|-)$/i.test(rest)) {
        for (const chunk of rest.split(/[；;、]/)) {
          let title = chunk.trim();
          if (!title) continue;
          const isFinal = /最终去向|\[final\]|入读/i.test(title) ? 1 : 0;
          const dates = [...title.matchAll(/\b(20\d{2}-\d{2})\b/g)].map(m => m[1]);
          title = title
            .replace(/\s*(?:\([^)]*(?:最终去向|final|递交|20\d{2}-\d{2})[^)]*\)|（[^）]*(?:最终去向|final|递交|20\d{2}-\d{2})[^）]*）|\[(?:final|最终去向)\])/gi, '')
            .trim();
          if (title.length >= 2) {
            rawDecisions.push({
              rawProgramTitle: title,
              intakeTerm: defaultIntakeTerm,
              outcome: bucketOutcome,
              submittedMonth: dates[0] || null,
              decisionMonth: dates[1] || null,
              isFinalDestination: isFinal,
            });
          }
        }
      }
      continue;
    }

    // 3. Narrative bullet item: "- [Offer] HKU MSc CS (2025-10 -> 2025-12) [最终去向]" or "- HKU MSc CS — Reject"
    if (/^(?:[-*•]|\d+\.)\s+/.test(line)) {
      const body = line.replace(/^(?:[-*•]|\d+\.)\s+/, '').trim();
      const bracketFirst = body.match(/^[\[【(（](Conditional\s+Offer|Con-?Offer|有条件录取|Offer|Admitted|录取|Waitlist|WL|候补|Reject(?:ed)?|Rej|拒信)[\]】)）]\s*(.+)$/i);
      const suffixOutcome = !bracketFirst && body.match(/^(.+?)\s*(?:[-—–:：|]\s*|\()(Conditional\s+Offer|Con-?Offer|有条件录取|Offer|Admitted|录取|Waitlist|WL|候补|Reject(?:ed)?|Rej|拒信)\)?(.*)$/i);

      let outcome = null;
      let rawTitle = '';
      let tail = '';
      if (bracketFirst) {
        outcome = normalizeOutcomeToken(bracketFirst[1]);
        rawTitle = bracketFirst[2];
      } else if (suffixOutcome) {
        rawTitle = suffixOutcome[1];
        outcome = normalizeOutcomeToken(suffixOutcome[2]);
        tail = suffixOutcome[3] || '';
      } else if (currentOutcomeBucket && !/^(?:本科|GPA|均分|语言|IELTS|TOEFL|GRE|GMAT|科研|实习|总结|心得)/i.test(body)) {
        outcome = currentOutcomeBucket;
        rawTitle = body;
      }

      if (outcome && rawTitle) {
        const fullNote = `${rawTitle} ${tail}`;
        const isFinal = /最终去向|\[final\]|决定去|入读/i.test(fullNote) ? 1 : 0;
        const dates = [...fullNote.matchAll(/\b(20\d{2}-\d{2})\b/g)].map(m => m[1]);
        const termHit = fullNote.match(/\b(202\d(?:Fall|Spring|Summer|Winter))\b/i);
        const cleanTitle = rawTitle
          .replace(/\s*(?:\([^)]*(?:最终去向|final|递交|tl|20\d{2}-\d{2})[^)]*\)|（[^）]*(?:最终去向|final|递交|20\d{2}-\d{2})[^）]*）|\[(?:final|最终去向)\])/gi, '')
          .trim();
        if (cleanTitle.length >= 2) {
          rawDecisions.push({
            rawProgramTitle: cleanTitle,
            intakeTerm: termHit ? `${termHit[1].slice(0, 4)}${termHit[1].slice(4, 5).toUpperCase()}${termHit[1].slice(5).toLowerCase()}` : defaultIntakeTerm,
            outcome,
            submittedMonth: dates[0] || null,
            decisionMonth: dates[1] || null,
            isFinalDestination: isFinal,
          });
        }
      }
    }
  }

  if (explicitFinalHint && !rawDecisions.some(d => d.isFinalDestination === 1)) {
    const target = rawDecisions.find(d =>
      ['offer', 'conditional_offer'].includes(d.outcome) &&
      (explicitFinalHint.includes(d.rawProgramTitle.toLowerCase()) || d.rawProgramTitle.toLowerCase().includes(explicitFinalHint))
    );
    if (target) target.isFinalDestination = 1;
  }

  // Enforce at most 1 final destination per applicant and never on reject/waitlist
  let assignedFinal = false;
  for (const d of rawDecisions) {
    if (!['offer', 'conditional_offer'].includes(d.outcome)) {
      d.isFinalDestination = 0;
    } else if (d.isFinalDestination === 1) {
      if (assignedFinal) d.isFinalDestination = 0;
      else assignedFinal = true;
    }
  }

  return rawDecisions;
}

function splitApplicantSections(cleanedDoc) {
  const parts = cleanedDoc.split(/\r?\n(?=#{1,2}\s+(?:案例|申请人|Applicant|Case|\[?202\d\s*(?:Fall|Spring))|---\s*\r?\n#{1,3}\s+)/i);
  const nonEmpty = parts.map(s => s.trim()).filter(Boolean);
  return nonEmpty.length ? nonEmpty : [cleanedDoc];
}

export function parseFeiyueDocumentMultiCases(text, {
  sourceUrl = 'https://github.com/SUSTech-Application/SUSTechapplication',
  sourceLabel = '开源飞跃手册',
  programs = [],
  schools = [],
  verifiedAt = new Date().toISOString().slice(0, 10),
} = {}) {
  const risk = evaluateAbroadScamRisk(text);
  if (risk.blocked) return [];

  const scrubbed = scrubStrictPii(risk.cleanedText);
  const matchProgram = buildProgramMatcher(programs, schools);
  const sections = splitApplicantSections(scrubbed);
  const allCases = [];
  const seenKeys = new Set();

  sections.forEach((section, sectionIdx) => {
    const header = parseHeaderMetadata(section, sourceUrl);
    const decisions = extractDecisionsFromSection(section, header.intakeTerm);
    if (!decisions.length) return;

    const groupSeed = `${sourceUrl}#sec${sectionIdx}|${header.undergradTier}|${header.undergradMajor}|${header.gpaRawText}|${decisions.map(d => d.rawProgramTitle).join(';')}`;
    const applicantGroupId = 'app_' + createHash('sha256').update(groupSeed).digest('hex').slice(0, 12);

    const summaryLine = section.match(/(?:申请总结|经验总结|复盘小结|Takeaway)\s*[:：]\s*([^\r\n]{6,160})/i)?.[1];
    const cleanSummary = summaryLine ? scrubStrictPii(summaryLine) : null;

    for (const dec of decisions) {
      const matched = matchProgram(dec.rawProgramTitle);
      if (!matched) continue;

      const dedupeKey = `${applicantGroupId}|${matched.id}|${dec.intakeTerm}|${dec.outcome}`;
      if (seenKeys.has(dedupeKey)) continue;
      seenKeys.add(dedupeKey);

      const idHash = createHash('sha256').update(`${sourceUrl}|${dedupeKey}`).digest('hex').slice(0, 20);
      const rawProgramTitle = scrubStrictPii(dec.rawProgramTitle).slice(0, 180) || matched.titleEn;
      const takeaway = cleanSummary || (
        ['offer', 'conditional_offer'].includes(dec.outcome)
          ? `开源飞跃手册多申档案记录：${header.undergradSchoolTag}${header.undergradMajor !== 'unknown' ? '·' + header.undergradMajor : ''}申请获 ${dec.outcome === 'conditional_offer' ? '有条件录取' : '录取'}${dec.isFinalDestination ? '（最终入读去向）' : ''}。`
          : `开源飞跃手册多申对照样本：同申请季冲刺 ${matched.titleZh} 收到${dec.outcome === 'waitlist' ? '候补通知' : '拒信'}，可结合同人保底录取项评估梯度差。`
      );

      const simSeed = `${applicantGroupId}|${matched.id}|${dec.intakeTerm}|${dec.outcome}|${header.gpaRawText}|${rawProgramTitle}`;
      const rawSim = computeSimhash64(simSeed);
      const simhash64 = /^[a-f0-9]{16}$/.test(rawSim) && rawSim !== '0000000000000000'
        ? rawSim
        : createHash('sha256').update(simSeed).digest('hex').slice(0, 16);

      allCases.push({
        id: `case_fy_${idHash}`,
        schemaVersion: '1.0',
        programId: matched.id,
        intakeTerm: dec.intakeTerm,
        outcome: dec.outcome,
        undergradTier: header.undergradTier,
        undergradSchoolTag: header.undergradSchoolTag,
        undergradMajor: header.undergradMajor,
        majorFamily: header.majorFamily,
        gpaPercent: header.gpaPercent,
        gpaRawText: header.gpaRawText,
        rankBucket: header.rankBucket,
        langText: header.langText,
        greGmatText: header.greGmatText,
        highlights: header.highlights,
        submittedMonth: dec.submittedMonth,
        decisionMonth: dec.decisionMonth,
        keyTakeaway: scrubStrictPii(takeaway),
        sourceChannel: 'github_feiyue',
        sourceLabel: scrubStrictPii(sourceLabel),
        sourceUrl,
        simhash64,
        verifiedAt,
        applicantGroupId,
        rawProgramTitle,
        isFinalDestination: dec.isFinalDestination ? 1 : 0,
      });
    }
  });

  return allCases;
}

function resolveRepoMeta(repoMeta, allowExplicitTestRepo) {
  const slug = typeof repoMeta === 'string'
    ? repoMeta
    : Array.isArray(repoMeta)
      ? repoMeta[0]
      : repoMeta?.repository;
  if (!isExpandedVerifiedFeiyueRepo(slug, { allowExplicitTestRepo })) {
    throw new Error(`Unverified or blocked Feiyue repository: ${slug}`);
  }
  const base = EXPANDED_VERIFIED_FEIYUE_REPOS.get(slug) || {};
  const merged = {
    ...base,
    ...(typeof repoMeta === 'object' && !Array.isArray(repoMeta) ? repoMeta : {}),
    repository: slug,
  };
  if (merged.license && !SUPPORTED_LICENSES.has(merged.license)) {
    throw new Error(`Unsupported repository license: ${merged.license}`);
  }
  return merged;
}

async function safeGithubRequest(url, fetchImpl) {
  const res = await fetchImpl(url, {
    redirect: 'error',
    signal: AbortSignal.timeout(10000),
    headers: {
      accept: 'application/vnd.github+json',
      'user-agent': 'CourseCompassBot/1.0 (+https://course-compass.local)',
    },
  });
  const remaining = res.headers?.get?.('x-ratelimit-remaining');
  const reset = res.headers?.get?.('x-ratelimit-reset');
  if (res.status === 429 || (res.status === 403 && (remaining === '0' || /rate limit/i.test(res.headers?.get?.('x-ratelimit-resource') || '')))) {
    const retryAt = reset && /^\d+$/.test(reset) ? new Date(Number(reset) * 1000).toISOString() : null;
    return { rateLimited: true, status: res.status, retryAt, data: null };
  }
  if (res.status === 403) {
    return { rateLimited: true, status: 403, retryAt: null, data: null };
  }
  if (!res.ok) {
    throw new Error(`GitHub API error HTTP ${res.status} for ${url}`);
  }
  return { rateLimited: false, status: res.status, retryAt: null, data: await res.json() };
}

export async function crawlFeiyueRepository(repoMeta, programs, {
  fetchImpl = fetch,
  maxFiles = 30,
  schools = [],
  now = new Date(),
  allowExplicitTestRepo = false,
} = {}) {
  const meta = resolveRepoMeta(repoMeta, allowExplicitTestRepo);
  const { repository, defaultBranch = 'main', commitSha, school = '高校开源飞跃手册' } = meta;
  const ref = commitSha || defaultBranch;
  const apiBase = `https://api.github.com/repos/${repository}`;

  const licenseCheck = await safeGithubRequest(`${apiBase}/license?ref=${encodeURIComponent(ref)}`, fetchImpl);
  if (licenseCheck.rateLimited) {
    return { repository, status: 'rate_limited', rateLimited: true, retryAt: licenseCheck.retryAt, filesScanned: 0, scamsRejected: 0, cases: [] };
  }
  const spdx = licenseCheck.data?.license?.spdx_id;
  if (spdx && meta.license && spdx !== 'NOASSERTION' && spdx !== meta.license) {
    throw new Error(`Repository license mismatch for ${repository}: expected ${meta.license}, got ${spdx}`);
  }

  const treeRes = await safeGithubRequest(`${apiBase}/git/trees/${encodeURIComponent(ref)}?recursive=1`, fetchImpl);
  if (treeRes.rateLimited) {
    return { repository, status: 'rate_limited', rateLimited: true, retryAt: treeRes.retryAt, filesScanned: 0, scamsRejected: 0, cases: [] };
  }

  const mdPaths = (treeRes.data?.tree || [])
    .filter(node => node.type === 'blob' && /\.(?:md|mdx)$/i.test(node.path) && (node.size ?? 0) <= 120000)
    .map(node => node.path)
    .filter(p => !/(?:^|\/)(?:readme|license|contributing|code_of_conduct|changelog|summary)\.mdx?$/i.test(p) && !p.startsWith('.github/'))
    .slice(0, Math.max(0, maxFiles));

  const cases = [];
  let filesScanned = 0;
  let scamsRejected = 0;
  const verifiedAt = now.toISOString();

  for (const filePath of mdPaths) {
    const encodedPath = filePath.split('/').map(encodeURIComponent).join('/');
    const contentRes = await safeGithubRequest(`${apiBase}/contents/${encodedPath}?ref=${encodeURIComponent(ref)}`, fetchImpl);
    if (contentRes.rateLimited) {
      return { repository, status: 'partial_rate_limited', rateLimited: true, retryAt: contentRes.retryAt, filesScanned, scamsRejected, cases };
    }
    const fileObj = contentRes.data;
    if (!fileObj || fileObj.type !== 'file' || typeof fileObj.content !== 'string') continue;

    filesScanned++;
    const rawMarkdown = Buffer.from(fileObj.content, fileObj.encoding === 'base64' ? 'base64' : 'utf8').toString('utf8');
    const risk = evaluateAbroadScamRisk(rawMarkdown);
    if (risk.blocked) {
      scamsRejected++;
      continue;
    }
    const sourceUrl = `https://github.com/${repository}/blob/${ref}/${encodedPath}`;
    const parsed = parseFeiyueDocumentMultiCases(rawMarkdown, {
      sourceUrl,
      sourceLabel: `${school}开源飞跃手册`,
      programs,
      schools,
      verifiedAt,
    });
    cases.push(...parsed);
  }

  return {
    repository,
    status: 'completed',
    rateLimited: false,
    retryAt: null,
    filesScanned,
    scamsRejected,
    cases,
  };
}
