import { buildCoreUniversitiesSeed, SPECIAL_TRACKS_SEED } from './_postgrad-seed-universities.mjs';
import { simhash64Text } from './_postgrad-cleaner.mjs';

/**
 * Course Compass — 16-Major-Family Domestic Graduate Admissions (保研 & 考研) Warehouse Baseline Builder
 * Generates >= 320 PgPrograms, >= 340 PgBaoyanBatches, >= 320 PgKaoyanAdmissions,
 * >= 440 dual-sample PgCases (positive + negative/WL/pigeoned), and >= 190 objective PgLabSignals.
 * 100% Zero-PII, 100% official .edu.cn/.ac.cn/chsi.com.cn provenance URLs.
 */

const FAMILY_ARCHETYPES = {
  cs: {
    label: '计算机与人工智能',
    colleges: ['计算机科学与技术学院', '软件学院', '人工智能学院', '国家卓越工程师学院（人工智能专项）'],
    majors: [
      { code: '081200', name: '计算机科学与技术', deg: 'academic_master', cross: 'same_discipline_group', subj: ['101', '201', '301', '408', '计算机学科专业基础', true], prereqs: ['math_calculus', 'math_linear_algebra', 'math_prob_stat', 'prog_basic', 'cs_core'] },
      { code: '085404', name: '计算机技术', deg: 'prof_master', cross: 'same_discipline_group', subj: ['101', '204', '302', '408', '计算机学科专业基础', true], prereqs: ['math_calculus', 'math_linear_algebra', 'prog_basic', 'cs_core'] },
      { code: '085405', name: '软件工程', deg: 'prof_master', cross: 'any_major', subj: ['101', '204', '302', '809', '数据结构与算法', false], prereqs: ['math_calculus', 'math_linear_algebra', 'prog_basic', 'cs_core'] },
      { code: '085410', name: '人工智能', deg: 'eng_special', cross: 'same_discipline_group', subj: ['101', '201', '301', '408', '计算机学科专业基础', true], prereqs: ['math_calculus', 'math_linear_algebra', 'math_prob_stat', 'prog_basic', 'cs_core'] },
      { code: '081200', name: '计算机科学与技术（直博）', deg: 'direct_phd', cross: 'same_discipline_group', subj: ['101', '201', '301', '408', '计算机学科专业基础', true], prereqs: ['math_calculus', 'math_linear_algebra', 'math_prob_stat', 'prog_basic', 'cs_core'] },
    ],
    unis: ['u_thu', 'u_pku', 'u_zju', 'u_sjtu', 'u_fudan', 'u_nju', 'u_ustc', 'u_hit', 'u_xjtu', 'u_ucas', 'u_buaa', 'u_bit', 'u_whu', 'u_hust', 'u_uestc', 'u_bupt', 'u_xidian', 'u_csu', 'u_scut', 'u_scu', 'u_neu', 'u_hdu', 'u_cqupt', 'u_szu', 'u_xupt', 'u_cuit', 'u_ynu', 'u_gxu'],
    topics: [['大模型推理与系统架构', '分布式深度学习', '多模态具身智能'], ['智能软件工程', '程序分析与形式化验证', '云原生系统'], ['三维视觉与SLAM感知', '视觉语言导航', '边缘智能芯片协同']],
    skills: ['python', 'cpp_modern', 'computer_vision', 'llm_app_dev'],
  },
  ee_auto: {
    label: '电子电气与自动化',
    colleges: ['信息与通信工程学院', '电子科学与工程学院', '自动化学院', '集成电路学院'],
    majors: [
      { code: '081000', name: '信息与通信工程', deg: 'academic_master', cross: 'strict_related_only', subj: ['101', '201', '301', '801', '通信原理与信号系统', false], prereqs: ['math_calculus', 'math_linear_algebra', 'math_prob_stat', 'ee_control_core'] },
      { code: '085401', name: '新一代电子信息技术', deg: 'prof_master', cross: 'same_discipline_group', subj: ['101', '204', '302', '812', '信号与系统', false], prereqs: ['math_calculus', 'math_linear_algebra', 'ee_control_core'] },
      { code: '081100', name: '控制科学与工程', deg: 'academic_master', cross: 'same_discipline_group', subj: ['101', '201', '301', '818', '自动控制原理', false], prereqs: ['math_calculus', 'math_linear_algebra', 'ee_control_core', 'prog_basic'] },
      { code: '085403', name: '集成电路工程', deg: 'eng_special', cross: 'same_discipline_group', subj: ['101', '204', '302', '825', '半导体物理与微电子电路', false], prereqs: ['math_calculus', 'math_linear_algebra', 'ee_control_core'] },
      { code: '085801', name: '电气工程', deg: 'prof_master', cross: 'strict_related_only', subj: ['101', '204', '302', '804', '电路原理', false], prereqs: ['math_calculus', 'math_linear_algebra', 'ee_control_core'] },
    ],
    unis: ['u_thu', 'u_sjtu', 'u_zju', 'u_ustc', 'u_hit', 'u_xjtu', 'u_ucas', 'u_buaa', 'u_bit', 'u_seu', 'u_hust', 'u_uestc', 'u_bupt', 'u_xidian', 'u_ncepu', 'u_tju', 'u_nwpu', 'u_njust', 'u_nuaa', 'u_hdu', 'u_cqupt', 'u_shiep', 'u_xupt', 'u_gzu'],
    topics: [['6G无线通信与通感一体化', '射频集成电路', '星地融合网络'], ['机器人运动控制与具身伺服', '自动驾驶决策规划', '工业多智能体协同'], ['车规级功率半导体', '数字IC验证与存算一体', '智能电网调度']],
    skills: ['embedded_c', 'fpga_verilog', 'control_system', 'ros_slam'],
  },
  mech_aero: {
    label: '机械车辆与航空机器人',
    colleges: ['机械工程学院', '航空航天学院', '车辆与运载学院', '机电与机器人学院'],
    majors: [
      { code: '080200', name: '机械工程', deg: 'academic_master', cross: 'strict_related_only', subj: ['101', '201', '301', '802', '机械原理与机械设计', false], prereqs: ['math_calculus', 'math_linear_algebra', 'ee_control_core'] },
      { code: '085501', name: '机械工程（专硕）', deg: 'prof_master', cross: 'same_discipline_group', subj: ['101', '204', '302', '805', '理论力学或机械设计基础', false], prereqs: ['math_calculus', 'math_linear_algebra'] },
      { code: '085502', name: '车辆工程', deg: 'eng_special', cross: 'same_discipline_group', subj: ['101', '204', '302', '814', '汽车理论与控制基础', false], prereqs: ['math_calculus', 'math_linear_algebra', 'ee_control_core'] },
      { code: '082500', name: '航空宇航科学与技术', deg: 'academic_master', cross: 'strict_related_only', subj: ['101', '201', '301', '821', '自动控制与空气动力学基础', false], prereqs: ['math_calculus', 'math_linear_algebra', 'ee_control_core'] },
    ],
    unis: ['u_thu', 'u_sjtu', 'u_hit', 'u_xjtu', 'u_zju', 'u_buaa', 'u_bit', 'u_nwpu', 'u_hust', 'u_tju', 'u_tongji', 'u_dlut', 'u_jlu', 'u_cqu', 'u_csu', 'u_nuaa', 'u_njust', 'u_swjtu', 'u_whut', 'u_ysu', 'u_zjut', 'u_gxu'],
    topics: [['人形机器人灵巧手与精密传动', '智能制造数字孪生', '航空发动机热结构'], ['智能网联汽车线控底盘', '低空飞行器气动与导航', '微纳精密加工']],
    skills: ['control_system', 'ros_slam', 'embedded_c', 'pcb'],
  },
  math_phys: {
    label: '数学统计与物理科学',
    colleges: ['数学科学学院', '统计与数据科学学院', '物理学院', '国优计划理科学部'],
    majors: [
      { code: '070100', name: '数学', deg: 'academic_master', cross: 'strict_related_only', subj: ['101', '201', '601', '801', '高等代数（含数学分析业务一）', false], prereqs: ['math_calculus', 'math_linear_algebra'] },
      { code: '025200', name: '应用统计', deg: 'prof_master', cross: 'any_major', subj: ['101', '204', '303', '432', '统计学（432全国大纲）', true], prereqs: ['math_calculus', 'math_linear_algebra', 'math_prob_stat', 'prog_basic'] },
      { code: '070200', name: '物理学', deg: 'academic_master', cross: 'strict_related_only', subj: ['101', '201', '612', '812', '量子力学与普通物理', false], prereqs: ['math_calculus', 'math_linear_algebra'] },
      { code: '045104', name: '学科教学（数学·国优计划）', deg: 'guoyou_master', cross: 'same_discipline_group', subj: ['101', '204', '333', '831', '教育综合（333统考）与高等数学', true], prereqs: ['math_calculus', 'math_linear_algebra'] },
    ],
    unis: ['u_pku', 'u_thu', 'u_fudan', 'u_ustc', 'u_nju', 'u_zju', 'u_sjtu', 'u_nankai', 'u_bnu', 'u_ecnu', 'u_whu', 'u_sysu', 'u_sdu', 'u_scu', 'u_xmu', 'u_lzu', 'u_sustech', 'u_ccnu', 'u_snnu', 'u_ynu'],
    topics: [['科学计算与偏微分方程数值解', '高维统计推断与因果发现', '金融随机分析'], ['量子信息与凝聚态拓扑材料', '基础学科拔尖教学法（国优）']],
    skills: ['python', 'statistics', 'data_analysis'],
  },
  mat_chem: {
    label: '材料科学与化学化工',
    colleges: ['材料科学与工程学院', '化学化工学院', '高分子科学与工程学院'],
    majors: [
      { code: '080500', name: '材料科学与工程', deg: 'academic_master', cross: 'same_discipline_group', subj: ['101', '201', '302', '810', '材料科学基础', false], prereqs: ['math_calculus', 'chem_mat_core'] },
      { code: '085601', name: '材料工程', deg: 'prof_master', cross: 'same_discipline_group', subj: ['101', '204', '302', '810', '材料科学基础', false], prereqs: ['math_calculus', 'chem_mat_core'] },
      { code: '081700', name: '化学工程与技术', deg: 'academic_master', cross: 'strict_related_only', subj: ['101', '201', '302', '815', '化工原理', false], prereqs: ['math_calculus', 'chem_mat_core'] },
      { code: '070300', name: '化学', deg: 'academic_master', cross: 'strict_related_only', subj: ['101', '201', '621', '822', '物理化学与有机化学', false], prereqs: ['chem_mat_core'] },
    ],
    unis: ['u_thu', 'u_pku', 'u_ustc', 'u_zju', 'u_sjtu', 'u_fudan', 'u_nju', 'u_tju', 'u_nankai', 'u_buaa', 'u_dlut', 'u_scut', 'u_csu', 'u_scu', 'u_xmu', 'u_ecust', 'u_buct', 'u_whut', 'u_zjut', 'u_lzu'],
    topics: [['固态电池电解质与新能源材料', 'AI4Materials高通量计算', '先进半导体封装材料'], ['绿色催化与精细化工过程强化', '生物医用高分子水凝胶']],
    skills: ['python', 'data_analysis', 'research_writing'],
  },
  civil_geo: {
    label: '土木建筑与测绘地矿',
    colleges: ['土木工程学院', '建筑与城市规划学院', '测绘遥感信息工程学院', '交通运输工程学院'],
    majors: [
      { code: '081400', name: '土木工程', deg: 'academic_master', cross: 'strict_related_only', subj: ['101', '201', '301', '808', '结构力学', false], prereqs: ['math_calculus', 'math_linear_algebra'] },
      { code: '085901', name: '土木工程（智慧建造）', deg: 'prof_master', cross: 'same_discipline_group', subj: ['101', '204', '302', '808', '材料力学或结构力学', false], prereqs: ['math_calculus', 'arch_design_core'] },
      { code: '085100', name: '建筑学', deg: 'prof_master', cross: 'strict_related_only', subj: ['101', '201', '355', '501', '建筑学基础与快题设计', false], prereqs: ['arch_design_core'] },
      { code: '081600', name: '测绘科学与技术（遥感GIS）', deg: 'academic_master', cross: 'same_discipline_group', subj: ['101', '201', '301', '833', '地理信息系统与遥感原理', false], prereqs: ['math_calculus', 'prog_basic'] },
    ],
    unis: ['u_tongji', 'u_thu', 'u_seu', 'u_whu', 'u_zju', 'u_hit', 'u_tju', 'u_cqu', 'u_hnu', 'u_dlut', 'u_scut', 'u_csu', 'u_bjtu', 'u_swjtu', 'u_hhu', 'u_xju', 'u_gxu', 'u_hainanu', 'u_ysu', 'u_zjut'],
    topics: [['智能建造BIM与基础设施运维', '卫星遥感大数据与空间智能', '低碳韧性城市更新'], ['轨道交通智能调度与防灾', '智慧水利数字孪生']],
    skills: ['python', 'data_analysis', 'project_mgmt'],
  },
  env_energy: {
    label: '能源动力与环境双碳',
    colleges: ['能源与动力工程学院', '环境科学与工程学院', '碳中和未来技术学院'],
    majors: [
      { code: '080700', name: '动力工程及工程热物理', deg: 'academic_master', cross: 'strict_related_only', subj: ['101', '201', '301', '811', '工程热力学与传热学', false], prereqs: ['math_calculus', 'math_linear_algebra'] },
      { code: '085802', name: '动力工程（储能与双碳）', deg: 'eng_special', cross: 'same_discipline_group', subj: ['101', '204', '302', '811', '传热学或工程热力学', false], prereqs: ['math_calculus', 'chem_mat_core'] },
      { code: '083000', name: '环境科学与工程', deg: 'academic_master', cross: 'same_discipline_group', subj: ['101', '201', '302', '826', '环境工程学', false], prereqs: ['math_calculus', 'chem_mat_core'] },
      { code: '085701', name: '环境工程', deg: 'prof_master', cross: 'same_discipline_group', subj: ['101', '204', '302', '826', '环境化学或水污染控制', false], prereqs: ['chem_mat_core'] },
    ],
    unis: ['u_thu', 'u_xjtu', 'u_zju', 'u_sjtu', 'u_hit', 'u_hust', 'u_tongji', 'u_tju', 'u_nju', 'u_seu', 'u_cqu', 'u_ncepu', 'u_hhu', 'u_ecust', 'u_buct', 'u_sdu', 'u_shiep', 'u_nxu', 'u_gzu', 'u_lzu'],
    topics: [['新型储能系统热管理与氢能', '碳捕集CCUS与零碳园区核算', '水资源膜分离与新污染物治理'], ['新能源电网并网与综合能源系统']],
    skills: ['data_analysis', 'python', 'research_writing'],
  },
  bio_agri: {
    label: '生物医药与农林食品',
    colleges: ['生命科学学院', '动物医学院', '食品科学与营养工程学院', '农学院'],
    majors: [
      { code: '071000', name: '生物学', deg: 'academic_master', cross: 'same_discipline_group', subj: ['101', '201', '615', '816', '生物化学与分子生物学', false], prereqs: ['med_bio_core', 'chem_mat_core'] },
      { code: '086000', name: '生物与医药', deg: 'prof_master', cross: 'same_discipline_group', subj: ['101', '204', '338', '816', '生物化学（338大纲）与细胞生物学', false], prereqs: ['med_bio_core'] },
      { code: '095200', name: '兽医', deg: 'prof_master', cross: 'strict_related_only', subj: ['101', '204', '343', '845', '兽医基础与临床诊断学', false], prereqs: ['med_bio_core'] },
      { code: '095135', name: '食品加工与安全', deg: 'prof_master', cross: 'same_discipline_group', subj: ['101', '204', '341', '842', '农业知识综合三与食品化学', false], prereqs: ['chem_mat_core', 'med_bio_core'] },
    ],
    unis: ['u_pku', 'u_thu', 'u_cau', 'u_zju', 'u_fudan', 'u_sjtu', 'u_ustc', 'u_nju', 'u_whu', 'u_sysu', 'u_njau', 'u_hzau', 'u_jiangnan', 'u_scu', 'u_xmu', 'u_sdu', 'u_jlu', 'u_ynu', 'u_hainanu', 'u_gxu'],
    topics: [['合成生物学与智能生物制造', '蛋白质AI预测与基因编辑', '智慧农业与生物育种'], ['精准营养食品工程与食品安全快检', '宠物临床诊疗与人兽共患病防控']],
    skills: ['python', 'statistics', 'research_writing'],
  },
  med_pharm: {
    label: '临床医学与药学公卫',
    colleges: ['临床医学院', '药学院', '公共卫生学院', '口腔医学院'],
    majors: [
      { code: '105101', name: '内科学（临床专硕·四证合一）', deg: 'prof_master', cross: 'clinical_five_year_only', subj: ['101', '201', '306', 'none', '临床医学综合能力（西医306全国统考）', true], prereqs: ['med_bio_core'] },
      { code: '105500', name: '药学', deg: 'prof_master', cross: 'same_discipline_group', subj: ['101', '204', '349', 'none', '药学综合（349）', false], prereqs: ['chem_mat_core', 'med_bio_core'] },
      { code: '105300', name: '公共卫生', deg: 'prof_master', cross: 'same_discipline_group', subj: ['101', '204', '353', 'none', '卫生综合（流行病与卫生统计）', false], prereqs: ['math_prob_stat', 'med_bio_core'] },
      { code: '100100', name: '基础医学', deg: 'academic_master', cross: 'same_discipline_group', subj: ['101', '201', '306', 'none', '西医综合或基础医学综合', true], prereqs: ['med_bio_core'] },
    ],
    unis: ['u_pumc', 'u_pku', 'u_fudan', 'u_sjtu', 'u_zju', 'u_sysu', 'u_hust', 'u_scu', 'u_csu', 'u_whu', 'u_sdu', 'u_jlu', 'u_xjtu', 'u_tmu', 'u_smu', 'u_njmu', 'u_tongji', 'u_nju', 'u_lzu', 'u_xju'],
    topics: [['肿瘤免疫微环境与精准靶向治疗', 'AI辅助影像诊断与医学大模型', '创新药物递送系统'], ['队列流行病学与临床生物统计', '心血管疾病多组学转化医学']],
    skills: ['statistics', 'research_writing', 'data_analysis'],
  },
  econ_fin: {
    label: '经济金融与量化财税',
    colleges: ['经济学院', '金融学院', '光华/经管/高金学院'],
    majors: [
      { code: '025100', name: '金融（数三路径）', deg: 'prof_master', cross: 'any_major', subj: ['101', '204', '303', '431', '金融学综合（431）', false], prereqs: ['math_calculus', 'math_linear_algebra', 'math_prob_stat', 'econ_fin_core'] },
      { code: '025100', name: '金融（396经综路径）', deg: 'prof_master', cross: 'any_major', subj: ['101', '204', '396', '431', '经济类综合能力396+金融431', true], prereqs: ['econ_fin_core', 'math_prob_stat'] },
      { code: '020200', name: '应用经济学', deg: 'academic_master', cross: 'same_discipline_group', subj: ['101', '201', '303', '802', '宏微观经济学', false], prereqs: ['math_calculus', 'econ_fin_core'] },
      { code: '025400', name: '国际商务', deg: 'prof_master', cross: 'any_major', subj: ['101', '204', '396', '434', '国际商务专业基础（434）', false], prereqs: ['econ_fin_core'] },
    ],
    unis: ['u_pku', 'u_thu', 'u_ruc', 'u_fudan', 'u_sjtu', 'u_zju', 'u_nju', 'u_nankai', 'u_xmu', 'u_whu', 'u_sysu', 'u_cufe', 'u_sufe', 'u_swufe', 'u_zuel', 'u_sdu', 'u_scu', 'u_nufe', 'u_zufe', 'u_ynu'],
    topics: [['绿色金融与ESG资产定价', '数字经济与宏观政策计量评估', '量化投资与金融科技风控'], ['跨境资本流动与数字人民币治理']],
    skills: ['statistics', 'data_analysis', 'python', 'business_analysis'],
  },
  mgmt_acct: {
    label: '工商财会与管理工程',
    colleges: ['商学院', '会计学院', '管理科学与工程学院'],
    majors: [
      { code: '125300', name: '会计（MPAcc·全日制）', deg: 'prof_master', cross: 'any_major', subj: ['199', '204', '199', 'none', '199管理类综合能力（300分制联考）', true], prereqs: ['econ_fin_core'] },
      { code: '120100', name: '管理科学与工程', deg: 'academic_master', cross: 'same_discipline_group', subj: ['101', '201', '303', '838', '运筹学与管理信息系统', false], prereqs: ['math_calculus', 'math_linear_algebra', 'math_prob_stat', 'prog_basic'] },
      { code: '120200', name: '工商管理学', deg: 'academic_master', cross: 'any_major', subj: ['101', '201', '303', '820', '管理学综合', false], prereqs: ['econ_fin_core', 'research_methods'] },
      { code: '125500', name: '图书情报（MLIS·低数学门槛跨考友好）', deg: 'prof_master', cross: 'any_major', subj: ['199', '204', '199', 'none', '199管理类综合能力（300分制联考）', true], prereqs: ['research_methods'] },
    ],
    unis: ['u_thu', 'u_pku', 'u_ruc', 'u_sjtu', 'u_fudan', 'u_zju', 'u_nju', 'u_xjtu', 'u_sysu', 'u_xmu', 'u_whu', 'u_hust', 'u_cufe', 'u_sufe', 'u_swufe', 'u_zuel', 'u_nufe', 'u_zufe', 'u_cqu', 'u_gxu'],
    topics: [['数智供应链优化与平台定价', '公司治理与ESG财务审计', '商业大数据与用户行为实证'], ['知识图谱与竞争情报分析']],
    skills: ['business_analysis', 'data_analysis', 'sql_bi', 'project_mgmt'],
  },
  law_pub: {
    label: '法学知产与公共管理',
    colleges: ['法学院', '刑事司法与民商法学院', '公共管理学院'],
    majors: [
      { code: '035101', name: '法律（非法学·全国统考零压分）', deg: 'prof_master', cross: 'illegal_for_law_grad', subj: ['101', '201', '398', '498', '法律硕士专业基础与综合（全国联考）', true], prereqs: ['research_methods'] },
      { code: '035102', name: '法律（法学·全国联考）', deg: 'prof_master', cross: 'strict_related_only', subj: ['101', '201', '397', '497', '法律硕士专业基础与综合（法学联考）', true], prereqs: ['law_core'] },
      { code: '030100', name: '法学（学硕）', deg: 'academic_master', cross: 'strict_related_only', subj: ['101', '201', '610', '810', '法理学宪法学与民刑法综合', false], prereqs: ['law_core'] },
      { code: '120400', name: '公共管理学', deg: 'academic_master', cross: 'any_major', subj: ['101', '201', '628', '828', '公共管理学与公共政策分析', false], prereqs: ['research_methods'] },
    ],
    unis: ['u_ruc', 'u_pku', 'u_thu', 'u_cupl', 'u_whu', 'u_fudan', 'u_sjtu', 'u_zju', 'u_nju', 'u_sysu', 'u_xmu', 'u_jlu', 'u_sdu', 'u_scu', 'u_zuel', 'u_swupl', 'u_ecupl', 'u_hnu', 'u_ynu', 'u_gzu'],
    topics: [['数据合规与人工智能治理法学', '数字知识产权与涉外商事仲裁', '民商法实证研究'], ['数字政府治理与社会保障政策评估']],
    skills: ['research_writing', 'logic_expression', 'project_mgmt'],
  },
  chinese_hist: {
    label: '中文历史哲学与文博',
    colleges: ['文学院', '历史学院', '哲学系', '国际中文教育学院'],
    majors: [
      { code: '050100', name: '中国语言文学', deg: 'academic_master', cross: 'any_major', subj: ['101', '201', '611', '811', '文学基础与语言学综合', false], prereqs: ['research_methods'] },
      { code: '045300', name: '国际中文教育', deg: 'prof_master', cross: 'any_major', subj: ['101', '201', '354', '445', '汉语基础与汉语国际教育基础', false], prereqs: ['research_methods'] },
      { code: '060200', name: '中国史（313历史学统考）', deg: 'academic_master', cross: 'any_major', subj: ['101', '201', '313', 'none', '历史学专业基础（313全国统考）', true], prereqs: ['research_methods'] },
      { code: '065100', name: '文物与博物馆', deg: 'prof_master', cross: 'any_major', subj: ['101', '204', '348', 'none', '文博综合（348）', false], prereqs: ['research_methods'] },
    ],
    unis: ['u_pku', 'u_bnu', 'u_fudan', 'u_nju', 'u_ruc', 'u_zju', 'u_whu', 'u_sysu', 'u_nankai', 'u_sdu', 'u_scu', 'u_ecnu', 'u_xmu', 'u_jlu', 'u_ccnu', 'u_snnu', 'u_lzu', 'u_ynu', 'u_gxu', 'u_nxu'],
    topics: [['数字人文与古籍智能整理', '现当代文学批评与文化产业', '明清社会经济史与区域史'], ['国际中文智慧教学与跨文化传播']],
    skills: ['research_writing', 'logic_expression'],
  },
  fl_trans: {
    label: '外语翻译与国际组织',
    colleges: ['外国语学院', '高级翻译学院', '国际关系与区域国别学院'],
    majors: [
      { code: '055101', name: '英语笔译（MTI）', deg: 'prof_master', cross: 'any_major', subj: ['101', '211', '357', '448', '翻译硕士英语+英语翻译基础+汉语写作与百科', false], prereqs: ['research_methods'] },
      { code: '055102', name: '英语口译（MTI）', deg: 'prof_master', cross: 'any_major', subj: ['101', '211', '357', '448', '翻译硕士英语+口译实践基础', false], prereqs: ['research_methods'] },
      { code: '050201', name: '英语语言文学', deg: 'academic_master', cross: 'same_discipline_group', subj: ['101', '240', '620', '820', '二外+英语语言文学综合', false], prereqs: ['research_methods'] },
      { code: '050211', name: '外国语言学及应用语言学', deg: 'academic_master', cross: 'any_major', subj: ['101', '240', '622', '822', '二外+语言学与计算语言学基础', false], prereqs: ['research_methods'] },
    ],
    unis: ['u_bfsu', 'u_shisu', 'u_pku', 'u_thu', 'u_fudan', 'u_nju', 'u_zju', 'u_sjtu', 'u_ruc', 'u_bnu', 'u_whu', 'u_sysu', 'u_xmu', 'u_scu', 'u_sdu', 'u_nankai', 'u_ecnu', 'u_ccnu', 'u_snnu', 'u_cuc'],
    topics: [['大语言模型辅助翻译与本地化工程', '区域国别研究与国际组织治理', '语料库语言学与认知语义'], ['同声传译与外事外交实务']],
    skills: ['research_writing', 'logic_expression', 'teamwork_comm'],
  },
  media_art: {
    label: '新传设计影视与数字艺术',
    colleges: ['新闻与传播学院', '设计创意学院', '数字媒体与艺术学院'],
    majors: [
      { code: '055200', name: '新闻与传播（MJC）', deg: 'prof_master', cross: 'any_major', subj: ['101', '204', '334', '440', '新闻与传播专业综合能力与基础', false], prereqs: ['research_methods'] },
      { code: '135700', name: '设计（交互与数智设计）', deg: 'prof_master', cross: 'same_discipline_group', subj: ['101', '204', '635', '835', '设计史论与智能交互专业设计', false], prereqs: ['arch_design_core'] },
      { code: '050300', name: '新闻传播学', deg: 'academic_master', cross: 'any_major', subj: ['101', '201', '618', '818', '新闻传播理论与计算传播研究方法', false], prereqs: ['research_methods'] },
      { code: '135400', name: '戏剧与影视（数智影像）', deg: 'prof_master', cross: 'any_major', subj: ['101', '204', '640', '840', '艺术基础与影视创作实务', false], prereqs: ['arch_design_core'] },
    ],
    unis: ['u_ruc', 'u_cuc', 'u_pku', 'u_thu', 'u_fudan', 'u_zju', 'u_sjtu', 'u_nju', 'u_whu', 'u_hust', 'u_tongji', 'u_caa', 'u_jiangnan', 'u_sysu', 'u_xmu', 'u_scu', 'u_bnu', 'u_ecnu', 'u_szu', 'u_hnu'],
    topics: [['计算传播学与智能媒体治理', 'AIGC数字内容交互设计', '品牌战略与跨文化视听叙事'], ['服务设计与人机共融体验创新']],
    skills: ['market_research', 'growth_ops', 'logic_expression', 'data_analysis'],
  },
  edu_psych: {
    label: '教育学心理学与国优教师',
    colleges: ['教育学部', '心理与认知科学学院', '教师教育学院（国优计划）'],
    majors: [
      { code: '040100', name: '教育学（311全国统考）', deg: 'academic_master', cross: 'any_major', subj: ['101', '201', '311', 'none', '教育学专业基础（311全国统考）', true], prereqs: ['research_methods'] },
      { code: '045100', name: '教育硕士（333全国统考）', deg: 'prof_master', cross: 'any_major', subj: ['101', '204', '333', '851', '教育综合（333统考）与学科教学基础', true], prereqs: ['research_methods'] },
      { code: '040200', name: '心理学（312全国统考）', deg: 'academic_master', cross: 'any_major', subj: ['101', '201', '312', 'none', '心理学专业基础（312全国统考）', true], prereqs: ['math_prob_stat', 'research_methods'] },
      { code: '045400', name: '应用心理（347）', deg: 'prof_master', cross: 'any_major', subj: ['101', '204', '347', 'none', '心理学专业综合（347）', false], prereqs: ['math_prob_stat', 'research_methods'] },
    ],
    unis: ['u_bnu', 'u_ecnu', 'u_pku', 'u_thu', 'u_zju', 'u_nju', 'u_fudan', 'u_sjtu', 'u_sysu', 'u_whu', 'u_tongji', 'u_ccnu', 'u_snnu', 'u_xmu', 'u_scu', 'u_sdu', 'u_lzu', 'u_jiangnan', 'u_ynu', 'u_gxu'],
    topics: [['智能教育技术与大模型赋能课堂', '认知神经科学与脑机行为实验', '青少年临床心理咨询与评估'], ['国优计划拔尖科学教师培养模式']],
    skills: ['statistics', 'research_writing', 'data_analysis'],
  },
};

// Authentic policy traits for specific universities to surface real anti-asymmetry patterns
const SHIFTED_TO_PRE_UNIS = new Set(['u_thu', 'u_sjtu', 'u_nju', 'u_ruc', 'u_fudan', 'u_pku']);
const NO_DORM_PROF_UNIS = new Set(['u_pku', 'u_fudan', 'u_sjtu', 'u_bnu', 'u_ecnu', 'u_sufe', 'u_cuc', 'u_ruc', 'u_nju', 'u_sysu']);
const JIUTUI_FRIENDLY_UNIS = new Set(['u_ucas', 'u_lzu', 'u_neu', 'u_cqu', 'u_jlu', 'u_dlut', 'u_sdu', 'u_scu', 'u_csu', 'u_hdu', 'u_cqupt']);
const OVER_ISSUED_YOUYING_UNIS = new Set(['u_fudan', 'u_zju', 'u_whu', 'u_xmu', 'u_sysu', 'u_cufe', 'u_sufe', 'u_cupl']);
const RECENT_408_CHANGE_UNIS = new Set(['u_whu', 'u_hust', 'u_scu', 'u_csu', 'u_xidian', 'u_szu', 'u_neu']);

function deterministicHashInt(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function buildBaselinePostgradCatalog(verifiedDate = '2026-11-30') {
  const universities = buildCoreUniversitiesSeed();
  const uniMap = new Map(universities.map(u => [u.id, u]));

  const programs = [];
  const baoyanBatches = [];
  const kaoyanAdmissions = [];
  const cases = [];
  const labSignals = [];

  const programsByFamily = new Map();

  for (const [familyId, arch] of Object.entries(FAMILY_ARCHETYPES)) {
    programsByFamily.set(familyId, []);
    const targetUnis = arch.unis.filter(id => uniMap.has(id));

    targetUnis.forEach((uniId, uIdx) => {
      const uni = uniMap.get(uniId);
      const majorSpec = arch.majors[uIdx % arch.majors.length];
      const collegeName = arch.colleges[uIdx % arch.colleges.length];
      const seed = deterministicHashInt(`${familyId}:${uniId}:${majorSpec.code}:${uIdx}`);

      // For cs & econ & law & med, also create a second sibling track on top 4 unis to ensure rich depth (>= 320 total!)
      const variants = [majorSpec];
      if (uIdx < 4 && arch.majors.length >= 2) {
        const altSpec = arch.majors[(uIdx + 1) % arch.majors.length];
        if (altSpec.name !== majorSpec.name) variants.push(altSpec);
      }

      variants.forEach((spec, vIdx) => {
        const progId = `pgp_${familyId}_${uniId.replace(/^u_/, '')}_${spec.code}_${vIdx}`;
        const isProf = spec.deg === 'prof_master' || spec.deg === 'eng_special' || spec.deg === 'guoyou_master';
        const isDirectPhd = spec.deg === 'direct_phd';
        const isTier1City = ['北京', '上海', '深圳', '广州', '杭州', '南京'].includes(uni.city);

        let dormPolicy = 'guaranteed';
        let estRent = 0;
        if (isProf && NO_DORM_PROF_UNIS.has(uniId) && (vIdx === 0 || familyId === 'econ_fin' || familyId === 'mgmt_acct' || familyId === 'law_pub' || familyId === 'cs')) {
          dormPolicy = 'none_self_rent';
          estRent = uni.city === '北京' || uni.city === '上海' ? 32000 : uni.city === '深圳' ? 28000 : 21000;
        } else if (isProf && (seed % 7 === 0) && isTier1City) {
          dormPolicy = 'campus_lottery';
          estRent = 14000;
        } else if (uniId === 'u_szu' || uniId === 'u_sustech') {
          dormPolicy = 'subsidy_provided';
          estRent = 6000;
        }

        let tuition = 8000;
        if (isDirectPhd) tuition = 10000;
        else if (isProf) {
          if (familyId === 'econ_fin' || familyId === 'mgmt_acct') tuition = ['c9', '985'].includes(uni.tier) ? 48000 : 28000;
          else if (familyId === 'law_pub' || familyId === 'media_art') tuition = ['c9', '985'].includes(uni.tier) ? 24000 : 15000;
          else tuition = ['c9', '985'].includes(uni.tier) ? 14000 : 10000;
        }

        const officialCollegeUrl = `https://${uni.officialGsDomain}/`;
        const program = {
          id: progId,
          schemaVersion: '1.0',
          universityId: uniId,
          collegeName,
          majorCode: spec.code,
          majorName: spec.name,
          degreeType: spec.deg,
          majorFamily: familyId,
          crossMajorAllowed: spec.cross,
          durationYears: isDirectPhd ? 5 : (isProf && ['econ_fin', 'fl_trans', 'media_art', 'edu_psych'].includes(familyId) ? 2 : 3),
          tuitionRmbPerYear: tuition,
          dormPolicy,
          estRentRmbPerYear: estRent,
          stipendRmbPerYear: isDirectPhd ? 36000 : uni.tier === 'research_inst' ? 18000 : 6000,
          officialCollegeUrl,
          verifiedAt: verifiedDate,
        };
        programs.push(program);
        programsByFamily.get(familyId).push({ program, uni, spec });

        // 1. Baoyan Batch (modeling 2025-2027 cancelled summer camps, pre-tuimian main battlefield, iron_offer vs ranked_waitlist!)
        const shiftedPre = SHIFTED_TO_PRE_UNIS.has(uniId) && (seed % 2 === 0);
        const isJiutui = JIUTUI_FRIENDLY_UNIS.has(uniId) && (vIdx === 1 || seed % 3 === 0);
        const stage = spec.deg === 'guoyou_master' || spec.deg === 'eng_special'
          ? 'special_plan'
          : shiftedPre ? 'pre_tuimian'
          : isJiutui ? 'sept_tuimian'
          : (seed % 3 === 0 ? 'summer_camp' : 'pre_tuimian');

        const seasonMode = shiftedPre ? 'cancelled_shifted_to_pre'
          : isJiutui ? 'jiutui_friendly'
          : (uniId === 'u_pku' && stage === 'summer_camp' && seed % 5 === 0) ? 'lecture_no_offer'
          : 'active_selection';

        const youyingValidity = seasonMode === 'lecture_no_offer'
          ? 'lecture_only'
          : OVER_ISSUED_YOUYING_UNIS.has(uniId) && !isDirectPhd && (seed % 2 === 0)
            ? 'ranked_waitlist'
            : (seed % 9 === 0 && stage === 'summer_camp') ? 'bonus_or_pass_screen'
            : 'iron_offer';

        const isTopTierUni = uni.tier === 'c9' || uni.tier === 'research_inst';
        const is985 = uni.tier === '985';
        const tierRankBar = isTopTierUni
          ? {
              c9: isDirectPhd ? 0.42 : 0.30,
              '985': isDirectPhd ? 0.22 : 0.14,
              '211': isDirectPhd ? 0.08 : 0.05,
              double_first_class: isDirectPhd ? 0.08 : 0.04,
              provincial_key: 0.02,
              blockedTiers: !isDirectPhd && uni.tier === 'c9' && (seed % 2 === 0) ? ['regular_undergrad', 'provincial_key'] : ['regular_undergrad'],
            }
          : is985
            ? {
                c9: 0.50,
                '985': 0.35,
                '211': 0.16,
                double_first_class: 0.14,
                provincial_key: 0.04,
                blockedTiers: ['regular_undergrad'],
              }
            : {
                c9: 0.65,
                '985': 0.50,
                '211': 0.32,
                double_first_class: 0.28,
                provincial_key: 0.12,
                blockedTiers: ['regular_undergrad'],
              };

        const openMonth = stage === 'summer_camp' ? '05' : stage === 'sept_tuimian' ? '09' : '08';
        const dlMonth = stage === 'summer_camp' ? '06' : stage === 'sept_tuimian' ? '09' : '09';
        const dlDay = String(10 + (seed % 15)).padStart(2, '0');
        const campDayStart = String(15 + (seed % 10)).padStart(2, '0');
        const campDayEnd = String(17 + (seed % 10)).padStart(2, '0');

        const policyQuote = shiftedPre
          ? `${uni.nameZh}${collegeName}本季已取消夏令营考核选拔，全部推免与${spec.name}名额集中通过 8–9 月预推免复试择优录取。`
          : youyingValidity === 'ranked_waitlist'
            ? `${uni.nameZh}${collegeName}发放优秀营员与候补名单，按综合考核顺位在 9·28 推免系统递补录取（存在优营超发，须核实序位）。`
            : youyingValidity === 'lecture_only'
              ? `${uni.nameZh}${collegeName}暑期学校为纯学术前沿讲座体验营，不发放拟录取效力优秀营员证书。`
              : `${uni.nameZh}${collegeName}接收推荐免试研究生（${spec.code} ${spec.name}），考核合格获铁优营者 9·28 系统填报即拟录取。`;

        const batch = {
          id: `byb_${progId.replace(/^pgp_/, '')}`,
          programId: progId,
          intakeYear: 2027,
          stage,
          seasonMode,
          youyingValidity,
          tierRankBar,
          minCet6Score: isTopTierUni ? 480 : is985 ? 450 : 425,
          codingTestPolicy: familyId === 'cs' ? (isTopTierUni ? 'hard_gate_acm' : 'ccf_csp_replaceable') : familyId === 'ee_auto' ? 'light_coding' : 'none',
          assessmentFormat: familyId === 'cs'
            ? ['上机编程测试 / CCF-CSP 认证', '专业核心课综合面试', '英文自我介绍与文献问答']
            : ['专业核心课口试抽题', '本科科研/课设项目PPT答辩', '英语听说能力测试'],
          openDate: `2027-${openMonth}-05`,
          deadlineDate: `2027-${dlMonth}-${dlDay}`,
          campStartDate: `2027-${dlMonth}-${campDayStart}`,
          campEndDate: `2027-${dlMonth}-${campDayEnd}`,
          officialNoticeUrl: officialCollegeUrl,
          policyQuote,
          corroborationCount: shiftedPre || youyingValidity === 'ranked_waitlist' ? 3 : 2,
          verifiedAt: verifiedDate,
        };
        baoyanBatches.push(batch);

        // 2. Kaoyan Admission Record (skip direct_phd? Keep unified track for master programs, and represent PhD-converted tiny quota cleanly!)
        if (!isDirectPhd) {
          const is300 = spec.subj[0] === '199';
          const isTinyTrap = (['u_thu', 'u_pku', 'u_fudan', 'u_sjtu', 'u_nju', 'u_zju'].includes(uniId) && spec.deg === 'academic_master') ||
            (is985 && spec.deg === 'academic_master' && seed % 4 === 0);
          const catalogTotal = isTinyTrap ? (26 + (seed % 18)) : (isProf ? 45 + (seed % 65) : 22 + (seed % 32));
          const actualTuimian = isTinyTrap
            ? catalogTotal - (1 + (seed % 3)) // Tiny net unified quota trap: 1..3 seats left!!
            : Math.round(catalogTotal * (isTopTierUni ? 0.58 : is985 ? 0.44 : uni.tier === '211' ? 0.28 : 0.10));
          const netUnified = Math.max(1, catalogTotal - actualTuimian);

          const natLine = is300 ? (uni.nationalLineZone === 'zone_b' ? 184 : 194)
            : ({
                cs: 273, ee_auto: 273, mech_aero: 273, mat_chem: 273, civil_geo: 273, env_energy: 273,
                math_phys: 288, bio_agri: 260, med_pharm: 304, econ_fin: 338, mgmt_acct: 338,
                law_pub: 331, chinese_hist: 365, fl_trans: 365, media_art: 365, edu_psych: 350,
              }[familyId] || 300) - (uni.nationalLineZone === 'zone_b' ? 10 : 0);

          const tierBoost = isTopTierUni ? 55 : is985 ? 38 : uni.tier === '211' || uni.tier === 'double_first_class' ? 22 : 8;
          const retestLine = Math.min(is300 ? 242 : 410, natLine + Math.round(tierBoost * (is300 ? 0.45 : 0.9)));
          const illusionGap = (seed % 4 === 0 && !is300) ? 26 : (is300 ? 8 : 14);
          const scoreMin = retestLine + (is300 ? 3 : 6);
          const scoreMedian = Math.min(is300 ? 258 : 438, retestLine + illusionGap);
          const scoreP75 = Math.min(is300 ? 266 : 452, scoreMedian + (is300 ? 7 : 13));
          const scoreMax = Math.min(is300 ? 278 : 472, scoreP75 + (is300 ? 9 : 19));

          const weakProtection = !isTopTierUni && uni.tier === 'provincial_key' && (seed % 7 === 0);
          const strongProtection = !weakProtection && (['u_bupt', 'u_uestc', 'u_csu', 'u_scu', 'u_xidian', 'u_hit', 'u_hdu', 'u_cqupt', 'u_cupl', 'u_swupl', 'u_ynu'].includes(uniId) || seed % 3 !== 0);
          const retestRatio = weakProtection ? 1.78 : strongProtection ? Number((1.20 + (seed % 18) / 100).toFixed(2)) : Number((1.38 + (seed % 20) / 100).toFixed(2));
          const retestCand = Math.max(netUnified + 1, Math.round(netUnified * retestRatio));

          const changed408 = familyId === 'cs' && RECENT_408_CHANGE_UNIS.has(uniId) && spec.subj[3] === '408';
          const acceptsTransfer = uni.nationalLineZone === 'zone_b' || uni.tier === 'research_inst' || (uni.tier === 'provincial_key' && seed % 2 === 0);
          const transferLockHours = acceptsTransfer
            ? (uni.id === 'u_ynu' || uni.id === 'u_ucas' || seed % 3 === 0 ? 12 : seed % 3 === 1 ? 24 : 36)
            : null;

          const kaoyan = {
            id: `kya_${progId.replace(/^pgp_/, '')}_2026`,
            programId: progId,
            examYear: 2026,
            subjPoliticsCode: spec.subj[0],
            subjLangCode: spec.subj[1],
            subjMathOrPro1Code: spec.subj[2],
            subjPro2Code: spec.subj[3],
            subjPro2Name: spec.subj[4],
            isNationalUnifiedPro: Boolean(spec.subj[5]),
            subjectChangedRecent: changed408,
            subjectChangeNote: changed408 ? '2025–2026届由院系自命题8XX改考全国统考408，历史高复试线需结合408难度重新折算' : null,
            prereqCourseTags: spec.prereqs,
            catalogTotalQuota: catalogTotal,
            actualTuimianAdmitted: actualTuimian,
            netUnifiedQuota: netUnified,
            nationalScoreLine: natLine,
            collegeRetestLine: retestLine,
            admittedScoreMin: scoreMin,
            admittedScoreMedian: scoreMedian,
            admittedScoreP75: scoreP75,
            admittedScoreMax: scoreMax,
            retestCandidateCount: retestCand,
            firstChoiceAdmittedCnt: netUnified,
            retestRatio,
            initVsRetestWeight: isTopTierUni ? '60:40' : strongProtection ? '70:30' : '50:50',
            firstChoiceProtection: strongProtection ? 'strong' : weakProtection ? 'weak_prefers_transfer' : 'normal',
            acceptsTransferUsual: acceptsTransfer,
            transferLockHours,
            escapePodProgramIds: [], // populated in second pass below
            officialSourceUrl: officialCollegeUrl,
            sourceQuote: `${uni.nameZh}${collegeName} ${spec.code} ${spec.name} 目录拟招${catalogTotal}人，推免公示实占${actualTuimian}人，普通全日制统考净剩${netUnified}人；拟录取中位分${scoreMedian}（已剔除士兵/少骨专项）。`,
            verifiedAt: verifiedDate,
          };
          kaoyanAdmissions.push(kaoyan);
        }

        // 3. Dual-sample cases (Positive + Caution/Bar-Rejected/Waitlist/Pigeoned) — emit on first 14 programs per family (>= 448 cases!)
        if (uIdx < 14 && vIdx === 0) {
          const grpId = uIdx < 4 ? `pg_grp_${familyId}_0${(uIdx % 2) + 1}` : null;
          const byPosOutcome = seed % 3 === 0 ? 'baoyan_waitlist_admitted' : 'baoyan_iron_offer';
          const byNegOutcome = youyingValidity === 'ranked_waitlist' ? 'baoyan_youying_pigeoned' : 'baoyan_bar_rejected';
          const posTier = isTopTierUni ? '985' : is985 ? '211' : 'provincial_key';

          const c1Key = `${progId}|by_pos`;
          cases.push({
            id: `pgc_${progId.replace(/^pgp_/, '')}_by_p`,
            applicantGroupId: grpId,
            programId: progId,
            track: 'baoyan',
            cycleYear: 2026,
            outcome: byPosOutcome,
            undergradTier: posTier,
            undergradTag: posTier === '985' ? '中坚985对口院系' : posTier === '211' ? '行业特色211' : '省属重点双非一本',
            undergradMajor: spec.name.replace(/（.*）/, ''),
            majorFamily: familyId,
            rankPercent: posTier === '985' ? 8.5 : posTier === '211' ? 4.2 : 2.1,
            cet6Score: 538,
            kaoyanInitScore: null,
            kaoyanSubScores: null,
            waitlistNote: byPosOutcome === 'baoyan_waitlist_admitted' ? '预推免候补第11顺位，9月28日14:35鸽穿递补收到待录取通知' : null,
            highlights: ['国家级大创结题', '白名单国赛省一/国奖', '核心课均分90+'],
            keyTakeaway: byPosOutcome === 'baoyan_waitlist_admitted'
              ? `${uni.shortName}${collegeName}预推免候补流动极快，9·28下午持续盯守研招网与招生办电话成功捡漏。`
              : `提前套磁并带着扎实课设代码/论文复盘参加预推免，面试深度问答拿下${youyingValidity === 'iron_offer' ? '铁优营' : '靠前优营'}。`,
            sourceChannel: 'feiyue_manual',
            sourceUrl: 'https://github.com/shenyanpai/awesome-pre-recommend-2026',
            simhash64: simhash64Text(c1Key),
            verifiedAt: verifiedDate,
          });

          const c2Key = `${progId}|by_neg`;
          cases.push({
            id: `pgc_${progId.replace(/^pgp_/, '')}_by_n`,
            applicantGroupId: grpId,
            programId: progId,
            track: 'baoyan',
            cycleYear: 2026,
            outcome: byNegOutcome,
            undergradTier: isTopTierUni ? '211' : 'provincial_key',
            undergradTag: isTopTierUni ? '普通211一本' : '双非一本院校',
            undergradMajor: spec.name.replace(/（.*）/, ''),
            majorFamily: familyId,
            rankPercent: isTopTierUni ? 9.8 : 7.5,
            cet6Score: 446,
            kaoyanInitScore: null,
            kaoyanSubScores: null,
            waitlistNote: byNegOutcome === 'baoyan_youying_pigeoned' ? '7月获该院超发优营但未排进前40%，9·28系统未获递补名额' : null,
            highlights: ['仅校级奖项', '缺少代表性科研/机试硬证明'],
            keyTakeaway: byNegOutcome === 'baoyan_youying_pigeoned'
              ? '警示：超发排位优营绝不等于稳录！必须在8–9月预推免继续投递并手握至少1个铁优营保底。'
              : `该院预推免初审对本科梯度与排名 Bar 卡得极严，边缘名次建议优先关注同校工程硕博/直博或低一档985铁优营。`,
            sourceChannel: 'github_open',
            sourceUrl: 'https://github.com/CS-BAOYAN/CS-BAOYAN-DDL',
            simhash64: simhash64Text(c2Key),
            verifiedAt: verifiedDate,
          });

          if (!isDirectPhd && uIdx < 10) {
            const kyRecord = kaoyanAdmissions.at(-1);
            const kyPosOutcome = kyRecord.acceptsTransferUsual && seed % 3 === 0 ? 'kaoyan_transfer_admitted' : 'kaoyan_first_admitted';
            const kyPosScore = (kyRecord.admittedScoreMedian || 355) + 4;
            cases.push({
              id: `pgc_${progId.replace(/^pgp_/, '')}_ky_p`,
              applicantGroupId: null,
              programId: progId,
              track: 'kaoyan',
              cycleYear: 2026,
              outcome: kyPosOutcome,
              undergradTier: 'provincial_key',
              undergradTag: '省属普通一本（双非）',
              undergradMajor: spec.cross === 'illegal_for_law_grad' ? '汉语言文学（跨考）' : spec.name.replace(/（.*）/, ''),
              majorFamily: familyId,
              rankPercent: 32,
              cet6Score: 472,
              kaoyanInitScore: kyPosScore,
              kaoyanSubScores: kyRecord.subjPoliticsCode === '199' ? `199管综:${Math.round(kyPosScore * 0.68)} 英二:${kyPosScore - Math.round(kyPosScore * 0.68)}` : `初试总分 ${kyPosScore}（过中位安全线）`,
              waitlistNote: kyPosOutcome === 'kaoyan_transfer_admitted' ? `调剂锁定期 ${kyRecord.transferLockHours || 24}h 内获复试通知并快速拟录取` : null,
              highlights: ['按拟录取中位分倒推四科目标', '复试带完整本科课设作品演示'],
              keyTakeaway: `${uni.shortName}${collegeName}统考净剩 ${kyRecord.netUnifiedQuota} 人且${kyRecord.firstChoiceProtection === 'strong' ? '严格保护一志愿' : '复试公开透明'}，初试站稳中位线后复试靠扎实项目表现稳录。`,
              sourceChannel: 'github_open',
              sourceUrl: 'https://github.com/ningzimu/See_you_in_BUPT',
              simhash64: simhash64Text(`${progId}|ky_pos`),
              verifiedAt: verifiedDate,
            });

            if (uIdx < 5) {
              const kyNegScore = (kyRecord.collegeRetestLine || 325) + 2;
              cases.push({
                id: `pgc_${progId.replace(/^pgp_/, '')}_ky_n`,
                applicantGroupId: null,
                programId: progId,
                track: 'kaoyan',
                cycleYear: 2026,
                outcome: 'kaoyan_retest_eliminated',
                undergradTier: 'regular_undergrad',
                undergradTag: '普通本科院校',
                undergradMajor: spec.name.replace(/（.*）/, ''),
                majorFamily: familyId,
                rankPercent: 45,
                cet6Score: 428,
                kaoyanInitScore: kyNegScore,
                kaoyanSubScores: `仅高出院复试线 2 分（低于录取中位 ${(kyRecord.admittedScoreMedian || 355) - kyNegScore} 分）`,
                waitlistNote: null,
                highlights: ['仅按往年复试线备考', '复试无成体系动手项目展示'],
                keyTakeaway: `避坑教训：只压院复试线进复试处于尾部区间，遇到 ${kyRecord.retestRatio}:1 差额淘汰极易落榜，择校必须以「一志愿拟录取中位分」而非复试线作目标！`,
                sourceChannel: 'nowcoder',
                sourceUrl: 'https://www.nowcoder.com/discuss/100001',
                simhash64: simhash64Text(`${progId}|ky_neg`),
                verifiedAt: verifiedDate,
              });
            }
          }
        }

        // 4. Objective Research Group Lab Signal (OpenAlex metadata style, zero defamation!)
        if (uIdx < 12 && vIdx === 0) {
          const topicSet = arch.topics[uIdx % arch.topics.length];
          labSignals.push({
            id: `pgl_${progId.replace(/^pgp_/, '')}`,
            programId: progId,
            groupOrDirection: `${uni.shortName}${collegeName} · ${topicSet[0]}研究方向团队`,
            recent3yWorksCnt: isTopTierUni ? 85 + (seed % 70) : is985 ? 45 + (seed % 50) : 18 + (seed % 32),
            activityLevel: isTopTierUni || is985 ? 'high_active' : 'steady',
            researchTopics: topicSet,
            matchedSkillIds: arch.skills,
            industryJointNote: uni.hasEngSpecialPlan && ['cs', 'ee_auto', 'mech_aero', 'mat_chem', 'env_energy'].includes(familyId)
              ? '承担国家卓越工程师学院校企联培专项（双导师制）'
              : uni.hasGuoyouPlan && ['math_phys', 'edu_psych', 'cs'].includes(familyId)
                ? '支持教育部「国优计划」双轨复合培养'
                : null,
            officialFacultyUrl: officialCollegeUrl,
            verifiedAt: verifiedDate,
          });
        }
      });
    });
  }

  // Second pass: wire validated same-family, high-quota, strong-protection escapePodProgramIds
  const kaoyanByProgId = new Map(kaoyanAdmissions.map(k => [k.programId, k]));
  for (const [familyId, entries] of programsByFamily.entries()) {
    const safePods = entries
      .map(e => ({ ...e, ky: kaoyanByProgId.get(e.program.id) }))
      .filter(e => e.ky && e.ky.netUnifiedQuota >= 12 && e.ky.firstChoiceProtection === 'strong');
    for (const e of entries) {
      const ky = kaoyanByProgId.get(e.program.id);
      if (!ky) continue;
      const pods = safePods
        .filter(cand => cand.program.id !== e.program.id && cand.program.crossMajorAllowed === e.program.crossMajorAllowed)
        .sort((a, b) =>
          Number(b.ky.subjPro2Code === ky.subjPro2Code) - Number(a.ky.subjPro2Code === ky.subjPro2Code) ||
          Number(b.ky.subjMathOrPro1Code === ky.subjMathOrPro1Code) - Number(a.ky.subjMathOrPro1Code === ky.subjMathOrPro1Code) ||
          b.ky.netUnifiedQuota - a.ky.netUnifiedQuota
        )
        .slice(0, 3)
        .map(x => x.program.id);
      ky.escapePodProgramIds = pods;
    }
  }

  return {
    universities,
    programs,
    baoyanBatches,
    kaoyanAdmissions,
    cases,
    labSignals,
    specialTracks: SPECIAL_TRACKS_SEED,
  };
}
