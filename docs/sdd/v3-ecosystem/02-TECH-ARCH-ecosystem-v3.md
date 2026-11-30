# Course Compass 全域体验升级与全量数据生态（v3.0）· 技术与架构设计规格说明书

> **SDD 规范元数据（Spec Metadata）**
> - **Spec ID**：`CC-SDD-V3-02-TECH-ARCH`
> - **版本**：`v3.0.0-draft`（技术规格与系统架构合一文档）
> - **状态**：`Draft · Ready for User Review`
> - **上游需求规格**：[`01-PRD-ecosystem-v3.md`](./01-PRD-ecosystem-v3.md)
> - **核心运行模式**：**本机全量后端模式优先**（`node --env-file=.env.local _serve.mjs` @ `:8090` + `_firecrawl-local-serve.mjs` @ `:3002`）+ **GitHub Pages 静态精选模式同构兼容**

---

## 1. 总体系统架构设计（System Architecture v3.0）

针对 v3.0「零乱码可编辑简历建档、千校万岗全学科扩库、竞赛库六端下沉、真联网混合搜索、四源高智商免费大模型网关」五大核心工程命题，采用 **「重数据与实时智能沉入本机 Node/SQLite 后端 · 确定性图谱与精选种子同构内联」** 的双层解耦架构：

```mermaid
flowchart TB
    subgraph External["外部公开合规数据源（零破解 · 严守 robots.txt）"]
        U_Dir["100+ 全球高校官网<br/>Postgraduate 目录页 & 项目页"]
        Feiyue["15+ 高校开源《飞跃手册》Git 仓<br/>（THU/USTC/ZJU/SJTU/SUSTech 等 MIT/CC）"]
        JobSrc["15+ 官方校招 ATS + 国聘央企 + 24365<br/>+ 医药/法务/建筑/教育垂直公开招聘源"]
        SearchSrc["免 Key 多源公开搜索源<br/>Bing Web/RSS · DuckDuckGo · OpenAlex CC0 · GitHub"]
    end

    subgraph DataFactory["1. 本地火爬（Firecrawl v2 :3002）数据采集与智能蒸馏工厂"]
        FC_Srv["_firecrawl-local-serve.mjs v2.5<br/>SSRF守卫 + Playwright按需渲染 + 多源免Key混合Search引擎"]
        AbroadPipe["留学两阶段扩库管线<br/>① 目录链接发现器 (_abroad-dir-crawler.mjs)<br/>② 飞跃全仓多申拆解器 (_abroad-feiyue-repo.mjs)"]
        JobPipe["全专业岗位治理与补盲管线<br/>① jobs.db 去门店噪音 + jd_text.db 自动挂载<br/>② 16专业族冷门岗位火爬采集器 (_crawl-niche-jobs.mjs)"]
    end

    subgraph Warehouse["2. 本机 SQLite 全量数据仓 (_research/*.db, node:sqlite STRICT + FTS5)"]
        DB_Abr[("abroad.db<br/>100+校 · 1,200+项目(12赛道)<br/>2,000+双样本案例(含applicant_group_id)")]
        DB_Job[("jobs.db + jd_text.db + calendar.db<br/>净版30万+在招仓 · 完整JD正文<br/>5,611条名企校招日历")]
        DB_Exp[("experiences.db<br/>多源反软广实战经验与竞赛攻略")]
        Snap["均衡抽样快照 (_cc-data.json)<br/>16专业族×320课 · 900+精选岗 · 90+竞赛 · 120精选留学项"]
    end

    subgraph Backend["3. 同源后端服务与智能网关层 (_serve.mjs :8090)"]
        ResAPI["/api/profile/parse-resume<br/>完整CMap版 pdfjs-dist 双栏重排 + 乱码探针 + 脱敏LLM结构化分拣"]
        Eng["_cc-engine.js v3.0（前后端 100% 同构）<br/>• major-taxonomy-2.0（教育部800+专业→16标准族）<br/>• CC.COMPETITION_CATALOG（90+赛事全站同源底座）<br/>• 防错配简历分拣守卫 + match-2.1 / abroad-match-2.0"]
        SearchAPI["/api/search/web 统一联网检索服务<br/>（多路并发召回 + Top-K 正文提纯 + 来源可信分级）"]
        LLMRouter["_employment-llm.mjs v3.0（四源免费智能网关）<br/>魔搭(122B/27B/DS-V4.1) ➔ Gemini 3(Flash/Lite) ➔ 智谱(Flash-250414) ➔ 硅基(自动探活)<br/>全状态码(400/402/404/429/5xx)自愈 + 快慢双轨TTFT + 全档案RAG + 多轮追问"]
    end

    subgraph Frontend["4. 全链路客户体验工作台 (index.html)"]
        M_Prof["一键简历导入可编辑核对台 v2 & 经历工坊<br/>全字段行内修改/删合 + 800+专业联想 + 竞赛库关联"]
        M_Core["路径诊断 · 岗位库 · 留学库 · 竞赛库 · 成长路线<br/>六页竞赛互通 + 冷门专业双轨推荐 + 学长多申档案袋"]
        M_Copilot["全局『💬 AI 航线参谋 + 🌐 联网查证』抽屉 & 冲突海图"]
    end

    External --> FC_Srv --> AbroadPipe & JobPipe
    AbroadPipe --> DB_Abr
    JobPipe --> DB_Job
    DB_Abr & DB_Job & DB_Exp -->|"分层均衡配额导出"| Snap
    DB_Abr & DB_Job & DB_Exp <--> Backend
    FC_Srv <--> SearchAPI
    ResAPI <--> LLMRouter
    Snap --> Eng
    Backend <--> Frontend
```

---

## 2. 支柱零架构：高精度零乱码简历解析管线与全字段可编辑核对台（`Resume Import v2`）

### 2.1 根治 PDF 乱码的三级提取流水线与文本质量探针（Text Quality Guard）

针对旧版 `ccExtractPdfNativeFallback()` 仅检测到 4 个汉字即提前返回、跳过 `pdf.js` 导致 LaTeX/WPS 子集字体与 `ObjStm` 压缩流简历大面积出现 `▯▯▯` 与编码偏移的缺陷，重构为带 **乱码率硬门禁** 的多级提取管线：

```mermaid
flowchart LR
    File["用户上传 PDF / DOCX / TXT<br/>+ 文件名语义线索提取 (extractFilenameHints)"] --> Mode{"本机后端 (:8090)<br/>是否在线？"}
    Mode -->|"在线（首选）"| SrvParse["POST /api/profile/parse-resume<br/>Node 端 pdfjs-dist (本地完整 CMap + standardFonts)<br/>+ 双栏 X/Y 坐标聚类重排 + DOCX XML 解析"]
    Mode -->|"纯静态离线"| WebPdfJs["浏览器端 pdf.js v4+<br/>显式挂载 cMapUrl & standardFontDataUrl (cMapPacked: true)<br/>超时放宽至 12s"]
    SrvParse & WebPdfJs --> QCheck{"乱码率探针<br/>assessTextQuality(text)<br/>garbleRatio < 1.5% ?"}
    QCheck -->|"通过"| Scrub["客户端/服务端双重 PII 脱敏<br/>（剥离手机号/邮箱/身份证/姓名候选）"]
    QCheck -->|"仍存在字形缺失<br/>（极少数转曲/扫描件）"| VisionFallback["提示用户展开『原始文本抽屉』微调<br/>或可选调用多模态 OCR 补全"]
    Scrub --> Struct["双模结构化分拣<br/>① Fast LLM JSON Schema 精确切分（在线）<br/>② 增强版确定性规则分拣 v2（离线兜底）"]
    Struct --> Guard["岗位族一致性与技能反推守卫<br/>（禁止单字误触发跨学科错配）"]
    Guard --> Workbench["渲染全字段双向可编辑核对工作台<br/>(ResumeImportDraft v2)"]
```

1. **乱码质量探针 `assessExtractedTextQuality(text)`**：
   - 统计替换符与方框符（`\uFFFD`、`▯`、`□`、`\u25A0-\u25FF`）、控制字符（`[\x00-\x08\x0E-\x1F]`）、私用区字形（`[\uE000-\uF8FF]`）以及夹杂在汉字间的异常连续 ASCII 映射噪声（如 `kl▯UVmn`）；
   - 当 `garbleRatio > 0.015` 或有效中日韩/英文词元密度 `< 0.55` 时，**强制判定低质量提取作废**，严禁旧版手写流解析器抢跑截胡。
2. **双栏简历防串行坐标重排算法（Two-Column Layout De-interleaving）**：
   - 基于 `page.getTextContent()` 的 `transform[4] (x)` 与 `transform[5] (y)` 坐标，先识别页面是否存在左右分栏（如左侧窄栏放“教育背景/技能/奖项”，右侧宽栏放“实习/科研/项目”）；若存在明显双峰 X 间隙，则按 **「左栏从上到下 → 右栏从上到下」** 顺序拼合行文本，彻底解决双栏 PDF 左右两行文字混拼成一句乱码的顽疾。
3. **文件名显性线索锚定 `extractFilenameHints(fileName)`**：
   - 自动解析如 `[姓名]_具身智能算法工程师实习生_中文简历.pdf` 或 `2027届_中南大学_自动化_张XX.pdf` 中的目标岗位词、毕业届别、学校与专业候选：姓名片段仅用于强化本地脱敏剔除（绝不入库），而岗位/专业线索直接作为高置信度 `intent` 锚点补齐摘要栏。

### 2.2 防错配岗位族锁定与技能反推守卫（Anti-Misclassification Guard）

彻底修复截图中「具身智能/深度学习论文经历因含“模块设计”被判为 `视觉与交互设计` 并自动勾选 `文案写作 / 视频剪辑`」的逻辑漏洞：

1. **全局主方向上下文锚定（Global Resume Anchoring）**：
   - 先综合整份简历的 `intent`（含文件名岗位线索）、`majorFamily`（16 标准专业族）与全文高频硬核技术词投票锁定 1–2 个 **全局候选岗位族簇**（例如命中 `PyTorch / 单目深度 / 光流 / SLAM / 点云 / 具身智能` 时锁定 `ai-algorithm` 与 `mech_aero/ee_auto`）；
2. **消除二字歧义词裸匹配陷阱**：
   - 严禁单独使用 `/设计/`、`/运营/`、`/维护/`、`/策划/` 等泛化动词判定岗位族！仅当同时出现领域专有词（如 `Figma / Sketch / 视觉传达 / 交互原型 / UI设计`）且未与强理工算法/工程词冲突时，才允许归入 `visual-design`；
3. **「显式命中技能」与「同族建议技能」严格分栏**：
   - **已核验显式技能（默认勾选 `checked = true`）**：仅限该段经历正文中**字面真实出现**的专业技能词（如 `Python`、`计算机视觉`、`深度学习`、`ROS/机器人`）；
   - **按岗位反推提醒（默认不勾选 `checked = false`，渲染为虚线待选胶囊 `+ 点击补入`）**：仅在整段经历岗位族置信度 $\ge 0.75$ 时展示最多 3 个同岗位族高频关联技能供用户自主点选，彻底终结“乱塞无关技能污染匹配分”。

### 2.3 全字段可编辑导入状态机（`ResumeImportDraft v2`）

将 `#cc-resume-import-modal` 升级为受控双向状态模型 `ccResumeDraft`，用户所有增删改实时同步至内存草稿，确认时一次性纯净写入档案：

```ts
interface ResumeImportDraftV2 {
  sourceFileName: string;
  extractEngine: 'backend-pdfjs-llm' | 'backend-pdfjs-rule' | 'browser-pdfjs' | 'raw-paste';
  qualityScore: number;             // 0..100，低于 85 时自动展开原文校对提示条
  rawText: string;                  // 支持用户在折叠抽屉内手动修正并点击「重新智能分拣」
  profile: {                        // 顶部表单全部可编辑（空字段亦显示占位输入框，不再隐藏！）
    school: string;
    major: string;                  // 挂载 800+ 教育部专业搜索联想下拉
    majorFamily: MajorFamilyId | '';
    grade: string;                  // 大一..大四 / 研一..研三
    graduationDate: string;         // YYYY-MM
    degree: '本科' | '硕士' | '博士';
    gpa: string;
    rank: string;
    rankTotal: string;
    intent: string;                 // 求职意向（可自由编辑）
    courses: string[];              // 可点击 × 移除或回车新增主修课程标签
  };
  entries: Array<{
    id: string;
    included: boolean;              // 是否导入此条
    type: '实习' | '科研' | '项目' | '竞赛' | '课程项目' | '校园经历';
    title: string;                  // 行内 <input> 可直接修改标题
    period: string;                 // 行内 <input> 起止年月（如 2025.06 - 2025.09）
    role: string;                   // 行内 <input> 个人角色（如 独立一作 / 算法实习生）
    desc: string;                   // 自适应高度 <textarea> 可完整修改经历正文
    artifactUrl: string;            // GitHub / 论文 DOI / 作品集链接可编辑
    directSkills: string[];         // 文本直接命中的技能 ID（默认选中，可点 × 移除或搜索新增）
    suggestedSkills: string[];      // 岗位族建议技能 ID（默认不选中，点击才转入 directSkills）
  }>;
  // 支持卡片级操作：deleteEntry(id) | mergeWithPrevious(id) | addBlankEntry() | reparseFromRawText()
}
```

---

## 3. 支柱一架构：留学库千级项目铺量与开源《飞跃手册》全仓入库

### 3.1 高校官网研究生目录两阶段批量采集架构（`_abroad-dir-crawler.mjs`）

突破原先“人工逐条手写项目 JSON”的瓶颈，构建自动化 **Directory-to-Detail** 两阶段合规采集流水线：

1. **阶段一 · 院校目录索引页发现（Catalogue Index Discovery）**：
   - 维护 `universities-seed-100.json`（基于 OpenAlex CC0 机构库 + Hipo MIT 域名库核验全球 **100+ 所目标院校** 官方 Postgraduate Taught / Research 目录入口 URL，如 HKU `admissions.hku.hk/tpg/programme-list`、UCL `ucl.ac.uk/prospective-students/graduate/taught-degrees`、NUS、NTU、TUM、ETH、TU Delft、KTH、Edinburgh、Manchester、KCL、Warwick、Melbourne、Sydney、UTokyo SGU 等）。
   - 调用本地 Firecrawl `scrapePage({ url: catalogueUrl, formats: ['markdown', 'links'] })` 提取全部二级专业详情页 URL，经域名同源守卫（`assertOfficialProgram`）与路径规则（过滤本科/短期夏校/证书班链接）去重生成待抓队列。
2. **阶段二 · 项目页结构化解析与「规则 + 免费 LLM 双校验」入库**：
   - 按同域名 `1 req / 3s` 礼貌限速抓取二级 Programme 页面净版 Markdown；
   - **确定性正则优先提取**：学制（月）、币种与学费金额、IELTS/TOEFL 总分与小分、GRE/GMAT 要求、各轮次 Deadline；
   - **免费云端大模型辅助槽位补全（带原文引文强校验）**：针对不同国家官网排版各异的先修课描述与核心课程模块，调用 Fast Tier 模型提取 `discipline`（12 赛道枚举）、`prereqMode`、`prereqCourseTags`、`coreModules` 与 `requirementQuote`，**强制校验 `markdown.includes(requirementQuote)` 为真方可入库**，彻底杜绝幻觉！
3. **12 大留学学科赛道扩展（Schema v1.1 演进）**：
   - 将 `abroad_programs.discipline` 扩展为：
     `cs_ai` | `data_ba` | `ee_info` | `mech_robo` | `civil_arch_env` | `mat_chem_bio` | `med_ph_pharm` | `econ_fin` | `mgmt_mkt` | `law_policy` | `media_art_design` | `edu_hum_soc`。
   - 对接下节 16 标准专业族，计算 `crossMajorFriendliness`（本专业直申 vs 跨专业桥梁友好度），并在详情页提供「同校相近低门槛项目推荐」。

### 3.2 开源《飞跃手册》全仓多申案例拆解架构（`_abroad-feiyue-repo.mjs`）

针对各大高校飞跃手册仓库格式高度异构（Markdown 标题分段、YAML Frontmatter、LaTeX `\section`、汇总表格混合）的现实，设计 **全仓递归解析管线**：

1. **已核验高校飞跃手册白名单注册表（`VERIFIED_FEIYUE_REPOS` 扩充）**：
   - 仅收录明确声明 `MIT / Apache-2.0 / CC-BY / CC0 / Public Domain` 开放许可的高校学生飞跃手册仓库（涵盖南科大、中科大、浙大、上交、清华、北大、复旦、南大、哈工大、北航、武大、华科、中大、同济、电子科大等公开仓库，固定 Commit SHA 审计）。
2. **全仓文档切分与「一人多申档案袋（`applicant_group_id`）」建模**：
   - 通过 GitHub Git Trees API（或本地浅克隆缓存）遍历仓内 `.md` / `.mdx` / `.tex` 经验帖，经 `_abroad-cleaner.mjs` 领域相关性与反黑产安全网关过滤；
   - 每篇经验长文先提取 **公共申请人背景头（`undergradTier`、`undergradSchoolTag`、`undergradMajor`、`majorFamily`、`gpaPercent`、`rankBucket`、`langText`、`greGmatText`、`highlights[]`）**，生成脱敏指纹 `applicant_group_id = 'app_' + sha256(repo + filePath + authorIndex).slice(0, 12)`；
   - 再将该申请人列出的每一条最终去向与申请结果（如：`Admitted/Offer`: 港大 ECIC、南洋理工信号处理、TUD EE；`Rejected`: IC 通信、ETH EE；`Waitlist`: 港中文 IE）拆解为多条独立 `AdmissionCase` 行，共享同一个 `applicant_group_id`，并模糊对齐至 `abroad_programs.id`（对尚未入库的长尾项目支持挂载标准院校 ID + 原始项目名 `raw_program_title` 展示，避免像 v1 那样因标题差一个介词就整条丢弃！）。
3. **`abroad.db` SQLite Schema 增量升级与服务端高性能分页**：
   - 在 `abroad_programs` 建立 **SQLite FTS5 全文检索虚表**（支持中英文校名、专业名、课程模块毫秒级搜索）；
   - 在 `abroad_cases` 新增 `applicant_group_id TEXT`、`raw_program_title TEXT`、`is_final_destination INTEGER DEFAULT 0`；
   - 前端 `loadAbroadPrograms()` 改为**服务端按筛选条件分页 + 摘要统计接口**（避免一次性把 1,500 个项目全量拉进内存阻塞首屏），点击案例支持 `GET /api/abroad/cases?applicantGroupId=...` 秒开该学长完整混申档案袋。

---

## 4. 支柱二架构：教育部 800+ 专业全图谱（`major-taxonomy-2.0`）与「最全」岗位库

### 4.1 教育部 12 门类 → 16 标准专业族 → 800+ 本科专业三级底座

解析仓内已有的教育部官方目录 `_research/moe.html`，生成轻量确定性词典并编译进 [`_cc-engine.js`](../../../_cc-engine.js)：

| 标准专业族 ID | 覆盖教育部学科门类 / 专业类（含冷门专业示例） | 对接就业核心方向簇 | 对接留学赛道 |
| :--- | :--- | :--- | :--- |
| `cs` | 计算机类、软件工程、网络空间安全、智能科学与技术、数据科学与大数据 | 后端/前端/移动端、AI/大模型、测试运维、数据开发、网安 | `cs_ai`, `data_ba` |
| `ee_auto` | 电子信息类、电气类、自动化类、集成电路、光电信息、生物医学工程（电类）、通信 | 芯片IC/FPGA、硬件电路、嵌入式/RTOS、电力系统/电网、控制算法 | `ee_info`, `mech_robo`, `cs_ai` |
| `mech_aero` | 机械类、仪器类、航空航天类、兵器类、船舶与海洋工程、车辆工程、机器人工程 | 机械结构/CAE仿真、具身机器人、工艺制造/SQE、飞行器/整车工程 | `mech_robo`, `ee_info` |
| `mat_chem` | 材料类、化学类、化工与制药类、高分子、轻工纺织、宝石及材料工艺学 | 锂电/半导体材料研发、化工工艺/HSE、分析检测、日化配方 | `mat_chem_bio`, `civil_arch_env` |
| `env_energy` | 能源动力类、环境科学与工程类、新能源科学与工程、核工程、碳储科学与工程 | 新能源热管理/储能、环评/ESG可持续发展、电力能源央企 | `civil_arch_env`, `mat_chem_bio` |
| `civil_geo` | 土木类、建筑类、城乡规划、风景园林、水利类、测绘类、地质矿产、海洋大气、交通 | 建筑结构/BIM、工程造价/基建央企、GIS遥感测绘、城规国土、智慧交通 | `civil_arch_env`, `data_ba` |
| `math_phys` | 数学类、物理学类、统计学类、天文学、地球物理学、力学类、精算学 | 量化研究/风控建模、数据科学、算法研发、精密光学/半导体物理、竞赛教研 | `data_ba`, `cs_ai`, `econ_fin` |
| `bio_agri` | 生物科学类、生物工程类、植物生产/农学、动物医学/畜牧、林学、水产、食品科学、茶学 | 生物研发/分子实验、食品研发与质检、动保宠医/现代农牧集团、生信分析 | `mat_chem_bio`, `med_ph_pharm` |
| `med_pharm` | 临床医学、口腔医学、预防医学/公卫、中医学、药学类、医学技术、护理学、法医学 | 三甲医院/规培、创新药企临床CRA/CRC/药物警戒PV、医疗器械注册、公卫疾控 | `med_ph_pharm`, `mat_chem_bio` |
| `econ_fin` | 经济学类、金融学类、财政学类、经济与贸易类、金融工程、数字经济、保险学 | 银行/券商投研、行业研究、风控精算、跨境贸易、商业分析 | `econ_fin`, `data_ba`, `mgmt_mkt` |
| `mgmt_acct` | 工商管理类、会计学/审计学/财务管理、管理科学与工程、电子商务、物流供应链、旅游 | 财务审计/四大/内控、产品经理、市场品牌/增长运营、供应链采购、名企管培 | `mgmt_mkt`, `econ_fin`, `data_ba` |
| `law_pub` | 法学类、知识产权、纪检监察、政治学类、社会学类、公安学、公共管理/行政管理 | 企业法务合规/知识产权、律所律师助理、选调生/公考执法、HRBP/政企公关 | `law_policy`, `edu_hum_soc` |
| `chinese_hist` | 中国语言文学类、历史学类、哲学类、考古学/文物与博物馆学 | 内容策划/新媒体编审、党政公文/央企党建行政、文博策展、语文教研 | `edu_hum_soc`, `media_art_design` |
| `fl_trans` | 外国语言文学类（英/日/法/德/西/阿/俄等小语种）、翻译、商务英语 | 出海本地化/海外市场BD、跨境电商运营、国际组织/外事翻译、外语教研 | `edu_hum_soc`, `mgmt_mkt`, `media_art_design` |
| `media_art` | 新闻传播学类、设计学类（视传/工业/环艺/服装）、戏剧影视、美术音乐、数字媒体艺术 | UI/UX交互设计、游戏美术/技术美术TA、影视编导剪辑、品牌公关广告 | `media_art_design`, `mgmt_mkt` |
| `edu_psych` | 教育学类、心理学/应用心理学、学前/特殊教育、体育学类 | 公立教师编/高校辅导员、教育科技教研/课程产品、用户体验用研UXR、EAP心理咨询 | `edu_hum_soc`, `mgmt_mkt` |

- **同步扩充**：
  1. **16 套标准推荐培养方案（`CURRICULA` 扩至 320+ 门课程）**，同步补充先修课标签（新增 `law_core`、`med_bio_core`、`arch_design_core`、`chem_mat_core` 4 个留学先修能力簇，由 8 簇扩至 12 簇）；
  2. **`SKILL_BY_ID` 专业硬技能扩充（由 83 项扩至 ~135 项）**：新增法律检索与合同审查、司法考试（法考A证）、GCP临床试验规范、药物警戒/医学写作、分子克隆/细胞培养、色谱质谱分析、工程造价与招投标、Revit/BIM建模、GIS空间分析（ArcGIS/QGIS）、CPA/初级会计职称、税务筹划、UI/Figma原型设计、外语专四专八/CATTI、教师资格证等真实行业高频硬门槛技能！

### 4.2 岗位库全量净化、`jd_text.db` 自挂载与多渠道火爬扩岗

1. **修复 `jd_text.db` 硬编码路径与自动解压**：
   - 在 `_employment-live-api.mjs` 将 `DEFAULT_JD_TEXT_DB` 改为优先指向项目内 `_research/jd_text.db`；若仅存在 `_research/jd_text.db.gz`，后端首次启动或执行 `pnpm setup:warehouse` 时通过流式 `node:zlib` `createGunzip()` 自动解压就绪，使 30 万+ 仓直接具备完整 JD 原文匹配能力。
2. **全量仓去门店噪音视图（Clean Campus/Intern View）**：
   - 在 SQL 查询层建立房产经纪、餐饮茶饮门店营业员、快递网点装卸等非高校毕业生发展岗位的黑名单规则与 `source_id` 过滤，将有效校招/实习检索信噪比提升至 `> 96%`。
3. **15+ 实时直连与火爬冷门专业补盲采集器（`_crawl-niche-jobs.mjs`）**：
   - 在保留腾讯、SmartRecruiters、Greenhouse 基础上，扩展公开 JSON/HTML 校招源：**字节跳动校招、美团校招、华为校招、阿里巴巴/淘天、京东校招、Moka/北森名企公开校招门户（药明康德/迈瑞医疗/联影医疗/宁德时代/比亚迪/阳光电源/中建/中铁/金杜/中伦/立信/天健等）**；
   - 针对冷门专业（农林、文博、地矿、法医、小语种、艺术、公卫、师范），通过本地 Firecrawl 定期抓取教育部 24365 校园招聘专场、国聘网央企校招及重点行业公开招聘公告，经 `normalizePosting` 严格校验后入库，并按 **16 专业族配额均衡算法** 重生 `_cc-data.json` 精选快照（扩充至 `~960` 条，保证每个专业族不少于 25–40 条高质量代表岗）。

---

## 5. 支柱三架构：竞赛库全站同源下沉与六页调用接口（`CC.COMPETITION_CATALOG`）

### 5.1 消除展示层孤岛，统一收归 `_cc-engine.js`

将原本散落在 `_cc-engine.js`（8 项 `COMPETITIONS`）、`_cc-data.json`（91 项 `employmentCompetitions` 简表）与 `index.html`（76 项 `CC_COMP_EXTRA` + `CC_COMP_CATALOG`）的三套碎片数据，**合并归一化为唯一权威结构 `CC.COMPETITION_CATALOG`（92+ 项完整结构化赛事）**：

```ts
interface CompetitionItem {
  id: string;                    // "comp_mcm" | "comp_culsc" | "comp_jent" (模拟法庭) ...
  catalogNumber: number | null;  // 对应教育部高教学会 84 项白名单序号（行业顶赛如 Kaggle/CFA 为 null）
  tierLevel: 'A_PLUS' | 'A' | 'B_INDUSTRY'; // 互联网+/挑战杯/数模/电赛等核心国赛 vs 一般白名单 vs 企业命题顶赛
  title: string;
  englishTitle: string;          // 供留学 Academic CV / SOP 直接标准引用！
  org: string;
  category: string;
  majorFamilies: MajorFamilyId[];// 严格对齐 16 标准专业族（彻底修复原中文专业名无法匹配的 Bug！）
  paths: ('baoyan' | 'kaoyan' | 'abroad' | 'job')[];
  signupMonths: number[];        // 常规报名月份，如 [3, 4, 5]
  finalMonths: number[];         // 省赛/国赛决赛冲刺月份，如 [7, 8]
  teamMode: 'solo' | 'team_2_5' | 'both';
  estPrepHours: number;          // 建议备赛总工时估算（用于冲突海图周负荷折算）
  skills: { skillId: string; weight: number }[];
  deliverableTemplate: {         // 供经历工坊一键套用的成果包装脚手架
    roleHint: string;
    actionTemplate: string;
    proofItems: string[];
  };
  citation: Citation;
}
```

### 5.2 六大内部页面标准调用矩阵

| 调用页面 | 引擎同源调用函数 | 交互闭环行为 |
| :--- | :--- | :--- |
| **1. 建立档案 & 经历工坊** | `CC.searchCompetitions(query, majorFamily)` | 选择“竞赛”类别时弹出搜索联想下拉框；点选赛事后自动填充主办方、技能标签与 `deliverableTemplate` 包装草稿。 |
| **2. 路径与诊断（四路）** | `CC.recommendCompetitionsForPath(profile, pathKey, now)` | 按学生当前年级、16 专业族与距离夏令营/秋招/网申剩余月数，精准推荐 3 项来得及拿奖/出作品的对口赛事。 |
| **3. 就业·岗位库详情页** | `CC.recommendCompetitionsForJob(profile, job)` | 当岗位存在未实证核心技能时，匹配可产出对应工程/调研交付物的企业赛或国赛，支持一键「设为竞赛目标」。 |
| **4. 留学·选校库（详情 & 文书）** | `CC.mapCompetitionsToAbroadCV(profile, program)` | 在项目详情页推荐补强软背景的国际/科研赛事；在 `buildAbroadOutline` 自动将学生已获赛事翻译为标准英文 `englishTitle` 写入 Academic CV 提纲。 |
| **5. 实战情报（`intel`）** | `CC.linkExperienceCompetitions(expItem)` | 经验卡提及“电赛/数模/挑战杯/大广赛/法考模拟赛”时，底部渲染赛事快捷胶囊，点击直达赛事能力要求卡。 |
| **6. 冲突海图（`conflict`）** | `CC.buildCompetitionMilestones(targetCompIds, now)` | 凡加入 `state.comps.targetIds` 的赛事，自动生成 `source: 'comp_milestone'` 的报名死线与决赛冲刺期写入 `actionPlan`，并在 SVG 海图新增独立赛事轨道标记与周工时叠加预警！ |

---

## 6. 支柱四架构：零付费多源混合联网搜索引擎（`Unified Web Search v2`）

### 6.1 现有搜索失效根因与新架构设计

为彻底解决无付费 `FIRECRAWL_API_KEY` 时搜索退化为纯英文 GitHub 检索、以及单一免费 API 限流的问题，在 [`_firecrawl-local-serve.mjs`](../../../_firecrawl-local-serve.mjs) 内构建 **多适配器并发召回 + RRF（倒数秩融合）去重排序 + 按需正文提纯** 引擎，并在 [`_serve.mjs`](../../../_serve.mjs) 暴露同源接口 `POST /api/search/web`：

```mermaid
flowchart LR
    Q["用户/模块查询 Query<br/>（自动意图分类：校招岗位 / 海外官网 / 学术论文 / 综合经验）"] --> Planner["Search Router & Query Rewriter"]
    Planner --> E1["Adapter 1 · 公开网页元搜索<br/>Bing CN/Global HTML & RSS + DuckDuckGo Lite<br/>（零Key · 遵守robots · 遇验证码立即静默跳源）"]
    Planner --> E2["Adapter 2 · OpenAlex CC0 学术与高校引擎<br/>api.openalex.org/works & institutions<br/>（日均10万次免费 · 覆盖16学科中英文论文与院校主页）"]
    Planner --> E3["Adapter 3 · GitHub & 垂直公开源<br/>GitHub Repos/Code + 教育部/国聘公开索引"]
    Planner --> E4["Adapter 4 · 可选增强源<br/>SearXNG / Firecrawl Cloud（若已配置）"]
    E1 & E2 & E3 & E4 --> RRF["URL 规范化去重 + RRF 融合重排<br/>+ 域名权威度加权 (.edu/.gov/名企官网优先)"]
    RRF --> Scrape["Top-3 落地页并发净版提取<br/>scrapePage({ onlyMainContent: true, timeout: 6000 })"]
    Scrape --> Out["标准可溯源结果集 WebSearchResult[]<br/>{ title, url, domain, trustTier, snippet, markdownExcerpt, fetchedAt }"]
```

### 6.2 三大业务联网场景接口契约

1. **`POST /api/search/web`（通用可溯源联网搜索）**：
   - 入参：`{ query, scope: 'jobs' | 'abroad' | 'academic' | 'general', majorFamily?, limit = 8, scrapeTopK = 3 }`；
   - 安全边界：100% 经过 `guardPublicUrl` SSRF 守卫与 `isRobotsAllowed` 检查；任何触发反爬挑战（HTTP `403/429` 或验证码标题）的单源立即在 `1.5s` 内熔断切源，**绝不触碰或尝试破解任何验证码**。
2. **`POST /api/employment/live/web-jobs`（岗位库「搜全网」真联网搜岗）**：
   - 将用户的专业/城市/岗位词自动改写为校招定向检索式（如 `"2027届" ("法务" OR "合规") ("校园招聘" OR "实习")`，优先召回名企 ATS 域名、`ncss.cn`、`iguopin.com`、高校就业信息网），对 Top 结果提取正文后通过 `buildNormalizedPosting` 实时转化为可点击原链接、可算八维匹配分的实时岗位卡！
3. **重构 `_employment-growth.mjs` 全学科联网规划**：
   - 移除仅限 28 个理工技能的硬编码限制，为全部 **16 标准专业族** 生成中英双语检索词：理工科搜 `GitHub 开源实战 + OpenAlex 论文`，人文社科/经管/法学/医学/艺术搜 `OpenAlex 高引综述与实证研究 + 公开行业案例/赛事优秀作品解析`。

---

## 7. 支柱五架构：四平台免费大模型智能网关 3.0（`llm-router-3.0`）

### 7.1 四组用户密钥实测基线与平台适配策略

基于本轮在线实测结果，网关对四大免费云平台实施精准工程适配（密钥仅存于 `.env.local`，由后端统一读取调度）：

| 平台标识 | 环境变量名（`.env.local`） | 实测可用状态与特性诊断 | v3.0 网关工程适配策略 |
| :--- | :--- | :--- | :--- |
| **1. 魔搭 ModelScope** | `MODELSCOPE_API_KEY` | **主力满血可用（200 OK）**：`Qwen/Qwen3.8-27B`（475ms）、`Qwen/Qwen3.5-122B-A10B`（965ms）、`deepseek-ai/DeepSeek-V4.1-Flash-1017`（797ms）、`Qwen/Qwen3.8-Flash-Next`（451ms）均在线极速可用；但部分旧 ID（如 `DeepSeek-V4-Pro-0813`）已返回 `400 no provider`，且瞬时并发过密会触发 `429 limit_burst_rate`。 | ① 启动时自动拉取 `/v1/models` 剔除无 Provider 僵尸模型 ID；<br/>② 内置同 Key 令牌桶节流（最小间隔 `600ms`）消除突发 `429`；<br/>③ 122B/27B 编入 **深度推理池**，Flash 编入 **极速池**。 |
| **2. 谷歌 Google Gemini** | `GEMINI_API_KEY` | **高智商跨国可用（200 OK）**：OpenAI 兼容端点 `generativelanguage.googleapis.com/v1beta/openai` 下，`gemini-3-flash-preview` 与 `gemini-3.1-flash-lite` 实测联通！注：旧 2.5 系列对新账号返 `404`，且 Gemini 3 开启默认思考链时若 `max_tokens` 过小会耗尽输出配额。 | ① 新增原生 `gemini` 预设适配器；<br/>② 自动注入 `reasoning_effort: "low"` 并将 `max_tokens` 下限设为 `1500+`，防止思考 Token 挤占正文导致空输出；<br/>③ 针对 `503 UNAVAILABLE` 高峰抖动秒级平替至魔搭/智谱。 |
| **3. 智谱 BigModel** | `ZHIPU_API_KEY` | **高稳兜底可用（200 OK）**：`glm-4-flash-250414` 稳定返回 `200 OK`（不限总 Token）；而原默认 `glm-4.7-flash` 高频触发 `429 (1305 访问量过大)`。 | 将智谱首选默认模型调整为高稳 `glm-4-flash-250414`，`glm-4.5-flash` / `glm-4.7-flash` 降为同平台次选，彻底避开 1305 拥塞队列。 |
| **4. 硅基流动 SiliconFlow** | `SILICONFLOW_API_KEY` | **账户状态需隔离（402 / 403）**：当前 Key 调用对话模型返回 `HTTP 402 (30001 balance insufficient)` 或旧模型 `403 disabled`。 | ① **修复致命瀑布流断链 Bug**：将 `400 / 402 / 403 / 404 / 408 / 429 / 5xx` 全部纳入自动跨平台故障转移（Failover）；<br/>② 对返回 `402` 的 Provider 标记 `quota_exhausted`（冷却 `30min`），前端配置弹窗诚实提示“账户余额不足/待实名，已自动无缝启用魔搭 & Gemini & 智谱”，充值或实名后点「重新检测」即可恢复。 |

### 7.2 快慢双轨路由（Dual-Tier Routing）与自适应 TTFT 守护

不再用单一死板的 `3.5s` 超时杀死高智商大模型，按任务复杂度分设两条路由队列：

1. **`tier: "deep"`（深度参谋轨 · 首字超时 `TTFT = 14s`，总超时 `45s`，输出预算 `1,400–2,400 tokens`）**：
   - **候选优先级**：`ModelScope: Qwen/Qwen3.5-122B-A10B` $\rightarrow$ `ModelScope: Qwen/Qwen3.8-27B` $\rightarrow$ `Google: gemini-3-flash-preview` $\rightarrow$ `ModelScope: deepseek-ai/DeepSeek-V4.1-Flash-1017` $\rightarrow$ `Zhipu: glm-4-flash-250414`。
   - **适用场景**：岗位一岗一策深度诊断（`/match-copilot`）、多岗对比参谋（`/compare-jobs`）、两周自研导师（`/growth-plan`）、留学跨国混申策略（`/api/abroad/llm/compare`）、有据双语文书生成（`/api/abroad/llm/sop-outline`）、全局多轮追问参谋（`/api/copilot/chat`）。
2. **`tier: "fast"`（极速结构化轨 · 首字超时 `TTFT = 7s`，总超时 `20s`，输出预算 `800–1,200 tokens`）**：
   - **候选优先级**：`ModelScope: Qwen/Qwen3.8-Flash-Next` $\rightarrow$ `ModelScope: deepseek-ai/DeepSeek-V4.1-Flash-1017` $\rightarrow$ `Google: gemini-3.1-flash-lite` $\rightarrow$ `Zhipu: glm-4-flash-250414`。
   - **适用场景**：JD 语义快速拆解、经历工坊草稿提炼、爬虫离线/在线网页结构化槽位提取、搜索查询词改写。

### 7.3 全档案跨页上下文注入（Holistic Context Envelope）与多轮追问 API

为什么之前的 AI 回答显得“不聪明”？因为它只看到了当前卡片的一小段截断文本，不知道你是谁、上过什么课、拿过什么奖、还在纠结哪几条路！v3.0 引入标准脱敏上下文信封 `buildHolisticStudentContext(state)`（自动剥离姓名/学号/联系方式 PII）：

```json
{
  "academic": { "schoolTier": "double_first_class", "majorRaw": "动物医学", "majorFamily": "bio_agri", "grade": "大三", "gradYear": 2028, "gpa": 84.2, "rankPct": 16.5 },
  "completedCoreCourses": ["兽医药理学", "动物传染病学", "生物统计附试验设计", "分子生物学"],
  "verifiedEvidences": [{ "id": "CG-01", "type": "竞赛", "title": "全国大学生生命科学竞赛省一等奖", "skills": ["experiment_design", "data_analysis"] }],
  "activePaths": ["baoyan", "liuxue", "jiuye"],
  "targets": {
    "jobs": ["瑞鹏/礼蓝动保·临床研发注册实习生", "药明康德·体内药理研究员"],
    "abroad": ["爱丁堡大学·One Health MSc", "瓦赫宁根大学·Animal Sciences MSc"],
    "competitions": ["全国大学生生命科学竞赛"]
  },
  "timeBudget": { "weeklyFreeHours": 10, "internWindow": "暑假" }
}
```

新增及升级的核心智能接口：
1. **`POST /api/copilot/chat`（全局多轮上下文 + 可选联网查证对话接口，NDJSON 流式）**：
   - 支持最多 6 轮上下文记忆 + 当前所在模块快照 + `enableWebSearch: boolean` 开关；
   - 若开启 `enableWebSearch`，后端先调用 `SearchRouter` 检索 3–5 条实时网页/论文证据注入 Prompt（要求模型以 `[来源1](url)` 显式角标引用真实结果，严禁编造链接），再流式输出深度解答。
2. **真 AI 赋能 `/api/abroad/llm/sop-outline` 与 `/api/abroad/llm/compare`**：
   - `/sop-outline`：将目标项目的 `coreModules`、`requirementQuote` 与学生的 `completedCoreCourses`、`verifiedEvidences`（含竞赛成果英文名）交由 `deep` 轨大模型生成 **「中英对照个性化动机逻辑链 + 段落级 SOP 要点 + Academic CV 英文 Bullets」**，后处理校验所有 `evidenceId` 真实存在且未核实数字保留 `[待补充实测数据]`；
   - `/compare`：输出结构化排序 **以及** 跨国混申时间线博弈、留位费（Deposit）错峰策略与毕业去向对比解读。
