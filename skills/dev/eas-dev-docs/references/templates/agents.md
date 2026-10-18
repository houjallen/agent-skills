# AGENTS.md 模板 (Agent Entry Guide Template)

> **适用**：AI Agent 协作的项目入口文档（典型特征：70+ 命令、20+ 包速查、5 条 Git 工作流底线、spec 沉淀 4 铁律）。当项目启用 AI Agent（Claude / Codex / Cursor 等）协作时必填。
>
> **必填章节**：项目边界（5-10 条）/ 核心命令（10-20 条）/ 文档地图（5+）/ Git 工作流 5 条底线 / Spec 沉淀 4 铁律 / 决策模板使用说明。
>
> **核心定位**：AGENTS.md 是 Agent 的**项目入口地图**，**不重复**详细规范；详细信息一律索引到 README / `spec/` / `docs/decisions/` / `packages/*/README.md`，本文档只列**入口必看的底线**与**索引指针**。
>
> **风格基线**：本模板对齐 [easbot/AGENTS.md](https://github.com/houjallen/easbot/blob/main/AGENTS.md) 与 [agent-skills/AGENTS.md](https://github.com/houjallen/agent-skills/blob/main/AGENTS.md) 两类项目范本（前者"轻量 + 信息密度高" / 后者"完整 + 14 章项目级规范"——本模板教你做的是前者）。
>
> **真值源原则**：本文档中所有命令、版本号、脚本路径、文件位置**必须**与项目当前真实状态一致；过期即写 ADR（参见 [adr.md](adr.md)）。

---

## ⭐ 写作哲学 (Writing Philosophy)

### 入口文档的三大铁律 (Three Iron Laws)

1. **不重复 (No Repetition)** —— AGENTS.md 是入口指针，**不**复制 `spec/` / `README` / ADR 内容；用 `[链接](相对路径)` 引用，**禁止**复制大段文字。
2. **不下沉该内联的 (No Over-Externalization)** —— 入口必看的"5 条底线"内联；"spec 沉淀 4 铁律"等普适规则内联；项目**专属**细节（如某模块的设计细节）下沉 `spec/`。
3. **不面面俱到 (No Encyclopedism)** —— AGENTS.md **不**列 100 条命令；只列 Agent 5 分钟内会用到的核心命令。详细命令列表放 `rules/` 或 `packages/<pkg>/README.md`。

### 内容边界判定 (Boundary Decision)

| 内容                                                                            | AGENTS.md 内联             | 下沉到                                                 |
| ------------------------------------------------------------------------------- | -------------------------- | ------------------------------------------------------ |
| **Agent 入口必看 5 条底线**（commit / 分支 / pre-commit / 版本管理 / 安全红线） | ✅ MUST 内联               | —                                                      |
| **spec 沉淀 4 铁律**（普适规则）                                                | ✅ SHOULD 内联             | —                                                      |
| **文档三层架构**（L1/L2/L3 路径约定）                                           | ✅ SHOULD 内联             | —                                                      |
| **项目边界 5-10 条核心规则**                                                    | ✅ MUST 内联（精简）       | —                                                      |
| **核心命令 10-20 条**（Agent 5 分钟会用到的）                                   | ✅ MUST 内联               | `rules/commands.md` 或 `packages/*/README.md` 详尽列表 |
| **文档地图**（5+ 路径）                                                         | ✅ MUST 内联               | —                                                      |
| **子项目速查**（20 包 → 1 行/包）                                               | ✅ MUST 内联（如适用）     | —                                                      |
| **Git 工作流详细命令**                                                          | ❌                         | `spec/git-workflow.md`                                 |
| **spec 文档 24 份索引**                                                         | ❌                         | `spec/spec-index.md`                                   |
| **某模块设计细节 / API 定义**                                                   | ❌                         | `spec/<topic>.md` 或 `packages/<pkg>/README.md`        |
| **决策日志 50+ ADR 索引**                                                       | ❌                         | `docs/decisions/README.md`                             |
| **评审五维度清单**                                                              | ❌（除非项目级 AGENTS.md） | `rules/REVIEW_GUIDE.md` 或 `CONTRIBUTING.md`           |
| **Markdown 写法反模式**（prettier 兼容）                                        | ❌                         | `rules/MARKDOWN_STYLE.md`                              |
| **提示词 / 模板生成反模式**                                                     | ❌（除非项目级 AGENTS.md） | `eas-prompt-creator/references/prompt-validation.md`   |

### 自检问句 (Self-Check Questions)

写完 AGENTS.md 后，回答以下 5 个问题，全部 ✅ 才能交付：

| #   | 问题                                                                                | ✅ 答案 |
| --- | ----------------------------------------------------------------------------------- | ------- |
| 1   | **入口必看的 5 条底线**（commit / 分支 / pre-commit / 版本管理 / 安全红线）齐了吗？ | [ ]     |
| 2   | **5+ 文档地图**路径全部指向**真实存在**的文件？                                     | [ ]     |
| 3   | **核心命令**（10-20 条）与 `<config-file>` scripts **逐条对账**？                   | [ ]     |
| 4   | **spec 沉淀 4 铁律**完整列出？                                                      | [ ]     |
| 5   | **没有任何大段重复 `spec/` / ADR / `packages/*/README.md` 内容**？                  | [ ]     |

---

## 模板 (完整骨架)

````markdown
# <project-name> Agent 协作指南 (AGENTS Guide)

> AI Agentic Coding 协作必读规范。
>
> **本文档是 Agent 的项目入口地图**：定义核心规则、命令、文档地图与项目边界。详细信息一律索引到 README / `spec/` / `docs/decisions/` / `rules/` / `packages/*/README.md`，本文档**不重复**详细说明。
>
> **Agent 身份**：本项目为 Agent 协作采用协议化身份（详见 `<protocol-path>`）。身份变更通过修改 protocol 完成，**禁止**在文档中硬编码。
>
> **版本对齐**：与 `<config-file>` 一致；<N> 个 <pkg-unit> 统一版本，详见 [`README.md`](./README.md) § 版本。

---

## 项目边界（必须遵守）

1. **<rule-1>**：<核心约束，1-2 句话>
2. **<rule-2>**：<核心约束>
3. **<rule-3>**：<核心约束>
4. **<rule-4>**：<核心约束>
5. **<rule-5>**：<核心约束>
6. **<rule-6>**：<核心约束>
7. **<rule-7>**：<核心约束>

> **占位符语义**：`<rule-N>` 表示"项目最核心的边界规则"（每条 1-2 句话的硬约束）。
> **数量约束**：**MUST 5-10 条**。少于 5 条 → 说明项目边界不清晰；多于 10 条 → 说明该下沉到 `spec/<topic>.md`，AGENTS.md 不重复细节。

---

## 核心命令（与 `<config-file>` scripts 对齐）

```bash
# 安装与构建
<pkg-manager> install
<pkg-manager> build
<pkg-manager> --filter <package-name> build

# 测试
<pkg-manager> test
<pkg-manager> --filter <package-name> test
<pkg-manager> --filter <package-name> exec <test-runner> run src/<module>   # 单包内单文件

# 代码质量
<pkg-manager> lint
<pkg-manager> lint:fix
<pkg-manager> format
<pkg-manager> type-check

# 配置与清理
<pkg-manager> clean
<pkg-manager> clean-all

# 版本管理
<pkg-manager> version:patch
<pkg-manager> version:minor
<pkg-manager> version:major

# 发布
<pkg-manager> publish:npm
```

> **命令源真相**：以 `<config-file>` scripts 为准；以上若与脚本冲突，`<config-file>` 优先。
>
> **命令数量建议**：10-20 条为佳。完整命令列表（> 20 条）下沉到 `rules/commands.md` 或对应包的 `packages/<pkg>/README.md`。

---

## 文档地图（按需加载，不要重读）

| 类别        | 路径                               | 用途                       |
| ----------- | ---------------------------------- | -------------------------- |
| 项目概览    | `README.md` / `README.<locale>.md` | 包总览 / 技术栈 / 实施路径 |
| 项目宪法    | `rules/CODE_GUIDE.md`              | 代码规范（必读）           |
| 规范索引    | `spec/spec-index.md`               | `spec/` 文档的统一导航     |
| 规范全集    | `spec/`                            | 通用开发 + 项目特定规范    |
| 决策日志    | `docs/decisions/`                  | ADR 格式 `00NN-xxx.md`     |
| 组件文档    | `docs/components/`                 | 组件级设计 / 接口          |
| 包级 README | `packages/<pkg>/README.{md,en.md}` | 包导出 / CLI / 数据结构    |
| Agent 规则  | `rules/`                           | Agentic Coding 必读规范    |

> 路径数量：5+ 为佳；每条 MUST 指向真实存在的文件。

---

## 子项目速查（点开对应 `packages/<pkg>/README.md`）

| 包           | README                          | 一句话       |
| ------------ | ------------------------------- | ------------ |
| `<pkg-name>` | [→](./packages/<pkg>/README.md) | <一句话说明> |
| `<pkg-name>` | [→](./packages/<pkg>/README.md) | <一句话说明> |

> 仅当项目是 monorepo / 多包结构时才有此节；单包项目可省略。

### 子包 README 一致性规范 (Monorepo Sub-package README Consistency)

> **MUST**：monorepo 项目中**所有 README 的章节结构与版本锚定段位置完全一致**，以便 [bump-version.ts](https://github.com/houjallen/easbot/blob/main/scripts/bump-version.ts) 自动同步版本号。

**强制规范**：

| 维度               | 项目根 README.md                                                   | 子包 packages/<pkg>/README.md                 |
| ------------------ | ------------------------------------------------------------------ | --------------------------------------------- |
| **章节集**         | 7 节：版本 / 简介 / 功能特性 / 快速开始 / 文档地图 / 贡献 / 许可证 | 同上                                          |
| **章节顺序**       | 严格按上表                                                         | 与项目根完全一致                              |
| **版本锚定段位置** | 文件**第一个 H2**（`## 版本` / `## Version`）                      | 同上                                          |
| **版本号格式**     | `v<version>` 单行                                                  | `v<version>` 单行（与该包 package.json 同步） |
| **双语版本**       | README.md + README.en.md                                           | 每包都需 README.md + README.en.md             |
| **章节结构对齐**   | 章节层级 100% 对齐                                                 | 同左                                          |
| **风格**           | 一致句式 / emoji / 表格风格                                        | 同左                                          |

**bump-version.ts 自动同步机制**：

- 遍历项目根 + 所有 `packages/*/README.{md,en.md}`
- 对每个 README 找到 `## 版本` / `## Version` 锚定段
- 替换段内版本号 → 不动其它内容
- **因此所有 README MUST 含锚定段且为文件第一个 H2**

**反模式**：

- ❌ 子包 README 风格与项目根不一致（读者跨包阅读混乱）
- ❌ 子包 README 缺版本锚定段（bump-version 跳过后变成孤儿）
- ❌ 双语 README 章节结构不对齐（i18n 失效）
- ❌ 把版本号散布到 README 正文表格（升级脚本无法自动替换）

**详细模板与自动化机制**：见 [`readme.md`](readme.md) 模板的「§固定版本段」节。

---

## Git 工作流（核心规则）

### 入口必看（5 条底线）

1. **commit message**：`<type>(<scope>): <description>`，summary ≤ 72 字符
2. **分支**：从 `main` 拉 `<type>/<scope>-<name>`，合并回 `main`
3. **自动化**：pre-commit 自动跑 lint + format（无需手跑）
4. **版本管理**：通过 `<version-cmd>` 统一 bump 版本号
5. **Agent 安全红线**：
   - ❌ NEVER 修改 git config / 跳过 hooks
   - ❌ NEVER `git commit` 除非用户**显式要求**
   - ❌ NEVER `git add -A` / `git add .`
   - ✅ `git add <精确文件>` + `git commit -m "..."`

> 完整 Git 工作流（含 HEREDOC / 多行 commit / 消息写法）下沉到 `spec/git-workflow.md`。本文档**只列入口必看 5 条底线**，详情一律下沉。

---

## Spec 沉淀选择标准（**MUST**）

> **核心原则**：ADR（决策日志，`docs/decisions/00NN-xxx.md`）和 spec（执行规范，`spec/<name>.md`）是两类不同产物。**不是所有 ADR 都需要沉淀为 spec**——沉淀过度会让 spec 失去焦点、变得难以维护。

### ADR vs spec 的本质区别

| 维度 | ADR（决策日志）    | spec（执行规范） |
| ---- | ------------------ | ---------------- |
| 目的 | 记录"为什么这么选" | 规定"必须怎么做" |
| 数量 | 每个重要决策一条   | 少量稳定条目     |
| 时效 | 一次性             | 长期生效         |
| 受众 | Reviewer           | 实现者 / 新成员  |

### spec 沉淀 4 条铁律（**MUST**）

满足 ≥3 条才沉淀为 `spec/`，否则只写 ADR：

1. **跨包 / 跨模块约束**：影响 ≥2 个独立包
2. **高频引用**：被 ≥3 个 spec / ADR / design 引用
3. **新成员必读**：新人入职 1 周内理解
4. **长期稳定**：未来 6 个月+ 不会失效

### 反模式（**不要沉淀**）

- ❌ **一次性重构决策**：v0.x 内部重构属于阶段性工作，沉淀为 ADR 即可
- ❌ **包级内部约定**：仅某个包用，沉淀到 `packages/<pkg>/README.md` 即可
- ❌ **实验性 / 可能回滚**：决策可能反转，写 ADR 追踪，不进 spec
- ❌ **细节实现**：zod schema 字段、CI guard 算法等，进 design.md 即可
- ❌ **临时性修复**：bug fix 决策不进 spec

### 沉淀流程

1. 写 ADR（背景 + 备选 + 决策），路径 `docs/decisions/00NN-{topic}.md`
2. 6 个月后 Review（决策是否稳定）
3. 满足 4 铁律 ≥ 3 条 → 抽精华进 `spec/<name>.md`，ADR 标 `superseded`
4. 否则保留 ADR，spec 不动

---

## 决策模板使用说明（ADR 写作规范）

> 写 ADR 前 MUST 读 [decision-template-guide.md](https://github.com/houjallen/easbot/blob/main/docs/decisions/references/decision-template-guide.md)。

### 两类决策模板

| 类型                      | 适用场景                                 | 模板                                                                                                                                      |
| ------------------------- | ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| **架构型** (Architecture) | 跨模块 / 影响 API / 数据流 / 必须 Review | [00NN-architecture.md](https://github.com/houjallen/easbot/blob/main/docs/decisions/references/templates/00NN-architecture.md)（11 章节） |
| **执行型** (Execution)    | 心跳动作 / 阶段收尾 / 单模块修复         | [00NN-execution.md](https://github.com/houjallen/easbot/blob/main/docs/decisions/references/templates/00NN-execution.md)（8 章节）        |

完整模板规范见 [`references/templates/adr.md`](adr.md)。

---

## 反模式（不要做）

- ❌ 在文档中硬编码 Agent 身份（应通过 protocol 配置）
- ❌ 重复详细内容（链接到 spec，AGENTS.md 只列入口）
- ❌ 让 Agent 操作 git config / 跳过 hooks
- ❌ 让 Agent 私自 commit
- ❌ 把 L2 / L3 内容进 git
- ❌ 把 50+ 条命令全塞进 AGENTS.md（应下沉 `rules/commands.md`）
- ❌ 把 spec 文档 24 份索引全列在 AGENTS.md（应放 `spec/spec-index.md`）
- ❌ 把评审五维度清单全列在 AGENTS.md（应放 `rules/REVIEW_GUIDE.md` 或 `CONTRIBUTING.md`）
````

---

## 评审清单（AGENTS.md 专项）

- [ ] **项目边界** 列出 5-10 条核心规则（不超过 10 条）
- [ ] **核心命令** 与 `<config-file>` scripts 严格一致（10-20 条为佳）
- [ ] **文档地图** 5+ 条核心文档，每条指向真实存在的文件
- [ ] **Git 工作流 5 条底线**齐全
- [ ] **Spec 沉淀 4 铁律**完整列出（含 ADR vs spec 本质区别表）
- [ ] **决策模板使用说明**列两类模板（架构型 / 执行型）
- [ ] **不**硬编码 Agent 身份（通过 protocol）
- [ ] **不**重复 `spec/` / ADR / `packages/*/README.md` 内容（用链接）
- [ ] **不**面面俱到（命令 / spec 索引 / 评审清单 该下沉的必须下沉）
- [ ] 标题用双语 `中文 (English)` 形式

## AGENTS.md 写法原则

| 原则               | 说明                                                  |
| ------------------ | ----------------------------------------------------- |
| **不重复详细内容** | 链接到 spec/ADR，不复制内容                           |
| **入口思维**       | AGENTS.md 是入口，不是详细文档                        |
| **命令为王**       | 命令必须严格与 scripts 一致                           |
| **安全第一**       | Agent 红线必须明确（不跳过 hooks、不私自 commit）     |
| **下沉有度**       | 普适规则（如 spec 4 铁律）内联；项目专属细节下沉 spec |
| **三层清晰**       | L1（发布）/ L2（任务）/ L3（私有）不混                |

## 必填规则清单

任何项目的 AGENTS.md 应至少包含：

1. ✅ **项目边界**（5-10 条核心规则）
2. ✅ **核心命令**（与 scripts 对齐；10-20 条为佳）
3. ✅ **文档地图**（5+ 链接，指向真实文件）
4. ✅ **Git 工作流 5 条底线**
5. ✅ **Spec 沉淀 4 铁律**（含 ADR vs spec 本质区别）
6. ✅ **决策模板使用说明**（两类模板）

## 跨项目共用 vs 项目特定

| 章节                | 共用              | 项目特定         |
| ------------------- | ----------------- | ---------------- |
| 项目边界            | ❌                | ✅（每项目不同） |
| 核心命令            | ❌                | ✅（命令不同）   |
| 文档地图            | 部分（结构相同）  | ✅（路径不同）   |
| Git 工作流 5 条底线 | ✅（通用）        | ❌               |
| Spec 沉淀 4 铁律    | ✅（普适规则）    | ❌               |
| 决策模板使用说明    | ✅（普适规则）    | ❌               |
| 子项目速查          | ❌（仅 monorepo） | ✅（每项目不同） |

## 反模式

- ❌ 在 AGENTS.md 中复制 spec 内容（违反「不重复」原则）
- ❌ 写"Agent 自己会找到合适的命令"（必须明确给命令）
- ❌ 忽略安全红线（必须明文列出）
- ❌ 没有文档地图（Agent 不知道有哪些资源可用）
- ❌ 把所有 spec 索引 / 命令 / 评审清单塞进 AGENTS.md（违反"不下沉该内联的"原则）
- ❌ 项目边界超过 10 条（说明该下沉 spec）

## 范本参考

- [easbot/AGENTS.md](https://github.com/houjallen/easbot/blob/main/AGENTS.md) —— 极佳范本（365 行；项目边界 7 条 + 20 包速查 + spec 沉淀 4 铁律 + 决策模板使用说明）
- [agent-skills/AGENTS.md](https://github.com/houjallen/agent-skills/blob/main/AGENTS.md) —— 完整范本（1054 行；项目级 AGENTS.md 含 SKILL.md 规约 + 提交约定 + 评审规范 + Markdown 写法；因未沉淀 spec 而内容较多）

## 体量参考

| 范本               | 行数        | 特点                                                                   |
| ------------------ | ----------- | ---------------------------------------------------------------------- |
| **轻量版（推荐）** | 200-400 行  | 入口地图 + 普适规则（spec 4 铁律 / 决策模板）                          |
| **完整版**         | 800-1200 行 | 项目级 AGENTS.md（项目特有规范全部内联，未下沉 spec）                  |
| **本模板**         | ~430 行     | 教学版（含「写作哲学」「边界判定」「自检问句」「评审清单」「反模式」） |

> 项目应采用**轻量版**；**完整版**仅适用于"项目尚无沉淀 spec 习惯"的早期阶段，待 spec 沉淀后回归轻量版。

## 关联模板

- [readme.md](readme.md) —— README 模板（项目入口，用户视角）
- [contributing.md](contributing.md) —— CONTRIBUTING 模板（贡献者视角）
- [architecture.md](architecture.md) —— ARCHITECTURE 模板（架构视角）
- [adr.md](adr.md) —— ADR 模板（决策视角）
- [spec.md](spec.md) —— SPEC 模板（执行规范视角）
