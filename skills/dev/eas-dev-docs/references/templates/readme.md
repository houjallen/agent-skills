# README 模板 (README Template)

> **适用**：项目入口文档。所有项目必填。
> **必填章节**：版本 / 简介 / 功能特性 / 快速开始 / 文档地图 / 贡献 / 许可证
> **跨语言支持**：用 `<pkg-manager>` / `<lang>` 等占位符
> **monorepo 必填**：项目根 + 每个子包都需 README.md + README.en.md，风格一致，**版本段固定在「简介」之前**（详见 §固定版本段）。

---

## ⚠ 固定版本段 (Mandatory Top-Anchor Version Section)

> **MUST**：README 必须含**固定的顶部版本锚定段**，以便 [bump-version.ts](https://github.com/houjallen/easbot/blob/main/scripts/bump-version.ts) 等版本升级脚本**自动替换版本号**。
>
> **章节位置**：`## 版本`（中文）/ `## Version`（英文）**必须是文件第一个 H2 段**，紧跟项目标题与双语切换链接，**早于**「简介」。
>
> **章节内容**（必须严格按此格式）：
>
> ```markdown
> ## 版本
>
> v<version>
> ```
>
> ```markdown
> ## Version
>
> v<version>
> ```
>
> **章节顺序约定**：
>
> 1. `# <project-name>`（项目标题）
> 2. `> <一句话简介>`
> 3. `[English](./README.en.md) | 简体中文`（双语切换链接；单语项目可省略）
> 4. **`## 版本` / `## Version`** ← 文件第一个 H2 段（**锚定段**）
> 5. `## 简介 (Introduction)` / `## Introduction`
> 6. `## 功能特性 (Features)` / `## Features`
> 7. `## 快速开始 (Quick Start)` / `## Quick Start`
> 8. ...（其它章节）
>
> **升级版本时**：`bump-version.ts` 找到 `## 版本` / `## Version` 段 → 替换段内版本号 → 不动其它内容。
>
> **如已有版本段**（旧 README 把「版本」放在「简介」之后）：用 `bump-version.ts --migrate`（如提供）一次性迁移；或手动把 `## 版本` 段移到「简介」之前。
>
> **反模式**：
>
> - ❌ 把版本号散布到正文表格 / 段落（升级时无法自动替换）
> - ❌ 在 README 标题中写 `v0.3.x`（应统一在锚定段）
> - ❌ 跳过锚定段，让脚本找不到版本号
> - ❌ 锚定段不是文件第一个 H2（脚本会找到第一个 H2 之前的版本段，若中间隔了其它段将失败）

---

## 模板 (Monorepo / 多包项目双语言标准版)

```markdown
# <project-name>

> <one-line description — 一句话说清项目是什么 / 解决什么问题>

[English](./README.en.md) | 简体中文

## 版本

v<version>

## 简介 (Introduction)

<2-3 段说明：项目目的 / 核心能力 / 适用场景>

## 功能特性 (Features)

- ✅ Feature 1：...
- ✅ Feature 2：...
- ✅ Feature 3：...

## 快速开始 (Quick Start)

\`\`\`bash

# 克隆

git clone <repository-url>
cd <project-name>

# 安装依赖

<pkg-manager> install

# 构建

<pkg-manager> build

# 测试

<pkg-manager> test

# 运行（具体命令按项目）

<pkg-manager> dev
\`\`\`

## 文档地图 (Documentation Map)

| 类别       | 路径              | 用途               |
| ---------- | ----------------- | ------------------ |
| 项目概览   | `README.md`       | 当前文档           |
| 开发文档   | `docs/`           | 设计 / 决策 / 组件 |
| API 参考   | `docs/api/`       | 接口文档           |
| 变更日志   | `CHANGELOG.md`    | 版本变更           |
| 贡献指南   | `CONTRIBUTING.md` | 贡献流程           |
| 安全政策   | `SECURITY.md`     | 漏洞披露           |
| Agent 协作 | `AGENTS.md`       | AI Agent 协作      |

## 贡献 (Contributing)

欢迎贡献！请阅读 [CONTRIBUTING.md](./CONTRIBUTING.md) 了解流程。

## 许可证 (License)

<license> —— 详见 [LICENSE](./LICENSE) 文件。
```

---

## 子包 README 模板 (Monorepo Sub-package)

> **MUST**：monorepo 项目中，`packages/<pkg>/README.md` 与 `packages/<pkg>/README.en.md` **结构与项目根完全对齐**（同样的章节、同样的顺序、同样的版本锚定段位置）。
>
> 唯一差异：`<project-name>` → `<package-name>`；`<one-line description>` → 该包的简要说明。

```markdown
# <package-name>

> <one-line description — 该包是什么 / 提供什么能力>

[English](./README.en.md) | 简体中文

## 版本

v<version> # 与 packages/<pkg>/package.json 的 version 字段同步

## 简介 (Introduction)

<1-2 段说明：该包的目的 / 核心 API / 与其他包的关系>

## 功能特性 (Features)

- ✅ 该包的导出列表 / CLI 命令 / 数据结构
- ✅ 与 `<project-name>` 其他包的依赖关系

## 快速开始 (Quick Start)

\`\`\`bash

# 在项目根

<pkg-manager> --filter <package-name> build
<pkg-manager> --filter <package-name> test
\`\`\`

## API / CLI / 数据结构

<详见 src/ 注释；或链接到 docs/api/>

## 文档地图 (Documentation Map)

<引用项目根 README 的文档地图；本包特有文档放 packages/<pkg>/docs/>

## 许可证 (License)

<license> —— 与项目根 LICENSE 一致。
```

---

## 评审清单（README 专项）

### 结构 (Structure)

- [ ] **必填章节齐全**：版本 / 简介 / 功能特性 / 快速开始 / 文档地图 / 贡献 / 许可证
- [ ] **版本锚定段**：文件**第一个 H2** 是 `## 版本`（zh）或 `## Version`（en），内容为 `v<version>` 单行
- [ ] **双语章节结构对齐**：README.md 与 README.en.md 的章节层级（`##` / `###`）严格一致
- [ ] **monorepo 子包 README**：与项目根 README 结构一致；同样的版本段位置

### 内容 (Content)

- [ ] **简介** ≤ 3 段，段首无废话
- [ ] **快速开始** 命令可一键复跑（不依赖私有环境）
- [ ] **文档地图** 5+ 条核心文档，链接有效
- [ ] **许可证** 与 `LICENSE` 文件一致
- [ ] **版本号** 与 `package.json` 一致（**且唯一来源**——仅在锚定段出现）

### 命令 (Commands)

- [ ] 文档中命令与 `package.json` scripts 一致（详见 §3.5）
- [ ] 引用外部链接时指明版本号

---

## 双语 README 同步规则 (i18n Sync)

| 维度           | 中文 README.md                       | 英文 README.en.md                |
| -------------- | ------------------------------------ | -------------------------------- |
| **章节标题**   | `## 版本` / `## 简介 (Introduction)` | `## Version` / `## Introduction` |
| **锚定段位置** | 文件第一个 H2                        | 文件第一个 H2                    |
| **版本号行**   | `v<version>` 单行                    | `v<version>` 单行                |
| **章节层级**   | `##` / `###` 数量与顺序严格一致      | 同左                             |
| **代码块**     | 同一组命令                           | 同一组命令（仅注释翻译）         |
| **链接**       | 同相对路径                           | 同相对路径                       |

**MUST**：`bump-version.ts syncAllReadmes` 同时同步两套；`diff README.md README.en.md` 应仅在标题文本与正文翻译处有差异，**章节结构与命令 100% 一致**。

---

## monorepo 风格一致性 (Monorepo Consistency)

**MUST 同步**：

1. **章节集**：项目根 README + 每个 `packages/<pkg>/README.md` 都用同一套章节（版本/简介/特性/快速开始/文档地图/贡献/许可证）
2. **章节顺序**：所有 README 的章节顺序完全一致
3. **版本锚定段**：所有 README 的 `## 版本` / `## Version` 段位于同一相对位置（第一个 H2）
4. **风格一致性**：简介 / 功能特性 / 命令示例 的写作风格对齐（不是文字复制，但句式 / emoji / 表格风格一致）

**bump-version.ts 自动同步**：脚本遍历 `packages/*/README.{md,en.md}`，对每个 README 锚定段执行相同替换。**因此模板必须保证所有 README 都含锚定段**。

---

## 变体

### 变体 1：极简版（小工具 / 单文件库）

```markdown
# <project-name>

> 一句话简介

## 版本

v<version>

## 安装

\`\`\`bash
<pkg-manager> add <project-name>
\`\`\`

## 用法

\`\`\`ts
import { fn } from '<project-name>';
fn();
\`\`\`

## 许可证

<license>
```

### 变体 2：详细版（中大型系统）

在标准版基础上增加：

- 架构总览（指向 `ARCHITECTURE.md`）
- 部署（生产环境配置）
- 性能指标（基准测试结果）
- 路线图（v0.x 计划 / 已完成项）
- FAQ（常见问题）

**注意**：无论变体，**版本锚定段永远是第一个 H2**。

---

## 国际化建议

- **双语版本**：README.md（主语言） + README.en.md（英文）
- **章节结构**：双语版本章节层级（`##` / `###`）必须严格对齐
- **技术术语**：保留英文（无论主语言）
- **章节标题**：主语言标题在前，英文括注在后，如 `## 简介 (Introduction)`

---

## 反模式

- ❌ **版本号散布到正文**（应只在锚定段）
- ❌ **「## 版本」段不在文件第一个 H2**（bump-version 找不到）
- ❌ **简介写得过短**（<50 字，无法说清价值）
- ❌ **"直接看代码"代替文档**
- ❌ **文档地图只有 2-3 条**
- ❌ **命令与 `package.json` scripts 不一致**（详见 §3.5）
- ❌ **monorepo 子包 README 风格与项目根不一致**（读者跨包阅读时混乱）
- ❌ **引用外部链接却未指明版本号**

---

## 范本参考

任何中大型 monorepo 项目（如 10+ 包的多 Agent / 多服务项目）的双语 README：

- 主语言 README.md（项目入口、技术栈、快速开始、文档地图、贡献、许可证）
- 英文 README.en.md（章节结构 100% 对齐；版本锚定段同为第一个 H2）
- 表格化文档地图（让贡献者 1 分钟内找到所需规范）

具体范本：

- [easbot/README.md](https://github.com/houjallen/easbot/blob/main/README.md) — 20 包 monorepo 范本
- [easbot 升级脚本](https://github.com/houjallen/easbot/blob/main/scripts/bump-version.ts) — 自动同步所有 README 版本号的实现
