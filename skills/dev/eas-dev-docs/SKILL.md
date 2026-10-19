---
name: eas-dev-docs
description: 该技能应在 Agent 收到用户要求按模板撰写项目级文档（README / CONTRIBUTING / CHANGELOG / LICENSE / ARCHITECTURE / PROJECT_SPEC / SPEC / ADR / RFC / SECURITY / AGENTS / DESIGN_DECISIONS 之一）或按 8 项维度评审已有项目文档的请求时使用。覆盖 12 类模板与通用项目文档评审清单（不绑死项目结构）。触发短语：项目文档体系 / README 模板 / ADR 模板 / SPEC 模板 / 8 项评审维度 / spec 闭环 6 要素 / AGENTS 模板 / 双语 README。不适用：单文件 README 草稿 / CI 自动化审计（用 eas-knowledge-using）/ 单任务 spec（用 eas-dev-spec）。
metadata:
  category: dev
  version: 1.0.1
  author: EASBot
  compatibility: claude-code / codex / gemini-cli / 其他支持 Skill 协议的 Agent
  tags:
    - eas-dev
    - docs
    - template-generator
    - review
    - spec
    - architecture-document
    - multilingual
---

# eas-dev-docs - 项目文档体系 (Project Documentation System)

> **分类位置**：`skills/dev/`（独立 dev 分类，**不**进 `eas-skill-using` 索引）
> **必填字段**（按 AgentSkills 规范 + `quick-validate.ts`）：`name`（hyphen-case、≤64）/ `description`（第三人称、≤1024）；扩展字段 MUST 进 `metadata:` 子键（`category` / `version` / `tags` 等）。

---

## ⚠️ 通用边界声明 (Scope & Reference Boundaries)

> **本技能是通用项目文档规范** —— 仅以 EASBot `easbot` 项目与 `agent-skills` 项目作为**参考示例**（典型 20+ 包 monorepo、110+ ADR、spec 24 份的成熟案例），**不是**这两个项目的专属生成规范。其它语言项目（Java / Python / Go / Rust / C++）、单包项目、非 monorepo 项目**完全适用**。
>
> **范本来源说明**：
>
> - **适用**：TS / JS / Java / Python / Go / Rust / C++ 等任意语言；任何规模项目；任何目录结构。
> - **不绑死**：monorepo vs 单包目录、版本号锚定段、双语 README 等**均非强制**——按项目需要 **MAY** 启用。
> - **强制禁用**：以上可选结构**MUST NOT** 强制套用到所有项目；判定依据 = 项目规模（< 50K LoC 单包即可）+ 团队习惯（是否需要 i18n）+ CI 需求（是否需要 bump-version 脚本）。
> - **判定细则**：
>   - 项目规模 < 50K LoC 且团队无 i18n 需求 → 双 README + 版本锚定段均可降级为可选
>   - CI 不含 `bump-version.ts` → 版本锚定段可省略（手工 bump）
>   - 任一条件成立 → 启用对应结构；否则**MUST NOT** 套用
>
> **失效兜底（Fallback for Broken External Links）**：
>
> 本文档中多处引用 `https://github.com/houjallen/easbot/...`（典型如 `scripts/bump-version.ts` / `scripts/generate-changelog.ts` / `docs/decisions/references/decision-template-guide.md` 等）。这些是参考实现，**不**是必备前提：
>
> - 任意外链失效（github 重命名 / 私有化 / 归档）→ **降级为占位符**：将外链脚本视为「待项目实现」——参考其实现思路自行实现，或豁免该自动化。
> - 不影响本技能主体内容：模板 / 评审维度 / 必填字段规则是**自有真值**，与外链脚本**正交**。
> - **Agent 行为**（评审 / 生成时）：
>   - **MUST**：评审输出时若外链目标不可达，**MUST** 改用占位 + 标注「外链待恢复」；**MUST NOT** 中断评审流。
>   - **SHOULD**：人工核对方式——Agent 在浏览器或本地缓存打开链接确认失效；本技能**不**提供自动化探测脚本（与 §5.3「不做什么」一致）。
>   - **失效链接统一处理模板**：`⚠️ TODO: 链接 `https://github.com/houjallen/easbot/blob/main/scripts/<file>.ts` 待恢复；当前按占位处理，详见 [issue tracker]`。

---

## 概述 (Overview)

`eas-dev-docs` 是 dev-* 系列**之外**的专项文档技能，专责**项目文档体系本身**的规范管理与模板生成（区别于 `eas-dev-spec` 等任务级技能）。输入：`对齐需求 / 既有项目元数据 / 已写文档`；输出：12 类项目文档（README / ARCHITECTURE / ADR / RFC / SPEC 等）的成熟模板加载与 8 项评审维度（frontmatter / 章节 / 链接 / 命名 / 命令 / 版本 / i18n / 代码一致性）逐项检查清单。

**核心职责**：

1. **类型识别**：识别用户要写的"是哪类文档"（10+ 种类型矩阵化）
2. **模板生成**：根据类型加载对应成熟模板，按项目元数据填充
3. **评审维度**：8 项可执行评审维度（frontmatter / 章节完整性 / 链接有效性 / 命名一致性 / 命令同步性 / 版本一致性 / i18n 一致性 / 与代码一致性）
4. **多语言可执行检查**：每类文档都提供 rg 扫描命令清单（Agent 按需逐条复跑，不提供自动化审计脚本）
5. **跨语言支持**：不绑死 TS 项目，对 Java / Python / Go 等同样适用（模板用语言无关的占位符）

**不做什么**（详见 §7 反模式）：

- ❌ 不提供自动化审计脚本 —— 本技能是 Generator + Reviewer + Pipeline，不是 Tool Wrapper
- ❌ 不提供 CI / husky / pre-commit 集成 —— 项目级沉淀由项目自行决定
- ❌ 不写 dev-* 任务产物 / 不写实现代码 / 不强制 git 操作 / 不替换 docs/decisions/ 模板

## 何时使用 (When to Use)

**该技能应在以下情况使用**：

| 触发短语                                   | 典型场景                       |
| ------------------------------------------ | ------------------------------ |
| "生成项目 README 模板" / "README.md 骨架"  | 新建项目初始化                 |
| "补一份 CONTRIBUTING" / "贡献指南模板"     | 项目即将开源                   |
| "写 LICENSE" / "许可证模板" / "MIT 许可证" | 开源项目法律声明               |
| "写 ADR" / "决策记录" / "架构决策"         | 重要决策落地                   |
| "RFC 模板" / "请求评议"                    | 大型方案需要团队评审           |
| "CHANGELOG 风格" / "变更日志规范"          | 版本发布流程                   |
| "ARCHITECTURE.md" / "架构总览"             | 中大型项目架构文档化           |
| "PROJECT_SPEC" / "项目规格" / "项目 spec"  | 项目级别的规格说明（非任务级） |
| "写 SECURITY 政策" / "漏洞披露"            | 安全合规要求                   |
| "AGENTS.md" / "AI Agent 协作指南"          | 项目需要 AI Agent 协作         |
| "文档评审" / "文档检查清单"                | 已有文档需要审计               |
| "文档模板" / "spec 模板" / "规格文档模板"  | 跨项目复用规范                 |

**触发场景示例**：

```
新项目初始化：
  用户："给我一份完整的项目文档骨架"
  → 加载 README + CONTRIBUTING + CHANGELOG + ARCHITECTURE + AGENTS 五个模板

新决策落地：
  用户："这次 Logger 重构值得记一笔 ADR"
  → 加载 ADR 模板 + 架构/执行型决策判别

跨项目统一：
  用户："我有 5 个 Java 微服务，每个都要写 README，能批量吗？"
  → 加载 README 模板 + 项目元数据参数化机制

文档审计：
  用户："帮我检查 docs/ 下所有文档是否符合规范"
  → 8 项维度检查清单（Agent 按需逐项评审，输出 P0/P1 报告）
```

**不适用**：

- ❌ 写代码注释（`eas-chinese-writer` 的 jsdoc-guide）
- ❌ 写单个 PR 的描述（git-workflow 自带）
- ❌ 写 API 文档（`spec/api` 通用模板，不在本技能范围）
- ❌ 写 README 中单个章节（用户应明确"帮我新写一份 X.md"）
- ❌ 自动化执行（提供 CI / husky / pre-commit 脚本—— 那是项目级沉淀，不是本技能）

## 快速参考 (Quick Reference)

| 项目             | 取值 / 说明                                                                                           |
| ---------------- | ----------------------------------------------------------------------------------------------------- |
| 核心职责         | 引导 Agent 按模板撰写 12 类项目文档                                                                   |
| 核心模式         | Pipeline（classify → load → fill-context → fill-domain → review）                                     |
| 类型叠加         | Generator（输出模板） + Reviewer（评审清单）                                                          |
| 支持语言         | TS / JS / Java / Python / Go / Rust / C++ / 等任意有 README 习惯的语言                                |
| 文档类型数       | 12 种（见 §2 文档类型矩阵）                                                                           |
| 评审维度数       | 8 项（见 §3 评审维度）                                                                                |
| 检查命令数       | 15+ 条 rg 扫描（一键复跑）                                                                            |
| 必填 frontmatter | `name` / `description`（视类型可加 `category` / `version` / `tags`）                                  |
| 模板数           | 12 个（每文档类型一个）                                                                               |
| 关联技能         | `eas-dev-spec`（任务规格） / `eas-chinese-writer`（中文注释） / `eas-planning-writer`（决策模板来源） |

---

## 1. 与现有技能的关系 (Relationship with Existing Skills)

| 技能                  | 关系                                                                                                            |
| --------------------- | --------------------------------------------------------------------------------------------------------------- |
| `eas-dev-align`       | **兄弟技能**：本技能管"项目级文档"；align 管"任务级对齐笔记"                                                    |
| `eas-dev-spec`        | **兄弟技能**：本技能管"项目级 spec 模板"；dev-spec 管"任务级 spec"                                              |
| `eas-dev-design`      | **兄弟技能**：本技能管"项目级架构文档"；dev-design 管"任务级设计"                                               |
| `eas-dev-review`      | **协同**：dev-review 评审设计时，可调用本技能输出"项目级设计规范"                                               |
| `eas-planning-writer` | **协同**：决策模板（`00NN-architecture.md` / `00NN-execution.md`）由 planning-writer 维护；本技能**引用**不重写 |
| `eas-chinese-writer`  | **协同**：中文化/i18n 规范参考本技能；写中文文档前可同时加载                                                    |
| `eas-skill-creator`   | **正交**：本技能管文档；skill-creator 管 Skill 本身的元数据                                                     |

**关键区别**：

| 维度         | dev-* 系列         | eas-dev-docs               |
| ------------ | ------------------ | -------------------------- |
| **产物对象** | 单个任务           | 整个项目（或跨项目）       |
| **数量**     | 任务相关           | 每个项目 10+ 份 + 持续累积 |
| **关注点**   | "这次的需求是什么" | "项目的规范/架构/决策"     |
| **可复用性** | 任务完成归档       | 项目持续维护               |

---

## 2. 文档类型矩阵 (Document Type Matrix)

> **核心思想**：**先识别类型，再选模板**。每种文档都有"为什么存在 / 何时用 / 不写会怎样"的判定依据。

### 2.1 类型总览（12 种）

| #   | 类型                 | 文件路径                                                 | 何时写                                           |
| --- | -------------------- | -------------------------------------------------------- | ------------------------------------------------ |
| 1   | **README**           | `README.md` / `README.<locale>.md`                       | 项目入口                                         |
| 2   | **CONTRIBUTING**     | `CONTRIBUTING.md`                                        | 接受外部贡献                                     |
| 3   | **CHANGELOG**        | `CHANGELOG.md`                                           | 用户可见变更（**可选**——自动生成）               |
| 4   | **LICENSE**          | `LICENSE`（无 `.md` 后缀）                               | 开源/公开分发                                    |
| 5   | **ARCHITECTURE**     | `ARCHITECTURE.md` 或 `docs/architecture.md`              | 中大型项目架构总览                               |
| 6   | **PROJECT_SPEC**     | `PROJECT_SPEC.md` 或 `spec/project-spec.md`              | 项目级规格（区别于任务 spec）                    |
| 7   | **ADR**              | `docs/decisions/00NN-xxx.md`                             | 重要架构决策                                     |
| 8   | **RFC**              | `docs/rfcs/00NN-xxx.md`                                  | 跨团队评议的方案                                 |
| 9   | **SECURITY**         | `SECURITY.md`                                            | 安全合规                                         |
| 10  | **AGENTS**           | `AGENTS.md`                                              | AI Agent 协作                                    |
| 11  | **DESIGN_DECISIONS** | `docs/DESIGN_DECISIONS.md` 或 `docs/decisions/README.md` | 决策日志索引                                     |
| 12  | **SPEC（差异化）**   | `spec/<name>.md`                                         | 与项目强相关的差异化 spec（如 logging-standard） |

> **模板路径**：12 类模板路径统一在 §5.1 / §9.1 维护（§避免重复）。本表只列类型矩阵。

### 2.2 类型判定决策树

```
用户要写的是？
├── 介绍项目 → README / CONTRIBUTING / CHANGELOG
├── 法律声明 → LICENSE
├── 描述架构 → ARCHITECTURE / ADR / RFC
├── 描述规范 → PROJECT_SPEC / spec/<name>.md / CONTRIBUTING
├── 记录决策 → ADR / RFC / DESIGN_DECISIONS
├── 安全合规 → SECURITY
├── AI 协作 → AGENTS
└── 评审审计 → DESIGN_DECISIONS + 评审脚本
```

### 2.3 通用开发项目**必须**有的 5 类文档 ⭐

任何开发项目（不限语言/规模），以下 5 类是**底线**：

1. **README.md** —— 项目入口（必填）
2. **CONTRIBUTING.md** —— 贡献流程（开源/团队项目必填）
3. **LICENSE** —— 许可证（开源必填，**不**带 `.md` 后缀）
4. **SECURITY.md** —— 漏洞披露（生产项目必填）
5. **AGENTS.md** —— AI Agent 协作（启用 AI 协作时必填）

> **CHANGELOG.md 不在 5 类必填清单中**——它由 [`generate-changelog.ts`](https://github.com/houjallen/easbot/blob/main/scripts/generate-changelog.ts) 在版本升级时**自动生成**（详见 [changelog.md 模板](references/templates/changelog.md)）。
>
> **强烈建议**：启用 Conventional Commits + `bump-version.ts` 自动化版本管理，CHANGELOG 自动产出；如果项目**未启用**自动化，则应在每次发布前**手动**按本模板生成 CHANGELOG。版本锚定段的完整论述见 [references/templates/readme.md §固定版本段](references/templates/readme.md#%E5%AE%9A%E5%85%A8%E7%89%88%E6%9C%AC%E6%AE%B5-mandatory-top-anchor-version-section)。

**反模式**：

- ❌ 项目上线 1 个月还没 README —— 没有项目入口，所有贡献/对接都要口头传递
- ❌ 重构后 CHANGELOG 不更新 —— 用户无法追溯行为变更（即使自动生成，也需确认 Conventional Commits 规范）
- ❌ 安全漏洞私下传播 —— 走 SECURITY 流程公告
- ❌ AI Agent 没有协作指南 —— 协作效果无法保证

### 2.4 ⭐⭐ 差异化 spec 文档的精确定位（必读）

**用户最常混淆**："我要写一份项目级 spec" —— 但他指的可能是 4 类不同的产物。本技能**只负责其中 2 类**。

#### SPEC 文档的 4 类常见误解

| 用户说的               | 他以为                                     | 实际归属                                                             | 本技能是否负责 |
| ---------------------- | ------------------------------------------ | -------------------------------------------------------------------- | -------------- |
| "写项目规格"           | `PROJECT_SPEC.md` / `spec/project-spec.md` | **本技能** `[project-spec.md](references/templates/project-spec.md)` | ✅             |
| "写命名/日志/错误规范" | `spec/<topic>.md`                          | **本技能** `[spec.md](references/templates/spec.md)`                 | ✅             |
| "写这个功能的 spec"    | 单任务 spec.md                             | `eas-dev-spec` 技能 / L3 docs/dev/<topic>/spec.md                    | ❌             |
| "任务规划/进度记录"    | spec                                       | planning-writer 三件套（L2 .easbot/knowledge/tasks/）                | ❌             |
| "写这个决策"           | 决策记录                                   | ADR `docs/decisions/00NN-*.md`                                       | ❌             |

#### 本技能的两类 SPEC 模板的本质

| 模板              | 适用场景                                          | 本质                                                                                       | 必填章节                                                                                                                                                             |
| ----------------- | ------------------------------------------------- | ------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `project-spec.md` | 项目级"规格说明"（与单个功能 spec 区分）          | **开发规则 + 评审维度 + 修正模式** 完整闭环                                                | 概述 / 适用范围 / 规范正文 / 8-12 评审维度 / 模块检查清单 / 豁免清单 / 相关文档                                                                                      |
| `spec.md`         | 与项目强相关的差异化规范（如 `logging-standard`） | 同上，**更深入**：含 API 真值面 / 字段命名 / 命名空间 / 8 项扫描维度 / 历史基准 / 冲突裁决 | 概述 / 真值源 / 规范正文（含代码引用）/ 8-12 扫描维度（含命令+判定+修正模式）/ 历史基准（可选）/ 豁免 / 冲突裁决（可选）/ 模块检查清单（≤8 条）/ 修订记录 / 相关 ADR |

#### 完整闭环 6 要素（每份 SPEC 必含）

```
1. 规范定义（Definition）    → "必须做什么 / 禁止什么"
2. 真值源（Source of Truth）  → src/<file>:<line> 引用
3. 扫描维度（Scanning）       → 8-12 项评审检查
4. 判定规则（Decisions）      → 命中即问题
5. 修正模式（Fix Patterns）   → ❌ 反例（真值源代码）→ ✅ 正例
6. 豁免清单（Exemptions）    → 明确每条豁免的依据 + ADR 编号
```

#### 写作前自检 4 问

```
1. 这段内容是"规则定义"还是"任务执行"？→ 任务执行 → 删 / 移到 task 文件
2. 这条规则有没有具体文件 + 行号引用？→ 没有 → 加强（规范必须可追溯）
3. 这条规则能不能被自动化扫出来？→ 不能 → 加扫描命令 / 或写进豁免清单
4. 这条规则有 ❌ 反例 + ✅ 正例吗？→ 没有 → 补（反例是规范的灵魂）
```

#### SPEC 文档的 **绝对禁区**

| ❌ 绝对不写                            | 归属文档                        | 原因                 |
| -------------------------------------- | ------------------------------- | -------------------- |
| 任务计划 / 拆解 / 时间表               | `task_plan.md`                  | 是任务，不是规则     |
| 进度日志 / "[会话 N]" / "今天做了什么" | `progress.md`                   | 是日志，不是规则     |
| findings / 调研笔记                    | `findings.md`                   | 是调研，不是规则     |
| 单任务级 spec（接口 / 验收 / 范围外）  | `spec.md`（dev-*）              | 是任务，不是项目规则 |
| 当前版本基线数字（被时效破坏）         | 历史归档 + `baseline-date` 字段 | 数字过期会破坏规范   |
| 教学示例代码（不引用真值源）           | `references/`                   | 与规范混淆           |
| "本规范接下来要做的事" / 实施计划      | task 文件                       | 任务混入规范         |
| 章节标题包含「实施」「任务」「进度」   | ——                              | 命名混淆             |

详见 [spec.md 模板](references/templates/spec.md) 与 [project-spec.md 模板](references/templates/project-spec.md) 的完整「定位说明」。

### 2.5 可选 + 项目特定的差异化文档

根据项目目的/实现的差异化文档：

| 文档                               | 何时需要           |
| ---------------------------------- | ------------------ |
| `CODE_OF_CONDUCT.md`               | 社区/团队项目      |
| `GOVERNANCE.md`                    | 多人维护的开源项目 |
| `AUTHORS.md` / `CONTRIBUTORS.md`   | 多人贡献项目       |
| `SUPPORT.md`                       | 商业/付费产品      |
| `ROADMAP.md`                       | 有明确迭代计划     |
| `FAQ.md`                           | 用户常见问题       |
| `UPGRADE.md` / `MIGRATION.md`      | 有破坏性变更       |
| `PERFORMANCE.md` / `BENCHMARKS.md` | 性能敏感           |
| `TROUBLESHOOTING.md`               | 复杂部署           |

---

## 3. 八项评审维度 (Review Dimensions) — 指针

> **速查表 + 完整定义 + 一键复跑命令清单**：
> [references/review-dimensions-details.md](references/review-dimensions-details.md)（按「主入口 < 500 行」体量阈值拆出，含 8 维度 + 8 段判定 + 8 段检查命令 + 1 段完整审计策略）
>
> **本节仅提供指针**（评审前跳到 references/ 看完整维度定义）：
>
> | #   | 维度               | 严重度              | references 章节 |
> | --- | ------------------ | ------------------- | --------------- |
> | ①   | frontmatter 完整性 | P0                  | §1 维度 ①       |
> | ②   | 章节完整性         | P0 缺 / P1 跳级     | §2 维度 ②       |
> | ③   | 链接有效性         | P0                  | §3 维度 ③       |
> | ④   | 命名一致性         | P1                  | §4 维度 ④       |
> | ⑤   | 命令同步性         | P0 不存在 / P1 变更 | §5 维度 ⑤       |
> | ⑥   | 版本一致性         | P1                  | §6 维度 ⑥       |
> | ⑦   | i18n 一致性        | P0 结构 / P1 翻译   | §7 维度 ⑦       |
> | ⑧   | 与代码一致性       | P0                  | §8 维度 ⑧       |
>
> **指令强度词注**：表头 P0/P1 是**严重度**，**不**是 MUST/SHOULD 混段；P0 对应 MUST，P1 对应 MUST（含 MAY 豁免）。

---

## 4. 可执行检查清单 (Executable Check List)

> 完整 7 段 `bash` 脚本（frontmatter / 章节 / 链接 / 命令 / 版本 / 双语 / CLI）见 [references/review-dimensions-details.md §9](references/review-dimensions-details.md#9-一键复跑清单-executable-check-list)。

---

## 5. 模板使用规范 (Template Usage)

### 5.1 模板清单（references/templates/）

| #   | 模板             | 文件                                                                                 |
| --- | ---------------- | ------------------------------------------------------------------------------------ |
| 1   | README           | [references/templates/readme.md](references/templates/readme.md)                     |
| 2   | CONTRIBUTING     | [references/templates/contributing.md](references/templates/contributing.md)         |
| 3   | CHANGELOG        | [references/templates/changelog.md](references/templates/changelog.md)               |
| 4   | LICENSE          | [references/templates/license.md](references/templates/license.md)                   |
| 5   | ARCHITECTURE     | [references/templates/architecture.md](references/templates/architecture.md)         |
| 6   | PROJECT_SPEC     | [references/templates/project-spec.md](references/templates/project-spec.md)         |
| 7   | ADR              | [references/templates/adr.md](references/templates/adr.md)                           |
| 8   | RFC              | [references/templates/rfc.md](references/templates/rfc.md)                           |
| 9   | SECURITY         | [references/templates/security.md](references/templates/security.md)                 |
| 10  | AGENTS           | [references/templates/agents.md](references/templates/agents.md)                     |
| 11  | DESIGN_DECISIONS | [references/templates/design-decisions.md](references/templates/design-decisions.md) |
| 12  | SPEC（差异化）   | [references/templates/spec.md](references/templates/spec.md)                         |

### 5.2 ⭐ spec/project 文档 5 章节基线（不可变）

每份 `spec/<name>.md` 或项目级 PROJECT_SPEC **必含**以下 5 章节基线：

1. **目的 (Purpose)** —— 这份文档要解决什么问题（1-2 段，无任务拆解）
2. **适用范围 (Scope)** —— 适用/不适用场景
3. **规范正文 + 评审维度** —— 合二为一：
   - **规范正文**：每条规则引用 `src/<file>:<line>`，含 ✅ 合规 + ❌ 违规
   - **评审维度**：8-12 项扫描检查（rg / find / 脚本 + 判定 + 修正模式）
4. **可执行检查 (Executable Check)** —— 一键复跑的检查命令清单
5. **相关文档 + 修订记录** —— 版本历史 + 变更原因 + ADR 链接

**完整闭环 6 要素**（参见 §2.4）：规范定义 + 真值源 + 扫描维度 + 判定规则 + 修正模式 + 豁免清单。

**绝对不写**：

- ❌ 任务计划 / 拆解 / 时间表（→ `task_plan.md`）
- ❌ 进度日志 / "今天做了什么"（→ `progress.md`）
- ❌ findings / 调研笔记（→ `findings.md`）
- ❌ 单任务 spec 接口 / 验收（→ `eas-dev-spec`）
- ❌ 当前版本基线数字（→ 历史归档 + `baseline-date`）
- ❌ 教学示例（非真值源引用）

详见 [project-spec.md 模板](references/templates/project-spec.md) 与 [spec.md 模板](references/templates/spec.md) 的完整「写作前自检 4 问」「绝对禁区」「与其他产物的边界」。

### 5.3 跨语言支持（多项目类型）

模板用语言无关占位符：

- `<project-name>` / `<package-name>` —— 项目/包名
- `<version>` / `<license>` —— 版本/许可证
- `<lang>` —— 主语言（用于生成相应语言示例）
- `<pkg-manager>` —— 包管理器（pnpm / npm / yarn / cargo / go mod / maven / gradle）

**示例**：

```markdown
# 项目 README 模板（片段）

## 技术栈

- **包管理**: <pkg-manager>
- **开发语言**: <lang>
- **测试框架**: Vitest / JUnit / pytest / 视语言选
- **构建**: tsup / tsc / go build / cargo build / mvn package / 视语言选

## 快速开始

\`\`\`bash

# 安装依赖

<pkg-manager> install

# 构建

<pkg-manager> build

# 测试

<pkg-manager> test
\`\`\`
```

---

## 6. 实现 (Implementation)

### 6.1 Pipeline 五步执行

#### Step 1: classify（分类）

**判定问句**：

1. 用户写的是「项目入口/介绍」吗？ → README / CONTRIBUTING / CHANGELOG
2. 用户写的是「法律声明」吗？ → LICENSE
3. 用户写的是「架构/设计」吗？ → ARCHITECTURE / ADR / RFC
4. 用户写的是「规范/约束」吗？ → PROJECT_SPEC / spec / CONTRIBUTING
5. 用户写的是「变更记录」吗？ → CHANGELOG / ADR
6. 用户写的是「安全/合规」吗？ → SECURITY
7. 用户写的是「AI 协作」吗？ → AGENTS

#### Step 2: load-template（加载模板）

按 §2.1 矩阵加载对应 `references/templates/<type>.md`。

#### Step 3: fill-context（填上下文）

公共字段（所有模板都有）：

- `<project-name>` —— 项目名（来自用户输入或 `package.json` 的 `name` 字段）
- `<version>` —— 当前版本（从 `package.json` 的 `version` 字段读，无则写 `null`）
- `<repository-url>` —— 仓库 URL（来自 `package.json` 的 `repository.url` 字段）
- `<license>` —— 许可证（来自 `package.json` 的 `license` 字段，如 `MIT` / `Apache-2.0`）

#### Step 4: fill-domain（填领域）

按文档类型填入核心章节：

- **ADR**：备选方案 / 决策 / 依据 / 影响
- **SPEC**：目的 / 接口 / 验收 / 范围外 / 评审维度 / 检查命令
- **ARCHITECTURE**：模块图 / 数据流 / 技术栈 / 部署 / 安全
- **README**：简介 / 快速开始 / 文档地图 / 贡献 / 许可证
- **LICENSE**：SPDX 标识 / 版权年份 / 版权持有人 / 完整正文（**不**可简化）

#### Step 5: review-checklist（评审）

应用 §3 八项评审维度 + §4 检查命令清单。

### 6.2 评审清单聚合（references/）

| 文件                                                    | 用途                                 |
| ------------------------------------------------------- | ------------------------------------ |
| [review-checklist.md](references/review-checklist.md)   | 八项评审维度逐项清单（交付前必跑）   |
| [checklist-p0-p1.md](references/checklist-p0-p1.md)     | P0/P1 修复优先级判定（识别问题后用） |
| [template-selector.md](references/template-selector.md) | 模板选择器（Step 1 用）              |

**本技能不做的事**：

- ❌ 不提供自动化审计脚本（不是 Tool Wrapper 技能）
- ❌ 不绑死具体项目的 CI / husky 配置
- ❌ 不提供 One-shot CLI 工具

### 6.3 跨语言项目元数据

支持的元数据结构（用于批量生成跨项目文档）。本技能**不**实现元数据读取脚本 —— Agent 在 Step 3 时**手动**询问用户或读取项目根目录的 `package.json` / `pom.xml` / `Cargo.toml` / `pyproject.toml` / `go.mod` 等：

```ts
interface ProjectMeta {
  name: string; // e.g. 'my-app'
  version: string; // e.g. '1.0.0'
  description: string; // e.g. 'My application description'
  repository: string; // e.g. 'https://github.com/org/my-app'
  license: string; // e.g. 'MIT'
  pkgManager: string; // 'pnpm' | 'npm' | 'yarn' | 'cargo' | 'go' | 'maven' | 'pip'
  language: string; // 'typescript' | 'javascript' | 'java' | 'python' | 'go' | 'rust' | 'cpp'
  testFramework: string; // 'vitest' | 'jest' | 'junit' | 'pytest' | 'go test' | 'cargo test'
  buildTool: string; // 'tsup' | 'tsc' | 'gradle' | 'maven' | 'cargo' | 'go build' | 'cmake'
}
```

> **本技能不实现**任何元数据自动读取脚本 —— 跨语言项目的元数据源差异巨大（`package.json` / `Cargo.toml` / `pom.xml` 等），各自有不同的 schema。
>
> 如项目需要自动化元数据收集，由项目自行沉淀（**不**进本技能）。

---

## 7. 常见错误 (Common Mistakes)

### 7.1 反模式（不要做）

| 反模式                                         | 问题                                          | 正确做法                                            |
| ---------------------------------------------- | --------------------------------------------- | --------------------------------------------------- |
| ❌ 写**通用模板**，不与项目绑定                | 复制通用模板就改个名字，没有项目特定内容      | **用 references/templates/ + 项目元数据参数化填充** |
| ❌ **SPEC 混入任务规划**                       | task_plan / 进度日志混入 spec                 | spec 只管规则；任务规划 → `task_plan.md`            |
| ❌ **SPEC 含当前基线数字**（如 "3283 处调用"） | 时效破坏                                      | 数据 → §历史基准 + `baseline-date` 锁定             |
| ❌ **SPEC 含教学示例**（非真值源）             | 与规范混淆                                    | 示例 → `references/`，规范代码必须引用真值源        |
| ❌ **SPEC 缺反向 ❌ 反例**                     | 只有 ✅ 示例，无法判定违规                    | 反例 + 正例必须成对（反例是规范的灵魂）             |
| ❌ **SPEC 维度只 1-3 项**                      | 维度失效                                      | 8-12 项是黄金数字（黄金律）                         |
| ❌ **SPEC 维度配命令但没判定**                 | 命令失权威                                    | 命令 + 判定 + 修正模式 三件套                       |
| ❌ **SPEC 没豁免清单**                         | 每轮纠结                                      | 豁免写明 + ADR 编号                                 |
| ❌ **SPEC 模块检查清单写成 30 条**             | 与任务列表混淆                                | ≤ 8 条 / 模块                                       |
| ❌ ADR 与 dev-spec 混用                        | ADR 是「为什么这么选」，spec 是「必须怎么做」 | 按 `eas-planning-writer` 的 4 铁律判定              |
| ❌ 文档只有 README 一份                        | 大项目只有 README 不够                        | 按 §2.1 矩阵，列出项目应有的全套文档                |
| ❌ 中文 README 但标题中英混杂                  | i18n 不一致                                   | 双语版本章节结构完全对齐（维度 ⑦）                  |
| ❌ 模板里硬编码 TS 特定命令                    | `pnpm build` 不适用于 Java 项目               | 用 `<pkg-manager>` 占位符，按项目元数据生成         |
| ❌ 文档中命令在 package.json 不存在            | 命令失效，文档失去权威性                      | 命令同步性检查（维度 ⑤）+ 自动审计（§9.4）          |
| ❌ ADR 不写备选方案                            | 决策失去「为什么」上下文                      | 架构型 ADR 必填备选方案（≥2 个）                    |
| ❌ SPEC 不含评审维度 + 检查命令                | 规范文档失去可执行性                          | spec 完整闭环 6 要素（§2.4）+ 5 章节基线（§5.2）    |

### 7.2 历史经验（来自同类项目实践）

参考同类项目（多 Agent / 复杂企业项目）的现有 spec 文档（**极推荐**作为"项目级差异化 spec"范本）：

1. **logging-standard.md** —— **范本 A**：含 frontmatter + 11 章节 + 8 项扫描维度 + 豁免清单 + 13 项历史冲突裁决 + v1.0.2 修订（典型"API 真值面 + 命名段数规则 + service 标签 + console.* 分层"）
2. **error-handling-standard.md** —— **范本 B**：含四层 error 架构（L1 / L1.5 / L2 / L3）+ 4 类模块判定 + 8 维度 + 11 版本演进（典型"四层分类 + NamedError / ServiceError 业务反馈分层"）
3. **module-pattern.md** —— **范本 C**：三层正交维度（形态 / 状态 / 配置）+ 7 扫描维度 + 决策树 + 多版本演进（典型"模式 A/B/C/D 决策树 + 三方法契约 + init 日志幂等"）

**三大范本的共性特征（spec 文档的「范本三件套」+ 完整闭环 6 要素）**：

- ✅ **规范定义**（必须 / 禁止）—— 每章含 ✅ 合规 + ❌ 违规代码示例
- ✅ **真值源声明** —— 每节开头点明 `[<module-path>](<relative-path>)` 为唯一真值（用相对路径或 http/https 链接；**禁止** `file://` 绝对路径）
- ✅ **8-12 项扫描维度** —— 每项配 3 件套（命令 + 判定 + 修正模式）
- ✅ **豁免清单** —— 明确每条豁免的依据（含 ADR 编号）
- ✅ **模块检查清单** —— ≤ 8 条 / 模块，不是任务列表
- ✅ **修订记录** —— 多版本演进

**三大范本**严格遵循本技能规范 §2.4 + §5.2 的 spec 文档定位（**只管规则，不管任务**）。**不**含任务规划 / 进度日志 / 实施计划。

---

## 8. 现实世界影响 (Real-World Impact)

### 8.1 落地效果指标

| 指标        | 目标                                          |
| ----------- | --------------------------------------------- |
| 文档完整度  | 8 项维度全绿（P0 全部修复）                   |
| 链接有效性  | 失效链接 ≤ 1%（仅 TODO 标注的）               |
| 命令同步性  | 文档命令与 package.json 100% 对齐             |
| 版本一致性  | CHANGELOG / package.json / 文档版本 100% 对齐 |
| i18n 一致性 | 双语文档章节结构 100% 对齐                    |
| 评审覆盖率  | docs/ 与 spec/ 全量跑 §3 八项                 |

### 8.2 横向对比

| 状态       | 项目文档体验                                                |
| ---------- | ----------------------------------------------------------- |
| **无规范** | 文档散乱，新成员上手 1-2 周；命令在文档里失效；决策无追溯   |
| **有规范** | 文档结构统一，新成员上手 1-2 天；命令与脚本同步；决策可追溯 |

### 8.3 后续扩展

- ✅ 已支持：TS / JS / Java / Python / Go / Rust / C++
- 🔄 待补充：模板选择器（按用户描述自动判定类型）
- 🔄 待补充：跨项目元数据批量生成
- 🔄 待补充：CI 集成（`pre-commit` 跑 §4 检查）

---

## 9. 相关文档 (Related Documents)

### 9.1 技能内部引用（相对路径）

| 路径                                                            | 用途                             |
| --------------------------------------------------------------- | -------------------------------- |
| [template-selector.md](references/template-selector.md)         | 模板选择器（按用户描述自动判定） |
| [review-checklist.md](references/review-checklist.md)           | 评审清单                         |
| [checklist-p0-p1.md](references/checklist-p0-p1.md)             | P0/P1 修复优先级                 |
| [readme.md](references/templates/readme.md)                     | README 模板                      |
| [contributing.md](references/templates/contributing.md)         | CONTRIBUTING 模板                |
| [changelog.md](references/templates/changelog.md)               | CHANGELOG 模板                   |
| [license.md](references/templates/license.md)                   | LICENSE 模板                     |
| [architecture.md](references/templates/architecture.md)         | ARCHITECTURE 模板                |
| [project-spec.md](references/templates/project-spec.md)         | PROJECT_SPEC 模板                |
| [adr.md](references/templates/adr.md)                           | ADR 模板                         |
| [rfc.md](references/templates/rfc.md)                           | RFC 模板                         |
| [security.md](references/templates/security.md)                 | SECURITY 模板                    |
| [agents.md](references/templates/agents.md)                     | AGENTS 模板                      |
| [design-decisions.md](references/templates/design-decisions.md) | DESIGN_DECISIONS 模板            |
| [spec.md](references/templates/spec.md)                         | SPEC（差异化）模板               |

### 9.2 同类技能参考（不链，仅文字描述）

| 类别                 | 推荐参考                                                                                                                                                                            |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **同类规范文档范本** | 「logging-standard」/「error-handling-standard」/「module-pattern」三种典型「可执行 / 可检查 / 有评审维度」的差异化项目 spec 文档（典型 8-12 扫描维度 + 真值源引用 + 豁免清单模式） |
| **同类决策文档范本** | ADR / RFC 设计范本可参考 OpenSSF / CNCF / Rust RFC 等开源社区                                                                                                                       |
| **同类项目入口范本** | AGENTS.md 范本可参考多 Agent / 复杂 monorepo 项目的官方 AI 协作指南                                                                                                                 |

---

> **决策追溯**：本技能的创建背景 / 设计决策 / 评审历史均落档于**宿主项目声明的决策目录**（宿主规范规定位置；宿主未规定时，常见为 `docs/decisions/00NN-{topic}.md`），**不**在 SKILL.md 末尾列反向引用节。
> 评审报告按宿主规范独立落档；本文件**不**列举具体路径。
