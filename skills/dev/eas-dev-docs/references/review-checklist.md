# 评审清单 (Review Checklist)

> **目的**：每份文档在交付前，按本清单逐项审查。P0 必须修复，P1 必须修复或显式豁免。

## 严重程度分级

| 级别   | 含义                                                          | 处理方式                              |
| ------ | ------------------------------------------------------------- | ------------------------------------- |
| **P0** | 阻塞性问题（信息错误/缺失关键章节/链接失效/命令与脚本不一致） | 必须修复后才能交付                    |
| **P1** | 质量问题（命名不一致/版本过期/链接 TODO）                     | 必须修复或显式豁免（在文档中标注 ⚠️） |
| **P2** | 改进项（章节顺序调整/示例补充）                               | 后续处理，不阻塞                      |
| **P3** | 建议项（用词润色/图示补充）                                   | 可选，不入评审阻塞                    |

## 八项评审维度清单

### 维度 ① frontmatter 完整性 ⭐ [P0]

- [ ] **必填**：`name` / `description`
- [ ] **三选一**：`category: specification | guide | rule`
- [ ] 视类型增加：`version` / `tags` / `supersedes`
- [ ] 缺任一必填 → P0

### 维度 ② 章节完整性 [P0 缺必填 / P1 跳级]

- [ ] 所有必填章节齐全（按类型，详见 [template-selector.md §2.2](template-selector.md)）
- [ ] 章节顺序符合模板
- [ ] 标题层级不跳级（H1 → H2 → H3，不跳 H1 → H3）

### 维度 ③ 链接有效性 [P0]

- [ ] 文档内链接目标存在（相对路径 / `file://` 协议）
- [ ] HTTP 链接 404 → P1
- [ ] `rg "\]\((?!https?://)([^\)]+)\)"` 扫描结果全绿

### 维度 ④ 命名一致性 [P1]

- [ ] 同概念用同一术语（不混用模块/组件/包）
- [ ] 引用其他文档用规范文件名
- [ ] 检查命令：`rg --type md "\b(模块|组件|包)\b" | sort | uniq -c`

### 维度 ⑤ 命令同步性 [P0 不存在 / P1 行为变更]

- [ ] 文档中命令在 `package.json` scripts / Makefile / build.gradle 等真实存在
- [ ] 命令行为与文档描述一致
- [ ] 新增命令 → 必须同步文档；命令删除 → 必须同步文档

### 维度 ⑥ 版本一致性 [P1]

- [ ] 文档头部注明版本号
- [ ] ADR / SPEC 的 `supersedes` 链最新
- [ ] CHANGELOG 当前版本与 `package.json` 一致

### 维度 ⑦ i18n 一致性 [P0 章节不一致 / P1 翻译未同步]

- [ ] 双语文档章节结构一致
- [ ] 主语言文档更新 → 翻译版本必须同步
- [ ] 技术术语保留英文

### 维度 ⑧ 与代码一致性 ⭐ [P0]

- [ ] API / CLI / 数据结构 与代码同步
- [ ] 导出列表与文档一致
- [ ] CLI 命令注册在 `cli.ts` 中

## 交付前必跑（5 项）

```bash
# 1. frontmatter 检查
for f in $(find docs spec -name "*.md" 2>/dev/null); do
  if ! grep -q "^name:" "$f" || ! grep -q "^description:" "$f"; then
    echo "[P0] MISSING_FRONTMATTER: $f"
  fi
done

# 2. 链接检查
rg "\]\((?!https?://)([^\)]+)\)" docs/ -or '$1' --type md | while read link; do
  target="${link%\#*}"
  if [ -n "$target" ] && [ ! -f "$target" ]; then
    echo "[P0] BROKEN_LINK: $link"
  fi
done

# 3. 命令同步性（package.json）
rg "^\\\$\s+([a-z][a-z0-9:_-]+)" README.md --type md -or '$1' 2>/dev/null | sort -u | while read cmd; do
  if ! grep -q "\"$cmd\":" package.json; then
    echo "[P1] CMD_NOT_IN_SCRIPTS: $cmd"
  fi
done

# 4. 版本一致性
pkg_ver=$(grep '"version"' package.json | head -1 | grep -oP '\d+\.\d+\.\d+')
chg_ver=$(grep -oP '\[?\d+\.\d+\.\d+' CHANGELOG.md 2>/dev/null | head -1)
[ -n "$chg_ver" ] && [ "$pkg_ver" != "$chg_ver" ] && echo "[P1] VERSION_MISMATCH"

# 5. 双语章节一致性
diff <(grep -E "^#+\s+" README.md | wc -l) <(grep -E "^#+\s+" README.en.md | wc -l) >/dev/null || echo "[P0] BILINGUAL_MISMATCH"
```

## 历史经验

参考同类项目（如多 Agent monorepo）的「logging-standard」类规范文档 §7（八项扫描维度），典型特征：

- **8 项扫描维度**是规范类文档的范本结构（维度并列、互不重复）
- **每条命令可独立复跑**（不是合并的多条 grep）
- **每条命中即问题**（不需要二次解读）
- **豁免清单明确列出**（避免每轮重新纠结）

详见本技能 [spec.md](templates/spec.md) 模板的「完整闭环 6 要素」与 [checklist-p0-p1.md](checklist-p0-p1.md)。
