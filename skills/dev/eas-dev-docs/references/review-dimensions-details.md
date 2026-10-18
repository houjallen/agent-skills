# 八项评审维度详解 (Eight Review Dimensions)

> **来源**：本节原为 `eas-dev-docs/SKILL.md` §3 + §4（评审维度 + 可执行检查清单）；按 AGENTS.md §14.5 维度 1 "`< 500 行`" 阈值（如 SKILL.md 体量仍 > 500 行）下沉到 references。
>
> **加载时机**：用户明确要求"文档评审 / 8 项维度 / 检查清单 / 跑 §命令"时 **MUST** 加载；编写文档时按需选 1-2 项加载。

## 0. 通用原则 (General Principles)

每类文档都跑这 8 项检查。**违反任一项的 P0 MUST 修复，P1 MUST 修复或显式豁免**。

| 维度                 | 通过条件                                               | P 严重度默认值                |
| -------------------- | ------------------------------------------------------ | ----------------------------- |
| 1 frontmatter 完整性 | name / description 必填；扩展字段进 `metadata:`        | P0                            |
| 2 章节完整性         | 必填章节齐全；标题层级不跳级                           | P0 缺 / P1 跳级               |
| 3 链接有效性         | 文档内链接目标存在（相对路径 / `file://`）             | P0 链路断 / P1 HTTP 404       |
| 4 命名一致性         | 同概念用同术语；引用规范文件名                         | P1                            |
| 5 命令同步性         | 文档中命令在 `package.json` scripts 等真实存在         | P0 不存在 / P1 行为变更       |
| 6 版本一致性         | 版本号与 `package.json` / 当前 ADR `supersedes` 链一致 | P1                            |
| 7 i18n 一致性        | 双语文档章节结构一致；术语保留英文                     | P0 结构不一致 / P1 翻译未同步 |
| 8 与代码一致性       | API / CLI / 数据结构与代码同步                         | P0                            |

> **指令强度词注**：以上 P0/P1 是**严重度标注**（§14.5/§14.6），**不**是 MUST/SHOULD 混段；按 §13.3.1 关键词体系 P0 对应 **MUST**，P1 对应 **MUST / SHOULD MAY 豁免**。

---

## 1. 维度 ① frontmatter 完整性 (Frontmatter Completeness)

### 判定（量化）

- ✅ `name`（hyphen-case、≤ 64 字符）必填
- ✅ `description`（第三人称"该技能应在…时使用"、≤ 1024 字符）必填
- ✅ 扩展字段进 `metadata:` 子键（`category` / `version` / `tags`）—— **MUST NOT** 平铺顶层
- ❌ 缺 `name` 或 `description` → P0
- ❌ 顶层平铺扩展字段 → P0（违反 AGENTS.md §4.1 + `quick-validate.ts`）

### 检查命令（一键复跑）

```bash
# 1) 找出没有 frontmatter 的 md 文件
for f in $(find docs/ -name "*.md"); do
  if ! head -1 "$f" | grep -q "^---$"; then
    echo "NO_FRONTMATTER: $f"
  fi
done

# 2) 找出 frontmatter 但缺 name/description
for f in $(find docs/ -name "*.md"); do
  if head -1 "$f" | grep -q "^---$"; then
    if ! grep -q "^name:" "$f" || ! grep -q "^description:" "$f"; then
      echo "INCOMPLETE_FRONTMATTER: $f"
    fi
  fi
done

# 3) 顶层扩展字段检测（在 0025 评审中加）
for f in $(find docs/ -name "*.md"); do
  if head -1 "$f" | grep -q "^---$"; then
    if head -20 "$f" | grep -qE "^(category|version|author|tags|compatibility):"; then
      echo "TOP_LEVEL_METADATA: $f (should be under metadata:)"
    fi
  fi
done
```

---

## 2. 维度 ② 章节完整性 (Section Completeness)

### 判定（量化）

- ✅ 必填章节全部存在（按类型，详见 [SKILL.md §5](SKILL.md#5-模板使用规范-template-usage) 矩阵）
- ✅ 章节顺序符合模板
- ✅ 章节标题层级连续（`H1 → H2 → H3`，不跳级）
- ❌ 缺必填章节 → P0
- ❌ 章节标题层级跳级（如 `H1 → H3`）→ P1
- ❌ 章节顺序与模板不一致 → P1

### 检查命令

```bash
rg "^(#+)\s+.*" docs/ --type md -r '$1' | sort | uniq -c
```

---

## 3. 维度 ③ 链接有效性 (Link Validity)

### 判定（量化）

- ✅ 文档内链接目标存在
- ✅ 跨文档引用使用相对路径或 `file://` 协议
- ✅ 失效链接已标注 `⚠️ TODO 修复`（与 issue tracker 关联）
- ❌ 链接到不存在文件（`rg` 输出非空）→ P0
- ❌ HTTP 链接 4xx/5xx（`curl -I` 返回错误）→ P1
- ❌ 链接含 `@` 前缀（如 `@references/xxx.md`）→ P0（违反 §13.4）

### 检查命令

```bash
# 简单检查：所有 markdown 链接的目标是否存在
# 提取 [text](path) 形式
rg "\[.*?\]\((?!https?://)([^\)]+)\)" docs/ -or '$1' --type md | while read link; do
  target="${link%\#*}"  # 去掉锚点
  if [ ! -f "$target" ] && [ ! -d "$target" ]; then
    echo "BROKEN_LINK: $link"
  fi
done
```

---

## 4. 维度 ④ 命名一致性 (Naming Consistency)

### 判定（量化）

- ✅ 文档内术语统一（不混用"模块/组件/包"等近义词）
- ✅ 引用其他文档时**用规范文件名**（如 `spec/logging-standard.md` 而非变体）
- ❌ 同名不同义 / 同义不同名 → P1
- ❌ 引用文件名与实际文件不符（`rg` 抓取后文件列表比对）→ P1

### 检查命令

```bash
# 检查术语一致性（示例：以"模块/组件/包"为例）
rg --type md "\b(模块|组件|包)\b" docs/ | sort | uniq -c | sort -rn
# 应显示某种术语占主导（≥80%）
```

---

## 5. 维度 ⑤ 命令同步性 (Command Sync)

> **指令强度词注**：本节"必须同步更新文档"按 §13.3.1 关键词体系属 **MUST** 范畴（非 MUST/SHOULD 混段）。

### 判定（量化）

- ✅ 文档中所有命令在 `package.json` scripts 或 Makefile / build.gradle 等真实存在
- ✅ 命令执行结果与文档描述一致
- ❌ 文档写命令但脚本里找不到（`grep "<cmd>:" package.json` 非零退出）→ P1
- ❌ 命令存在但行为变更 → **MUST** 同步更新文档（P0，§13.3.1）

### 检查命令

````bash
# 提取文档中所有 shell 命令，验证
rg "^(\$\s+|```bash\n\$?\s*)([^`\n]+)" docs/ -or '$2' --type md | while read cmd; do
  # 提取第一个词（命令名），检查在 package.json scripts 中
  cmd_name=$(echo "$cmd" | awk '{print $1}')
  echo "CMD: $cmd_name (manual verify)"
done
````

---

## 6. 维度 ⑥ 版本一致性 (Version Consistency)

### 判定（量化）

- ✅ 文档头部注明版本号（与 `package.json` 等锁定）
- ✅ ADR / SPEC 的 `supersedes` 链最新
- ✅ CHANGELOG 当前版本正确
- ❌ 文档版本过期（`pkg_ver != doc_ver`）→ P1
- ❌ `supersedes` 链断裂（`rg "^supersedes:" docs/decisions/` 检查链路）→ P1

### 检查命令

```bash
# CHANGELOG 与 package.json 一致性
pkg_ver=$(grep '"version"' package.json | head -1 | grep -oP '\d+\.\d+\.\d+')
chg_ver=$(grep -oP '\[?\d+\.\d+\.\d+' CHANGELOG.md 2>/dev/null | head -1)
[ "$pkg_ver" != "$chg_ver" ] && echo "VERSION_MISMATCH: package.json=$pkg_ver CHANGELOG=$chg_ver"

# ADR supersedes 链完整性
rg "^supersedes:" docs/decisions/ --type md -n
```

---

## 7. 维度 ⑦ i18n 一致性 (i18n Consistency)

### 判定（量化）

- ✅ 主语言文档 + 关键翻译版本一致
- ✅ 同一文件不混用语言（如同一段两个版本语言混杂）
- ✅ 技术术语保留英文（按 AGENTS.md §13.2）
- ✅ 翻译版本与原版**同章节结构**（`diff` 抓取 `^#+` 行应输出空）
- ❌ 主语言文档更新但翻译未同步（`git diff` 跨版本差异）→ P1
- ❌ 章节结构不一致（`diff <(grep "^#+" README.md) <(grep "^#+" README.en.md)` 非空）→ P0

### 检查命令

```bash
# 检查双语版本章节一致性
diff <(rg "^(#+)\s+" README.md -or '$1' --type md | sort) \
     <(rg "^(#+)\s+" README.en.md -or '$1' --type md | sort)
# 应输出为空（章节完全一致）

# 检查未翻译的句子（中文文档残留英文段落）
rg "[a-zA-Z]{20,}" README.zh-CN.md --type md -n
```

---

## 8. 维度 ⑧ 与代码一致性 (Code Consistency)

### 判定（量化）

- ✅ 文档描述的 API / CLI / 数据结构与代码同步
- ✅ "导出 / CLI / 数据结构" 变更 MUST 同步更新文档（`AGENTS.md` 必填）
- ❌ 文档与代码不一致（手动核对 vs 源码）→ P0
- ❌ 包导出列表与 `src/index.ts` 不一致 → P0
- ❌ CLI 命令在 `cli.ts` 中未注册 → P1

### 检查命令

```bash
# CLI 命令在 CLI 实现中存在
rg "##\s+\`(.*)\`" README.md --type md -or '$1' | while read cmd; do
  # 检查 cmd 在 cli.ts / cli-handler.ts 等是否定义
  echo "CLI_CMD: $cmd (manual verify)"
done

# 包导出 vs 文档导出
rg "^export (const|function|class|namespace|type)" packages/<pkg>/src/index.ts --type ts -n
rg "^##\s+导出|##\s+API|##\s+Public API" packages/<pkg>/README.md --type md -n
```

---

## 9. 一键复跑清单 (Executable Check List)

> **目的**：评审时**一键复跑**以下检查。每条命令独立可执行，命中即问题。

### 9.1 frontmatter 检查

```bash
# ✅ 所有 spec 文档都有完整 frontmatter
for f in $(find spec docs -name "*.md" 2>/dev/null); do
  if ! grep -q "^---$" "$f" 2>/dev/null || ! grep -q "^name:" "$f" || ! grep -q "^description:" "$f"; then
    echo "[P0] MISSING_FRONTMATTER: $f"
  fi
done
```

### 9.2 章节完整性（README 必填章节）

```bash
# README 必填章节：标题 / 简介 / 功能特性 / 快速开始 / 文档地图 / 贡献 / 许可证
for section in "简介" "功能特性" "快速开始" "文档" "贡献" "License\|许可证"; do
  if ! grep -q "^##\s\+.*${section}" README.md; then
    echo "[P0] README_MISSING_SECTION: $section"
  fi
done
```

### 9.3 链接检查（失效链接）

```bash
# 提取所有相对链接目标
rg "\]\((?!https?://)([^\)]+)\)" docs/ -or '$1' --type md | while read link; do
  target="${link%\#*}"
  if [ -n "$target" ] && [ ! -f "$target" ] && [ ! -d "$target" ]; then
    echo "[P0] BROKEN_LINK: $link"
  fi
done 2>/dev/null
```

### 9.4 命令同步性（package.json scripts）

```bash
# README 中提到的命令必须在 scripts 中存在
rg "^\\\$\s+([a-z][a-z0-9:_-]+)" README.md --type md -or '$1' 2>/dev/null | sort -u | while read cmd; do
  if ! grep -q "\"$cmd\":" package.json; then
    echo "[P1] CMD_NOT_IN_SCRIPTS: $cmd"
  fi
done
```

### 9.5 版本一致性

```bash
# package.json vs CHANGELOG 首行
pkg_ver=$(grep '"version"' package.json | head -1 | grep -oP '\d+\.\d+\.\d+')
chg_ver=$(grep -oP '\[?\d+\.\d+\.\d+' CHANGELOG.md 2>/dev/null | head -1)
[ "$pkg_ver" != "$chg_ver" ] && echo "[P1] VERSION_MISMATCH: package.json=$pkg_ver CHANGELOG=$chg_ver"
```

### 9.6 双语一致性

```bash
# README 与 README.en.md 章节对比
diff <(grep -E "^#+\s+" README.md | wc -l) \
     <(grep -E "^#+\s+" README.en.md | wc -l) \
     >/dev/null || echo "[P0] BILINGUAL_SECTION_MISMATCH"
```

### 9.7 与代码一致性（CLI 命令）

```bash
# README 中提到的 CLI 命令必须在 cli.ts 中注册
rg "^##\s+(CLI|命令行|命令)" README.md --type md -A 20 | \
  rg "^\s+\`(easbot|cli)\s+([a-z][a-z-]+)" -or '$2' | sort -u | while read subcmd; do
  if ! grep -q "name(['\"]\${subcmd}['\"]\)" packages/agent/src/cli.ts 2>/dev/null; then
    echo "[P1] CLI_SUBCMD_NOT_REGISTERED: $subcmd"
  fi
done
```

### 9.8 完整审计清单（合并所有维度）

> **本技能不提供自动化审计脚本**（与 `eas-skill-creator` 等技能不同 —— 本技能是 Generator + Reviewer + Pipeline 而非 Tool Wrapper）。
>
> 完整审计**由 Agent 在评审时按需逐条跑**，输出格式：`[P0/P1/P2] <维度> <文件> <详情>`。

如果项目需要自动化审计，建议**独立**沉淀为 CI 脚本或 pre-commit hook：

```bash
# 项目级自定义样例（占位）
echo "Deploy project-specific audit script here"
```
