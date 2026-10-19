# 模板选择器 (Template Selector)

> **目的**：Agent 根据用户描述自动判定「要写哪类文档」并加载对应模板。

## 快速判定表

| 用户关键词                                              | 文档类型         | 模板                                                 |
| ------------------------------------------------------- | ---------------- | ---------------------------------------------------- |
| "README" / "项目介绍" / "项目入口"                      | README           | [readme.md](templates/readme.md)                     |
| "贡献" / "如何贡献" / "提 PR 流程"                      | CONTRIBUTING     | [contributing.md](templates/contributing.md)         |
| "更新日志" / "变更记录" / "release notes" / "changelog" | CHANGELOG        | [changelog.md](templates/changelog.md)               |
| "LICENSE" / "许可证" / "MIT 许可证" / "Apache 许可证"   | LICENSE          | [license.md](templates/license.md)                   |
| "架构" / "系统设计" / "模块图" / "数据流"               | ARCHITECTURE     | [architecture.md](templates/architecture.md)         |
| "项目规格" / "PROJECT_SPEC" / "项目 spec"               | PROJECT_SPEC     | [project-spec.md](templates/project-spec.md)         |
| "决策" / "ADR" / "架构决策"                             | ADR              | [adr.md](templates/adr.md)                           |
| "RFC" / "请求评议" / "提案"                             | RFC              | [rfc.md](templates/rfc.md)                           |
| "安全" / "漏洞披露" / "SECURITY"                        | SECURITY         | [security.md](templates/security.md)                 |
| "AGENTS" / "AI 协作" / "Agent 协作"                     | AGENTS           | [agents.md](templates/agents.md)                     |
| "设计决策列表" / "DESIGN_DECISIONS" / "决策索引"        | DESIGN_DECISIONS | [design-decisions.md](templates/design-decisions.md) |
| "spec" / "规格" / "规范" / "标准"                       | SPEC（差异化）   | [spec.md](templates/spec.md)                         |

## 详细判定逻辑

### Step 1：判定文档性质

```
用户要写的文档是？
├── "介绍项目/对外文档" → README 类（README / CONTRIBUTING / CHANGELOG）
├── "法律声明/许可证" → LICENSE
├── "内部架构/技术设计" → ARCHITECTURE / ADR / RFC
├── "规范/约束/约定" → PROJECT_SPEC / SPEC / CONTRIBUTING
├── "已发生的决策" → ADR / DESIGN_DECISIONS
├── "未来要评议的方案" → RFC
├── "安全/合规" → SECURITY
└── "AI 协作" → AGENTS
```

### Step 2：判定必填章节

| 类型             | 必填章节                                                                                                             |
| ---------------- | -------------------------------------------------------------------------------------------------------------------- |
| README           | 简介 / 功能特性 / 快速开始 / 文档地图 / 贡献 / 许可证                                                                |
| CONTRIBUTING     | 如何贡献 / 开发流程 / 提 PR 流程 / 测试要求 / 行为准则                                                               |
| CHANGELOG        | 版本号 + 日期 + 变更条目（Added / Changed / Fixed / Removed / Security / Deprecated）                                |
| LICENSE          | SPDX 标识 / 版权年份 / 版权持有人 / 完整正文（**不**可简化）                                                         |
| ARCHITECTURE     | 架构目标 / 模块图 / 数据流 / 技术栈 / 部署 / 安全 / 性能                                                             |
| PROJECT_SPEC     | 目的 / 适用范围 / 规范正文 / 评审维度 / 模块检查清单 / 豁免清单 / 相关文档                                           |
| ADR              | 背景 / 备选方案 / 决策 / 依据 / 影响 / 修订                                                                          |
| RFC              | 摘要 / 动机 / 详细设计 / 备选 / 风险 / 时间线                                                                        |
| SECURITY         | 支持版本 / 报告流程 / 响应时间 / 致谢                                                                                |
| AGENTS           | 项目边界（5-10 条）/ 核心命令（10-20 条）/ 文档地图（5+）/ Git 工作流 5 条底线 / Spec 沉淀 4 铁律 / 决策模板使用说明 |
| DESIGN_DECISIONS | 索引 / 分类 / 状态机 / 引用规范                                                                                      |
| SPEC             | 概述 / 适用范围 / 评审维度 / 可执行检查 / 修订记录                                                                   |

### Step 3：判定模板变体

同一类文档可能有多个变体（按项目特性选）：

| 类型      | 变体                          | 适用              |
| --------- | ----------------------------- | ----------------- |
| README    | 极简版                        | 小工具 / 单文件库 |
| README    | 标准版                        | 一般项目（推荐）  |
| README    | 详细版                        | 中大型系统        |
| CHANGELOG | Keep a Changelog 风格（推荐） | 标准项目          |
| CHANGELOG | Conventional Commits 衍生版   | 自动生成          |
| ADR       | 架构型（11 章节）             | 跨模块影响        |
| ADR       | 执行型（8 章节）              | 阶段收尾          |

### Step 3.5：决策类文档路径（RFC → ADR）

> **关系路径**：跨团队评议的大方案先写 **RFC**（`docs/decisions/00NN-{topic}.md` 或 `docs/rfcs/00NN-{topic}.md`），评议通过后再沉淀为 **ADR**（同路径）。
>
> **状态机**：`draft → reviewing → accepted → ADR (confirmed)`；`rejected` / `withdrawn` 保留备查。
>
> 详见 [templates/rfc.md §生命周期](templates/rfc.md#rfc-%E4%B8%8E-adr-%E7%9A%84%E5%8C%BA%E5%88%AB) 与 [templates/adr.md §状态机](templates/adr.md#%E7%8A%B6%E6%80%81%E6%9C%BA-status-machine)。

## 反模式警告

| 用户行为                     | 问题                     | 建议                                                             |
| ---------------------------- | ------------------------ | ---------------------------------------------------------------- |
| "帮我写一份 README"          | 类型不明，问用户具体场景 | 进一步问：是简单项目入口还是详细项目概览？                       |
| "把所有模板都生成给我"       | 10+ 份文档全空，无意义   | 按 §2.1 矩阵，按项目实际需要生成                                 |
| "套通用模板"                 | 不与项目绑定             | 必须用 `<project-name>` / `<version>` 等占位符，由项目元数据填充 |
| "中文 README 但代码注释英文" | i18n 不一致              | 主语言由用户/团队决定；技术术语一律保留英文                      |

---

## Step 4：文件落地位置约定 (File Landing Locations)

> **范本来源**：[easbot 项目结构](https://github.com/houjallen/easbot)（典型 20+ 包 monorepo，决策沉淀 110+ ADR，spec 24 份）。除非用户明确要求其他布局，**默认采用此结构**。
>
> **核心原则**：
>
> - 文档按"用途"分层（项目级 / 决策 / 规范 / 包级），不混目录。
> - 长期沉淀的 L1 文档与短期 L2 任务文件**严格分离**（L2 不进 git）。
> - 单包级内容放 `packages/<pkg>/`，**不污染**项目根。

### 4.1 推荐的项目根结构 (Project Root)

```
<project-name>/
├── AGENTS.md                    # Agent 入口（轻量；详见 agents.md 模板）
├── README.md                    # 项目入口（用户视角）
├── README.en.md                 # 双语版（与 README.md 章节结构 100% 对齐）
├── CHANGELOG.md                 # 用户可见变更日志（**可选**——默认由 generate-changelog.ts 自动生成）
├── LICENSE                      # 许可证（**不**带 .md 后缀；详见 license.md 模板）
├── package.json                 # 依赖 / scripts / 元信息
│
├── docs/                        # L1 发布文档（决策 / 规范 / 组件 / 发布文档）
│   ├── README.md                # docs/ 目录索引
│   ├── components/              # 组件级设计
│   │   └── <component>.md       # 单组件设计（如 database）
│   ├── decisions/               # ADR 决策日志（永久沉淀）
│   │   ├── README.md            # 决策索引（详见 design-decisions.md 模板）
│   │   ├── 00NN-{topic}.md      # 架构型 / 执行型决策
│   │   └── references/          # 决策配套资源（不进 git 也可）
│   │       ├── decision-template-guide.md
│   │       └── templates/
│   │           ├── 00NN-architecture.md  # 架构型决策模板（11 章节）
│   │           └── 00NN-execution.md     # 执行型决策模板（8 章节）
│   └── spec/                    # 执行规范（区别于任务 spec；详见 spec.md 模板）
│       ├── spec-index.md        # spec/ 导航
│       └── <topic>.md           # 单 spec（如 coding-standards / git-workflow / logging-standard）
│
├── rules/                       # Agent 必读代码规范（72 行宪法）
│   └── CODE_GUIDE.md            # 项目代码规范总纲（详细规范下沉 spec/）
│
├── packages/                    # monorepo 包（多包项目才有）
│   └── <pkg-name>/
│       ├── README.md            # 包级 README（导出 / CLI / 数据结构）
│       ├── README.en.md         # 包级双语 README
│       ├── LICENSE
│       ├── package.json
│       ├── docs/
│       │   ├── README.md        # 包文档索引
│       │   └── DESIGN.md        # 包级设计（详见 architecture.md 模板的简化版）
│       └── src/                 # 源代码
│
├── docker/                      # Docker / 部署配置（可选）
├── .github/                     # CI / Issue 模板（可选）
├── .husky/                      # git hooks（可选）
└── biome.json / tsconfig.json   # 工具配置
```

### 4.2 12 类文档的落地位置速查表

| #   | 文档类型             | 推荐路径                                                                  | 备注                                                                                                                                                                                      |
| --- | -------------------- | ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **README**           | `<project-root>/README.md` + `<project-root>/README.en.md`                | 双语版章节结构必须 100% 对齐；**版本锚定段**（`## 版本` / `## Version`）必须位于文件第一个 H2（详见 [readme.md 模板 §固定版本段](templates/readme.md)）                                   |
| 1b  | **README（子包）**   | `packages/<pkg>/README.md` + `packages/<pkg>/README.en.md`                | monorepo 必填；与项目根 README 章节结构 100% 对齐；同样含版本锚定段（[bump-version.ts](https://github.com/houjallen/easbot/blob/main/scripts/bump-version.ts) 自动同步）                  |
| 2   | **CONTRIBUTING**     | `<project-root>/CONTRIBUTING.md`                                          | 项目根；引用 AGENTS.md / spec/git-workflow.md                                                                                                                                             |
| 3   | **CHANGELOG**        | `<project-root>/CHANGELOG.md`                                             | **可选**——通常由 [`generate-changelog.ts`](https://github.com/houjallen/easbot/blob/main/scripts/generate-changelog.ts) 在 `bump-version.ts` 升级时**自动生成**；本模板仅在手动维护时使用 |
| 4   | **LICENSE**          | `<project-root>/LICENSE`                                                  | **不带 .md 后缀**（GitHub 才能识别）                                                                                                                                                      |
| 5   | **ARCHITECTURE**     | `<project-root>/ARCHITECTURE.md` 或 `<project-root>/docs/architecture.md` | 中大型项目用后者                                                                                                                                                                          |
| 6   | **PROJECT_SPEC**     | `<project-root>/PROJECT_SPEC.md` 或 `<project-root>/spec/project-spec.md` | 与任务 spec 严格区分                                                                                                                                                                      |
| 7   | **ADR**              | `<project-root>/docs/decisions/00NN-{topic}.md`                           | 4 位编号；架构型 11 章 / 执行型 8 章                                                                                                                                                      |
| 8   | **RFC**              | `<project-root>/docs/decisions/00NN-{topic}.md`                           | 通过后沉淀为 ADR（**不**单独建 docs/rfcs/）                                                                                                                                               |
| 9   | **SECURITY**         | `<project-root>/SECURITY.md`                                              | 漏洞披露流程                                                                                                                                                                              |
| 10  | **AGENTS**           | `<project-root>/AGENTS.md`                                                | 项目入口地图；不重复 spec/ 详情                                                                                                                                                           |
| 11  | **DESIGN_DECISIONS** | `<project-root>/docs/decisions/README.md`                                 | 决策索引（与 ADR 配套）                                                                                                                                                                   |
| 12  | **SPEC（差异化）**   | `<project-root>/spec/<topic>.md`                                          | 完整闭环 6 要素；引用 `src/<file>:<line>`                                                                                                                                                 |

### 4.3 路径变体与单包项目 (Single-Package Project)

**单包项目**（无 monorepo）路径调整：

```
<project-name>/
├── AGENTS.md / README.md / README.en.md / CHANGELOG.md（可选）/ LICENSE
├── docs/                        # 同多包项目
├── spec/                        # 同多包项目
├── rules/
├── src/                         # 单包代码（无 packages/ 嵌套）
└── tests/
```

**关键差异**：单包项目无需 `packages/<pkg>/` 嵌套层，所有文档在项目根或 `docs/` 下。

### 4.4 单包 README 路径变体

| 项目类型        | README 路径                                                                       |
| --------------- | --------------------------------------------------------------------------------- |
| 单包项目        | `<root>/README.md`                                                                |
| 多包 / monorepo | `<root>/README.md`（项目入口） + `packages/<pkg>/README.md`（包级）               |
| 多包且有子文档  | `<root>/README.md` + `packages/<pkg>/README.md` + `packages/<pkg>/docs/DESIGN.md` |

### 4.5 docs/ 子目录规范 (docs/ Subdirectories)

| 子目录                       | 用途                        | 命名规范                                                  | 进 git |
| ---------------------------- | --------------------------- | --------------------------------------------------------- | ------ |
| `docs/components/`           | 组件级设计 / 接口 / 示例    | `<component-name>.md`                                     | ✅     |
| `docs/decisions/`            | ADR 决策日志                | `00NN-{kebab-case-topic}.md`（4 位递增）                  | ✅     |
| `docs/decisions/references/` | 决策模板 + 模板指南         | `decision-template-guide.md` / `templates/00NN-{type}.md` | ✅     |
| `docs/decisions/README.md`   | 决策索引 + 主题分类         | —                                                         | ✅     |
| `docs/spec/`                 | 执行规范（区别于任务 spec） | `<topic>.md`                                              | ✅     |
| `docs/spec/spec-index.md`    | spec/ 导航                  | —                                                         | ✅     |

### 4.6 反模式（落地位置）

| ❌ 不要                                                       | ✅ 应该                                                      |
| ------------------------------------------------------------- | ------------------------------------------------------------ |
| 把 README 放 `docs/README.md` 而项目根没有                    | 项目根 MUST 有 `README.md`（GitHub 仓库默认入口）            |
| 把 LICENSE 写成 `LICENSE.md`                                  | **不带 .md 后缀**（GitHub 才能识别为许可证）                 |
| 把 ADR 散落到 `docs/adr/` / `decisions/` / `adrs/` 等变体目录 | 统一 `docs/decisions/00NN-{topic}.md`                        |
| 创建 `docs/rfcs/` 单独目录                                    | RFC 通过后转为 ADR，**不单独维护** RFC 目录                  |
| 把 `spec/` 放到 `docs/spec/` 嵌套                             | `spec/` 是顶层目录（与 docs/ 平级），便于跨目录引用          |
| 包级 README 写成项目级                                        | 包 README 仅含包导出 / CLI / 数据结构；项目级信息放根 README |
| 把 LICENSE / CHANGELOG / README 放 `packages/<pkg>/` 下       | 这三类**必须在项目根**                                       |

### 4.7 范本对照 (Reference)

- [easbot 项目根](https://github.com/houjallen/easbot) — 20 包 monorepo 范本（AGENTS.md / CHANGELOG.md / LICENSE / README.md / README.en.md 在项目根；docs/ + docs/decisions/ + docs/components/ + docs/spec/ 四层）
- [agent-skills 项目根](https://github.com/houjallen/agent-skills) — 单层 skill 库范本（无 packages/ 嵌套）
