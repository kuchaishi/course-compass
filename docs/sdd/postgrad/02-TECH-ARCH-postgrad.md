# Course Compass 保研·考研反信息差智能决策系统 · 技术与架构设计规格说明书

> **SDD 规范元数据（Spec Metadata）**
> - **Spec ID**：`CC-SDD-PGR-02-TECH-ARCH`
> - **版本**：`v1.0.0`（技术规格与系统架构合一文档）
> - **状态**：`Implemented & Verified (M0–M5 All Gates Green)`
> - **上游需求规格**：[`01-PRD-postgrad.md`](./01-PRD-postgrad.md)
> - **直接复用与扩展的底层资产**：
>   - 教育部 883 本科专业与 16 标准专业族底座：[`_moe-majors-builder.mjs`](../../../_moe-majors-builder.mjs)、[`_moe-majors-v3.json`](../../../_moe-majors-v3.json)
>   - 火爬（Firecrawl）本地引擎与混合联网搜索：[`_firecrawl-local-serve.mjs`](../../../_firecrawl-local-serve.mjs)、[`_firecrawl-client.mjs`](../../../_firecrawl-client.mjs)、[`_web-search-api.mjs`](../../../_web-search-api.mjs)
>   - CMap 完整中文字库 PDF 解析底座：[`_resume-parser-api.mjs`](../../../_resume-parser-api.mjs)（`pdfjs-dist` 坐标流引擎）
>   - 四源纯免费云端大模型智能网关：[`_employment-llm.mjs`](../../../_employment-llm.mjs)（魔搭 ModelScope + Google Gemini + 智谱 GLM + 硅基流动无感自愈瀑布流）
>   - 同构确定性计算引擎与主服务：[`_cc-engine.js`](../../../_cc-engine.js)、[`_serve.mjs`](../../../_serve.mjs)

---

## 1. 总体系统架构设计（System Architecture）

国内保研与考研之所以“信息极度闭塞”，根本原因在于高价值真相分散在**上千个高校二级学院官网存活期仅 7–10 天的 PDF/Excel 公示附件、数十个 GitHub 学生开源仓库、学术论文库以及碎片化的社交播报帖**中。

本系统延续 Course Compass **「后端多源破壁采集与零隐私蒸馏 · 前端同构毫秒级确定性精算 · 静态 GitHub Pages 与本机 SQLite 全量服务双模同源」** 的核心架构范式，构建统一的国内升学子系统（`postgrad`）：

```mermaid
flowchart TB
    subgraph ExtSources["外部公开与开源七轨情报源（严守 robots.txt · 零破解 · 零盗爬商业库）"]
        T_A1["Track A1 · 教育部权威基准<br/>367+推免资格高校名录 + 14门类硕博专业代码库"]
        T_A2["Track A2 · 二级学院通知栏高频差分巡航<br/>150+高校/中科院各所 .edu.cn/.ac.cn<br/>夏令营 / 预推免 / 招生目录 / 考纲变更 / 调剂公告"]
        T_A3["Track A3 · 7-10天公示窗口抢救源<br/>院系《推免接收公示》《复试名单》《拟录取公示》<br/>HTML表 / XLSX / 矢量PDF / 盖红章扫描件"]
        T_B1["Track B1 · 白名单 GitHub 开源升学仓<br/>awesome-summer-camp / pre-recommend / CS-BAOYAN-DDL<br/>+ 15+高校开源《飞跃手册》保研篇&考研篇"]
        T_B2["Track B2 · OpenAlex 开放学术图谱 (CC0)<br/>院系课题组近3年发文活跃度 · 研究主题 · 合著结构"]
        T_C1["Track C1 · 垂直与社交公开索引风向标<br/>牛客保研机试面经 / B站专栏 / 知乎&小红书公开摘要<br/>（优营超发信号 · 初试压分反馈 · 调剂锁定期实测）"]
        T_C2["Track C2 · 按需实时院系深挖探针<br/>用户主动触发冷门院系实时检索与官网解析"]
    end

    subgraph Pipeline["1. 破壁采集、多模态公示蒸馏与三重安全网关层"]
        Watcher["_postgrad-college-watcher.mjs<br/>ETag/Hash 增量检测 + 招生季自适应变频礼貌抓取"]
        Distiller["_postgrad-publicity-distiller.mjs（核心破壁器）<br/>① XLSX/HTML 语义列对齐 + 专项单列剥离(剔除少骨/士兵低分干扰)<br/>② pdfjs-dist CMap 坐标网格重建跨页无框表<br/>③ 云端 VLM 视觉模型识别盖章扫描件<br/>④ 内存级流式统计后物理销毁考生姓名与准考证号 (Zero-PII)"]
        Cleaner["_postgrad-cleaner.mjs（三重安全防火墙）<br/>① Zero-PII 15位考生号/姓名零残留断言<br/>② 天价保过班/代发水刊/假调剂灰产拦截<br/>③ 导师主观人身毁谤言论物理阻断"]
    end

    subgraph Storage["2. 冷热分层存储与静态内联快照层"]
        DB[("_research/postgrad.db (node:sqlite STRICT)<br/>8 张核心表：高校 / 院系专业 / 保研批次 / 考研录统 /<br/>双样本案例 / 课题组信号 / 专项规则 / 巡航审计")]
        Snap["postgrad 精选快照 → _cc-data.json → index.html<br/>（16专业族均衡抽样代表院系 + 双样本案例，< 360KB）"]
    end

    subgraph EngineAPI["3. 同构四大确定性引擎与服务端路由层"]
        Eng["_cc-engine.js 同构引擎簇<br/>• tuimian-gate-1.0（推免权首检 + 综测推演 + 五大专项）<br/>• baoyan-match-1.0（八维入营精算 + 优营效力验真 + 撞期审计）<br/>• kaoyan-match-1.0 & escape-pod-1.0（真名额剪刀差 + 四科拆解 + 同考纲逃生舱）<br/>• dual-hedge-1.0 & postgrad-case-sim-1.0（边缘双线重合度 + 双样本K-NN）"]
        API["_postgrad-api.mjs → _serve.mjs (/api/postgrad/*)<br/>全量检索 / 实时院系探针 / 有据套磁信 & 复试作品包 SSE"]
    end

    subgraph FrontendUX["4. 前端『一舱三模』工作台与全站六域闭环 (index.html)"]
        UI["🎓 保研·考研库 (data-module='postgrad')<br/>🏅 保研推免工作台 ⇄ 📝 考研统考工作台 ⇄ ⚖️ 边缘双线沙盘"]
        Sync["全站同源协同：路径与诊断(A/B) · 竞赛库互跳 · 实战情报 · 冲突海图自动锚点"]
    end

    T_A1 & T_A2 & T_A3 --> Watcher
    T_B1 & T_B2 & T_C1 & T_C2 --> Watcher
    Watcher --> Distiller --> Cleaner --> DB
    DB -->|"16专业族配额导出 (_enrich-catalog.mjs)"| Snap
    DB <--> API
    Snap & API --> Eng --> UI <--> Sync
```

---

## 2. 「想尽一切办法破除信息闭塞」：七轨合规采集与公示蒸馏核心工程设计

针对国内升学数据“非标、短命、盖章扫描件多、真假混杂”的行业顽疾，我们设计了 **七轨互补采集架构**，将孤立信号交叉缝合为高确定性决策数据：

### 2.1 七轨数据源路由与合规采集策略表

| 轨道 | 目标信息痛点 | 具体公开数据源 | 核心抓取与解析技术手段 | 信任级 | 频率与合规护栏 |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **Track A1**<br/>权威基准层 | 本校有无保研权？本科专业对应哪些研究生专业代码？ | 教育部公开 **367+ 所具有推免资格高校名单**、高校《本科教学质量报告》公开保研率、教育部《研究生教育学科专业目录》 | 离线权威构建 + 年度校核；建立 `16 本科专业族 ↔ 14 研究生门类 / 110+ 一级学科与专硕类别（如 0812/0854/0351/0251/1051）` 双向允许跨考矩阵 | `A_OFFICIAL` | 每学年更新；`100%` 官方公开名录 |
| **Track A2**<br/>院系通知巡航层 | 夏令营取消没？预推免哪天偷偷开闸？9月有没有突然改考408？ | 150+ 所双一流/行业强校/中科院研究所的 **研究生院（`yz.*.edu.cn`）与二级学院官网（`cs/ee/law/med.*.edu.cn`）招生通知栏** | 维护结构化订阅表 `grad_college_feeds.json`；使用 `_firecrawl-local-serve.mjs` 执行列表页 `ETag / Last-Modified / DOM 指纹` 增量轮询，命中关键词（`夏令营\|预推免\|推免\|招生简章\|专业目录\|科目调整\|复试\|拟录取\|调剂`）自动深抓正文与附件链接 | `A_OFFICIAL` | 旺季（3-4月、5-10月）每 48h 增量巡检，淡季每周；严守 `robots.txt`，同域名间隔 `≥ 4s` |
| **Track A3**<br/>短命公示抢救层 | **统考扣掉推免到底剩几个真名额？一志愿真实录取最低/中位分是多少？刷人狠不狠？** | 二级学院官网公示期（通常仅 **7–10 个工作日**）内的《推免生拟录取公示》《一志愿复试名单》《统考拟录取名单公示》附件 | **三级多模态表格蒸馏管线**（XLSX/HTML 直解 $\rightarrow$ `pdfjs-dist` 坐标重建矢量表 $\rightarrow$ 云端 VLM 视觉模型 OCR 盖红章扫描件）+ **专项单列剥离器** + **内存聚合后瞬时销毁个人行** | `A_OFFICIAL` | 10月（推免公示季）与 3-4月（统考复试季）高优触发；**落盘强制 `PII_HITS === 0`** |
| **Track B1**<br/>GitHub 开源社区层 | 全网夏令营/预推免实时 DDL 汇总、往年机试真题、同背景学长海投全记录 | 经许可证审核的白名单仓库：`shenyanpai/awesome-summer-camp-*`、`awesome-pre-recommend-*`、`CS-BAOYAN/CS-BAOYAN-DDL`、15+ 高校开源《飞跃手册》保研/考研分册、`See_you_in_BUPT` 等单校开源仓 | GitHub REST Tree/Blob `sha` 增量拉取；复用并扩展飞跃解析器，提取夏令营/预推免 DDL 速查项与带 `applicantGroupId` 的学长完整参营/考研复盘案例 | `B_OPEN_REPO` | 夏令营/预推免季每 24h–72h 增量同步；严格执行仓库白名单与许可证校验 |
| **Track B2**<br/>学术图谱透视层 | 目标院系有哪些强课题组？导师还在不在一线发论文？研究方向跟我的课设搭不搭？ | **OpenAlex API**（`api.openalex.org/works` & `authors`，CC0 协议）+ 学院官方公开师资名录页 | 按高校机构 `ror / openalex_id` 与院系学科聚合近 3 年高活跃研究团队、核心英文/中文主题簇、学生一作友好度统计，完全规避主观诽谤风险 | `A_OFFICIAL` | 每季度增量刷新；OpenAlex Polite Pool 免费日均 10 万次配额 |
| **Track C1**<br/>社区风向校验层 | 某院今年优营是不是海王超发？自命题是不是故意压分？调剂是不是锁满36小时不放人？ | 牛客网保研/考研专区、B站专栏、`robots.txt` 合规模式下的知乎/小红书公开搜索索引摘要（`snippet_only`） | 定向搜索式矩阵（如 `"预推免" "优营" ("鸽穿" OR "递补" OR "超发")`、`"复试" ("保护一志愿" OR "压分")`、`"调剂" "锁定期" "36小时"`）+ **多源交叉印证计数器（独立来源 $\ge 2$ 方可生成排雷预警标签）** | `B_COMMUNITY` | 每周随周度情报巡航运行；对受限站点严禁越权深爬正文 |
| **Track C2**<br/>按需实时探针层 | 用户搜冷门细分专业（如茶学、兽医、法医、小语种、地方科研所）库内暂无最新细则 | 实时全网公开权威页（优先加权 `.edu.cn`、`.ac.cn`、`yz.chsi.com.cn`） | 扩展 `_web-search-api.mjs` 新增 `scope: 'baoyan' \| 'kaoyan'`，实时检索 + Firecrawl 正文提纯 + Fast-Tier 免费云模型结构化抽取 + 原文引文锚定 | `A/B` 动态定级 | 用户在 UI 点击「🌐 实时深挖院系」时按需执行，结果缓存本地 `postgrad.db` |

---

### 2.2 核心技术攻坚：高校公示名单「三级多模态零隐私统计蒸馏器」（`_postgrad-publicity-distiller.mjs`）

高校《拟录取名单公示》是打破保研/考研信息差最硬核的“真相金矿”，但面临三大工程拦路虎：**① 格式极度混乱（跨页无框 PDF、合并单元格 Excel、盖红章倾斜扫描件）；② 专项计划低分混杂（少骨计划/退役士兵计划/非全日制混在同一张表里，直接求 `min` 会算错 60–100 分！）；③ 含有考生姓名与准考证号等敏感个人信息**。

我们设计四步流水线一次性彻底攻克：

```mermaid
flowchart LR
    Raw["院系公开附件字节流<br/>(Buffer in RAM, 绝不落盘保存原表)"] --> T1{"1. 格式嗅探与三级提取"}
    T1 -->|"XLSX / CSV / HTML Table"| E1["表头模糊语义对齐器<br/>HeaderSemanticMapper"]
    T1 -->|"矢量 PDF (含 Type0 字体)"| E2["pdfjs-dist CMap 字库解码<br/>+ X/Y 坐标投影重建跨页行"]
    T1 -->|"扫描件图片 PDF (文本层空/乱码)"| E3["本地先裁剪/遮罩姓名列区域<br/>+ 云端 VLM 仅提取专业与分数统计"]

    E1 & E2 & E3 --> T2["2. 考生类别净化分桶器<br/>剥离『非全日制 / 士兵计划 / 少骨计划 / 强基转段 / 单考』"]
    T2 --> T3["3. 专业级统计聚合计算<br/>• 推免实招占用数 → 统考净剩真名额<br/>• 普通一志愿初试 P10 / Min / Median / P75 / Max<br/>• 一志愿复试人数 vs 拟录取人数 → 真实复录比"]
    T3 --> T4["4. 内存清零与 Zero-PII 门禁<br/>rows.fill(null) + assertZeroPii()<br/>仅输出院系专业聚合 JSON 写入 postgrad.db"]
```

1. **跨高校非标表头语义对齐字典（`HEADER_SYNONYM_MAP`）**：
   - `major_col`：匹配 `专业代码及名称 | 拟录取专业 | 报考专业 | 学科专业 | 专业方向`（自动分离 6 位代码如 `085404` 与中文名）；
   - `init_score_col`：匹配 `初试总成绩 | 初试总分 | 初试成绩 | 统考总分`（自动校验数值区间：满分为 `500` 分制专业落在 `[150, 500]`，管综/图情审计 `300` 分制落在 `[100, 300]`）；
   - `retest_score_col` / `total_score_col`：匹配 `复试成绩`、`综合成绩 | 总评成绩 | 录取总成绩`；
   - `plan_tag_col`：扫描 `学习方式 | 专项计划 | 备注 | 录取类别 | 考生来源` 列。
2. **防失真关键一步——专项与非全剥离规则（`SPECIAL_PLAN_FILTER`）**：
   - 凡备注或学习方式命中 `/(?:非全日制|定向就业\(非全\)|退役大学生士兵|士兵计划|少数民族高层次骨干|少骨|单独考试|强基计划转段|援藏|对口支援)/` 的行，**单独归入专项计数桶，严禁混入普通全日制统考一志愿分数分位计算**！从而彻底消除“看到最低分 265 以为很好考，结果那是士兵专项线，普通统考最低 372”的致命误导。
3. **「统考剩余真名额」交叉核算公式**：
   - 当 9 月发布《招生专业目录》得到专业拟招总人数 $Q_{\text{total}}$（若目录已明确公布不含推免的统考指标则直接取用），10 月底抓取该院《推免生拟录取名单公示》统计该专业实际接收推免生数 $Q_{\text{tuimian}}$（含直博与强基转段占用），实时算出：
     $$Q_{\text{net\_unified}} = \max\big(0,\ Q_{\text{total}} - Q_{\text{tuimian}}\big)$$
   - 在每年 **10 月 20 日–24 日考研正式报名锁死前**，为考生亮出最关键的真名额底牌！
4. **Zero-PII 硬断言守卫（`assertZeroPii(record)`）**：
   - 序列化入库前执行严格扫描：拦截任何 15 位研究生考生编号（`/\b(?:10|11|12|13|14|8\d|9\d)\d{13}\b/`）、18 位身份证号、手机号、邮箱及疑似连续人名列表字段，命中任一特征立即阻断事务并抛错报警。

---

### 2.3 三重内容安全与反灰产清洗网关（`_postgrad-cleaner.mjs`）

在复用 `_abroad-cleaner.mjs` 成熟经验基础上，针对国内保研/考研灰产定制三大过滤层：
1. **反焦虑收割与学术不端灰产拦截器**：
   - 保研天价保过与论文买卖：`/(?:保研全程保过|不过退费协议班|代写代发.{0,8}(?:SCI|EI|CCF|核心|会议|普刊)|发明专利挂名|买大创名额|操作综测绩点|名校导师付费内推)/i`
   - 考研押题诈骗与私域截流：`/(?:绝密考前原题|内部泄题答案|包过调剂名额|导师私下留名额收费|(?:评论区|后台|私信|主页).{0,10}(?:扣|留|发|领).{0,10}(?:报录比|择校白皮书|夏令营大礼包|保研定位))/i`
2. **导师信息合规净网守卫**：
   - 物理拒止任何含有人身侮辱、未证实私生活传闻、私人手机/住址的野生文本，仅允许结构化入库来自高校官网与 OpenAlex 的学术研究领域、发表统计、招生专业代码与培养方案客观信息。
3. **多源社区风向交叉印证机制**：
   - 来自知乎/小红书/牛客的软性信号（如“某院今年取消夏令营”、“某院优营超发”），单帖仅记为 `unconfirmed_hint`；当且仅当 **$\ge 2$ 个独立公开源命中同一院系同一信号，或与学院官网通知原文吻合** 时，才升级为前端可见的正式徽章。

---

## 3. 数据模型与契约定义（SQLite STRICT & JSON Schema Contracts）

### 3.1 SQLite 持久化数据库 Schema（`_research/postgrad.db`）

采用 Node.js 内置 `node:sqlite` `STRICT` 模式建模 **8 张核心关系表**：

```sql
-- 1. 国内高校与科研院所主表（含教育部推免遴选权与阅卷水旱区属性）
CREATE TABLE IF NOT EXISTS pg_universities (
  id                    TEXT PRIMARY KEY NOT NULL, -- u_thu | u_sjtu | u_bupt | u_cas_ia | u_njau
  name_zh               TEXT NOT NULL,
  short_name            TEXT NOT NULL,
  province              TEXT NOT NULL,
  city                  TEXT NOT NULL,
  tier                  TEXT NOT NULL CHECK (tier IN ('c9', '985', '211', 'double_first_class', 'research_inst', 'provincial_key', 'regular_undergrad')),
  has_tuimian_qual      INTEGER NOT NULL CHECK (has_tuimian_qual IN (0, 1)), -- 是否在教育部367+推免资格名录内
  est_tuimian_rate_low  REAL,                      -- 本校整体保研率下界(%), 如 0.25 (25%)，无推免权为 0
  est_tuimian_rate_high REAL,                      -- 本校整体保研率上界(%), 如 0.35 (35%)
  has_guoyou_plan       INTEGER NOT NULL DEFAULT 0 CHECK (has_guoyou_plan IN (0, 1)), -- 是否为国优计划试点校
  has_eng_special_plan  INTEGER NOT NULL DEFAULT 0 CHECK (has_eng_special_plan IN (0, 1)), -- 是否承担工程硕博士改革专项
  national_line_zone    TEXT NOT NULL CHECK (national_line_zone IN ('zone_a', 'zone_b')), -- 考研国家线 A区 / B区
  grading_style_hint    TEXT NOT NULL CHECK (grading_style_hint IN ('strict_dry', 'moderate', 'generous_wet')), -- 公共课主观题阅卷风格参考
  official_gs_domain    TEXT NOT NULL              -- 研究生院官方域名，如 yz.tsinghua.edu.cn
) STRICT;

-- 2. 二级学院与硕士/直博招生专业主表（保研与考研同源共用底座！）
CREATE TABLE IF NOT EXISTS pg_programs (
  id                      TEXT PRIMARY KEY NOT NULL, -- pgp_bupt_scs_085404 | pgp_ruc_law_035101
  schema_version          TEXT NOT NULL CHECK (schema_version = '1.0'),
  university_id           TEXT NOT NULL REFERENCES pg_universities(id),
  college_name            TEXT NOT NULL,             -- 计算机学院（国家示范性软件学院）
  major_code              TEXT NOT NULL,             -- 081200 | 085404 | 035101 | 025100 | 105100
  major_name              TEXT NOT NULL,             -- 计算机科学与技术 | 计算机技术 | 法律（非法学）
  degree_type             TEXT NOT NULL CHECK (degree_type IN ('academic_master', 'prof_master', 'direct_phd', 'guoyou_master', 'eng_special')),
  major_family            TEXT NOT NULL,             -- 对齐 _moe-majors-v3.json 16 标准专业族 (cs, ee_auto, law_pub, med_pharm...)
  cross_major_allowed     TEXT NOT NULL CHECK (cross_major_allowed IN ('any_major', 'same_discipline_group', 'strict_related_only', 'illegal_for_law_grad')),
  -- 注: illegal_for_law_grad 专用于 035101 法律(非法学)，仅限本科非法学专业报考！
  duration_years          REAL NOT NULL CHECK (duration_years BETWEEN 2.0 AND 6.0),
  tuition_rmb_per_year    INTEGER NOT NULL CHECK (tuition_rmb_per_year >= 0), -- 如学硕 8000，专硕 12000~68000
  dorm_policy             TEXT NOT NULL CHECK (dorm_policy IN ('guaranteed', 'campus_lottery', 'none_self_rent', 'subsidy_provided', 'unknown')),
  est_rent_rmb_per_year   INTEGER NOT NULL DEFAULT 0 CHECK (est_rent_rmb_per_year >= 0), -- 若不提供住宿，学校周边合租年均成本估算
  stipend_rmb_per_year    INTEGER NOT NULL DEFAULT 6000, -- 国家助学金+基础学业奖学金保守基准
  official_college_url    TEXT NOT NULL,
  verified_at             TEXT NOT NULL
) STRICT;

-- 3. 保研（推免）批次与优营效力表（覆盖夏令营 / 预推免 / 九推 / 专项）
CREATE TABLE IF NOT EXISTS pg_baoyan_batches (
  id                      TEXT PRIMARY KEY NOT NULL, -- byb_sjtu_se_2027_pre
  program_id              TEXT NOT NULL REFERENCES pg_programs(id),
  intake_year             INTEGER NOT NULL,          -- 2027
  stage                   TEXT NOT NULL CHECK (stage IN ('summer_camp', 'pre_tuimian', 'sept_tuimian', 'special_plan')),
  season_mode             TEXT NOT NULL CHECK (season_mode IN ('active_selection', 'cancelled_shifted_to_pre', 'lecture_no_offer', 'jiutui_friendly')),
  youying_validity        TEXT NOT NULL CHECK (youying_validity IN ('iron_offer', 'ranked_waitlist', 'bonus_or_pass_screen', 'lecture_only', 'unknown')),
  tier_rank_bar_json      TEXT NOT NULL CHECK (json_valid(tier_rank_bar_json)),
  -- 例: {"c9":0.35,"985":0.25,"211":0.12,"double_first_class":0.12,"provincial_key":0.03,"blockedTiers":[]}
  min_cet6_score          INTEGER,                   -- 425 / 450 / 480 / 500 / null(仅要求四级或可六级后补)
  coding_test_policy      TEXT NOT NULL CHECK (coding_test_policy IN ('none', 'hard_gate_acm', 'ccf_csp_replaceable', 'light_coding')),
  assessment_format_json  TEXT NOT NULL CHECK (json_valid(assessment_format_json)), -- ["机试(3h)","英文综合面试","专业课抽题"]
  open_date               TEXT,                      -- "2026-08-05"
  deadline_date           TEXT,                      -- "2026-08-20"
  camp_start_date         TEXT,                      -- 考核起止日期，用于参营撞车检测
  camp_end_date           TEXT,
  official_notice_url     TEXT NOT NULL,
  policy_quote            TEXT NOT NULL,             -- 官网通知原文摘录
  corroboration_count     INTEGER NOT NULL DEFAULT 1,
  verified_at             TEXT NOT NULL
) STRICT;

-- 4. 考研（统考）科目、真名额剪刀差与历年录取分位统计表（100% Zero-PII）
CREATE TABLE IF NOT EXISTS pg_kaoyan_admissions (
  id                        TEXT PRIMARY KEY NOT NULL, -- kya_bupt_085404_2026
  program_id                TEXT NOT NULL REFERENCES pg_programs(id),
  exam_year                 INTEGER NOT NULL,          -- 2026 / 2027
  subj_politics_code        TEXT NOT NULL,             -- "101" | "199"(管综) | "none"
  subj_lang_code            TEXT NOT NULL,             -- "201"(英一) | "204"(英二) | "202/203"(俄日)
  subj_math_or_pro1_code    TEXT NOT NULL,             -- "301"(数一) | "302"(数二) | "303"(数三) | "396"(经综) | "311/312/306/398" | "6XX"(文理自命题业务课一)
  subj_pro2_code            TEXT NOT NULL,             -- "408" | "8XX/9XX"(自命题代码) | "498"(法硕综合) | "none"(300分制大综合)
  subj_pro2_name            TEXT NOT NULL,             -- "计算机学科专业基础" | "809数据结构"
  is_national_unified_pro   INTEGER NOT NULL CHECK (is_national_unified_pro IN (0, 1)), -- 专业课是否为全国统考/联考卷(零自命题压分)
  subject_changed_recent    INTEGER NOT NULL DEFAULT 0 CHECK (subject_changed_recent IN (0, 1)), -- 近2年是否发生考纲突变(如自命题改408)
  subject_change_note       TEXT,                      -- 如 "2025届由803自命题改考408统考"
  prereq_course_tags_json   TEXT NOT NULL CHECK (json_valid(prereq_course_tags_json)), -- 映射本科已修课标签簇
  catalog_total_quota       INTEGER NOT NULL CHECK (catalog_total_quota >= 0), -- 招生目录公布总拟招人数
  actual_tuimian_admitted   INTEGER,                   -- 10月公示实际接收推免生占用数
  net_unified_quota         INTEGER NOT NULL CHECK (net_unified_quota >= 0),   -- 统考剩余真名额(普通全日制)
  national_score_line       INTEGER,                   -- 当年国家线总分
  college_retest_line       INTEGER,                   -- 院系一志愿复试分数线
  admitted_score_min        INTEGER,                   -- 普通一志愿拟录取最低分(已剔除士兵/少骨专项!)
  admitted_score_median     INTEGER,                   -- 普通一志愿拟录取中位分(核心择校锚点!)
  admitted_score_p75        INTEGER,                   -- 普通一志愿拟录取 75 分位稳妥分
  admitted_score_max        INTEGER,
  retest_candidate_count    INTEGER,                   -- 一志愿进复试人数
  first_choice_admitted_cnt INTEGER,                   -- 一志愿最终拟录取人数
  retest_ratio              REAL,                      -- 真实复录比 (如 1.32 表示进132人录100人)
  init_vs_retest_weight     TEXT NOT NULL,             -- 初复试权重比，如 "70:30" | "60:40" | "50:50"
  first_choice_protection   TEXT NOT NULL CHECK (first_choice_protection IN ('strong', 'normal', 'weak_prefers_transfer', 'unknown')),
  accepts_transfer_usual    INTEGER NOT NULL DEFAULT 0 CHECK (accepts_transfer_usual IN (0, 1)), -- 往年是否常规有调剂缺额
  transfer_lock_hours       INTEGER CHECK (transfer_lock_hours IS NULL OR transfer_lock_hours BETWEEN 1 AND 36), -- 调剂志愿锁定期(12/24/36h)
  escape_pod_program_ids    TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(escape_pod_program_ids)), -- 预计算的同考纲平替专业ID
  official_source_url       TEXT NOT NULL,
  source_quote              TEXT NOT NULL,
  verified_at               TEXT NOT NULL
) STRICT;

-- 5. 保研与考研匿名双样本案例表（正向录取 + 候补鸽穿 + 负向被刷 Bar 全收录）
CREATE TABLE IF NOT EXISTS pg_cases (
  id                    TEXT PRIMARY KEY NOT NULL,
  applicant_group_id    TEXT,                        -- 串联同一位前辈的海投组合(如保研投8中3拒5)
  program_id            TEXT NOT NULL REFERENCES pg_programs(id),
  track                 TEXT NOT NULL CHECK (track IN ('baoyan', 'kaoyan')),
  cycle_year            INTEGER NOT NULL,            -- 2025 | 2026 | 2027
  outcome               TEXT NOT NULL CHECK (outcome IN (
    'baoyan_iron_offer', 'baoyan_waitlist_admitted', 'baoyan_camp_rejected_at_retest', 'baoyan_bar_rejected', 'baoyan_youying_pigeoned',
    'kaoyan_first_admitted', 'kaoyan_retest_eliminated', 'kaoyan_transfer_admitted'
  )),
  undergrad_tier        TEXT NOT NULL CHECK (undergrad_tier IN ('c9', '985', '211', 'double_first_class', 'provincial_key', 'regular_undergrad', 'unknown')),
  undergrad_tag         TEXT NOT NULL,               -- 脱敏标签："中流211理工" / "双非财经一本"
  undergrad_major       TEXT NOT NULL,
  major_family          TEXT NOT NULL,
  rank_percent          REAL CHECK (rank_percent IS NULL OR (rank_percent > 0 AND rank_percent <= 100)),
  cet6_score            INTEGER,
  kaoyan_init_score     INTEGER,                     -- 考研样本初试分，如 368
  kaoyan_sub_scores     TEXT,                        -- "政71 英二78 数二115 408:104"
  waitlist_note         TEXT,                        -- 如 "候补第14名，9月28日15:10鸽穿递补上岸"
  highlights_json       TEXT NOT NULL CHECK (json_valid(highlights_json)),
  key_takeaway          TEXT NOT NULL,               -- 入营胜负手 / 初审被卡原因 / 复试逆袭或被刷复盘
  source_channel        TEXT NOT NULL CHECK (source_channel IN ('github_open', 'feiyue_manual', 'nowcoder', 'bilibili_edu', 'zhihu_snippet', 'xhs_snippet')),
  source_url            TEXT NOT NULL,
  simhash64             TEXT NOT NULL CHECK (length(simhash64) = 16),
  verified_at           TEXT NOT NULL
) STRICT;

-- 6. 课题组与研究方向客观学术信号表（OpenAlex + 官网师资聚合，零主观八卦）
CREATE TABLE IF NOT EXISTS pg_lab_signals (
  id                    TEXT PRIMARY KEY NOT NULL,
  program_id            TEXT NOT NULL REFERENCES pg_programs(id),
  group_or_direction    TEXT NOT NULL,               -- 如 "多模态具身智能与机器人感知课题组方向"
  recent_3y_works_cnt   INTEGER NOT NULL DEFAULT 0,  -- 近3年 OpenAlex 收录高相关论文数
  activity_level        TEXT NOT NULL CHECK (activity_level IN ('high_active', 'steady', 'low_recent')),
  research_topics_json  TEXT NOT NULL CHECK (json_valid(research_topics_json)), -- ["Embodied AI","SLAM","Point Cloud"]
  matched_skill_ids     TEXT NOT NULL CHECK (json_valid(matched_skill_ids)),    -- 对齐 Course Compass 标准技能ID
  industry_joint_note   TEXT,                        -- 如 "承担国家工程硕博士专项（联合头部通信/AI企业）"
  official_faculty_url  TEXT NOT NULL,
  verified_at           TEXT NOT NULL
) STRICT;

-- 7. 五大单列专项推免通道政策表
CREATE TABLE IF NOT EXISTS pg_special_tracks (
  id                    TEXT PRIMARY KEY NOT NULL, -- sp_guoyou | sp_eng_phd | sp_zhijiao | sp_defense | sp_direct_phd
  name_zh               TEXT NOT NULL,
  typical_rank_relax    TEXT NOT NULL,             -- 如 "较普通推免放宽约 5%~20% 分位，单列指标不占院系普通名额"
  eligible_families     TEXT NOT NULL CHECK (json_valid(eligible_families)),
  application_window    TEXT NOT NULL,             -- 如 "大三下 6-9月（各试点高校预推免/校内研支团选拔窗口）"
  commitment_and_pros   TEXT NOT NULL,             -- 权利与服务期客观说明（如免试教资 vs 从教履约要求）
  official_policy_url   TEXT NOT NULL
) STRICT;

-- 8. 七轨采集与公示抢救运行审计表
CREATE TABLE IF NOT EXISTS pg_crawl_runs (
  run_id                TEXT PRIMARY KEY NOT NULL,
  started_at            TEXT NOT NULL,
  finished_at           TEXT,
  status                TEXT NOT NULL CHECK (status IN ('running', 'completed', 'partial_ok', 'failed')),
  notices_scanned       INTEGER NOT NULL DEFAULT 0,
  publicity_distilled   INTEGER NOT NULL DEFAULT 0,
  cases_upserted        INTEGER NOT NULL DEFAULT 0,
  pii_or_scams_blocked  INTEGER NOT NULL DEFAULT 0,
  summary_json          TEXT CHECK (summary_json IS NULL OR json_valid(summary_json))
) STRICT;

CREATE INDEX IF NOT EXISTS idx_pg_prog_fam ON pg_programs(major_family, degree_type, dorm_policy);
CREATE INDEX IF NOT EXISTS idx_pg_by_stage ON pg_baoyan_batches(program_id, stage, deadline_date);
CREATE INDEX IF NOT EXISTS idx_pg_ky_prog ON pg_kaoyan_admissions(program_id, exam_year DESC);
CREATE INDEX IF NOT EXISTS idx_pg_case_lookup ON pg_cases(program_id, track, undergrad_tier, outcome);
```

---

## 4. 四大同构确定性引擎算法规格（`_cc-engine.js`）

所有硬性资格判定、风险排雷、分档与科目重合度计算均在 [`_cc-engine.js`](../../../_cc-engine.js) 中以 **纯函数（零随机性、同输入必得同输出）** 实现，前后端 `100%` 同构共享：

### 4.1 本校推免资格与五大专项精算引擎（`tuimian-gate-1.0`）

给定学生档案 $u$（含学校名称 $u.\text{school}$、专业族 $u.\text{majorFamily}$、当前名次 $u.\text{rank}$、专业总人数 $u.\text{rankTotal}$、竞赛与科研成果列表 $u.\text{evidences}$）：
1. **推免遴选权首检**：在 `pg_universities` 名录中检索 $u.\text{school}$：
   - 若匹配到已知高校且 `has_tuimian_qual === 0` $\rightarrow$ 立即返回 `status: 'NO_SCHOOL_QUALIFICATION'`，阻断虚假保研名次计算并推荐统考/留学双路径；
   - 若命中具有推免权高校，读取该校参考保研率带 $[R_{\text{low}}, R_{\text{high}}]$（若用户在顶栏手填了本院去年精确保研率 $R_{\text{user}}$ 则优先采用 $R_{\text{user}}$），记基准名额线 $N_{\text{cut}} = \max(1, \lfloor u.\text{rankTotal} \cdot R_{\text{ref}} \rfloor)$。
2. **裸绩 × 综测排位增益推演**：
   - 设用户配置的裸绩权重为 $\alpha \in [0.70, 1.00]$（默认 $0.85$），综测加分权重为 $1 - \alpha$；扫描 $u.\text{evidences}$ 中命中的教育部白名单赛事（国奖/省一）与学术论文/大创立项，折算标准化综测等效排位前移量 $\Delta r_{\text{bonus}}$，输出普通推免安全度四态：`SAFE_IN_ZONE`（稳在圈内）、`BORDERLINE_FIGHT`（距线 $\pm 5\%$ 边缘博弈区）、`SPECIAL_ONLY`（普通线外但符合前 $30\%$ 专项条件）、`OUT_OF_RANGE`。

---

### 4.2 保研入营八维精算与防鸽定档引擎（`baoyan-match-1.0`）

对任意保研批次 $B$（关联专业 $P$）与学生画像 $u$：
1. **第一阶段：硬门槛资格四态（`eligibility.status`）**
   - 本校无推免资格 $\rightarrow$ `FAIL`；
   - `B.seasonMode === 'cancelled_shifted_to_pre'` 且当前查询夏令营阶段 $\rightarrow$ 提示切换至该院 `pre_tuimian` 主批次；
   - $u.\text{schoolTier} \in B.\text{blockedTiers}$ $\rightarrow$ `FAIL`（标注：`往年入营案例显示该批次强卡双一流/特定院校梯度`）；
   - 若 $u.\text{rankPercent} > B.\text{tierRankBar}[u.\text{schoolTier}] + 0.05$ $\rightarrow$ `FAIL`（在 $+5\%$ 缓冲带内判为 `CONDITIONAL`，提示可凭强科研/CCF高分冲刺或改报该院直博/工程硕博专项）；
   - 六级未达 `B.minCet6Score` $\rightarrow$ `CONDITIONAL`（大三暑期前仍有刷分机会）或九推阶段 `FAIL`。
2. **第二阶段：八维入营竞争力得分与三档定位**
   $$S_{\text{baoyan}}(u, B) = 100 \times \Big(0.26 F_{\text{tier}} + 0.26 F_{\text{rank}} + 0.12 F_{\text{cet6}} + 0.12 F_{\text{courses}} + 0.12 F_{\text{research\_comp}} + 0.06 F_{\text{coding}} + 0.04 F_{\text{degree\_flex}} + 0.02 F_{\text{window}}\Big)$$
   - **定档与防踏空组合审计**：
     - 输出 `reach（冲刺营）/ match（稳妥主力营）/ safety（保底铁营）/ blocked`；
     - **特殊规则**：凡 `B.youyingValidity !== 'iron_offer'`（即超发排位优营或纯宣讲营），**最高仅允许定为 `match`，严禁归入 `safety` 保底档**！从算法根源上杜绝学生把“水优营”当救命保底！

---

### 4.3 考研择校八维适配、真名额风险调整与「同考纲平替逃生舱」引擎（`kaoyan-match-1.0` & `escape-pod-1.0`）

对任意统考招生专业记录 $K$（关联专业 $P$）与学生画像 $u$（及考研偏好 `kaoyanPrefs`）：

1. **硬性报考合法性核验**：
   - 跨考门类禁令：例如 `035101 法律（非法学）` 若学生本科为法学专业代码（`030101K` 等）$\rightarrow$ **`FAIL`**（教育部硬性规定法学本科仅可报 `035102 法律（法学）`）；临床医学专硕（`1051`）要求全日制临床医学五年制本科等硬门槛逐一精确拦截！
2. **课表 → 初试考纲起步优势度 $F_{\text{syllabus}}(u, K) \in [0, 1]$**：
   - 扫描学生 `completedCourses` 与 `inProgressCourses` 对 $K$ 的业务课一（数一/数二/数三/396/311/法硕基础）与业务课二（如 `408` 四门课 vs 单科数据结构）的学分覆盖率及课程成绩，量化计算 **“零基础新学科目负担工时”**。
3. **风险调整后择校适配指数与冲/稳/保定档**：
   定义名额稀缺惩罚因子 $\phi_{\text{quota}}(K)$ 与隐形坑位惩罚因子 $\phi_{\text{trap}}(K)$：
   $$\phi_{\text{quota}}(K) = \begin{cases} 0.35, & K.\text{netUnifiedQuota} \le 2 \text{（推免吃满极危）} \\ 0.70, & 3 \le K.\text{netUnifiedQuota} \le 5 \text{（小名额高波动）} \\ 1.00, & K.\text{netUnifiedQuota} \ge 6 \end{cases}$$
   - 综合学生目标期望总分（或基于院校梯度与课表基础估算的基准战力区间）与该专业 **近 3 年普通一志愿拟录取中位分 $\mu_{\text{med}}$**、复录比 `retestRatio`、一志愿保护度 `firstChoiceProtection`、三年读研净总花费 `totalNetCost3Y = (tuition + estRent - stipend) * durationYears` 输出 `reach / match / safety` 分档及 **六维排雷灯数组 `riskFlags`**。
4. **「同考纲平替逃生舱」相似度算法（`escape-pod-1.0`）**：
   给定主力一志愿 $K_0$，在全库中检索满足 `netUnifiedQuota >= 8`、`firstChoiceProtection !== 'weak_prefers_transfer'` 且未发生恶性缩招的候选集 $\{K_j\}$，计算考纲无缝切换兼容分：
   $$\text{Compat}(K_0, K_j) = 0.45 \cdot \mathbb{I}(\text{SubjPro2Match}) + 0.30 \cdot \text{MathCompat}(K_0, K_j) + 0.15 \cdot \text{LangCompat}(K_0, K_j) + 0.10 \cdot \mathbb{I}(\text{SameMajorFamily})$$
   - 其中 `MathCompat` 遵循向下兼容无损原则：**已按 `数一` 备考可 `1.0` 无损降维切 `数二`；已按 `英一` 备考可 `1.0` 无损降维切 `英二`；已按 `408` 备考可 `0.95` 无损降维切任意单科数据结构/计组自命题**（反之从数二切数一则为 `0.35` 高切换成本）！返回 Top-3 零沉没成本逃生舱专业。

---

### 4.4 保研边缘「双线同源沙盘」引擎（`dual-hedge-1.0`）

给定候选院系专业对 $(B_i, K_i)$（同一高校同一学院的预推免批次 $B_i$ 与统考专业 $K_i$）：
1. **双栖黄金度评分**：
   $$H(u, B_i, K_i) = 0.35 \cdot S_{\text{baoyan\_pre}}(u, B_i) + 0.35 \cdot \phi_{\text{quota}}(K_i) \cdot S_{\text{kaoyan}}(u, K_i) + 0.30 \cdot \text{Overlap}(B_i.\text{assessment}, K_i.\text{subjects})$$
2. 输出 **《3–9 月双线同源复习模块切分单》**：明确列出双线共享核心模块占比（通常 `72%–82%`）、保研附加动作占比与 `9 月 18 日推免公示止损日` 后的无缝切换清单。

---

## 5. 服务端 API 契约、AI 参谋扩展与前端协同协议

### 5.1 服务端 HTTP / SSE 路由规格（`_postgrad-api.mjs` 挂载至 `_serve.mjs`）

所有接口共享 [`_serve.mjs`](../../../_serve.mjs) 的同源校验（`isLocalBrowserAllowed`）与回环限流保护：

| HTTP 方法 & 路径 | 功能职责 | 核心请求参数 | 响应契约要点 |
| :--- | :--- | :--- | :--- |
| `GET /api/postgrad/overview` | 获取全量库统计、367推免高校索引与五大专项基准 | `?majorFamily=cs` | 返回本机 `postgrad.db` 连接态、院校数、批次与录统覆盖统计 |
| `POST /api/postgrad/baoyan/search` | 保研批次全量检索与 `baoyan-match-1.0` 精算排序 | `{ profile, prefs, stage, seasonMode, query, limit }` | 返回带八维明细、`youyingValidity` 徽章与官网引文的批次列表 |
| `POST /api/postgrad/kaoyan/search` | 考研专业全量检索、真名额排雷与逃生舱配对 | `{ profile, prefs, mathFilter, proFilter, dormOnly, minNetQuota }` | 返回带 `netUnifiedQuota`、3年录取分位带、六维排雷灯与逃生舱的列表 |
| `POST /api/postgrad/dual-hedge` | 保研边缘人双栖院系筛选与复习重合度核算 | `{ profile, prefs }` | 返回双栖黄金院系 Top-N、科目复用比例拆解与三道止损锚点日期 |
| `GET /api/postgrad/cases` | 同背景双样本案例检索（`postgrad-case-sim-1.0`） | `?programId=...&track=baoyan&tier=211&rankPct=12` | 独立返回正向录取/鸽穿上岸样本与负向被刷 Bar 警示样本 |
| `GET /api/postgrad/labs` | 查询院系客观课题组学术活跃度信号 | `?programId=...` | 返回 OpenAlex 近3年研究方向簇、活跃度等级与师资官网链接 |
| `POST /api/postgrad/probe-live` | 按需实时深挖任意高校院系最新通知/目录/公示 | `{ university, college, keyword, track }` | 优先检索抓取 `.edu.cn/.ac.cn` 页面，返回结构化摘要与原文证据句 |
| `POST /api/postgrad/llm/cold-email` | 流式生成绑定 `evidenceId` 的保研有据套磁信与简历要点 | `{ profile, programId, labId }` | SSE 流式输出；未读导师文献与缺实测数据处强制保留显式占位符 |
| `POST /api/postgrad/llm/retest-kit` | 流式生成考研复试一页纸个人陈述与项目防穿帮问答卡 | `{ profile, programId, initScore }` | SSE 流式输出；严格基于档案真实课设/竞赛/毕设生成问答对 |
| `POST /api/postgrad/crawl/trigger` | 仅限 `127.0.0.1` 回环触发本机增量巡航与公示蒸馏 | `{ scope: 'baoyan' \| 'kaoyan' \| 'all', dryRun }` | 非本机回环请求强制返回 `403 LOOPBACK_ONLY` |

---

### 5.2 前端加密状态扩展与《冲突海图》自动写回协议

1. **本机 `AES-GCM` 持久化状态扩展（`state.postgrad`）**：
   ```json
   {
     "mode": "baoyan | kaoyan | dual_hedge",
     "customSchoolTuimianRate": null,
     "compWeightAlpha": 0.85,
     "prefs": {
       "degreeTypes": [],
       "regions": [],
       "onlyGuaranteedDorm": false,
       "minNetQuota": 0,
       "onlyStrongProtection": false,
       "mathPolicy": "any",
       "pro2Policy": "any"
     },
     "baoyanBoard": [
       { "batchId": "byb_...", "band": "match", "stageStatus": "applied", "waitlistRank": null }
     ],
     "kaoyanShortlist": {
       "primaryProgramId": "pgp_...",
       "escapePodIds": ["pgp_...", "pgp_..."],
       "targetScores": { "politics": 70, "lang": 75, "mathOrPro1": 115, "pro2": 110 }
     },
     "checklist12Answers": {}
   }
   ```
2. **全局《冲突海图》与 `路径与诊断` 同源同步规则**：
   - `路径与诊断 → A·保研`：直接调用 `CC.evaluateTuimianGate()` + `CC.matchBaoyanBatches()`，实时展示本校推免圈距离、可报专项数与稳妥参营批次代表校；
   - `路径与诊断 → B·考研`：直接调用 `CC.matchKaoyanPrograms()`，实时展示与本人课表最契合的初试科目组合、高净名额保护一志愿代表校与目标中位分；
   - **《冲突海图》自动里程碑注入**：
     - 保研看板内项目的 `报名截止日`、`参营考核起止日` 与 `9月28日九推系统开放` 自动写入海图并标出参营撞期；
     - 考研备选单自动写入 `9月招生简章核验（逃生舱检查点）`、`10月15日-24日统考正式报名`、`12月倒数第二个周末全国初试`、`次年3-4月复试与调剂窗口`；
     - 开启边缘双线模式时，自动注入 `7/15 期末重算` 与 `9/18 推免资格公示止损日` 双锚点，实现四路（保研/考研/留学/就业 + 白名单竞赛）全周期零盲区协同。
