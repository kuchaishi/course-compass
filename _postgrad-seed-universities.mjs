/**
 * Course Compass — Domestic Graduate Admissions (保研 & 考研) Authority University & Discipline Base
 * Covers:
 * 1. Core Chinese Graduate Admissions Universities & Research Institutes (pg_universities)
 * 2. Full 430+ MOE Push-Exemption (推免) Qualified University Name Registry
 *    (366 historical baseline + 67 newly filed in 教学厅函〔2025〕20号)
 * 3. Five National Special Push-Exemption Tracks (国优计划 / 工程硕博 / 研支团 / 国防补偿 / 直博专项)
 * 4. 16 Undergraduate Major Families <-> MOE Graduate Major Codes Mapping
 */

const ZONE_B_PROVINCES = new Set([
  '内蒙古', '广西', '海南', '贵州', '云南', '西藏', '甘肃', '青海', '宁夏', '新疆',
]);

const STRICT_DRY_PROVINCES = new Set([
  '北京', '上海', '江苏', '浙江', '湖北', '广东', '天津', '陕西', '四川',
]);

function zoneOf(province) {
  return ZONE_B_PROVINCES.has(province) ? 'zone_b' : 'zone_a';
}

function gradingOf(province) {
  if (ZONE_B_PROVINCES.has(province)) return 'generous_wet';
  if (STRICT_DRY_PROVINCES.has(province)) return 'strict_dry';
  return 'moderate';
}

// Curated core universities & research institutes with rich graduate programs in postgrad.db
const CORE_UNIVERSITIES_RAW = [
  // C9 & Top Research
  ['u_thu', '清华大学', '清华', '北京', '北京', 'c9', true, 0.52, 0.62, true, true, 'yz.tsinghua.edu.cn'],
  ['u_pku', '北京大学', '北大', '北京', '北京', 'c9', true, 0.48, 0.58, true, true, 'admission.pku.edu.cn'],
  ['u_zju', '浙江大学', '浙大', '浙江', '杭州', 'c9', true, 0.33, 0.42, true, true, 'yjsy.zju.edu.cn'],
  ['u_sjtu', '上海交通大学', '上交', '上海', '上海', 'c9', true, 0.34, 0.43, true, true, 'yzb.sjtu.edu.cn'],
  ['u_fudan', '复旦大学', '复旦', '上海', '上海', 'c9', true, 0.33, 0.41, true, true, 'gsao.fudan.edu.cn'],
  ['u_nju', '南京大学', '南大', '江苏', '南京', 'c9', true, 0.34, 0.42, true, true, 'grawww.nju.edu.cn'],
  ['u_ustc', '中国科学技术大学', '中科大', '安徽', '合肥', 'c9', true, 0.42, 0.52, true, true, 'yz.ustc.edu.cn'],
  ['u_hit', '哈尔滨工业大学', '哈工大', '黑龙江', '哈尔滨', 'c9', true, 0.30, 0.38, true, true, 'yzb.hit.edu.cn'],
  ['u_xjtu', '西安交通大学', '西交', '陕西', '西安', 'c9', true, 0.31, 0.39, true, true, 'yz.xjtu.edu.cn'],

  // Key 985 Universities across disciplines
  ['u_ruc', '中国人民大学', '人大', '北京', '北京', '985', true, 0.30, 0.38, false, false, 'pgs.ruc.edu.cn'],
  ['u_buaa', '北京航空航天大学', '北航', '北京', '北京', '985', true, 0.32, 0.40, true, true, 'yzb.buaa.edu.cn'],
  ['u_bit', '北京理工大学', '北理', '北京', '北京', '985', true, 0.28, 0.36, true, true, 'grd.bit.edu.cn'],
  ['u_bnu', '北京师范大学', '北师大', '北京', '北京', '985', true, 0.30, 0.38, true, false, 'yz.bnu.edu.cn'],
  ['u_cau', '中国农业大学', '中国农大', '北京', '北京', '985', true, 0.24, 0.31, false, true, 'yz.cau.edu.cn'],
  ['u_tju', '天津大学', '天大', '天津', '天津', '985', true, 0.26, 0.33, true, true, 'yzb.tju.edu.cn'],
  ['u_nankai', '南开大学', '南开', '天津', '天津', '985', true, 0.27, 0.34, true, false, 'yzb.nankai.edu.cn'],
  ['u_tongji', '同济大学', '同济', '上海', '上海', '985', true, 0.27, 0.34, true, true, 'yz.tongji.edu.cn'],
  ['u_ecnu', '华东师范大学', '华东师大', '上海', '上海', '985', true, 0.24, 0.31, true, false, 'yjszs.ecnu.edu.cn'],
  ['u_seu', '东南大学', '东大', '江苏', '南京', '985', true, 0.26, 0.33, true, true, 'yzb.seu.edu.cn'],
  ['u_whu', '武汉大学', '武大', '湖北', '武汉', '985', true, 0.26, 0.33, true, true, 'gs.whu.edu.cn'],
  ['u_hust', '华中科技大学', '华科', '湖北', '武汉', '985', true, 0.26, 0.34, true, true, 'gszs.hust.edu.cn'],
  ['u_sysu', '中山大学', '中大', '广东', '广州', '985', true, 0.24, 0.31, true, true, 'graduate.sysu.edu.cn'],
  ['u_scut', '华南理工大学', '华工', '广东', '广州', '985', true, 0.22, 0.28, false, true, 'admission.scut.edu.cn'],
  ['u_scu', '四川大学', '川大', '四川', '成都', '985', true, 0.23, 0.29, true, true, 'yz.scu.edu.cn'],
  ['u_uestc', '电子科技大学', '成电', '四川', '成都', '985', true, 0.24, 0.31, false, true, 'yz.uestc.edu.cn'],
  ['u_csu', '中南大学', '中南', '湖南', '长沙', '985', true, 0.22, 0.28, true, true, 'yz.csu.edu.cn'],
  ['u_hnu', '湖南大学', '湖大', '湖南', '长沙', '985', true, 0.21, 0.27, false, true, 'gra.hnu.edu.cn'],
  ['u_xmu', '厦门大学', '厦大', '福建', '厦门', '985', true, 0.25, 0.32, true, false, 'zs.xmu.edu.cn'],
  ['u_sdu', '山东大学', '山大', '山东', '济南', '985', true, 0.22, 0.28, true, true, 'www.yz.sdu.edu.cn'],
  ['u_jlu', '吉林大学', '吉大', '吉林', '长春', '985', true, 0.21, 0.27, true, true, 'zsb.jlu.edu.cn'],
  ['u_dlut', '大连理工大学', '大工', '辽宁', '大连', '985', true, 0.23, 0.29, true, true, 'gs.dlut.edu.cn'],
  ['u_neu', '东北大学', '东大(沈阳)', '辽宁', '沈阳', '985', true, 0.20, 0.26, false, true, 'yz.neu.edu.cn'],
  ['u_cqu', '重庆大学', '重大', '重庆', '重庆', '985', true, 0.21, 0.27, true, true, 'yz.cqu.edu.cn'],
  ['u_nwpu', '西北工业大学', '西工大', '陕西', '西安', '985', true, 0.26, 0.33, false, true, 'yzb.nwpu.edu.cn'],
  ['u_lzu', '兰州大学', '兰大', '甘肃', '兰州', '985', true, 0.23, 0.30, true, false, 'yz.lzu.edu.cn'],

  // Top Research Institutes (中科院等)
  ['u_ucas', '中国科学院大学（含计算所/自动化所/软件所等）', '国科大/中科院', '北京', '北京', 'research_inst', true, 0.45, 0.60, false, true, 'admission.ucas.ac.cn'],
  ['u_pumc', '北京协和医学院', '协和', '北京', '北京', 'double_first_class', true, 0.35, 0.48, false, false, 'graduate.pumc.edu.cn'],

  // Strong Industry 211 & Double First-Class (四电四邮 / 五院四系 / 财经 / 医农 / 建筑 / 外语 / 传媒艺术)
  ['u_bupt', '北京邮电大学', '北邮', '北京', '北京', '211', true, 0.19, 0.24, false, true, 'yzb.bupt.edu.cn'],
  ['u_xidian', '西安电子科技大学', '西电', '陕西', '西安', '211', true, 0.19, 0.25, false, true, 'gr.xidian.edu.cn'],
  ['u_cufe', '中央财经大学', '央财', '北京', '北京', '211', true, 0.18, 0.24, false, false, 'gs.cufe.edu.cn'],
  ['u_sufe', '上海财经大学', '上财', '上海', '上海', '211', true, 0.19, 0.25, false, false, 'gs.sufe.edu.cn'],
  ['u_swufe', '西南财经大学', '西财', '四川', '成都', '211', true, 0.15, 0.20, false, false, 'yz.swufe.edu.cn'],
  ['u_zuel', '中南财经政法大学', '中南财大', '湖北', '武汉', '211', true, 0.13, 0.18, false, false, 'yzb.zuel.edu.cn'],
  ['u_cupl', '中国政法大学', '法大', '北京', '北京', '211', true, 0.18, 0.23, false, false, 'yjsy.cupl.edu.cn'],
  ['u_swupl', '西南政法大学', '西政', '重庆', '重庆', 'provincial_key', true, 0.07, 0.11, false, false, 'yjsy.swupl.edu.cn'],
  ['u_ecupl', '华东政法大学', '华政', '上海', '上海', 'provincial_key', true, 0.08, 0.12, false, false, 'yjsy.ecupl.edu.cn'],
  ['u_bfsu', '北京外国语大学', '北外', '北京', '北京', '211', true, 0.18, 0.24, false, false, 'graduate.bfsu.edu.cn'],
  ['u_shisu', '上海外国语大学', '上外', '上海', '上海', '211', true, 0.17, 0.22, false, false, 'yz.shisu.edu.cn'],
  ['u_cuc', '中国传媒大学', '中传', '北京', '北京', '211', true, 0.16, 0.22, false, false, 'yz.cuc.edu.cn'],
  ['u_caa', '中国美术学院', '国美', '浙江', '杭州', 'double_first_class', true, 0.08, 0.13, false, false, 'zb.caa.edu.cn'],
  ['u_ecust', '华东理工大学', '华理', '上海', '上海', '211', true, 0.17, 0.22, false, true, 'gschool.ecust.edu.cn'],
  ['u_buct', '北京化工大学', '北化', '北京', '北京', '211', true, 0.16, 0.21, false, true, 'graduate.buct.edu.cn'],
  ['u_ncepu', '华北电力大学', '华电', '北京', '北京', '211', true, 0.17, 0.22, false, true, 'yjsy.ncepu.edu.cn'],
  ['u_bjtu', '北京交通大学', '北交', '北京', '北京', '211', true, 0.19, 0.24, false, true, 'gs.bjtu.edu.cn'],
  ['u_swjtu', '西南交通大学', '西南交大', '四川', '成都', '211', true, 0.16, 0.21, false, true, 'yz.swjtu.edu.cn'],
  ['u_whut', '武汉理工大学', '武理', '湖北', '武汉', '211', true, 0.15, 0.20, false, true, 'gd.whut.edu.cn'],
  ['u_njust', '南京理工大学', '南理工', '江苏', '南京', '211', true, 0.18, 0.23, false, true, 'gs.njust.edu.cn'],
  ['u_nuaa', '南京航空航天大学', '南航', '江苏', '南京', '211', true, 0.18, 0.24, false, true, ' www.graduate.nuaa.edu.cn'.trim()],
  ['u_hhu', '河海大学', '河海', '江苏', '南京', '211', true, 0.16, 0.21, false, true, 'gs.hhu.edu.cn'],
  ['u_njau', '南京农业大学', '南农', '江苏', '南京', '211', true, 0.17, 0.22, false, false, 'grasch.njau.edu.cn'],
  ['u_hzau', '华中农业大学', '华农', '湖北', '武汉', '211', true, 0.17, 0.22, false, false, 'yjs.hzau.edu.cn'],
  ['u_jiangnan', '江南大学', '江大', '江苏', '无锡', '211', true, 0.14, 0.19, true, false, 'yz.jiangnan.edu.cn'],
  ['u_tmu', '天津医科大学', '天医', '天津', '天津', '211', true, 0.16, 0.22, false, false, 'gs.tmu.edu.cn'],
  ['u_smu', '南方医科大学', '南医大', '广东', '广州', 'provincial_key', true, 0.10, 0.15, false, false, 'portal.smu.edu.cn'],
  ['u_njmu', '南京医科大学', '南医', '江苏', '南京', 'double_first_class', true, 0.12, 0.17, false, false, 'yjszs.njmu.edu.cn'],
  ['u_ccnu', '华中师范大学', '华中师大', '湖北', '武汉', '211', true, 0.16, 0.21, true, false, 'gs.ccnu.edu.cn'],
  ['u_snnu', '陕西师范大学', '陕师大', '陕西', '西安', '211', true, 0.16, 0.21, true, false, 'yz.snnu.edu.cn'],
  ['u_sustech', '南方科技大学', '南科大', '广东', '深圳', 'double_first_class', true, 0.28, 0.36, false, true, 'gs.sustech.edu.cn'],
  ['u_szu', '深圳大学', '深大', '广东', '深圳', 'provincial_key', true, 0.05, 0.08, false, false, 'yz.szu.edu.cn'],
  ['u_hdu', '杭州电子科技大学', '杭电', '浙江', '杭州', 'provincial_key', true, 0.04, 0.07, false, false, 'grs.hdu.edu.cn'],
  ['u_cqupt', '重庆邮电大学', '重邮', '重庆', '重庆', 'provincial_key', true, 0.04, 0.07, false, false, 'yjs.cqupt.edu.cn'],
  ['u_zjut', '浙江工业大学', '浙工大', '浙江', '杭州', 'provincial_key', true, 0.07, 0.11, false, false, 'yz.zjut.edu.cn'],
  ['u_ysu', '燕山大学', '燕大', '河北', '秦皇岛', 'provincial_key', true, 0.08, 0.12, false, false, 'zsjyc.ysu.edu.cn'],

  // Zone B High-Value 211 / Double First-Class (考研一志愿性价比 & 黄金调剂池)
  ['u_ynu', '云南大学', '云大', '云南', '昆明', 'double_first_class', true, 0.11, 0.16, false, false, 'www.grs.ynu.edu.cn'],
  ['u_gxu', '广西大学', '西大', '广西', '南宁', '211', true, 0.09, 0.14, false, false, 'yjsc.gxu.edu.cn'],
  ['u_gzu', '贵州大学', '贵大', '贵州', '贵阳', '211', true, 0.08, 0.12, false, false, 'gs.gzu.edu.cn'],
  ['u_hainanu', '海南大学', '海大', '海南', '海口', '211', true, 0.09, 0.13, false, false, 'ha.hainanu.edu.cn'],
  ['u_nxu', '宁夏大学', '宁大', '宁夏', '银川', '211', true, 0.08, 0.12, false, false, 'grad.nxu.edu.cn'],
  ['u_xju', '新疆大学', '新大', '新疆', '乌鲁木齐', 'double_first_class', true, 0.09, 0.14, false, false, 'gs.xju.edu.cn'],

  // Newly Approved 2025 Push-Exemption Universities (教学厅函〔2025〕20号新增67所代表校!)
  ['u_xupt', '西安邮电大学', '西邮', '陕西', '西安', 'provincial_key', true, 0.02, 0.04, false, false, 'gr.xupt.edu.cn'],
  ['u_cuit', '成都信息工程大学', '成信大', '四川', '成都', 'provincial_key', true, 0.015, 0.035, false, false, 'yjsc.cuit.edu.cn'],
  ['u_nufe', '南京财经大学', '南财', '江苏', '南京', 'provincial_key', true, 0.02, 0.04, false, false, 'yjsc.nufe.edu.cn'],
  ['u_zufe', '浙江财经大学', '浙财', '浙江', '杭州', 'provincial_key', true, 0.02, 0.04, false, false, 'gs.zufe.edu.cn'],
  ['u_shiep', '上海电力大学', '上电', '上海', '上海', 'provincial_key', true, 0.02, 0.04, false, false, 'yjsc.shiep.edu.cn'],
  ['u_cuhksz', '香港中文大学（深圳）', '港中深', '广东', '深圳', 'provincial_key', true, 0.05, 0.12, false, false, 'gs.cuhk.edu.cn'],

  // Benchmark Regular Undergraduate Universities WITHOUT Push-Exemption Qualification (用于精准拦截虚假保研误导!)
  ['u_dgut', '东莞理工学院', '莞工', '广东', '东莞', 'regular_undergrad', false, 0, 0, false, false, 'yjs.dgut.edu.cn'],
  ['u_zstu_nontm', '嘉兴大学', '嘉大', '浙江', '嘉兴', 'regular_undergrad', false, 0, 0, false, false, 'yjs.zjxu.edu.cn'],
  ['u_njit', '南京工程学院', '南工程', '江苏', '南京', 'regular_undergrad', false, 0, 0, false, false, 'yjs.njit.edu.cn'],
];

export function buildCoreUniversitiesSeed() {
  return CORE_UNIVERSITIES_RAW.map(([
    id, nameZh, shortName, province, city, tier, hasTuimianQual,
    estTuimianRateLow, estTuimianRateHigh, hasGuoyouPlan, hasEngSpecialPlan, officialGsDomain,
  ]) => ({
    id,
    nameZh,
    shortName,
    province,
    city,
    tier,
    hasTuimianQual,
    estTuimianRateLow,
    estTuimianRateHigh,
    hasGuoyouPlan,
    hasEngSpecialPlan,
    nationalLineZone: zoneOf(province),
    gradingStyleHint: gradingOf(province),
    officialGsDomain,
  }));
}

export const SPECIAL_TRACKS_SEED = [
  {
    id: 'sp_guoyou',
    nameZh: '国家优秀中小学教师培养计划（「国优计划」）',
    typicalRankRelax: '单列推免指标（不占院系普通学硕/专硕名额），部分试点双一流高校对理工科生源排名门槛较普通推免放宽约 5%–15% 分位',
    eligibleFamilies: ['math_phys', 'cs', 'ee_auto', 'mech_aero', 'mat_chem', 'bio_agri', 'civil_geo', 'env_energy', 'edu_psych'],
    applicationWindow: '每年 5–9 月随试点双一流高校（清华/北大/复旦/上交/浙大/南大/同济/武大/中山/北师大/华东师大等 30+ 校）预推免同步单列选拔',
    commitmentAndPros: '优势：拿双一流名校理工/教育硕士学位 + 修满26学分教师模块免试认定高中教师资格证 + 重点中学专项双选会绿色通道；注意：需修读教育学模块并完成不少于一学期中小学教育实习',
    officialPolicyUrl: 'http://www.moe.gov.cn/srcsite/A10/s7011/202307/t20230726_1070952.html',
  },
  {
    id: 'sp_eng_phd',
    nameZh: '工程硕博士培养改革专项（国家卓越工程师学院校企联培）',
    typicalRankRelax: '国家战略急需单列推免计划（集成电路/人工智能/高端装备/新能源/网安/新材料），面试极重工程动手与项目实证，对边缘 Rank 包容度高于传统学硕',
    eligibleFamilies: ['cs', 'ee_auto', 'mech_aero', 'mat_chem', 'env_energy', 'civil_geo', 'math_phys', 'bio_agri'],
    applicationWindow: '每年 6–9 月在各高校「国家卓越工程师学院」官网单独或随院系预推免报名（联培单位含华为、中航工业、中国电科、航天科技、中国商飞、国家电网等）',
    commitmentAndPros: '优势：校内博导 + 头部央企/大厂总师双导师制，研二起进企业核心研发部门真刀真枪做课题、企业高额联培津贴 + 极高留用转正率；注意：课题与企业工程问题深度绑定，纯刷理论 SCI 自由度受限',
    officialPolicyUrl: 'https://yz.chsi.com.cn/kyzx/jybzc/',
  },
  {
    id: 'sp_zhijiao',
    nameZh: '中国青年志愿者扶贫接力计划研究生支教团（「研支团」）',
    typicalRankRelax: '由本校团委单列指标（不占学院普通名额），成绩门槛通常大幅放宽至专业前 30%–50%（部分高校仅要求无挂科及格）',
    eligibleFamilies: [
      'cs', 'ee_auto', 'mech_aero', 'math_phys', 'mat_chem', 'civil_geo', 'env_energy', 'bio_agri',
      'med_pharm', 'econ_fin', 'mgmt_acct', 'law_pub', 'chinese_hist', 'fl_trans', 'media_art', 'edu_psych',
    ],
    applicationWindow: '大三升大四 8 月下旬至 9 月上旬（通常早于学院普通推免核算！由本校校团委官网发布招募选拔通知）',
    commitmentAndPros: '优势：稳拿本校硕士研究生学籍（保留学籍1年），基层经历对未来选调生/考公极具含金量；注意：本科毕业后须先赴中西部支教服务 1 年再回校读研，时间总成本 +1 年且仅限保本校',
    officialPolicyUrl: 'https://yz.chsi.com.cn/kyzx/zcdh/',
  },
  {
    id: 'sp_defense',
    nameZh: '国防科工招生单位接收外校推免生名额补偿计划',
    typicalRankRelax: '定向补偿给本科院校单列推免指标（如中国工程物理研究院、航天五院、航空工业各所、国防科大等），排名常在普通推免截止线后顺延 3–8 名内定向选拔',
    eligibleFamilies: ['mech_aero', 'ee_auto', 'cs', 'math_phys', 'mat_chem', 'env_energy', 'civil_geo'],
    applicationWindow: '每年 7–9 月上旬（须先通过目标国防科研院所夏令营/预推免面试拿到接收函，由对方发函至本校教务处激活定向补偿名额）',
    commitmentAndPros: '优势：为“刚好差 2–3 名没进普通保研线”的理工科学生直接无中生有创造 1 个合法推免指标，读研期间免学费且津贴丰厚；注意：该推免资格锁死定向单位，9·28 系统不可改填其他高校',
    officialPolicyUrl: 'https://yz.chsi.com.cn/kyzx/zcdh/',
  },
  {
    id: 'sp_direct_phd',
    nameZh: '顶尖名校与科研院所「直博生（Direct PhD）」低竞争通道',
    typicalRankRelax: '近年顶尖高校学硕大幅缩招转为直博指标，同一院系直博入营与九推补录门槛普遍比学硕/专硕低 1 个学校梯度或放宽 5%–10% 排名分位',
    eligibleFamilies: [
      'cs', 'ee_auto', 'mech_aero', 'math_phys', 'mat_chem', 'civil_geo', 'env_energy', 'bio_agri',
      'med_pharm', 'econ_fin', 'mgmt_acct', 'law_pub', 'chinese_hist', 'fl_trans', 'edu_psych',
    ],
    applicationWindow: '全程贯穿夏令营、预推免与 9·28 九推捡漏（尤其 9 月 28 日下午，C9 与中科院大量直博指标因学长求稳去专硕而空出补录机会）',
    commitmentAndPros: '优势：5 年一贯制免去申博内卷，享受博士级国家助学金与课题组高补贴，更容易冲击高一档次 C9/华五名校；注意：学制 5 年（部分工科存在 5.5–6 年延毕压力），务必先用本系统课题组透视核查导师毕业节奏，切忌仅为名校光环盲目读博',
    officialPolicyUrl: 'https://yz.chsi.com.cn/kyzx/zcdh/',
  },
];

// Newly approved 67 universities in 教学厅函〔2025〕20号 (used by engine to break outdated "no baoyan" myths!)
export const NEWLY_APPROVED_2025_TUIMIAN_SCHOOLS = [
  '北京电子科技学院', '北京物资学院', '北京联合大学', '北京第二外国语学院',
  '天津职业技术师范大学', '天津美术学院',
  '河北地质大学', '河北科技大学', '河北北方学院', '华北理工大学',
  '内蒙古医科大学', '内蒙古民族大学',
  '辽宁石油化工大学', '沈阳体育学院', '沈阳音乐学院', '大连大学',
  '北华大学', '长春师范大学',
  '齐齐哈尔大学', '哈尔滨体育学院',
  '上海电力大学', '上海应用技术大学', '上海工程技术大学', '海军军医大学',
  '常州大学', '南京财经大学', '苏州科技大学',
  '浙江农林大学', '浙江财经大学', '西湖大学', '宁波诺丁汉大学',
  '皖南医学院', '安徽建筑大学',
  '闽南师范大学',
  '东华理工大学', '景德镇陶瓷大学',
  '齐鲁工业大学', '青岛农业大学', '山东第一医科大学',
  '郑州轻工业大学', '河南医药大学',
  '武汉纺织大学', '武汉轻工大学', '江汉大学',
  '湖南工商大学',
  '广东药科大学', '广州美术学院', '广东财经大学', '佛山大学', '香港中文大学（深圳）',
  '桂林医科大学', '广西民族大学',
  '海南医科大学',
  '四川美术学院', '陆军军医大学',
  '成都信息工程大学', '四川音乐学院', '成都大学',
  '贵州民族大学',
  '云南中医药大学',
  '西藏农牧大学',
  '陕西中医药大学', '西安邮电大学', '空军军医大学',
  '兰州财经大学',
  '北方民族大学',
  '塔里木大学', '喀什大学',
];
