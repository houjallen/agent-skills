# RFC 模板 (Request for Comments Template)

> **适用**：跨团队评议的方案 / 大型功能提案。落地路径：`docs/rfcs/00NN-{kebab-case-topic}.md`。
>
> **必填章节**：摘要 / 动机 / 详细设计 / 备选方案 / 风险与权衡 / 不适用范围 / 影响范围 / 时间线 / 验收清单 / 后续任务 / 开放问题 / 评审记录 / 关联。
>
> **风格基线**：本模板对齐 [decision-template-guide.md](https://github.com/houjallen/easbot/blob/main/docs/decisions/references/decision-template-guide.md) 与 [00NN-architecture.md](https://github.com/houjallen/easbot/blob/main/docs/decisions/references/templates/00NN-architecture.md)（同类项目范本）。
>
> **与 ADR 的关系**：RFC 是「开放评议阶段」（draft → accepted → 转 ADR），ADR 是「已决策」（proposed → confirmed）。RFC 通过后会沉淀为 ADR。

---

## 命名规范 (Naming)

```
00NN-{kebab-case-topic}.md
```

- `00NN`：4 位编号，单调递增（与 ADR 编号序列可共用，建议 `docs/rfcs/` 与 `docs/decisions/` 各自维护）
- `{topic}`：kebab-case 英文短语

**示例**：

- ✅ `0001-multi-region-routing.md`
- ❌ `1-xxx.md`（编号未补零）

---

## 模板 (RFC — 跨团队评议)

````markdown
---
name: 00NN-{topic}
description: '00NN: 一句话标题 —— 关键提案（不超过 200 字）'
category: rfc
author: <proposer-name>
version: 1.0.0
date: 'YYYY-MM-DD'
keywords:
  - '00NN'
  - <tag1>
  - <tag2>
related_adr: <决策编号（如已沉淀为 ADR）>
target_decision_by: 'YYYY-MM-DD'
status: proposed
---

# RFC 00NN: <提案标题>

<!--
  本模板用于"开放评议阶段"的提案：draft → reviewing → accepted/rejected/withdrawn。
  通过后会沉淀为 ADR（落地路径 docs/decisions/00NN-{topic}.md）。
  章节清单：摘要 → 动机 → 设计 → 备选 → 风险 → 影响 → 时间线 → 开放问题 → 评审记录 → 关联。
  使用方法：复制本文 → 替换所有占位符 → 删除本注释块。
  详细规范：见 https://github.com/houjallen/easbot/blob/main/docs/decisions/references/decision-template-guide.md
-->

> **作者**：<name>
> **状态**：📋 Draft / 🟡 Reviewing / ✅ Accepted / ❌ Rejected / 🚫 Withdrawn
> **目标决策日期**：YYYY-MM-DD
> **关联 ADR**：[00NN-topic](../decisions/00NN-topic.md)（如已沉淀为 ADR）

---

## 摘要 (Summary)

<!-- 1-3 段说清提案的核心 -->

[说明要做什么、为什么做、影响范围]

## 动机 (Motivation)

<!-- 为什么需要做？痛点是什么？ -->

### 现状 (Current State)

[现状描述]

### 期望状态 (Desired State)

[期望描述]

### 为什么现在做？(Why Now?)

[紧迫性 / 时机理由]

## 详细设计 (Detailed Design)

<!-- 提案的核心，2-5 章节，按需展开 -->

### 数据模型 (Data Model)

```
[表结构 / 接口签名]
```

### API (Application Programming Interface)

```ts
[关键 API 签名]
```

### 算法 / 流程 (Algorithm / Flow)

```
[伪代码或流程图]
```

### 配置 (Configuration)

```yaml
[新增配置项]
```

### 错误处理 (Error Handling)

[错误分类 + 处理策略]

### 测试策略 (Testing Strategy)

[单元 / 集成 / E2E / 压测]

## 备选方案 (Alternatives Considered)

<!-- 至少 2 个 -->

### 方案 A：当前方案（如上）

| 维度 | 评估  |
| ---- | ----- |
| 优点 | - ... |
| 缺点 | - ... |
| 风险 | - ... |
| 成本 | - ... |

### 方案 B：<备选方案>

| 维度 | 评估  |
| ---- | ----- |
| 优点 | - ... |
| 缺点 | - ... |
| 风险 | - ... |
| 成本 | - ... |

### 方案 C：<备选方案>

| 维度 | 评估  |
| ---- | ----- |
| 优点 | - ... |
| 缺点 | - ... |
| 风险 | - ... |
| 成本 | - ... |

## 风险与权衡 (Risks & Trade-offs)

<!-- 落地过程中的风险与缓解 -->

| 风险    | 影响     | 缓解措施   |
| ------- | -------- | ---------- |
| [风险1] | 高/中/低 | [具体措施] |
| [风险2] | 高/中/低 | [具体措施] |

## 不适用范围 (Out of Scope)

<!-- 明确不做什么，避免后续误解 -->

- ❌ 不做 X：[原因]
- ❌ 不动 Y：[原因]
- ❌ 不影响 Z：[原因]

## 影响范围 (Impact)

<!-- 与 ADR 模板的「影响」章节对齐 -->

### ✅ 正面影响

- [影响 1]
- [影响 2]

### ⚠️ 风险

- [风险 1]
- [风险 2]

### ❌ 副作用 / 取舍

- [取舍 1]

### 受影响的模块 / 包

- [模块 / 包 1]
- [模块 / 包 2]

### 受影响的 API / CLI

- [API 1]
- [CLI 命令 1]

### 数据库迁移

- [如有，列出 schema 变更]

### 依赖变更

- [新增依赖]
- [废弃依赖]

### 性能影响

- [预估性能影响]

### 安全影响

- [安全审查要点]

## 时间线 (Timeline)

| 阶段 | 起止                    | 关键交付    |
| ---- | ----------------------- | ----------- |
| 评审 | YYYY-MM-DD ~ YYYY-MM-DD | RFC 通过    |
| 实现 | YYYY-MM-DD ~ YYYY-MM-DD | Code merged |
| 测试 | YYYY-MM-DD ~ YYYY-MM-DD | 测试通过    |
| 发布 | YYYY-MM-DD              | 上线        |

## 验收清单 (Acceptance Criteria)

<!-- 如何验证 RFC 已落地？给可勾选标准。 -->

- [ ] 所有"具体动作"清单已完成
- [ ] 新增/修改的代码有单元测试覆盖
- [ ] 相关 spec 文档已同步更新
- [ ] biome / tsc / 测试全绿
- [ ] Review 通过（若需）
- [ ] 已沉淀为 ADR（路径 `docs/decisions/00NN-{topic}.md`）

## 后续任务 (Follow-up)

<!-- 依赖此 RFC 的下游任务。 -->

| 任务  | 负责模块     | 优先级 | 状态      |
| ----- | ------------ | ------ | --------- |
| [...] | packages/xxx | 🔴 高  | 📋 待启动 |
| [...] | packages/yyy | 🟡 中  | 📋 待启动 |

## 开放问题 (Open Questions)

- [问题 1] —— 待评论解决
- [问题 2] —— 待评论解决

## 评审记录 (Review Log)

<!-- 评审人反馈与决议 -->

| 日期       | 评审人 | 反馈       |
| ---------- | ------ | ---------- |
| YYYY-MM-DD | <name> | <feedback> |
| YYYY-MM-DD | <name> | <feedback> |

## 关联 (References)

<!-- 关联 RFC / ADR / 文档 / 外部参考 -->

- **关联 ADR**：[00NN-topic](../decisions/00NN-topic.md)（如已沉淀）
- **相关 RFC**：[00NN-other-rfc](../rfcs/00NN-other-rfc.md)
- **相关 spec**：[`spec/xxx.md`](../../spec/xxx.md)
- **相关代码**：[`packages/xxx/src/yyy.ts`](../../packages/xxx/src/yyy.ts)
- **外部参考**：[RFC 链接](url) / [Issue #N](url)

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

## RFC 与 ADR 的区别

| 维度       | RFC                                                 | ADR                                           |
| ---------- | --------------------------------------------------- | --------------------------------------------- |
| **阶段**   | 提案 → 评议 → 通过/拒绝                             | 已决策                                        |
| **状态**   | draft / reviewing / accepted / rejected / withdrawn | proposed / temporary / confirmed / deprecated |
| **目的**   | 收集反馈                                            | 记录决策                                      |
| **何时用** | 大方案 / 跨团队                                     | 任何重要决策                                  |

**生命周期**：RFC 通过后会沉淀为 ADR：

```
RFC (draft)
  → RFC (reviewing)
    → RFC (accepted) → ADR (confirmed)
    → RFC (rejected)
    → RFC (withdrawn)
```

## 状态机 (Status Machine)

```
draft → reviewing ─┬─→ accepted → ADR (confirmed)
                   ├─→ rejected
                   └─→ withdrawn
```

| RFC 状态    | ADR 对应状态 | 说明                                                    |
| ----------- | ------------ | ------------------------------------------------------- |
| `draft`     | —            | 提案起草中，未开始评议                                  |
| `reviewing` | —            | 开放评议中                                              |
| `accepted`  | `confirmed`  | 通过后转为 ADR（路径 `docs/decisions/00NN-{topic}.md`） |
| `rejected`  | `deprecated` | 否决，保留备查                                          |
| `withdrawn` | —            | 提案人主动撤回                                          |

## 评审流程 (Review Process)

1. 提案人创建 RFC，状态 `draft`
2. 同步到团队讨论（邮件 / Slack / PR comment）
3. 状态改为 `reviewing`，开始收集反馈
4. 评审人：至少 2 名（包括 1 名 Maintainer）
5. 评审维度：
   - 设计合理性
   - 可行性
   - 影响范围准确性
   - 测试策略完整性
   - 风险缓解可行性
6. 状态根据反馈更新：
   - 无重大反对 → `accepted` → 转 ADR（`docs/decisions/00NN-{topic}.md`）
   - 有重大反对 → 修订后重审，或 `rejected`

## 何时必须写 RFC？

- ✅ 影响 ≥ 3 个模块
- ✅ 引入新依赖
- ✅ 改变公共 API
- ✅ 跨多周实施
- ⚠️ 影响 ≥ 2 个模块 + 时间紧 → 可以 ADR 代替

## 单文件 RFC vs 多文件 RFC

- **单文件**（推荐）：500-1500 字，绝大多数提案
- **多文件**：复杂系统设计（如新架构、新协议）

## 评审清单（RFC 专项）

- [ ] **frontmatter 必填字段齐全**：name / description / category / author / version / date / status / target_decision_by
- [ ] **元数据块**位于标题下方（作者 / 状态 / 目标决策日期 / 关联 ADR）
- [ ] **章节齐全**：摘要 / 动机 / 设计 / 备选 / 风险 / 影响 / 时间线 / 验收 / 评审记录 / 关联
- [ ] **备选方案 ≥ 2 个**，每个用优缺点表格
- [ ] **影响**章节含 ✅ 正面 / ⚠️ 风险 / ❌ 副作用 三小节
- [ ] **验收清单**明确可勾选
- [ ] **关联**用相对路径文件名引用，**不用** file:// 绝对路径
- [ ] **修订记录**为表格，version 与 frontmatter 一致
- [ ] **HTML 注释引导**在文件顶部，使用后删除

## 反模式 (Anti-Patterns)

- ❌ RFC 写得过短（<500 字，无法评议）
- ❌ 没有备选方案（无法判断决策合理性）
- ❌ 没有影响范围（评审无法评估）
- ❌ 没有测试策略（实现端执行无依据）
- ❌ 没有验收清单（无法验证落地）
- ❌ 状态停在 `draft` 永不进入评议（应定时 review）
- ❌ 关联用 `file:///path/to/xxx.md`（违反相对路径规范）
- ❌ HTML 注释引导保留到发布版

## 范本参考 (Reference Templates)

- [Rust RFC](https://github.com/rust-lang/rfcs) — 经典 RFC 范本
- [React RFC](https://github.com/reactjs/rfcs) — 现代 RFC 范本
- [easbot 决策指南](https://github.com/houjallen/easbot/blob/main/docs/decisions/references/decision-template-guide.md) — frontmatter / 章节含义 / 修订与废弃基线
