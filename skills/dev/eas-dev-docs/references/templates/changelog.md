# CHANGELOG 模板 (CHANGELOG Template) — 手动维护版

> **适用**：仅在**手动维护 CHANGELOG** 时使用本模板（适用于**未启用** Conventional Commits + 自动生成的项目）。
>
> **默认行为**：在启用 Conventional Commits + `scripts/bump-version.ts` 的项目，**CHANGELOG.md 由 [`generate-changelog.ts`](https://github.com/houjallen/easbot/blob/main/scripts/generate-changelog.ts) 在版本升级时自动生成**，**不需要手动维护**。
>
> **自动生成流程**：
>
> 1. 开发者按 Conventional Commits 规范提交代码（`feat` / `fix` / `docs` / ...）
> 2. 执行 `pnpm version:patch | minor | major`
> 3. `bump-version.ts` 自动调用 `npx tsx scripts/generate-changelog.ts <version>`
> 4. 脚本读取上一版本 tag 到 HEAD 的 commits，按 type 分组生成新版本段
> 5. 提交 + 打 tag + 推送
>
> **何时使用本模板**：
>
> - ✅ 项目**未启用** Conventional Commits（commit 历史不规范）
> - ✅ 项目**未部署** `generate-changelog.ts`（手动项目）
> - ✅ 临时手动添加遗漏的变更条目
> - ❌ 启用自动生成的项目**不应手动编辑** CHANGELOG.md（会被下次升级覆盖）
>
> **格式参考**：[Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/) + [Semantic Versioning](https://semver.org/lang/zh-CN/)。
> **必填字段**：版本号 / 日期 / 变更类型（Added / Changed / Fixed / Removed / Security / Deprecated）。

---

## ⭐ CHANGELOG.md 的真实定位 (Real Position)

**CHANGELOG 是版本升级的**产物**，不是项目初始化必填的**文档**。

| 项目阶段     | CHANGELOG 状态 | 备注                                              |
| ------------ | -------------- | ------------------------------------------------- |
| 项目初始化   | **不存在**     | 第一个版本发布前没有 CHANGELOG                    |
| 第一次发版   | **自动生成**   | `generate-changelog.ts` 基于历史 commits 生成首版 |
| 后续每次升级 | **自动覆盖**   | `bump-version.ts` 重新生成对应版本段              |
| 手动补丁     | **可选**       | 仅在自动生成漏掉关键变更时手动追加                |

**所以**：CHANGELOG.md **不应出现在项目初始化的 6 类必填清单中**——它是发布产物的副产物。

---

## 模板 (Keep a Changelog 风格，仅供手动维护使用)

```markdown
# 变更日志 (Changelog)

> 本项目所有用户可见的变更记录于此。格式遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)。
> 版本号遵循 [Semantic Versioning](https://semver.org/lang/zh-CN/)。

## [Unreleased]

### Added

- (待发布的功能)

### Changed

- (待发布的变更)

## [<version>] - <YYYY-MM-DD>

### Added

- 新功能 1（[#issue-number](issue-url)）
- 新功能 2

### Changed

- 行为变更 1
- 行为变更 2

### Fixed

- Bug 修复 1（[#issue-number](issue-url)）
- Bug 修复 2

### Removed

- 移除功能 1（废弃替代：[xxx](#链接)）

### Deprecated

- 即将废弃功能 1（将在 <version> 移除）

### Security

- 安全修复 1

---

## 历史版本（早于 Y0.Y0 之前的变更）

（早期版本如有，则按同一格式列出）
```

---

## 完整示例（手动维护范本）

```markdown
## [0.3.13] - 2026-10-17

### Added

- 新增 `Log.scope()` API（[easbot/spec/logging-standard.md §1.3](spec/logging-standard.md)）
- 新增 `errorMeta()` 统一错误字段提取（[spec/error-handling-standard.md §5](#)）

### Changed

- `Log.create()` 缓存键改为 `service` 字符串（破坏性变更，迁移路径见 [ADR-0107](docs/decisions/0107.md)）
- Logger API 不再支持 `tag()` 就地修改

### Fixed

- 修复 `Log.close()` 在 Windows 上未关闭文件流（[#1234](https://github.com/xxx/xxx/issues/1234)）
- 修复 `errorMeta()` 对 `unknown` 类型 panic（[#1235](https://github.com/xxx/xxx/issues/1235)）

### Removed

- 移除已废弃的 `State.holder`（迁移到 `State.holder` + Instance 兼容降级）
```

---

## 评审清单（手动维护专项）

> **重要**：仅在**手动维护**场景下使用本清单。自动生成场景由 `generate-changelog.ts` 内部校验。

- [ ] **必有 [Unreleased] 段落**（即使空也要写）
- [ ] 日期格式统一：YYYY-MM-DD
- [ ] 链接到具体 Issue / PR / ADR
- [ ] 关联 `package.json` 的 version
- [ ] 变更类型合规：Added / Changed / Fixed / Removed / Deprecated / Security
- [ ] 不含无关提交（commit 历史 → release notes 自动化）

---

## 自动化工具对照 (Automated Tools)

### Conventional Commits → CHANGELOG 自动生成

| 工具                                                                                                   | 语言       | 特点                                                                            |
| ------------------------------------------------------------------------------------------------------ | ---------- | ------------------------------------------------------------------------------- |
| [`generate-changelog.ts`](https://github.com/houjallen/easbot/blob/main/scripts/generate-changelog.ts) | TypeScript | easbot 项目使用；与 `bump-version.ts` 集成；基于 git tag + Conventional Commits |
| `standard-version`                                                                                     | Node.js    | 自动 bump version + 生成 CHANGELOG                                              |
| `release-please`                                                                                       | Node.js    | GitHub 原生支持，自动 PR                                                        |
| `git-cliff`                                                                                            | Rust       | 极快，多模板                                                                    |
| `conventional-changelog`                                                                               | Node.js    | 灵活，可定制                                                                    |

### 手动维护脚本（仅在没有自动化工具时使用）

```bash
# 检查上一版本到当前的所有 commit
git log v0.3.12..HEAD --oneline

# 按 Conventional Commits 分类（feat/fix/docs/...）
git log v0.3.12..HEAD --oneline | grep "^feat"  # Added
git log v0.3.12..HEAD --oneline | grep "^fix"   # Fixed
git log v0.3.12..HEAD --oneline | grep "^BREAKING"  # Changed (Breaking)
```

---

## 反模式

- ❌ **启用自动生成的项目手动编辑 CHANGELOG**（会被下次升级覆盖）
- ❌ 把 commit hash 列进 CHANGELOG（应该用户视角，不是开发者视角）
- ❌ 同一版本多个日期
- ❌ 缺少 [Unreleased] 段落
- ❌ 变更类型超出 6 类（Added / Changed / Fixed / Removed / Deprecated / Security）
- ❌ 中英文混杂（保持单一语言，技术术语保留英文）

---

## 与 Conventional Commits 的对应

| Conventional Commits       | CHANGELOG 类型             |
| -------------------------- | -------------------------- |
| `feat`                     | Added                      |
| `fix`                      | Fixed                      |
| `perf`                     | Changed (性能)             |
| `refactor`                 | 不进 CHANGELOG（内部变更） |
| `docs`                     | 不进 CHANGELOG             |
| `test`                     | 不进 CHANGELOG             |
| `BREAKING CHANGE` (footer) | Changed (破坏性)           |
| `feat!:` / `fix!:`         | 同上（语法糖）             |
| `revert`                   | Removed                    |

详见 [Conventional Commits 规范](https://www.conventionalcommits.org/zh-hans/)。

---

## 与版本升级的集成

```bash
# 自动流程（推荐；启用 Conventional Commits + 自动化脚本时）
pnpm version:patch    # bump-version.ts 自动调 generate-changelog.ts → 提交 → 打 tag

# 半自动（自动 bump，手动 CHANGELOG）
npx tsx scripts/bump-version.ts patch --skip-changelog    # 不调 generate-changelog
# 然后手动按本模板编辑 CHANGELOG.md

# 全手动（无自动化）
git tag easbot@<new-version>
# 按本模板在 CHANGELOG.md 顶部插入 ## [<new-version>] - <日期> 段
```
