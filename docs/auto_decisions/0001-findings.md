# 评审发现项清单 (Findings Checklist)

> **扫描目标**：E:\work\apps\eas\agent-skills\skills\builtin\eas-skill-creator
> **扫描时间**：2026-10-19T10:50:59.241Z
> **作用**：review.ts 机械预检产物；语义判读 MUST 由 Agent 逐条确认

## 总览 (23 条)

**严重度**：P0 = 2 / P1 = 19 / P2 = 2 / P3 = 0
**维度**：结构 ST 5 / 内容 CN 0 / 语义 SE 0 / 规范 CF 18 / 落地 AC 0
**结论**（自动预判）：不通过

---

## P0 级别（2 条）

| ID     | 维度 | 检查方法 | 现象                            | 文件:行                                 | 修正建议                                          | 状态          |
| ------ | ---- | -------- | ------------------------------- | --------------------------------------- | ------------------------------------------------- | ------------- |
| ST-007 | ST   | auto     | `@` 前缀引用（非标准 Markdown） | `references\script-specification.md:20` | 改为标准 Markdown 相对链接 `[x](references/x.md)` | 待 Agent 判读 |
| ST-013 | ST   | grep     | 宿主项目名硬编码（宿主耦合）    | `references\script-specification.md:25` | 改为「宿主项目」等泛化表述                        | 待 Agent 判读 |

## P1 级别（19 条）

| ID     | 维度 | 检查方法 | 现象                                                       | 文件:行                                                                   | 修正建议                                                 | 状态          |
| ------ | ---- | -------- | ---------------------------------------------------------- | ------------------------------------------------------------------------- | -------------------------------------------------------- | ------------- |
| CF-006 | CF   | auto     | 正文残留未替换的 `{placeholder}` / `<YYYY-MM-DD>` 等占位符 | `SKILL.md:430`                                                            | 替换为真实内容；如属模板则加 HTML 注释声明为「教学展示」 | 待 Agent 判读 |
| CF-002 | CF   | auto     | 代码块无语言标记                                           | `references\progressive-disclosure-patterns.md:36`                        | 加语言标记（如 `bash / `yaml）；ASCII 树图 / 流程图豁免  | 待 Agent 判读 |
| CF-002 | CF   | auto     | 代码块无语言标记                                           | `references\requirement-decision-guide.md:119`                            | 加语言标记（如 `bash / `yaml）；ASCII 树图 / 流程图豁免  | 待 Agent 判读 |
| CF-002 | CF   | auto     | 代码块无语言标记                                           | `references\requirement-decision-guide.md:128`                            | 加语言标记（如 `bash / `yaml）；ASCII 树图 / 流程图豁免  | 待 Agent 判读 |
| CF-002 | CF   | auto     | 代码块无语言标记                                           | `references\requirement-decision-guide.md:191`                            | 加语言标记（如 `bash / `yaml）；ASCII 树图 / 流程图豁免  | 待 Agent 判读 |
| CF-002 | CF   | auto     | 代码块无语言标记                                           | `references\requirements-gathering.md:94`                                 | 加语言标记（如 `bash / `yaml）；ASCII 树图 / 流程图豁免  | 待 Agent 判读 |
| CF-002 | CF   | auto     | 代码块无语言标记                                           | `references\requirements-gathering.md:105`                                | 加语言标记（如 `bash / `yaml）；ASCII 树图 / 流程图豁免  | 待 Agent 判读 |
| CF-002 | CF   | auto     | 代码块无语言标记                                           | `references\requirements-gathering.md:116`                                | 加语言标记（如 `bash / `yaml）；ASCII 树图 / 流程图豁免  | 待 Agent 判读 |
| CF-002 | CF   | auto     | 代码块无语言标记                                           | `references\requirements-gathering.md:127`                                | 加语言标记（如 `bash / `yaml）；ASCII 树图 / 流程图豁免  | 待 Agent 判读 |
| CF-002 | CF   | auto     | 代码块无语言标记                                           | `references\requirements-gathering.md:138`                                | 加语言标记（如 `bash / `yaml）；ASCII 树图 / 流程图豁免  | 待 Agent 判读 |
| CF-002 | CF   | auto     | 代码块无语言标记                                           | `references\requirements-gathering.md:151`                                | 加语言标记（如 `bash / `yaml）；ASCII 树图 / 流程图豁免  | 待 Agent 判读 |
| CF-002 | CF   | auto     | 代码块无语言标记                                           | `references\requirements-gathering.md:373`                                | 加语言标记（如 `bash / `yaml）；ASCII 树图 / 流程图豁免  | 待 Agent 判读 |
| CF-002 | CF   | auto     | 代码块无语言标记                                           | `references\requirements-gathering.md:398`                                | 加语言标记（如 `bash / `yaml）；ASCII 树图 / 流程图豁免  | 待 Agent 判读 |
| CF-002 | CF   | auto     | 代码块无语言标记                                           | `references\requirements-gathering.md:416`                                | 加语言标记（如 `bash / `yaml）；ASCII 树图 / 流程图豁免  | 待 Agent 判读 |
| CF-002 | CF   | auto     | 代码块无语言标记                                           | `references\usage-example.md:310`                                         | 加语言标记（如 `bash / `yaml）；ASCII 树图 / 流程图豁免  | 待 Agent 判读 |
| CF-002 | CF   | auto     | 代码块无语言标记                                           | `references\usage-example.md:323`                                         | 加语言标记（如 `bash / `yaml）；ASCII 树图 / 流程图豁免  | 待 Agent 判读 |
| CF-002 | CF   | auto     | 代码块无语言标记                                           | `SKILL.md:56`                                                             | 加语言标记（如 `bash / `yaml）；ASCII 树图 / 流程图豁免  | 待 Agent 判读 |
| CF-002 | CF   | auto     | 代码块无语言标记                                           | `SKILL.md:192`                                                            | 加语言标记（如 `bash / `yaml）；ASCII 树图 / 流程图豁免  | 待 Agent 判读 |
| ST-008 | ST   | auto     | SKILL.md ≥ 500 行（当前 563）                              | `E:\work\apps\eas\agent-skills\skills\builtin\eas-skill-creator\SKILL.md` | 拆 `references/`，主入口只留导航                         | 待 Agent 判读 |

## P2 级别（2 条）

| ID     | 维度 | 检查方法 | 现象                                                                       | 文件:行                                | 修正建议                 | 状态          |
| ------ | ---- | -------- | -------------------------------------------------------------------------- | -------------------------------------- | ------------------------ | ------------- |
| ST-010 | ST   | auto     | reference references\requirements-gathering.md ≥ 10k 字符（11651）且无目录 | `references\requirements-gathering.md` | 顶部加目录，便于按需定位 | 待 Agent 判读 |
| ST-010 | ST   | auto     | reference references\skill-spec.md ≥ 10k 字符（22238）且无目录             | `references\skill-spec.md`             | 顶部加目录，便于按需定位 | 待 Agent 判读 |

---

## Agent 判读说明

本清单由 `review.ts` 自动生成；**每项 MUST 经 Agent 判读**后再决定：

- **保留修正**：按「修正建议」列落到 `8. 修正与复验` 表
- **豁免**：在 `7. 豁免项` 表写理由
- **误报**：从本表移除并在评审报告「不在本次范围」声明

> `manual` 判据（34 项；详见 review-spec §7）MUST 由 Agent 独立核查，本脚本不覆盖。
