---
name: agent-skills-documentation-index
description: EASBot Agent Skills 文档中心索引 —— 决策日志与评审报告的导航入口。
category: documentation
author: EASBot Team
version: 1.0.0
date: 2026-11-01
keywords: [easbot, agent-skills, documentation, index, decision]
---

# EASBot Agent Skills 文档中心 (Agent Skills Documentation)

## 概述 (Overview)

本目录是 `agent-skills` 仓库的**项目文档中心** —— 承载技能生态的**决策日志**与
**评审报告**。仓库本体是**纯技能资源库**（无应用代码、无构建产物），
技能定义位于 `skills/`，文档中心只记录「为什么这样设计」的沉淀。

| 层级        | 位置                      | 用途                         | git |
| ----------- | ------------------------- | ---------------------------- | --- |
| 技能本体    | `skills/<类别>/<技能名>/` | `SKILL.md` + `references/`   | ✅  |
| 决策沉淀    | `docs/decisions/`         | 跨技能决策 + 评审报告（ADR） | ✅  |
| 机械预检    | `docs/auto_decisions/`    | 评审脚本的机械扫描产物       | ✅  |
| 协议 schema | `docs/schemas/`           | `.well-known` index v1 规范  | ✅  |

## 文档分层 (Documentation Layers)

| 目录              | 内容                                     | 命名                         |
| ----------------- | ---------------------------------------- | ---------------------------- |
| `decisions/`      | 跨技能决策与评审报告（ADR 格式）         | `00NN-<topic>.md`            |
| `auto_decisions/` | 评审脚本的**机械预检**产物（发现项清单） | `00NN-<topic>.md`            |
| `schemas/`        | `.well-known/agent-skills` index v1 规范 | `agent-skills/index.v1.json` |

> 📌 **落档约定** —— 跨技能决策与项目级评审报告 MUST 写入 `docs/decisions/`；
> 决策文件名用 `00NN-<topic>.md`（数字递增）。详见
> [AGENTS.md §11](https://github.com/houjallen/agent-skills/blob/main/AGENTS.md)。

## 决策日志 (Decision Log)

### 技能规范与评审

| 文档                                                                                                            | 主题                             |
| --------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| [0001-review-builtin-tools-skills](./decisions/0001-review-builtin-tools-skills.md)                             | builtin + tools 全量技能首轮评审 |
| [0001-review-tools-doc-pdf-pptx-xlsx](./decisions/0001-review-tools-doc-pdf-pptx-xlsx.md)                       | 4 个 office tools 技能批量评审   |
| [0006-review-all-skills](./decisions/0006-review-all-skills.md)                                                 | 12 个技能批量合规审查            |
| [0007-review-all-skills-round1](./decisions/0007-review-all-skills-round1.md)                                   | 第一轮全量评审                   |
| [0009-fix-closure-0006-0007-reviews](./decisions/0009-fix-closure-0006-0007-reviews.md)                         | 0006 + 0007 发现项修复闭环       |
| [0010-review-all-skills-round2-description-spec](./decisions/0010-review-all-skills-round2-description-spec.md) | 第二轮 description 规范评审      |
| [0013-review-round3-frontmatter-metadata](./decisions/0013-review-round3-frontmatter-metadata.md)               | 第三轮 frontmatter 标准化评审    |

### 单技能评审

| 文档                                                                                      | 主题                                        |
| ----------------------------------------------------------------------------------------- | ------------------------------------------- |
| [0002-review-eas-skill-find](./decisions/0002-review-eas-skill-find.md)                   | eas-skill-find 评审                         |
| [0003-review-eas-skill-creator](./decisions/0003-review-eas-skill-creator.md)             | eas-skill-creator 反向引用规范评审          |
| [0004-review-eas-skill-creator](./decisions/0004-review-eas-skill-creator.md)             | eas-skill-creator 步骤与 checklist 扩展评审 |
| [0021-review-eas-knowledge-using](./decisions/0021-review-eas-knowledge-using.md)         | eas-knowledge-using 评审                    |
| [0022-review-eas-knowledge-using](./decisions/0022-review-eas-knowledge-using.md)         | eas-knowledge-using 第二轮评审              |
| [0023-review-eas-agent-creation](./decisions/0023-review-eas-agent-creation.md)           | eas-agent-creation CLI 入口修订评审         |
| [0024-review-eas-agent-creation-full](./decisions/0024-review-eas-agent-creation-full.md) | eas-agent-creation 完整全面评审             |
| [0025-review-eas-dev-docs](./decisions/0025-review-eas-dev-docs.md)                       | eas-dev-docs 完整全面评审                   |

### 架构决策 (Architecture Decisions)

| 文档                                                                                                                                | 主题                                             |
| ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| [0005-archive-skill-creation-guide](./decisions/0005-archive-skill-creation-guide.md)                                               | 废弃 `skill-creation-guide.md`                   |
| [0008-decision-sediment-tools-office](./decisions/0008-decision-sediment-tools-office.md)                                           | 4 个 office tools 技能设计选择归档               |
| [0011-sync-AGENTS-with-eas-prompt-creator](./decisions/0011-sync-AGENTS-with-eas-prompt-creator.md)                                 | AGENTS.md 与 eas-prompt-creator 对齐             |
| [0012-cross-skill-decision-frontmatter-metadata-normalize](./decisions/0012-cross-skill-decision-frontmatter-metadata-normalize.md) | frontmatter 标准化为 `metadata:` 子键            |
| [0014-dev-skills-pack-architecture](./decisions/0014-dev-skills-pack-architecture.md)                                               | 通用开发闭环技能包架构                           |
| [0018-review-eas-dev-research](./decisions/0018-review-eas-dev-research.md)                                                         | eas-dev-research 技能全文件评审                  |
| [0019-upgrade-eas-dev-research-to-builtin](./decisions/0019-upgrade-eas-dev-research-to-builtin.md)                                 | `eas-dev-research` 升级到 `builtin/eas-research` |
| [0020-review-eas-research-r2](./decisions/0020-review-eas-research-r2.md)                                                           | eas-research 第二轮评审                          |
| [0048-well-known-skillpath](./decisions/0048-well-known-skillpath.md)                                                               | index v1 新增 `skillPath` 字段                   |

### 开发技能包 (Dev Skills Pack)

| 文档                                                                                    | 主题                                        |
| --------------------------------------------------------------------------------------- | ------------------------------------------- |
| [0015-review-dev-skills-pack](./decisions/0015-review-dev-skills-pack.md)               | 10 个 `eas-dev-*` 技能评审                  |
| [0016-review-dev-skills-pack-round2](./decisions/0016-review-dev-skills-pack-round2.md) | dev 技能包第二轮评审 + 宿主项目文档目录规范 |
| [0017-review-dev-skills-pack-round3](./decisions/0017-review-dev-skills-pack-round3.md) | dev 技能包第三轮全文件评审                  |

## 机械预检 (Automated Findings)

评审脚本的**机械扫描**产物 —— 语义判读 MUST 由 Agent 逐条确认。

| 文档                                                                               | 主题                             |
| ---------------------------------------------------------------------------------- | -------------------------------- |
| [0001-findings](./auto_decisions/0001-findings.md)                                 | eas-skill-creator 评审发现项清单 |
| [0001-review-eas-skill-creator](./auto_decisions/0001-review-eas-skill-creator.md) | eas-skill-creator 评审预检记录   |

## 相关链接 (Related Documents)

- [GitHub 仓库](https://github.com/houjallen/agent-skills) —— 技能本体与文档中心
- [AGENTS.md](https://github.com/houjallen/agent-skills/blob/main/AGENTS.md) —— Agent / 协作者约定
- [README.md](https://github.com/houjallen/agent-skills/blob/main/README.md) —— 技能生态说明与 CLI 用法
- [.well-known index v1 schema](https://github.com/houjallen/agent-skills/blob/main/docs/schemas/agent-skills/index.v1.json) —— 技能发现协议规范
