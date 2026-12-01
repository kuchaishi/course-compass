# Course Compass 保研·考研反信息差智能决策系统 · 演进路线与任务拆解规格书（SDD Roadmap）

> **SDD 规范元数据（Spec Metadata）**
> - **Spec ID**：`CC-SDD-PGR-03-ROADMAP`
> - **版本**：`v1.0.0`
> - **状态**：`Implemented & Verified (M0–M5 All Gates Green)`
> - **目标分支规划**：`feat/postgrad-compass`（基于最新合并主干 `main @ daea474`）
> - **关联规格书**：
>   - 产品需求规格说明书（PRD）：[`01-PRD-postgrad.md`](./01-PRD-postgrad.md)
>   - 技术与架构设计规格说明书：[`02-TECH-ARCH-postgrad.md`](./02-TECH-ARCH-postgrad.md)

---

## 1. 阶段演进里程碑规划（Milestones M0–M5）

遵循 SDD **「契约与隐私铁律先行 → 七轨破壁采集与公示蒸馏 → 同构四大确定性引擎 → 一舱三模极致交互 → 全站六域闭环与 AI 赋能 → 旺季变频自巡航」** 的六步迭代路线：

| 里程碑 | 阶段名称 | 核心交付物 | 预计周期 | 准出质量门禁（Exit Gate） |
| :---: | :--- | :--- | :---: | :--- |
| **M0** | **契约定义、367推免高校底座与 SQLite 仓储** | `postgrad.schema.json`、`_postgrad-contract.mjs`、`_postgrad-db.mjs`（8 张 STRICT 表）、教育部 367+ 推免资格高校与 16 专业族硕博代码映射底座 | 1.5 天 | 正反例契约单测全绿；非法枚举、缺失官网引文、含 15 位考生编号等 PII 样本 `100%` 拦截 |
| **M1** | **七轨破壁采集、公示多模态蒸馏与反灰产网关** | 院系通知巡航器 + 公示表格三级蒸馏器（XLSX / `pdfjs-dist` 矢量表 / VLM 扫描件 + 专项剥离 + Zero-PII 内存聚合）+ 白名单开源仓同步 + OpenAlex 课题组图谱 + 反保过班灰产清洗器 | 3.5 天 | `_research/postgrad.db` 覆盖 16 专业族代表院系项目 $\ge 300$ 个、保研批次与考研录统记录 $\ge 500$ 条、双样本案例 $\ge 400$ 条；`PII_HITS === 0`；灰产拦截率 $\ge 98\%$ |
| **M2** | **四大同构确定性引擎与 `/api/postgrad/*` 服务层** | `_cc-engine.js` 新增 `tuimian-gate-1.0`、`baoyan-match-1.0`、`kaoyan-match-1.0`、`escape-pod-1.0`、`dual-hedge-1.0`、`postgrad-case-sim-1.0`；`_postgrad-api.mjs` 路由挂载；精选静态快照导出 | 2.5 天 | 静态内联 `postgrad` 增量 `< 360 KB`；六类典型画像单测准确率 `100%`；300+ 项目同构匹配 + 逃生舱召回耗时 `P95 < 35ms` |
| **M3** | **「保研·考研库」一舱三模工作台交互落地** | 侧边栏接入 `保研·考研库`；完整实现 `🏅 保研工作台`（资格专项/批次优营验真/双样本/课题组/9·28沙盘）、`📝 考研工作台`（真名额排雷/四科拆解/对比与逃生舱/调剂48h）与 `⚖️ 边缘双线沙盘` | 3.5 天 | 纯静态模式与本机服务双模渲染零报错；无推免权高校诚实引导、优营四级徽章、统考净名额剪刀差与专硕无住宿预警交互完整可用 |
| **M4** | **全站六域同源融通与有据 AI 参谋赋能** | 彻底替换 `路径与诊断 A·保研 / B·考研` 硬编码逻辑；打通 `竞赛库` 双向互跳与《冲突海图》自动锚点写回；落地实时院系深挖探针与有据套磁信/考研复试弹药库 SSE | 2.5 天 | Playwright E2E 全链路走通（建档 → 诊断 A/B 同源一致 → 保研/考研入单 → 冲突海图自动渲染止损锚点与报名死线 → 有据套磁/复试防幻觉校验） |
| **M5** | **招生季自适应巡航自动化与离线评测校准** | GitHub Actions 旺季（3-4月复试调剂 / 5-10月推免简章）变频同步工作流、离线排序相关性 `NDCG@5` 评测集与全仓回归门禁整合 | 1.5 天 | `check:postgrad` + `check:abroad` + `check:experience` + `check:employment` + `_build-inline.mjs --check` 全绿（Exit Code `0`） |

---

## 2. 研发任务依赖有向无环图（Executable Task DAG）

锁定 `M0` 数据契约与 SQLite 表结构后，**七轨数据采集蒸馏管线（M1）** 与 **四大同构核心算法（M2-01）** 可完全并行推进，最大化工程交付效率：

```mermaid
flowchart TD
    P01["TASK-PGR-M0-01<br/>postgrad.schema.json + Zero-PII 契约校验器"]
    P02["TASK-PGR-M0-02<br/>367推免高校底座 + 16专业族↔硕博代码映射 + _postgrad-db.mjs"]

    P11["TASK-PGR-M1-01<br/>二级学院通知栏增量巡航器 (_postgrad-college-watcher)"]
    P12["TASK-PGR-M1-02<br/>公示名单三级多模态 Zero-PII 统计蒸馏器 (_postgrad-publicity-distiller)"]
    P13["TASK-PGR-M1-03<br/>白名单开源保研/考研仓 & 飞跃手册同步 + 反灰产网关"]
    P14["TASK-PGR-M1-04<br/>OpenAlex 课题组客观图谱 + 社区交叉印证风向蒸馏"]
    P15["TASK-PGR-M1-05<br/>16专业族均衡精选快照导出 (_enrich-catalog < 360KB)"]

    P21["TASK-PGR-M2-01<br/>_cc-engine.js: tuimian-gate / baoyan-match / kaoyan-match / escape-pod / dual-hedge"]
    P22["TASK-PGR-M2-02<br/>_postgrad-api.mjs 全量检索、实时院系探针与 _serve.mjs 挂载"]

    P31["TASK-PGR-M3-01<br/>导航接入 + 一舱三模顶栏 + 🏅保研推免五维工作台"]
    P32["TASK-PGR-M3-02<br/>📝考研统考五维工作台（真名额/四科拆解/同考纲逃生舱/调剂48h）"]
    P33["TASK-PGR-M3-03<br/>⚖️保研边缘双线同源沙盘（重合度精算 + 双栖院系池）"]

    P41["TASK-PGR-M4-01<br/>路径与诊断(A/B)去硬编码同源替换 + 竞赛库互跳 + 冲突海图写回"]
    P42["TASK-PGR-M4-02<br/>有据套磁信 & 考研复试作品防穿帮弹药库 SSE + 实时深挖 UI"]

    P51["TASK-PGR-M5-01<br/>招生旺季自适应巡航 Actions + 全链路 Playwright E2E + NDCG@5 评测"]

    P01 --> P02
    P01 --> P21
    P02 --> P11 & P12 & P13 & P14
    P11 & P12 & P13 & P14 --> P15
    P15 --> P22
    P21 --> P22
    P21 & P22 --> P31
    P31 --> P32 --> P33
    P33 --> P41 & P42
    P41 & P42 --> P51
```

---

## 3. 原子任务拆解清单（Sharded Atomic Tasks）

### 阶段 M0：数据契约、367 推免高校底座与 SQLite 仓储层

#### `TASK-PGR-M0-01`：建立 `postgrad.schema.json` 与 Zero-PII 契约校验器
- **关联需求**：`CONST-PGR-01`, `CONST-PGR-02`, `CONST-PGR-05`
- **新增 / 修改文件**：
  - 新增 `postgrad.schema.json`
  - 新增 `_postgrad-contract.mjs`
  - 新增 `_postgrad-contract-test.mjs`
- **实现要点**：
  - 定义高校（含 `hasTuimianQual`）、招生专业（含 `dormPolicy`、`tuitionRmbPerYear`）、保研批次（含 `seasonMode`、`youyingValidity` 四级效力枚举）、考研录统（含 `netUnifiedQuota`、普通一志愿分位数、复录比、`transferLockHours`）与匿名双样本案例的严格契约；
  - 内置 `assertZeroPii(payload)`：扫描并硬阻断 15 位研究生考生编号、身份证号、手机号及未脱敏姓名列。
- **验收门禁**：`node _postgrad-contract-test.mjs` 正反例与 Zero-PII 注入阻断单测 `100%` 通过。

#### `TASK-PGR-M0-02`：构建 367+ 推免资格高校底座、16 专业族硕博映射与 `_postgrad-db.mjs`
- **关联需求**：`CONST-PGR-06`, `REQ-PGR-01`, `REQ-PGR-04`
- **前置依赖**：`TASK-PGR-M0-01`
- **新增 / 修改文件**：
  - 新增 `_postgrad-schema.sql`
  - 新增 `_postgrad-db.mjs`
  - 新增 `_postgrad-seed-universities.mjs`
- **实现要点**：
  - 录入教育部公开 367+ 所具有推免资格高校名录、学校层次、A/B 区与公共课阅卷风格参考、国优计划与工程硕博试点标记；
  - 建立 [`_moe-majors-v3.json`](../../../_moe-majors-v3.json) 16 个本科标准专业族到研究生学硕/专硕六位代码的双向映射（含 `035101 法律非法学` 跨考限定规则、`1051 临床专硕` 科班限定规则）；
  - 封装 `node:sqlite` `STRICT` 模式 8 张表的幂等迁移、事务批量写入与多条件复合检索。
- **验收门禁**：SQLite STRICT 约束校验、事务原子回滚与 16 专业族全覆盖映射单测全绿。

---

### 阶段 M1：七轨破壁采集、公示多模态蒸馏与反灰产网关

#### `TASK-PGR-M1-01`：实现二级学院官网通知栏增量巡航器（`_postgrad-college-watcher.mjs`）
- **关联需求**：`CONST-PGR-01`, `REQ-PGR-01`
- **前置依赖**：`TASK-PGR-M0-02`
- **新增 / 修改文件**：
  - 新增 `docs/sdd/postgrad/college-feeds-registry.json`
  - 新增 `_postgrad-college-watcher.mjs`
- **实现要点**：配置 150+ 所代表高校及中科院研究所核心院系官方招生栏目 URL；复用 [`_firecrawl-client.mjs`](../../../_firecrawl-client.mjs) 实施遵守 `robots.txt` 与 `≥4s` 礼貌限速的 `ETag/Last-Modified` 差分巡航，自动识别夏令营/预推免开闸、改考 `408`/统考科目变动、复试细则与拟录取公示附件链接。
- **验收门禁**：支持离线 Fixture 回放与在线礼貌探活，`100%` 产出带官方域名与原文证据句的通知记录。

#### `TASK-PGR-M1-02`：攻克高校公示表格「三级多模态 Zero-PII 统计蒸馏器」
- **关联需求**：`CONST-PGR-02`, `REQ-PGR-02`
- **前置依赖**：`TASK-PGR-M0-02`
- **新增 / 修改文件**：
  - 新增 `_postgrad-publicity-distiller.mjs`
  - 新增 `_postgrad-distiller-test.mjs`
- **实现要点**：
  - 支持 HTML/XLSX 直解、复用 [`_resume-parser-api.mjs`](../../../_resume-parser-api.mjs) 中完整 CMap 版 `pdfjs-dist` 坐标网格重建跨页无框 PDF 表格，以及云端视觉模型兜底解析盖红章扫描件；
  - 实现 `SPECIAL_PLAN_FILTER` 自动剥离非全日制、士兵计划、少骨计划与强基转段，防止专项低分拉偏普通统考最低分；
  - 在内存中算出 `netUnifiedQuota = catalogTotal - actualTuimian`、普通一志愿 `Min / Median / P75 / Max` 与真实复录比后立即清空个人行数组并通过 `assertZeroPii`。
- **验收门禁**：`node _postgrad-distiller-test.mjs` 验证含少骨/士兵低分干扰表的分位数净化准确性 `100%`，且落盘产物 `PII_HITS === 0`。

#### `TASK-PGR-M1-03`：白名单 GitHub 保研/考研开源仓 &《飞跃手册》同步与反灰产清洗器
- **关联需求**：`CONST-PGR-04`, `CONST-PGR-05`, `REQ-PGR-03`
- **前置依赖**：`TASK-PGR-M0-02`
- **新增 / 修改文件**：
  - 新增 `_postgrad-cleaner.mjs`
  - 新增 `_postgrad-open-repos.mjs`
- **实现要点**：
  - 维护白名单开源仓库注册表（如 `shenyanpai/awesome-summer-camp-*`、`awesome-pre-recommend-*`、`CS-BAOYAN-DDL` 及 15+ 高校开源飞跃手册保研/考研章节），增量拉取 DDL 与双样本案例（同时保留入营/优营/鸽穿上岸与初审被刷/复试被刷记录，串联 `applicantGroupId`）；
  - 在 `_postgrad-cleaner.mjs` 拦截天价保过班、论文买卖挂名、内部调剂诈骗与加微信领表软广。
- **验收门禁**：灰产软广与违规文本测试集拦截率 $\ge 98\%$，双样本案例字段契约 `100%` 合规。

#### `TASK-PGR-M1-04`：OpenAlex 课题组客观学术信号合成与社区风向交叉印证器
- **关联需求**：`CONST-PGR-03`, `REQ-PGR-03`
- **前置依赖**：`TASK-PGR-M0-02`
- **新增 / 修改文件**：
  - 新增 `_postgrad-lab-signals.mjs`
  - 新增 `_crawl-postgrad.mjs`
- **实现要点**：
  - 基于 OpenAlex CC0 接口与学院师资官网聚合院系研究方向近 3 年高产主题词、活跃度分级与技能标签映射（物理阻断任何个人主观毁谤八卦）；
  - 复用 [`_experience-channels.mjs`](../../../_experience-channels.mjs) 合规采集牛客面经与搜索摘要风向，实施独立来源 `corroboration_count >= 2` 交叉印证晋升机制。
- **验收门禁**：课题组表主观攻击词扫描命中为 `0`；单源未印证传闻不误升为正式预警徽章单测通过。

#### `TASK-PGR-M1-05`：导出 16 专业族均衡精选静态快照并锁定内联体积红线
- **关联需求**：`CONST-PGR-06`, `CONST-PGR-07`, PRD 第 5 节体积预算
- **前置依赖**：`TASK-PGR-M1-01` ~ `TASK-PGR-M1-04`
- **新增 / 修改文件**：修改 [`_enrich-catalog.mjs`](../../../_enrich-catalog.mjs)、[`_build-inline.mjs`](../../../_build-inline.mjs)
- **实现要点**：从 `_research/postgrad.db` 按全部 16 个本科专业族均衡抽样代表高校院系（含双一流、科研院所与高性价比双非/B区院校）、五大专项政策与正负双样本案例写入 `_cc-data.json` 的 `postgrad` 字段，并在 `_build-inline.mjs --check` 增加 `< 360 KB` 硬体积断言。
- **验收门禁**：`node _build-inline.mjs --check` 校验通过，全专业族无空白死角。

---

### 阶段 M2：四大同构确定性引擎与服务端路由层

#### `TASK-PGR-M2-01`：在 `_cc-engine.js` 实现保研、考研、逃生舱与边缘双线四大引擎
- **关联需求**：`REQ-PGR-04`, `REQ-PGR-05`, `REQ-PGR-06`, `REQ-PGR-07`
- **前置依赖**：`TASK-PGR-M0-01`
- **新增 / 修改文件**：修改 [`_cc-engine.js`](../../../_cc-engine.js)、[`_smoke.mjs`](../../../_smoke.mjs)
- **实现要点**：
  - `CC.evaluateTuimianGate(profile, opts)`：无推免权高校精准识别、裸绩×综测滑块推演、五大单列专项匹配；
  - `CC.matchBaoyanBatches(profile, prefs, batches)`：八维入营评分、强制限制非 `iron_offer` 不得进入 `safety` 保底档、参营撞期与踏空审计；
  - `CC.matchKaoyanPrograms(profile, prefs, programs)` & `CC.recommendEscapePods(primary, pool)`：跨考门类合法性校验、课表→考纲起步工时折算、统考净名额稀缺惩罚、四科目标分拆解、向下兼容无损同考纲逃生舱配对；
  - `CC.evaluateDualHedge(profile, prefs, pool)` & `CC.similarPostgradCases(...)`：边缘人复习重合度精算、双栖黄金院系排序与双样本 K-NN 召回。
- **验收门禁**：`_smoke.mjs` 新增 `SMOKE_POSTGRAD_V1` 断言组，六类标准学生画像测试 `100%` 准确，全库计算延迟 `< 35ms`。

#### `TASK-PGR-M2-02`：实现 `_postgrad-api.mjs` 服务端全量检索与实时院系深挖探针
- **关联需求**：`REQ-PGR-09`, `REQ-PGR-10`, 技术规格书第 5.1 节
- **前置依赖**：`TASK-PGR-M1-05`, `TASK-PGR-M2-01`
- **新增 / 修改文件**：新增 `_postgrad-api.mjs`、修改 [`_web-search-api.mjs`](../../../_web-search-api.mjs)、修改 [`_serve.mjs`](../../../_serve.mjs)
- **实现要点**：在 `_web-search-api.mjs` 扩展 `scope: 'baoyan' | 'kaoyan'`（权威 `.edu.cn / .ac.cn / chsi.com.cn` 优先排序）；在 `_serve.mjs` 挂载 `/api/postgrad/*` 全套接口，共享同源检查、请求体限流与回环爬虫保护。
- **验收门禁**：接口契约单测、跨域 `403` 拦截与非回环触发爬虫 `403` 拦截全绿。

---

### 阶段 M3：「保研·考研库」一舱三模核心工作台交互实现

#### `TASK-PGR-M3-01`：接入侧边栏导航、三模自适应顶栏与 `🏅 保研·推免工作台`
- **关联需求**：`REQ-PGR-04`, `REQ-PGR-05`, PRD 第 3.2 & 3.3 节
- **前置依赖**：`TASK-PGR-M2-01`, `TASK-PGR-M2-02`
- **新增 / 修改文件**：修改 [`index.html`](../../../index.html)
- **实现要点**：
  - 在左侧「方向探索与规划」新增 `保研·考研库`（`data-module="postgrad"`）；
  - 实现无感档案继承条与 `🏅 保研推免 | 📝 考研统考 | ⚖️ 边缘双线` 切换器；
  - 完成保研五大子视图：本校推免精算与五大专项雷达、夏令营/预推免/九推开闸库（含优营四级含金量徽章与 SVG 三栏溯源图）、入营/被刷/鸽穿案例库、课题组客观透视+排雷12问自查表、参营看板与 9·28 防踏空体检。
- **验收门禁**：普通无推免权院校学生访问时诚实提示且零报错引导至考研模式；参营日期撞车高亮准确。

#### `TASK-PGR-M3-02`：实现 `📝 考研·统考工作台` 五维排雷与逃生舱交互
- **关联需求**：`REQ-PGR-06`, PRD 第 3.4 节
- **前置依赖**：`TASK-PGR-M3-01`
- **新增 / 修改文件**：修改 [`index.html`](../../../index.html)
- **实现要点**：
  - 渲染每张考研专业卡的「六维反信息差透视仪表」（`统考净剩名额`、近3年 `国家线/复试线/拟录取最低·中位·P75分位带`、真实复录比与权重、一志愿保护度、考纲变动史、住宿保障与三年总净成本）；
  - 实现四科目标分数联动滑块拆解器、2–4 校唯一一志愿横向对比台、「9月缩招/改考同考纲平替逃生舱」一键切换，以及显式标注 `12h / 24h / 36h 锁定期` 的调剂黄金 48 小时沙盘。
- **验收门禁**：切换弱势科目滑块时单科天花板预警正常触发；推免吃满名额（净名额 `≤3`）与专硕无宿舍红灯醒目准确。

#### `TASK-PGR-M3-03`：实现 `⚖️ 保研边缘·双线同源沙盘`
- **关联需求**：`REQ-PGR-07`, PRD 第 3.5 节
- **前置依赖**：`TASK-PGR-M3-02`
- **新增 / 修改文件**：修改 [`index.html`](../../../index.html)
- **实现要点**：可视化呈现保研笔面试与考研初试 `75%+` 共享复习模块切分图、一键筛选“能保也能考”同院系双栖目标池，并提供三道硬核止损锚点一键注入《冲突海图》按钮。
- **验收门禁**：边缘排名画像自动推荐开启该沙盘，双栖院系筛选结果同时满足预推免可冲与统考净名额充裕双重条件。

---

### 阶段 M4：全站六域闭环融通与零幻觉 AI 参谋赋能

#### `TASK-PGR-M4-01`：彻底消除 `路径与诊断(A/B)` 硬编码并打通 `竞赛库` 与《冲突海图》
- **关联需求**：`REQ-PGR-08`, `CONST-PGR-07`
- **前置依赖**：`TASK-PGR-M3-03`
- **新增 / 修改文件**：修改 [`index.html`](../../../index.html)
- **实现要点**：
  - 重写 `index.html` 中 `feasibility('baoyan')` 与 `feasibility('kaoyan')`，100% 改为调用 `postgrad` 同源引擎生成实时摘要，点击卡片直跳对应工作台模式；
  - 打通 `竞赛库` 与保研综测加分推荐、考研复试动手作品推荐的双向跳转；
  - 将参营截止日、9·28 九推、7/15 与 9/18 双线止损日、10/15 考研报名及初复试节点自动同步进《冲突海图》与本机 `AES-GCM` 加密存档。
- **验收门禁**：`路径与诊断` A/B 指标与 `保研·考研库` 首屏数字 `100%` 一致，《冲突海图》多路径叠加无遗漏。

#### `TASK-PGR-M4-02`：落地绑定 `evidenceId` 的有据套磁信、复试作品弹药库与实时院系深挖 UI
- **关联需求**：`REQ-PGR-09`, `REQ-PGR-10`
- **前置依赖**：`TASK-PGR-M4-01`
- **新增 / 修改文件**：修改 `_postgrad-api.mjs`、[`_employment-llm.mjs`](../../../_employment-llm.mjs)、[`index.html`](../../../index.html)
- **实现要点**：
  - 复用四源免费云网关（Deep Tier / Fast Tier 智能调度 + 全状态码自愈 + 离线专家规则兜底），流式生成保研有据套磁邮件、考研复试 5 分钟陈述提纲与项目深挖防穿帮问答卡；
  - 升级右侧全局「AI 航线参谋」上下文包，注入用户当前的保研参营单、考研一志愿与逃生舱状态，支持跨路径深度追问（如“保研边缘+港新混申 vs 保研边缘+408双线”）。
- **验收门禁**：未读导师文献与缺失量化实验指标 `100%` 保留显式待填占位符，零捏造数据。

---

### 阶段 M5：旺季自适应巡航自动化、全链路 E2E 与离线评测

#### `TASK-PGR-M5-01`：配置招生旺季自适应巡航工作流、Playwright E2E 与离线评测集
- **关联需求**：PRD 第 5 节全部质量门禁
- **前置依赖**：`TASK-PGR-M4-01`, `TASK-PGR-M4-02`
- **新增 / 修改文件**：
  - 修改 `.github/workflows/weekly-intel-sync.yml`（或新增公示季巡航调度）
  - 新增 `_postgrad-e2e.mjs`
  - 修改 [`_employment-eval.mjs`](../../../_employment-eval.mjs)、[`package.json`](../../../package.json)
- **实现要点**：
  - 编写无头浏览器端到端验收测试 `_postgrad-e2e.mjs`，覆盖稳保研、无推免权考研、冷门跨考、边缘双线四条完整交互闭环；
  - 在 `_employment-eval.mjs` 新增保研入营定档、考研真名额排序与同考纲逃生舱召回 `NDCG@5` 自检。
- **验收门禁**：`pnpm run check:postgrad`、`_build-inline.mjs --check`、`_smoke.mjs`、`_voyage-e2e.mjs` 全量门禁 `100%` 绿灯通过。

---

## 4. 需求—架构—测试双向追溯矩阵（RTM）

| PRD 需求 / 宪法 ID | 核心规格摘要 | 架构章节（`02-TECH-ARCH`） | 研发任务 ID | 自动化验收门禁 |
| :--- | :--- | :--- | :--- | :--- |
| `CONST-PGR-01` / `REQ-PGR-01` | 遵守 `robots.txt` 合规巡航高校院系官网，强制保留官方域名与原文引文 | §2.1, §3.1 | `TASK-PGR-M0-01`, `M1-01` | `_postgrad-contract-test.mjs` 官方域名与 `policyQuote` 非空断言 |
| `CONST-PGR-02` / `REQ-PGR-02` | 公示名单三级多模态提取 + 剥离少骨/士兵低分干扰 + 内存统计后 Zero-PII 销毁 | §2.2, §3.1 | `TASK-PGR-M0-01`, `M1-02` | `_postgrad-distiller-test.mjs` 分位数净化准确率 `100%` & `PII_HITS === 0` |
| `CONST-PGR-03` / `CONST-PGR-04` / `REQ-PGR-03` | OpenAlex 纯客观课题组活跃度（零主观毁谤）+ 白名单开源仓 + 反保过班/买论文灰产 | §2.1, §2.3, §3.1 | `TASK-PGR-M1-03`, `M1-04` | 灰产软广与主观人身攻击拦截率 $\ge 98\%$ 基准测试 |
| `CONST-PGR-05` / `CONST-PGR-06` / `REQ-PGR-04` | 367+ 推免权核验（无推免权高校零误导）+ 16 专业族全覆盖 + 五大单列专项雷达 | §3.1, §4.1 | `TASK-PGR-M0-02`, `M2-01`, `M3-01` | `_smoke.mjs` 无推免权高校拦截与五大专项召回单测 |
| `REQ-PGR-05` | 保研八维入营匹配 + 优营四级含金量验真（非铁优营禁入保底档）+ 参营撞期/踏空审计 | §3.1, §4.2 | `TASK-PGR-M2-01`, `M3-01` | 水优营禁入 `safety` 断言 + 参营日期撞车告警单测 |
| `REQ-PGR-06` | 考研统考净名额剪刀差 + 拟录取真实分位带 + 专硕住宿总账 + 同考纲平替逃生舱 + 调剂锁定期 | §3.1, §4.3 | `TASK-PGR-M2-01`, `M3-02` | 净名额 `≤3` 预警、无宿舍成本折算与逃生舱向下兼容召回单测 |
| `REQ-PGR-07` | 保研边缘人 `75%+` 复习重合度核算 + 同院系双栖池 + 三道止损决策锚点 | §4.4, §5.2 | `TASK-PGR-M2-01`, `M3-03` | 双栖院系排序单测 + 冲突海图止损节点可见性 E2E |
| `CONST-PGR-07` / `REQ-PGR-08` ~ `10` | 诊断页 A/B 同源替换 + 竞赛库/海图融通 + 实时院系探针 + 绑定 `evidenceId` 有据套磁/复试包 | §5.1, §5.2 | `TASK-PGR-M1-05`, `M2-02`, `M4-01`, `M4-02` | `_build-inline.mjs --check`（`< 360KB`）+ 防幻觉占位符单测 + `_postgrad-e2e.mjs` |

---

## 5. 关键工程与业务风险应对预案（Risk Mitigation）

| 风险场景 | 风险等级 | 工程防控与用户体验兜底预案 |
| :--- | :---: | :--- |
| **1. 高校院系《拟录取名单公示》仅挂网 7–10 个工作日即撤下，错过窗口无法补抓** | **高** | ① 在 10 月（推免接收季）与 3–4 月（统考复试季）自动将 `CollegeFeedWatcher` 切入 48 小时高频增量模式；<br/>② 同时融合白名单开源社区（如单校开源考研仓与飞跃手册）归档的历史脱敏报录统计作为基线互补；未抓到当年公示的专业诚实标注 `数据年份：2025/2026 历史基准 · 当季待公示`，绝不编造统考净名额。 |
| **2. 学院上传盖红章倾斜扫描件 PDF，传统文本提取返回空串或数字 `0/8/6` 误识** | **中** | ① 提取后内置强数学逻辑自检器（校验 `min <= median <= p75 <= max`、分数落在 `[100, 500]` 合法域、`catalogTotal >= actualTuimian`）；<br/>② 若逻辑自检异常，自动降级为 `confidence: 'needs_review'` 不覆盖线上已核验基线，仅展示官网原通知链接供学生一键直达核查。 |
| **3. 9 月招生简章突发大规模改考（如自命题改 408）导致历史分数线横向失效** | **高** | 凡检测到 `subject_changed_recent === 1`，前端自动在历年分数线旁叠加强醒目琥珀色警示条：`⚠️ 该专业近2年刚发生初试科目变更（原自命题→现408），往年高复试线参考价值下降，建议对标同档次 408 院校中位分`，同时自动激活「同考纲平替逃生舱」。 |
| **4. 社交平台水军散布“某院今年缩招到1人 / 某院压分”假消息劝退竞争对手（考研圈常见黑公关心理战！）** | **高** | **这是考研圈极具特色的信息污染**！系统严格执行「双源隔离呈现」：数字型硬指标（名额、考纲、学费、住宿、复试线）`100%` 仅信任 `A_OFFICIAL` 高校官网与研招网原文；社交社区风向必须满足独立来源 `>= 2` 才作为 `社区风向参考（B级）` 展示，且与官方硬指标视觉严格分区。 |
| **5. 保研边缘学生过度依赖历史保研率线导致大三下松懈滑出圈外** | **中** | 在 `tuimian-gate-1.0` 中对排名处于本校往年推免截止线前后 `±5%` 分位的学生一律标记为 `BORDERLINE_FIGHT`（临界博弈态），不给虚假的“稳妥”承诺，主动引导使用「综测加分冲刺 + 五大单列专项 + 边缘双线同源备考」三重安全网。 |
