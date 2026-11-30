# Course Compass 全域体验升级与全量数据生态（v3.0）· 演进路线与任务拆解规格书（SDD Roadmap）

> **SDD 规范元数据（Spec Metadata）**
> - **Spec ID**：`CC-SDD-V3-03-ROADMAP`
> - **版本**：`v3.0.0-draft`
> - **状态**：`Draft · Ready for User Review`
> - **关联规格书**：
>   - 产品需求规格书（PRD）：[`01-PRD-ecosystem-v3.md`](./01-PRD-ecosystem-v3.md)
>   - 技术与架构设计规格书：[`02-TECH-ARCH-ecosystem-v3.md`](./02-TECH-ARCH-ecosystem-v3.md)

---

## 1. 六阶段演进里程碑规划（Milestones M0–M5）

遵循 **「底层专业与网关基建先行 → 联网搜索打通 → 留学千校全仓扩库 & 岗位全专业治理并行 → 竞赛六端融通与前端体验升级 → 全量门禁验收」** 的工程推进顺序：

| 里程碑 | 阶段名称 | 核心交付成果 | 预计工作量 | 准出质量门禁（Exit Gate） |
| :--- | :--- | :--- | :---: | :--- |
| **M0** | **四源智能网关 3.0、全学科专业底座与零乱码简历解析引擎** | `_employment-llm.mjs` v3.0（魔搭 + Google Gemini 3 + 智谱 + 硅基四源接入、修复 `400/402/404` 断链、快慢双轨路由）；落地 16 标准专业族 × 800+ 专业 × 320+ 课程 × 135 技能词表；上线 `/api/profile/parse-resume` 完整 CMap 双栏 PDF 解析、乱码探针与防错配简历分拣守卫 | 1.5 阶段 | 四平台故障注入单测 `100%` 无缝切换；24 个冷热门专业识别率 `100%`；LaTeX/WPS 子集字体 PDF 简历还原率 $\ge 99\%$ 且零岗位族错配 |
| **M1** | **免 Key 多源混合联网搜索引擎重构** | `_firecrawl-local-serve.mjs` 新增公开网页元搜索 + OpenAlex CC0 + GitHub 融合检索与 Top-K 正文抓取；挂载 `/api/search/web` | 1 阶段 | 无付费 `FIRECRAWL_API_KEY` 下，中英文校招/高校官网/冷门专业检索召回率 $\ge 90\%$，SSRF 与 `robots.txt` 守卫全绿 |
| **M2** | **留学库全面铺量：官网目录批抓 + 飞跃手册全仓入库** | 12 大留学学科 Schema 升级；100+ 高校官网 Postgraduate 目录两阶段爬虫；15+ 高校开源《飞跃手册》全仓多申拆解器（含 `applicant_group_id` 档案袋）；SQLite FTS5 与服务端分页检索 | 1.5 阶段 | `abroad.db` 达 **$\ge 100$ 校、$\ge 1,000$ 个官方项目（12 赛道全覆盖）、$\ge 2,000$ 条 Offer+Reject 案例**；契约与反黑产门禁全绿 |
| **M3** | **岗位库“最全最净”治理与冷门专业火爬扩充** | 自动解压挂载 `_research/jd_text.db`；清洗 `jobs.db` 门店房产噪音；扩展 15+ 官方校招 ATS/国聘/24365 实时源与冷门专业火爬补盲管线；重平衡 `_cc-data.json` 精选快照（$\ge 900$ 岗） | 1.5 阶段 | 16 标准专业族每族精选岗 $\ge 25$ 条；30万+ 全量仓带完整 JD 检索零门店噪音；岗位契约单测全绿 |
| **M4** | **简历全字段可编辑工作台、竞赛库六页融通与全链路 UX 升级** | 重构「一键整份简历智能建档」为全字段可编辑/可删合核对工作台；90+ 竞赛收归 `_cc-engine.js` 打通 6 页调用与冲突海图排期；上线「真搜全网」、「学长混申档案袋」、「冷门专业双轨导航」与「💬 全局 AI 追问参谋抽屉」 | 1.5 阶段 | Playwright 无头浏览器 E2E 完整走通简历解析编辑落库、冷门专业建档、千项留学检索、竞赛入海图、真联网搜岗与 AI 追问 |
| **M5** | **静态体积守卫、全量契约回归与性能压测** | 静态内联包配额裁剪与一致性校验；全套契约、冒烟、评测与端到端回归套件升级 | 0.5 阶段 | `check:employment` + `check:abroad` + `check:experience` + 新增简历/搜索/网关单测全部 Exit Code `0` |

---

## 2. 研发任务依赖有向无环图（Executable Task DAG）

完成 `M0`（16 专业族词典 + 四源智能 LLM 网关 + 零乱码简历解析引擎）与 `M1`（多源混合联网搜索底座）后，**简历可编辑工作台（M4-00）**、**留学大规模扩库（M2）**、**全专业岗位扩充（M3）** 与 **竞赛引擎下沉（M4-01）** 四条线可高效并行推进：

```mermaid
flowchart TD
    T01["TASK-V3-M0-01<br/>教育部 800+ 专业词典 + 16 专业族 + 320 课程 + 135 技能底座"]
    T02["TASK-V3-M0-02<br/>四源免费 LLM 网关 v3.0 (魔搭/Gemini3/智谱/硅基 + 快慢双轨容错)"]
    T03["TASK-V3-M0-03<br/>零乱码简历解析 API (完整CMap双栏重排) + 防错配分拣守卫"]

    T11["TASK-V3-M1-01<br/>Firecrawl 免 Key 混合搜索引擎 (公开网页 + OpenAlex + GitHub + 正文提纯)"]
    T12["TASK-V3-M1-02<br/>/api/search/web 接口与全学科联网成长规划升级"]

    T21["TASK-V3-M2-01<br/>留学 12 学科 Schema v1.1 + SQLite FTS5 + 档案袋字段迁移"]
    T22["TASK-V3-M2-02<br/>100+ 高校官网研究生目录两阶段批量采集管线 (1,000+ 项目)"]
    T23["TASK-V3-M2-03<br/>15+ 开源《飞跃手册》全仓多申案例拆解入库 (2,000+ 案例)"]
    T24["TASK-V3-M2-04<br/>/api/abroad/* 服务端分页检索 + 真 AI 混申参谋与双语 SOP/CV"]

    T31["TASK-V3-M3-01<br/>jd_text.db 自动解压挂载 + 30万校招仓去门店噪音治理"]
    T32["TASK-V3-M3-02<br/>15+ 官方校招/国聘实时源 + 火爬 16 专业族冷门岗位补盲管线"]
    T33["TASK-V3-M3-03<br/>16 专业族均衡精选快照导出 (900+ 岗) 与搜全网真联网搜岗 API"]

    T40["TASK-V3-M4-00<br/>一键简历导入全字段可编辑核对工作台 UI 重构 (双向编辑/合并/删除)"]
    T41["TASK-V3-M4-01<br/>CC.COMPETITION_CATALOG 下沉引擎层 + 时间窗口与模板结构化"]
    T42["TASK-V3-M4-02<br/>竞赛库 6 大内部页面调用闭环 + 冲突海图赛事排期联动"]
    T43["TASK-V3-M4-03<br/>前端 UX 全面升级：800+专业联想 / 双轨岗位 / 飞跃档案袋 / 全局AI追问抽屉"]

    T51["TASK-V3-M5-01<br/>静态内联体积预算校准 + 全套自动化门禁与 Playwright E2E 验收"]

    T01 & T02 --> T03 --> T40
    T01 --> T21 & T32 & T41
    T02 --> T12 & T22 & T23 & T24
    T11 --> T12 & T22 & T32 & T33
    T21 --> T22 & T23 --> T24
    T31 --> T32 --> T33
    T41 --> T42
    T12 & T24 & T33 & T40 & T42 --> T43 --> T51
```

---

## 3. 分片原子任务清单（Sharded Atomic Tasks）

### 阶段 M0：四源智能大模型网关 3.0 与全学科专业底座

#### `TASK-V3-M0-01`：构建教育部 800+ 专业三级图谱、16 套培养方案与跨学科技能库
- **关联需求**：`CONST-V3-02`, `REQ-V3-MAJ-01`
- **涉及文件**：新增 `_moe-majors-builder.mjs`，修改 [`_cc-engine.js`](../../../_cc-engine.js)、[`_cc-data.json`](../../../_cc-data.json)、[`employment.schema.json`](../../../employment.schema.json)
- **实现要点**：
  - 解析 `_research/moe.html` 提取教育部 12 门类、93 专业类、800+ 标准专业名称及常见口语别名，映射至 16 个标准专业族；
  - 扩充 `CAREER_DIRECTIONS` 覆盖法务公管、医药临床、建筑城规测绘、化工材料环安、农林食品生科、财会金融、教育心理、传媒设计等全行业职业方向与岗位族；
  - 扩充 16 套标准推荐课表（$\ge 320$ 门课）与 ~135 项跨学科硬技能词表。
- **验收门禁**：`node _smoke.mjs` 验证 24 个覆盖全部 12 门类（含茶学、法医、动医、古生物、城规、阿拉伯语等冷门专业）的测试画像 `100%` 识别非空专业族与对口方向。

#### `TASK-V3-M0-02`：重构 `_employment-llm.mjs` 为四源免费智能网关 `llm-router-3.0`
- **关联需求**：`CONST-V3-04`, `CONST-V3-07`, `REQ-V3-LLM-01`
- **涉及文件**：修改 [`_employment-llm.mjs`](../../../_employment-llm.mjs)、[`_serve.mjs`](../../../_serve.mjs)，新增 `_llm-router-test.mjs`
- **实现要点**：
  - 新增 Google Gemini OpenAI 兼容预设（`generativelanguage.googleapis.com/v1beta/openai`，支持 `gemini-3-flash-preview` / `gemini-3.1-flash-lite` 并自动设置 `reasoning_effort: "low"` 与充足 `max_tokens`）；
  - 调整智谱首选模型为高稳 `glm-4-flash-250414`，动态同步魔搭在线可用模型并增加 `600ms` 突发限流平滑器；
  - 修复 `400 / 402 / 404` 未触发跨平台切换的致命断链 Bug，对硅基流动 `402` 自动标记 `quota_paused` 并秒级路由至魔搭/Gemini/智谱；
  - 实施 `deep`（TTFT `14s`）与 `fast`（TTFT `7s`）双轨路由，解除 `<65字` 硬截断，新增 `POST /api/copilot/chat` 全档案感知多轮追问流式接口。
- **验收门禁**：`node _llm-router-test.mjs` 覆盖 `400/401/402/403/404/429/503/TTFT` 八种异常注入测试全绿，真实联调延迟与输出质量达标。

#### `TASK-V3-M0-03`：构建零乱码 PDF/DOCX 简历解析服务、乱码探针与防错配智能分拣引擎
- **关联需求**：`CONST-V3-04`, `REQ-V3-RES-01`
- **涉及文件**：新增 `_resume-parser-api.mjs`、`_resume-parser-test.mjs`，修改 [`_serve.mjs`](../../../_serve.mjs)、[`_cc-engine.js`](../../../_cc-engine.js)
- **实现要点**：
  - 实现 `POST /api/profile/parse-resume`：集成完整本地 `cMapUrl` + `standardFontDataUrl` 的 `pdfjs-dist` 双栏坐标聚类重排器与 DOCX XML 提取器，配备 `assessExtractedTextQuality()` 乱码率门禁（彻底废除旧版残缺正则抢跑跳过 `pdf.js` 的逻辑）；
  - 实现 `extractFilenameHints()` 从简历文件名补全求职意向与届别，并在本地完成姓名/手机/邮箱 PII 脱敏后调用 `fast` 轨大模型输出标准 `ResumeImportDraftV2`（离线时无缝回退增强版 `CC.parseFullResume` v2）；
  - 重构岗位族与技能反推守卫：以整份简历意向 + 专业族 + 硬核技术词锁定主方向，消除“模块设计”误触发 `视觉与交互设计` 的单字匹配陷阱，并将岗位反推衍生技能改为默认不勾选。
- **验收门禁**：`node _resume-parser-test.mjs` 对多子集字体 PDF、双栏简历及算法/冷门专业简历样本回归测试有效字符还原率 $\ge 99\%$，岗位族错配率为 `0%`。

---

### 阶段 M1：免 Key 多源混合联网搜索引擎重构

#### `TASK-V3-M1-01`：升级 `_firecrawl-local-serve.mjs` 多源免 Key 元搜索与正文提纯引擎
- **关联需求**：`CONST-V3-01`, `REQ-V3-SRC-01`
- **涉及文件**：修改 [`_firecrawl-local-serve.mjs`](../../../_firecrawl-local-serve.mjs)、[`_firecrawl-client.mjs`](../../../_firecrawl-client.mjs)，新增 `_search-contract-test.mjs`
- **实现要点**：
  - 在 `/v2/search` 实现公开网页搜索（Bing Web/RSS + DuckDuckGo Lite）+ OpenAlex CC0 学术/机构检索 + GitHub 检索的多源并发召回与 RRF 去重融合；
  - 严格保留 SSRF 私网拦截与 `robots.txt` 守卫，遇到任何反爬挑战码（`403/429`/验证码页）零对抗静默切源。
- **验收门禁**：`node _search-contract-test.mjs` 验证离线契约与在线无 Key 中文/英文检索召回率 $\ge 90\%$。

#### `TASK-V3-M1-02`：挂载 `/api/search/web` 与重构 `_employment-growth.mjs` 全学科联网规划
- **关联需求**：`REQ-V3-SRC-01`, `REQ-V3-MAJ-01`
- **涉及文件**：新增 `_web-search-api.mjs`，修改 [`_serve.mjs`](../../../_serve.mjs)、[`_employment-growth.mjs`](../../../_employment-growth.mjs)
- **实现要点**：支持按 `jobs / abroad / academic / general` 意图改写查询并并发抓取 Top-3 正文摘要；将成长路线联网检索从 28 个理工技能扩展至全部 16 标准专业族（接入 OpenAlex 开放获取论文替代慢速单一的 Crossref）。
- **验收门禁**：法学、医学、经管、汉语言、计算机等不同专业调用 `/employment/roadmaps/research` 均能返回真实相关的项目/案例与学术文献，零 `skipped`。

---

### 阶段 M2：留学库全面铺量（高校官网目录 + 飞跃手册全仓入库）

#### `TASK-V3-M2-01`：升级 `study-abroad.schema.json`（12 赛道 + 16 专业族 + 档案袋）与 SQLite FTS5
- **关联需求**：`REQ-V3-ABR-01`, `REQ-V3-ABR-02`
- **涉及文件**：修改 [`study-abroad.schema.json`](../../../study-abroad.schema.json)、[`_abroad-schema.sql`](../../../_abroad-schema.sql)、[`_abroad-db.mjs`](../../../_abroad-db.mjs)、[`_abroad-contract-test.mjs`](../../../_abroad-contract-test.mjs)
- **实现要点**：扩展 12 留学赛道枚举与 16 本科专业族枚举，新增 `applicant_group_id`、`raw_program_title` 与 FTS5 全文搜索索引。
- **验收门禁**：`node _abroad-contract-test.mjs` 新旧字段兼容与严格校验全绿。

#### `TASK-V3-M2-02`：实现 100+ 高校官网研究生目录批量采集管线并完成千级项目入库
- **关联需求**：`CONST-V3-01`, `REQ-V3-ABR-01`
- **涉及文件**：新增 `_abroad-dir-crawler.mjs`、`docs/sdd/study-abroad/universities-seed-100.json`，修改 [`_abroad-program-ingestor.mjs`](../../../_abroad-program-ingestor.mjs)
- **实现要点**：基于 OpenAlex/Hipo 核验 100+ 所主流留学高校官方目录入口，批量发现并抓取各院系硕士/MPhil/PhD 项目，使用规则 + Fast LLM（强制校验官网原句存在性）提取结构化准入条件写入 `_research/abroad.db`。
- **验收门禁**：`abroad.db` 入库有效官网项目 $\ge 1,000$ 个，12 大学科赛道无空白，每条项目 `100%` 带合法官方 URL 与 `requirementQuote`。

#### `TASK-V3-M2-03`：实现白名单开源《飞跃手册》全仓递归解析器并入库 2,000+ 双样本案例
- **关联需求**：`CONST-V3-05`, `REQ-V3-ABR-02`
- **涉及文件**：新增 `_abroad-feiyue-repo.mjs`，修改 [`_abroad-feiyue-parser.mjs`](../../../_abroad-feiyue-parser.mjs)、[`_abroad-cleaner.mjs`](../../../_abroad-cleaner.mjs)
- **实现要点**：遍历 15+ 所高校开源飞跃手册全仓文档，提取申请人背景头并拆解其名下全部 `Offer` 与 `Reject` 投递记录，通过 `applicant_group_id` 建立一人多申关联，执行反保录黑产拦截与双层 PII 脱敏。
- **验收门禁**：`abroad.db` 案例总量 $\ge 2,000$ 条，含丰富多申档案袋样本，PII 残留为 `0`。

#### `TASK-V3-M2-04`：升级 `/api/abroad/*` 服务端全仓分页、官网实时查项目与真 AI 文书/对比
- **关联需求**：`REQ-V3-ABR-01`, `REQ-V3-SRC-01`, `REQ-V3-LLM-01`
- **涉及文件**：修改 [`_abroad-api.mjs`](../../../_abroad-api.mjs)、[`_abroad-snapshot.mjs`](../../../_abroad-snapshot.mjs)
- **实现要点**：支持服务端 FTS5 关键词/赛道/专业族/预算毫秒级分页查询、按 `applicantGroupId` 查询学长全套混申战绩、新增 `POST /api/abroad/live-lookup` 实时联网核验未入库官网项目，并将 `/llm/sop-outline` 与 `/llm/compare` 正式接入 `deep` 轨大模型（保留 `evidenceId` 强校验与零显存规则兜底）。
- **验收门禁**：1,200+ 项目服务端检索响应 `< 40ms`，有据文书零幻觉数字单测通过。

---

### 阶段 M3：岗位库“最全最净”治理与冷门专业火爬扩充

#### `TASK-V3-M3-01`：实现 `_research/jd_text.db` 自动解压挂载与 30 万仓去噪音治理
- **关联需求**：`CONST-V3-03`, `REQ-V3-JOB-01`
- **涉及文件**：修改 [`_employment-live-api.mjs`](../../../_employment-live-api.mjs)，新增 `_warehouse-prepare.mjs`
- **实现要点**：自动检测并将 `_research/jd_text.db.gz` 解压至 `_research/jd_text.db`（移除原硬编码外部路径）；在全量仓查询中剔除房产中介与茶饮零售门店噪音源，优先排序带完整 JD 正文的应届与实习岗位。
- **验收门禁**：全量仓检索返回结果完整 JD 覆盖率大幅提升，黑名单噪音源出现率为 `0%`。

#### `TASK-V3-M3-02`：扩展 15+ 实时校招源与火爬 16 专业族（含冷门专业）岗位补盲管线
- **关联需求**：`CONST-V3-01`, `CONST-V3-02`, `REQ-V3-JOB-01`
- **涉及文件**：新增 `_crawl-niche-jobs.mjs`，修改 [`_employment-live-api.mjs`](../../../_employment-live-api.mjs)、[`_enrich-catalog.mjs`](../../../_enrich-catalog.mjs)
- **实现要点**：扩展字节、美团、华为、京东及医药/律所/制造/建筑/财经名企公开 ATS 与国聘/24365 采集器，针对冷门专业执行定向火爬补盲，按 16 专业族均衡配额导出 `~960` 条精选岗位快照。
- **验收门禁**：`node _employment-contract-test.mjs` 通过，且断言全部 16 个标准专业族在 `_cc-data.json` 中均有 $\ge 25$ 条对口岗位。

#### `TASK-V3-M3-03`：上线 `POST /api/employment/live/web-jobs` 真联网搜岗能力
- **关联需求**：`REQ-V3-SRC-01`, `REQ-V3-JOB-01`
- **涉及文件**：修改 [`_employment-live-api.mjs`](../../../_employment-live-api.mjs)
- **实现要点**：联动 `M1` 混合搜索引擎实时发现全网公开校招与实习网页，提取正文并标准化为带 `A_OFFICIAL / B_EXPERIENCE` 溯源链接的实时岗位卡。
- **验收门禁**：输入冷门专业关键词可在 `8s` 内返回带真实可点击投递链接的结构化岗位候选。

---

### 阶段 M4：简历全字段可编辑工作台、竞赛库六页融通与全链路客户体验升级

#### `TASK-V3-M4-00`：重构「一键整份简历智能建档」全字段可编辑核对工作台 UI
- **关联需求**：`REQ-V3-RES-01`, `REQ-V3-RES-02`
- **涉及文件**：修改 [`index.html`](../../../index.html)、[`_employment-e2e.mjs`](../../../_employment-e2e.mjs)
- **实现要点**：
  - 修复前端 `ccExtractPdfText` 顺序（优先请求本机 `/api/profile/parse-resume`，静态模式优先调用挂载完整 CMap 的 `pdf.js` 并做乱码率校验）；
  - 将 `#cc-resume-import-modal` 重构为全字段双向可编辑核对台：顶部提供学校、专业（带 800+ 专业联想）、年级/毕业年月、学历、均分/排名、求职意向与课程胶囊编辑器；每张经历卡支持直接编辑标题、类型、起止时间、角色、完整正文 Textarea、作品链接与技能标签（增删自如），支持删除单卡、向上合并相邻碎片、手动新增经历，并提供折叠式「查看/修正提取原文并重新分拣」抽屉。
- **验收门禁**：Playwright E2E 实测上传简历后修改学籍与经历标题/正文/技能并点击写入，断言档案与经历工坊 `100%` 同步保存用户编辑结果。

#### `TASK-V3-M4-01`：下沉统一 `CC.COMPETITION_CATALOG` 至引擎层并修复专业匹配
- **关联需求**：`CONST-V3-06`, `REQ-V3-CMP-01`
- **涉及文件**：修改 [`_cc-engine.js`](../../../_cc-engine.js)、[`_cc-data.json`](../../../_cc-data.json)
- **实现要点**：整合全部 92+ 项白名单与行业赛事，补齐英文标准译名、16 专业族映射、报名/决赛月份、备赛工时与经历包装模板，提供 `searchCompetitions`、`recommendCompetitionsForPath/Job`、`mapCompetitionsToAbroadCV` 与 `buildCompetitionMilestones` 同源方法。
- **验收门禁**：`_smoke.mjs` 断言各专业族竞赛推荐准确且与竞赛库页面筛选结果 `100%` 一致。

#### `TASK-V3-M4-02`：打通 6 大内部页面对竞赛库的无感调用与《冲突海图》排期写回
- **关联需求**：`REQ-V3-CMP-01`
- **涉及文件**：修改 [`index.html`](../../../index.html)
- **实现要点**：在 `建立档案/经历工坊`（赛事联想带出模板）、`路径与诊断`（四路径专属推荐赛事）、`就业岗位详情`（缺口对应赛事敲门砖）、`留学详情与文书`（英文 CV 映射）、`实战情报`（赛事胶囊联动）、`冲突海图`（目标竞赛报名/决赛窗口与周负荷叠加）全面接入竞赛底座。
- **验收门禁**：Playwright E2E 验证勾选竞赛目标后，《冲突海图》实时渲染对应赛事节点与负荷变化。

#### `TASK-V3-M4-03`：交付前端全链路客户体验升级（专业联想 / 双轨岗位 / 飞跃档案袋 / 全局 AI 参谋抽屉）
- **关联需求**：`REQ-V3-ABR-02`, `REQ-V3-MAJ-01`, `REQ-V3-SRC-01`, `REQ-V3-LLM-01`
- **涉及文件**：修改 [`index.html`](../../../index.html)、[`start.bat`](../../../start.bat)
- **实现要点**：
  - 建档页上线教育部 800+ 专业秒级搜索联想组件；
  - 岗位库上线冷门专业「本专业深耕 vs 交叉破局」双视图与升级版「🌐 三合一搜全网」面板；
  - 留学库对接后端千级项目服务端搜索分页、同校交叉平替推荐与「📂 学长完整混申档案袋」弹窗；
  - 右上角与各业务详情页接入「💬 AI 航线参谋（含 🌐 联网查证开关 + 四源状态透明徽章）」可追问抽屉；
  - 更新 `start.bat` 一键同时拉起本地 Firecrawl v2 服务（`:3002`）与主后端服务（`:8090`）。
- **验收门禁**：桌面端与移动端视口无溢出，静态模式与本机后端模式切换丝滑无报错。

---

### 阶段 M5：静态体积守卫与全量门禁回归

#### `TASK-V3-M5-01`：静态包配额优化与全套自动化门禁验收
- **关联需求**：`CONST-V3-03`, `CONST-V3-07`, PRD 第 5 节全部 KPI
- **涉及文件**：修改 [`_build-inline.mjs`](../../../_build-inline.mjs)、[`_employment-e2e.mjs`](../../../_employment-e2e.mjs)、[`_employment-eval.mjs`](../../../_employment-eval.mjs)、[`README.md`](../../../README.md)
- **实现要点**：确保万级岗位、千级留学项目与两千条飞跃案例沉淀于本地 SQLite 后端，内联至 `index.html` 的精选快照严格控制在体积门禁内；执行密钥泄露扫描（确保 Git 跟踪文件零私钥字符串）。
- **验收门禁**：
  ```powershell
  node _resume-parser-test.mjs
  node _llm-router-test.mjs
  node _search-contract-test.mjs
  node _abroad-contract-test.mjs
  node _experience-contract-test.mjs
  node _smoke.mjs && node _employment-contract-test.mjs && node _employment-eval.mjs --self-test && node _build-inline.mjs --check && node _employment-e2e.mjs
  ```
  全部 Exit Code `0`。

---

## 4. 需求—架构—测试双向追溯矩阵（RTM）

| PRD 需求 ID | 核心客户价值摘要 | 架构章节（`02-TECH-ARCH`） | 研发任务 ID | 自动化验证门禁 |
| :--- | :--- | :--- | :--- | :--- |
| `REQ-V3-RES-01` | 零乱码 PDF/DOCX 简历提取、文件名意图锚定与防错配智能分拣 | §2.1, §2.2 | `M0-03`, `M4-00` | `_resume-parser-test.mjs` 子集字体/双栏回归 + 零错配断言 |
| `REQ-V3-RES-02` | 一键简历导入全字段双向可编辑、碎片合并/删除与原文重算工作台 | §2.3 | `M4-00` | `_employment-e2e.mjs` 弹窗全字段编辑写回端到端验证 |
| `REQ-V3-ABR-01` | 100+ 高校官网研究生目录批抓、1,000+ 项目与 12 学科全覆盖 | §3.1 | `M2-01`, `M2-02`, `M2-04` | `_abroad-contract-test.mjs` + 12 学科覆盖与官方引文断言 |
| `REQ-V3-ABR-02` | 15+ 开源《飞跃手册》全仓 2,000+ 案例拆解与学长混申档案袋 | §3.2 | `M2-01`, `M2-03`, `M4-03` | 反黑产/PII 扫描门禁 + 档案袋多申聚合 E2E 断言 |
| `REQ-V3-MAJ-01` | 教育部 800+ 本科专业全识别、16 专业族、320 课与 135 技能对齐 | §4.1 | `M0-01`, `M4-03` | `_smoke.mjs` 24 类冷热门专业全链路零 `generic` 单测 |
| `REQ-V3-JOB-01` | 净版 30万+ 仓、`jd_text.db` 自挂载、15+ 实时源与冷门专业扩岗 | §4.2 | `M3-01`, `M3-02`, `M4-03` | `_employment-contract-test.mjs` 16 专业族均衡度与零门店噪音断言 |
| `REQ-V3-CMP-01` | 竞赛库收归同构引擎并在建档/工坊/诊断/岗位/留学/海图 6 页调用 | §5.1, §5.2 | `M4-01`, `M4-02` | `_employment-e2e.mjs` 跨页面赛事关联与冲突海图排期同步测试 |
| `REQ-V3-SRC-01` | 免付费 Key 多源混合联网搜索赋能搜全网、查官网与全科成长规划 | §6.1, §6.2 | `M1-01`, `M1-02`, `M3-03` | `_search-contract-test.mjs` 召回率、SSRF 与零对抗降级断言 |
| `REQ-V3-LLM-01` | 魔搭+Gemini3+智谱+硅基四源容错网关、快慢双轨、全档案追问 | §7.1, §7.2, §7.3 | `M0-02`, `M2-04`, `M4-03` | `_llm-router-test.mjs` 全状态码故障切换 + 真文书防幻觉断言 |

---

## 5. 关键工程风险与应对预案（Risk Mitigation）

| 风险场景 | 风险等级 | 工程防控与兜底机制 |
| :--- | :---: | :--- |
| **LaTeX / WPS / Canva 导出的简历含自定义子集字体、双栏混排或局部转曲** | 高 | 废除手写流解析抢跑，统一走挂载完整 `cMapPacked` 字库的 `pdfjs-dist` + X/Y 双栏坐标聚类重排 + `garbleRatio < 1.5%` 质量门禁；同时在弹窗开放全字段行内编辑与「原始提取文本微调重算」抽屉，确保任何极端排版下用户都有 100% 修正兜底权。 |
| **部分海外高校官网采用重前端 SPA 或海外 CDN 偶发连接慢** | 中 | 本地 Firecrawl 已内置 Playwright/Edge 按需无头渲染与超时控制；采集管线支持断点续传（SQLite 幂等 Upsert），单校超时记入 `abroad_crawl_runs` 重试队列，不阻塞其余 99 所院校入库。 |
| **开源《飞跃手册》叙述体格式自由，纯正则难以 100% 拆准多申结果** | 中 | 采用「Markdown 标题/列表规则预切分 + Fast Tier 免费云模型（`Qwen3.8-Flash-Next` / `glm-4-flash-250414`）JSON Schema 抽取 + `assertAbroadShape` 契约强校验」三级流水线；未明确披露均分或结果的模糊段落宁缺毋滥，绝不猜测编造。 |
| **免费云端大模型高峰期突发并发限流（如魔搭 Burst 429 或 Gemini 503）** | 高 | 网关层内置 per-provider 令牌桶平滑（`600ms` 间隔）+ 全状态码毫秒级跨平台切换（4 平台共 10+ 款在线免费模型互为热备），只有当全部云平台同时断网时才降级至本地确定性专家引擎。 |
| **全量扩库后导致前端首屏内存或 `index.html` 静态包体积暴涨** | 高 | 严格执行冷热分离：`abroad.db`（1,200+ 项目 / 2,000+ 案例）与 `jobs.db`（30 万+ 岗）全部驻留后端按需分页查询；内联进 `index.html` 的 `_cc-data.json` 仅保留每赛道/每专业族代表性精选集，由 `_build-inline.mjs --check` 死守字节红线。 |
