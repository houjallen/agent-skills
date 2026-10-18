# DESIGN_DECISIONS 模板 (Decision Log Index)

> **适用**：决策日志索引 / 总览文档。与 ADR 模板（[adr.md](adr.md)）配套使用。
> **必填章节**：总览统计 / 索引表 / 主题分类 / 状态机 / 沉淀选择标准 / 引用规范 / 自动化检查 / 维护规范。
> **路径**：`docs/decisions/README.md` 或 `docs/DESIGN_DECISIONS.md`

---

````markdown
---
name: design-decisions
description: <project-name> 决策日志索引与使用规范
category: guide
version: 1.0.0
---

# 设计决策索引 (Design Decisions Index)

> 本文是项目所有重要决策的统一入口。每个 ADR 必须由本文索引。

## 总览

| 统计项        | 数量    |
| ------------- | ------- |
| 总 ADR 数     | <count> |
| 架构型 ADR    | <count> |
| 执行型 ADR    | <count> |
| 已通过 (✅)   | <count> |
| 临时生效 (🟡) | <count> |
| 已废弃 (❌)   | <count> |

## 索引（按时间倒序）

| 编号                                | 标题       | 类型        | 状态         | 影响范围 |
| ----------------------------------- | ---------- | ----------- | ------------ | -------- |
| [00NN-xxx](./decisions/00NN-xxx.md) | 一句话标题 | 架构 / 执行 | ✅ / 🟡 / ❌ | 模块列表 |

## 按主题分类

### 架构层

| 主题     | 相关 ADR       |
| -------- | -------------- |
| <主题 1> | 00NN-a, 00NN-b |
| <主题 2> | 00NN-c         |

### 错误处理

| 主题     | 相关 ADR       |
| -------- | -------------- |
| <主题 1> | 00NN-a, 00NN-b |

### ...

## 状态机

```
proposed → 🟡 临时生效 → ✅ 已 Review 通过
                          ↘ ❌ 已废弃
```

## 引用规范

在 design / spec / code review 中引用 ADR：

- **文件名引用**（推荐）：`[ADR 00NN](../decisions/00NN-xxx.md)`
- **行号引用**：`[ADR 00NN](../decisions/00NN-xxx.md#L42-L58)`
- **supersedes 链**：被替代的 ADR 在 frontmatter `supersedes: 00NN` 字段声明

## 沉淀选择标准

> **核心原则**：不是所有 ADR 都需要沉淀为 spec。沉淀过度会让 spec 失去焦点、变得难以维护。

### ADR vs spec 本质区别

| 维度 | ADR（决策日志）       | spec（执行规范）     |
| ---- | --------------------- | -------------------- |
| 目的 | 记录"为什么这么选"    | 规定"必须怎么做"     |
| 数量 | 每个重要决策一条      | 少量稳定条目         |
| 时效 | 一次性，写完不轻易改  | 长期生效，多版本迭代 |
| 受众 | Reviewer / 未来维护者 | 实现者 / 新成员入门  |

### spec 沉淀 4 铁律（**MUST**）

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
2. **6 个月后 Review**（决策是否稳定）
3. 满足 4 铁律 ≥ 3 条 → 抽精华进 `spec/<name>.md`，ADR 标 `superseded`
4. 否则保留 ADR，spec 不动

## 反模式

- ❌ 用 Markdown 表格代替 ADR（表格无背景 / 无备选 / 无依据）
- ❌ 把"今天改了哪行"写进 ADR（应是"为什么这么改"）
- ❌ 写了 ADR 不引用（孤立决策无法被后来者发现）
- ❌ 同一决策拆多份 ADR（决策边界要清晰）
- ❌ 状态停在 `proposed` 永不 Review

## 维护规范

- 新增 ADR 时：更新本文「索引」与「主题分类」
- ADR 状态变更时：同步更新本文统计 + ADR frontmatter 的 `status`
- ADR 被取代时：更新 `supersedes` 链

## 自动化检查

```bash
# 验证 ADR 数量
ls docs/decisions/ | grep -E "^[0-9]{4}-.*\.md$" | wc -l

# 验证每个 ADR 都有 frontmatter
for f in docs/decisions/*.md; do
  if ! grep -q "^name:" "$f"; then
    echo "MISSING_FRONTMATTER: $f"
  fi
done

# 检查 ADR 是否被本文索引
rg "\./decisions/" docs/decisions/README.md | awk '{print $NF}' | sort > /tmp/indexed.txt
ls docs/decisions/*.md | sort > /tmp/all.txt
diff /tmp/indexed.txt /tmp/all.txt
```

## 参考范本

任何拥有大规模决策日志（50+ ADR）的项目，其 `docs/decisions/README.md` 索引都遵循同一模式：

- 总览（4 类统计）
- 索引表（按时间倒序）
- 主题分类（按项目领域组织）
- 状态机（proposed / 临时生效 / 已通过 / 已废弃）
- 沉淀标准（spec 沉淀 4 铁律）
- 反模式（不写散乱决策、不留双轨）
- 自动化检查（frontmatter / 索引对齐）

---

## 评审清单（DESIGN_DECISIONS 专项）

- [ ] **索引表** 与 `docs/decisions/*.md` 文件 100% 对齐
- [ ] **每个 ADR** 至少有：编号 / 标题 / 类型 / 状态 / 影响范围
- [ ] **主题分类** 至少 3 类（架构 / 错误处理 / 等）
- [ ] **状态机** 文档化
- [ ] **沉淀 4 铁律** 明确列出
- [ ] **反模式** 明确列出
- [ ] **引用规范** 明确（行号 / 文件名）

## 维护节奏

| 触发          | 操作                    |
| ------------- | ----------------------- |
| 新增 ADR      | 更新索引 + 主题分类     |
| 状态变更      | 同步 frontmatter + 索引 |
| ADR 被取代    | 更新 `supersedes` 链    |
| 6 个月 Review | 决策稳定性 Review       |

## 跨项目复用

DESIGN_DECISIONS 索引内容因项目而异，但**结构通用**：

- 总览（4 类统计）
- 索引表
- 主题分类（按项目领域组织）
- 状态机
- 沉淀标准
- 反模式
- 自动化检查

## 范本参考

任何大规模决策日志项目（50+ ADR）的索引都遵循同一模式：

- 总览（4 类统计）
- 索引表（按时间倒序）
- 主题分类（按项目领域组织）
- 状态机（proposed / 临时生效 / 已通过 / 已废弃）
- 沉淀标准（spec 沉淀 4 铁律）
- 反模式（不写散乱决策、不留双轨）
- 自动化检查（frontmatter / 索引对齐）
````
