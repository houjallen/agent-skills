# ADR 模板 (Architecture Decision Record Template)

> **适用**：记录重要架构/执行型决策。落地路径：`docs/decisions/00NN-{kebab-case-topic}.md`。
>
> **风格基线**：本模板对齐 [easbot 决策模板目录](https://github.com/houjallen/easbot/tree/main/docs/decisions/references/templates) 与 [decision-template-guide.md](https://github.com/houjallen/easbot/blob/main/docs/decisions/references/decision-template-guide.md)（同类项目范本）。
>
> **差异 vs Spec**：ADR 记录"为什么这么选"；Spec 规定"必须怎么做"。

---

## 命名规范 (Naming)

```
00NN-{kebab-case-topic}.md
```

- `00NN`：4 位编号，**单调递增**（与现有 0001-0040 连续）
- `{topic}`：kebab-case 英文短语（10-50 字符）
- 不带版本号（同一决策修订直接追加"修订记录"，不另起文件）

**示例**：

- ✅ `0041-multi-agent-worktree.md`
- ❌ `41-xxx.md`（编号未补零）
- ❌ `0041-MultiAgentWorktree.md`（驼峰）
- ❌ `0041-multi-agent-worktree-v2.md`（修订不另起文件）

---

## 模板 A：架构/原则型 (Architecture) — 影响跨模块 / 改变 API / 必须 Review

> **范围**：影响 ≥ 2 个模块 / 引入新依赖 / 改变 API / 改变数据流 / 改变公共行为

```markdown
---
name: 00NN-{topic}
description: '00NN: 一句话标题 —— 关键决策（不超过 200 字）'
category: architecture
author: <name>
version: 1.0.0
date: 'YYYY-MM-DD'
keywords:
  - '00NN'
  - <tag1>
  - <tag2>
supersedes: <旧决策编号，可选>
status: proposed
---

# 00NN: 决策标题（中文）

<!--
  本模板用于"架构/原则型"决策：影响跨模块、改变 API/数据流、需要 Review。
  章节清单（11 章）：背景 → 约束 → 备选 → 决策 → 依据 → 动作 → 影响 → 不适用 → 验收 → 后续 → 关联。
  使用方法：复制本文 → 替换所有占位符 → 删除本注释块。
  详细规范：见 https://github.com/houjallen/easbot/blob/main/docs/decisions/references/decision-template-guide.md
-->

> **决策日期**：YYYY-MM-DD
> **决策人**：<决策人姓名>（自主推进，待 Review）
> **状态**：📋 草拟 / 🟡 临时生效 / ✅ 已通过 / ❌ 已废弃
> **类型**：架构型
> **影响范围**：[简列涉及模块/包/目录]
> **相关 spec**：[若有规范文档，如 `spec/xxx.md`]
> **关联决策**：[相关编号，逗号分隔，如 0034, 0037]

---

## 背景 (Context)

<!-- 为什么需要做这个决策？痛点是什么？用 3-5 句话说清。 -->

[描述问题背景与触发因素。可用 1-2 个表格罗列现状。]

## 约束 (Constraints)

<!-- 决策受哪些事实/资源/规范约束？列出不可逾越的硬约束。 -->

- 约束 1：[如"必须兼容 Windows"]
- 约束 2：[如"必须在 v0.3.0 发布前完成"]
- 约束 3：[如"不能引入新 npm 依赖"]

## 备选方案 (Alternatives)

<!-- 至少 2 个并列候选。每个方案用优缺点表，结论留空。 -->

### 方案 A：<名称>

| 维度 | 评估  |
| ---- | ----- |
| 优点 | - ... |
| 缺点 | - ... |
| 风险 | - ... |
| 成本 | - ... |

### 方案 B：<名称>

| 维度 | 评估  |
| ---- | ----- |
| 优点 | - ... |
| 缺点 | - ... |
| 风险 | - ... |
| 成本 | - ... |

<!-- 若有方案 C/D，依此类推 -->

## 决策 (Decision)

<!-- 一句话说清选了什么，然后用表格明确。 -->

**本决策选择：方案 X**。

| 项       | 内容                                      |
| -------- | ----------------------------------------- |
| 选了什么 | 方案 X                                    |
| 适用范围 | [所有未来代码 / 仅新模块 / 仅 v0.4+]      |
| 生效日期 | YYYY-MM-DD                                |
| 审批状态 | 📋 草拟 / 🟡 临时生效 / ✅ 已 Review 通过 |

## 依据 (Rationale)

<!-- 为什么选这个？与备选对比的关键理由。3-5 条足够。 -->

1. **理由 1**：[与方案 Y 相比，方案 X 在 [维度] 上更优，因为 ...]
2. **理由 2**：[...]
3. **理由 3**：[...]
4. **否决方案 Y 的核心理由**：[...]

## 具体动作 (Actions)

<!-- 可勾选清单，必须落到文件路径。MUST 项。 -->

- [ ] 修改 `path/to/file.ts` L<行号>：[具体修改]
- [ ] 新增 `path/to/new-file.md`：[新文件用途]
- [ ] 更新 `spec/xxx.md`：[规范变更点]
- [ ] 通知相关模块 owner：[列 owner]
- [ ] 在 PR/CI 中加入验收检查：[具体检查项]

## 影响 (Impact)

<!-- 正面 ✅ / 风险 ⚠️ / 副作用 ❌。MUST 项。 -->

### ✅ 正面影响

- [...]

### ⚠️ 风险

- [...]

### ❌ 副作用 / 取舍

- [...]

## 不适用范围 (Out of Scope)

<!-- 明确不做什么，避免后续误解。可选但推荐。 -->

- ❌ 不做 X：[原因]
- ❌ 不动 Y：[原因]
- ❌ 不影响 Z：[原因]

## 验收清单 (Acceptance Criteria)

<!-- 如何验证决策已落地？给可勾选标准。 -->

- [ ] 所有"具体动作"清单已完成
- [ ] 新增/修改的代码有单元测试覆盖
- [ ] 相关 spec 文档已同步更新
- [ ] biome / tsc / 测试全绿
- [ ] Review 通过（若需）

## 后续任务 (Follow-up)

<!-- 依赖此决策的下游任务。可选。 -->

| 任务  | 负责模块     | 优先级 | 状态      |
| ----- | ------------ | ------ | --------- |
| [...] | packages/xxx | 🔴 高  | 📋 待启动 |
| [...] | packages/yyy | 🟡 中  | 📋 待启动 |

## 关联 (References)

<!-- 关联决策、相关 spec、参考实现、外部参考。 -->

- **关联决策**：[00NN-other-topic](../decisions/00NN-other-topic.md) / [00NN-third](../decisions/00NN-third.md)
- **相关 spec**：[`spec/xxx.md`](../../spec/xxx.md)
- **相关代码**：[`packages/xxx/src/yyy.ts`](../../packages/xxx/src/yyy.ts)
- **相关 task**：[.easbot/knowledge/tasks/xxx/](../../.easbot/knowledge/tasks/xxx/)
- **外部参考**：[GitHub Issue #N](url) / [官方文档](url)

---

## 修订记录 (Revision History)

<!-- 不另起文件，修订追加在本节。version 在 frontmatter 递增。 -->

| 版本  | 日期       | 修订内容 | 修订人 |
| ----- | ---------- | -------- | ------ |
| 1.0.0 | YYYY-MM-DD | 初版     | <name> |

---

**最后更新**：YYYY-MM-DD
```

---

## 模板 B：执行型 (Execution) — 心跳 / 阶段收尾 / 单模块修复

> **范围**：影响当前心跳 / 阶段收尾 / 单模块修复；可临时生效

````markdown
---
name: 00NN-{topic}
description: '00NN: 一句话标题 —— 关键决策（不超过 200 字）'
category: execution
author: <name>
version: 1.0.0
date: 'YYYY-MM-DD'
keywords:
  - '00NN'
  - <tag1>
  - <tag2>
related_task: heartbeat-#N | task-{name}
status: proposed
---

# 00NN: 决策标题（中文）

<!--
  本模板用于"执行型"决策：心跳动作、阶段收尾、单模块修复、临时状态变更。
  章节清单（8 章，比架构型精简）：背景 → 触发检查 → 决策 → 依据 → 实施 → 健康指标 → 反思 → 待决策。
  使用方法：复制本文 → 替换所有占位符 → 删除本注释块。
  详细规范：见 https://github.com/houjallen/easbot/blob/main/docs/decisions/references/decision-template-guide.md
-->

> **决策日期**：YYYY-MM-DD
> **决策人**：<决策人姓名>（自主推进，待 Review）
> **状态**：📋 草拟 / 🟡 临时生效 / ✅ 已通过 / ❌ 已废弃
> **类型**：执行型
> **触发场景**：心跳 #N / Phase X 收尾 / 模块 Y 修复
> **关联决策**：[相关编号，逗号分隔]

---

## 背景 (Context)

<!-- 触发条件、前置决策、当前状态。3-5 行足够。 -->

[描述本次决策的触发因素，如"心跳 #N 连续 N 次等待"或"Phase X 完成后无新指令"。]

## 触发条件检查 (Trigger Check)

<!-- 用表格量化触发条件是否满足。MUST 项。 -->

| 条件   | 状态                  | 动作          |
| ------ | --------------------- | ------------- |
| 条件 1 | ✅ 满足 / ❌ 不满足   | [对应动作]    |
| 条件 2 | ✅ 满足 / ⚠️ 部分满足 | [对应动作]    |
| 条件 3 | ❌ 不满足             | [跳过 / 延后] |

## 决策 (Decision)

<!-- 用「选项 A/B/C」格式明确选择。 -->

### 决策 D-00NN-1：[简要标题]

**选项 A（已选）**：[一句话描述]

**选项 B（否决）**：[一句话描述]

**选项 C（否决）**：[一句话描述]

**理由 A**：

- 理由 1：[...]
- 理由 2：[...]

<!-- 若有 D-00NN-2/3，依此类推 -->

## 依据 (Rationale)

<!-- 简述为什么 A 优于 B/C。 -->

[关键理由]

## 实施 (Implementation)

<!-- 已执行的命令、产出物、文件变更。MUST 项。 -->

### 步骤 1：[标题]

```bash
# 实际执行的命令
$ <command>
# 输出
...
```

### 步骤 2：[标题]

- 产出物 1：`path/to/file.md`
- 产出物 2：`path/to/file.ts`（修改了 L<行号>）

## 健康指标 (Health Metrics)

<!-- 验证基线：biome/tsc/test 数据。SHOULD 项。 -->

| 指标                      | 决策前 | 决策后 | 变化        |
| ------------------------- | ------ | ------ | ----------- |
| `<lint-cmd>` errors       | 0      | 0      | —           |
| `<type-check-cmd>` errors | 0      | 0      | —           |
| 测试通过率                | N/N    | N/N    | —           |
| 心跳连续等待次数          | 5      | 6      | ⚠️ 接近阈值 |

## 反思 (Reflection)

<!-- 这次执行学到了什么。下次如何改进。SHOULD 项。 -->

- 经验 1：[...]
- 经验 2：[...]
- 待优化：[...]

## 待决策 (Pending for Review)

<!-- 下次该决策什么。MUST 项。 -->

1. [待决策项 1] —— 🔴 高优先级 / 🟡 中 / 🟢 低
2. [待决策项 2] —— 优先级
3. [待决策项 3] —— 优先级

---

## 修订记录 (Revision History)

<!-- 不另起文件，修订追加在本节。version 在 frontmatter 递增。 -->

| 版本  | 日期       | 修订内容 | 修订人 |
| ----- | ---------- | -------- | ------ |
| 1.0.0 | YYYY-MM-DD | 初版     | <name> |

---

**最后更新**：YYYY-MM-DD
````

---

## 类型判定速查 (Type Selector)

| 影响范围                                             | 模板                     |
| ---------------------------------------------------- | ------------------------ |
| 影响 ≥ 2 个模块 / 引入新依赖 / 改变 API / 改变数据流 | **架构型**（模板 A）     |
| 影响当前心跳 / 阶段收尾 / 单模块修复                 | **执行型**（模板 B）     |
| 不确定时默认                                         | **架构型**（事后可降级） |

## 状态机 (Status Machine)

```
proposed → 🟡 临时生效 (temporary) → ✅ 已通过 (confirmed)
                                    ↘ ❌ 已废弃 (deprecated)
```

- `proposed` — 草拟中
- 🟡 临时生效（`temporary`）— 已实施，等待 Review
- ✅ 已通过（`confirmed`）— Review 通过
- ❌ 已废弃（`deprecated`）— 被取代或撤销

**MUST**：ADR 必须有终点，不允许停在 `proposed` 永不 Review。

## 引用规范 (References)

- **关联决策**：`[00NN-topic](../decisions/00NN-topic.md)`（文件名引用，**不用** file:// 绝对路径）
- **关联 ADR 行号**：`[00NN-topic § 依据](../decisions/00NN-topic.md#依据-rationale)`
- **supersedes 链**：被替代的 ADR 在 frontmatter `supersedes: 00NN-old-topic` 字段声明；旧决策 frontmatter 改 `status: deprecated`，**不**删除文件

## 评审清单（ADR 专项）

- [ ] **frontmatter 必填字段齐全**：name / description / category / author / version / date / status
- [ ] **编号规范**：00NN 单调递增、kebab-case topic
- [ ] **元数据块**位于标题下方（日期 / 决策人 / 状态 / 类型 / 影响范围 / 相关 spec / 关联决策）
- [ ] **架构型 11 章节齐全**（或执行型 8 章节齐全）
- [ ] **备选方案 ≥ 2 个**，每个方案用优缺点表格
- [ ] **具体动作 (Actions)** 用 `- [ ]` 清单，必须落到文件路径 + 行号
- [ ] **影响**章节含 ✅ 正面 / ⚠️ 风险 / ❌ 副作用 三小节
- [ ] **验收清单**明确可勾选
- [ ] **关联**用相对路径文件名引用，**不用** file:// 绝对路径
- [ ] **修订记录**为表格，version 与 frontmatter 一致
- [ ] **HTML 注释引导**在文件顶部，使用后删除

## 反模式 (Anti-Patterns)

- ❌ 决策无 frontmatter（必加 YAML frontmatter）
- ❌ 决策无编号或编号跳号（严格 00NN 单调递增）
- ❌ 备选方案只列 1 个（至少 2 个并列对比）
- ❌ 决策无"具体动作"清单（每条决策 MUST 落到文件路径）
- ❌ 决策无"影响"章节（必含正面/风险/副作用）
- ❌ 自由散文式"依据"（用表格 / 一句话 + 理由）
- ❌ 修订另起 v2 文件（在原文件追加"修订记录"）
- ❌ 临时生效决策无"待 Review"清单（MUST 列出待 Review 事项）
- ❌ 关联用 `file:///path/to/xxx.md`（违反相对路径规范）
- ❌ HTML 注释引导保留到发布版（复制模板后 MUST 删除注释块）

## 范本参考 (Reference Templates)

- [easbot 架构型模板](https://github.com/houjallen/easbot/blob/main/docs/decisions/references/templates/00NN-architecture.md) — 极佳范本（11 章节 + 健康指标 + 验收清单）
- [easbot 执行型模板](https://github.com/houjallen/easbot/blob/main/docs/decisions/references/templates/00NN-execution.md) — 极佳范本（8 章节 + 触发条件检查 + 健康指标）
- [easbot 决策指南](https://github.com/houjallen/easbot/blob/main/docs/decisions/references/decision-template-guide.md) — 完整使用规范（命名 / frontmatter / 章节含义 / 修订与废弃）
- 任何采用 ADR 决策日志的开源项目（OpenSSF / CNCF / Rust RFC / 等）的 ADR 索引

## 沉淀时机 (When to Use)

- ✅ 任务笔记中**跨 session 才会复用**的判断 → 沉淀为决策日志
- ✅ **影响其他模块**的设计决策 → 沉淀
- ✅ 需要 **Review** 的判断 → 沉淀
- ❌ **不沉淀**：纯局部代码修复、临时变量命名、单文件内的实现细节
