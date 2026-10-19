# AGENTS.md

> 本文件为 Agent / AI 助手在此仓库的协作约定。
> 本仓库是 **EASBot agent-skills 管理项目**：核心是 skills 资源库，**不持有应用代码**。
> 核心产物是 `skills/**/SKILL.md` 及其附属的 `scripts/` / `references/` / `assets/`。
> 根 `scripts/` 仅放**项目级维护脚本**（version bump、changelog、docs 同步等）。
> `package.json` 是元信息包，**无运行时入口**；含 `lint*` / `format*` / `lint-staged` 但**不强制 CI 门禁**。

## 1. 项目身份

- **类型**：agent-skills 管理项目（无应用代码；保留根级维护脚本）。
- **职责**：聚合 EASBot 内置（`builtin/`）与工具（`tools/`）类技能，供各类 Agent 加载、组合与复用。
- **许可**：MIT（见 [LICENSE](./LICENSE)）。
- **元包名**：`@easbot/agent-skills`。
- **scripts 区分**：
  - 根 `scripts/` —— 项目维护脚本（changelog / version bump / docs 同步），由维护者或 CI 调用。
  - `skills/<cat>/<name>/scripts/` —— 技能包内部脚本，由加载该技能的 Agent 调用。
    两者都遵循 §12 规范，只是归属层级不同。

## 2. 不强制 CI 门禁的工具

`package.json` 已配 `lint*` / `format*` / `lint-staged`（biome）与 `type-check`（tsc），但**不作为 CI 强门禁**（CI 只验 `quick-validate.ts`）。`pnpm test` / `vitest` 未启用。

Agent 行为：修改 TS/JSON/MD 后**可手动** `npm run lint:fix`，但不要假定 CI 会兜底；交付前以 `quick-validate.ts` 通过为准。

## 3. 目录结构

```
agent-skills/
├── README.md / README.en.md / LICENSE
├── AGENTS.md               # 本文件
├── package.json            # 元信息包（依赖 @easbot/agent、声明 files）
├── scripts/                # 项目级维护脚本（见 §5.1）
├── .claude-plugin/         # Claude marketplace 索引（marketplace.json）
├── .github/                # CI / Issue 模板
├── .husky/                 # git hooks（commit-msg / pre-commit）
└── skills/
    ├── builtin/         # 内置核心技能（8 个）
    │   ├── eas-agent-creation/
    │   ├── eas-agent-evolution/
    │   ├── eas-planning-writer/
    │   ├── eas-prompt-creator/
    │   ├── eas-research/  # 通用研究 / 分析（v3.0.0 升级；原 eas-dev-research）
    │   ├── eas-skill-creator/
    │   ├── eas-skill-find/
    │   └── eas-skill-using/
    ├── tools/           # 通用工具类技能（6 个）
    │   ├── eas-chinese-writer/
    │   ├── eas-docx/      # Word 文档（CREATE / EDIT / ACCEPT-CHANGES）
    │   ├── eas-knowledge-using/  # 三大知识库（codebase / note / memory）CLI 引导
    │   ├── eas-pdf/       # 设计驱动 PDF（CREATE / FILL / REFORMAT）
    │   ├── eas-pptx/      # PPT 演示（CREATE / EDIT / READ）
    │   └── eas-xlsx/      # Excel/电子表格（READ / CREATE / EDIT / FIX / VALIDATE）
    └── dev/             # 开发流程技能（11 个）—— 不进 eas-skill-using 索引
        ├── eas-dev-align/        # 对齐 / 头脑风暴（Inversion）
        ├── eas-dev-spec/         # 规格化（Generator）
        ├── eas-dev-design/       # 架构设计（Pattern）
        ├── eas-dev-plan/         # 任务拆解（Generator）
        ├── eas-dev-tdd/          # TDD 实现（Technique）
        ├── eas-dev-implement/    # 实现驱动（Pipeline）
        ├── eas-dev-review/       # 代码评审（Reviewer）
        ├── eas-dev-diagnose/     # 诊断调试（Technique）
        ├── eas-dev-docs/         # 项目文档体系（Pipeline + Reviewer + Generator；评审 0025）
        ├── eas-dev-finish/       # 收尾发布（Technique）
        └── eas-dev-loop/         # 全流程编排（Pipeline orchestrator；默认不加载）
```

每个技能的标准目录模板：

```
<skill-name>/
├── SKILL.md            # 入口（frontmatter + 正文，强制）
├── scripts/            # 可选，TS 脚本（npx tsx 调用）
├── references/         # 可选，按需 Read
└── assets/             # 可选，模板 / 资源
```

**改动边界**：

- 改一个技能时，**只动该技能目录**与 `skills/<cat>/` 下的同级文件。
- 不要把技能文件散落到仓库根目录；不要自创 `builtin` / `tools` / `dev` 之外的分类。

**`dev/` 分类的特殊性**：

- 与 `builtin/` / `tools/` **并列**，是独立分类（不是 builtin 子类）。
- **不**进 `eas-skill-using` 索引；开发者按 description 自行匹配。
- 落地决策：[`docs/decisions/0014-dev-skills-pack-architecture.md`](https://github.com/houjallen/agent-skills/blob/main/docs/decisions/0014-dev-skills-pack-architecture.md)。

## 4. SKILL.md 规约（最高优先级）

1. **首段必须是 YAML frontmatter**（`---` 包围），至少包含：
   - `name`：hyphen-case，正则 `[a-z0-9-]+`，**≤ 64 字符**；推荐 `eas-` 前缀。
   - `description`：以"该技能应在…"开头，**≤ 1024 字符**（推荐 ≤ 500），覆盖触发 / 不触发。
   - **顶层白名单**（与 [quick-validate.ts](https://github.com/houjallen/agent-skills/blob/main/skills/builtin/eas-skill-creator/scripts/quick-validate.ts) 同步）：
     - **AgentSkills 标准顶层**：`name` / `description` / `license` / `metadata` / `allowed-tools`
     - **5 大模式规范字段**：`mode` / `composition` / `secondaryModes` / `compositionConnections` / `behavior` / `reviewer` / `deliveryChecklist`
     - **EASBot plugin 项目级元数据**：`scope`（顶层平铺，与 plugin 的 command/hook 顶层保持统一；表示上下文模式 `general` / `coder` / `all` 等，是 EASBot 产品的 plugin 管理属性，**不是通用 skill 属性**）
   - **项目扩展字段 MUST 进 `metadata:` 子键**：`category` / `version` / `author` / `compatibility` / `tags` 等一律**禁止**出现在顶层（与 [`skill-spec.md §9.4`](https://github.com/houjallen/agent-skills/blob/main/skills/builtin/eas-skill-creator/references/skill-spec.md#94-字段分层策略-field-layering-strategy) 字段分层策略一致）。其它键被 `quick-validate.ts` 拒收。
2. **禁止附带 README/INSTALL/QUICK_REFERENCE 等独立文档**；说明全部内联在 `SKILL.md` + `references/`。
3. 正文 MUST 包含「何时使用 (When to Use)」+「快速参考 (Quick Reference)」。
4. 详细说明拆到 `references/`，避免 `SKILL.md` 过长（参考样例：`skills/builtin/eas-skill-using/SKILL.md`）。
5. **禁止在 `SKILL.md` 末尾追加「决策记录 (Decision Sediment)」节反向引用评审报告 / 决策文档** —— `SKILL.md` 仅承载技能本体内容；评审报告与决策文档按 §11 / §14.7 独立落档（`docs/decisions/00NN-*.md`），反向引用会污染 Agent 加载技能时的上下文（违反 §4 列表项 2「禁止附带冗余文档」）。

## 5. 可用命令（脚本）

所有脚本通过 `npx tsx` 在仓库根调用。`scripts/` 依赖策略详见 §12「scripts/ 依赖白名单」。

### 5.1 项目维护脚本（根 `scripts/`）

| 用途                                                          | 命令                                                                                             | 依赖      |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | --------- |
| 为 `docs/*.md` 补 frontmatter                                 | `npx tsx scripts/docs_add_frontmatter.ts`                                                        | `js-yaml` |
| 同步 docs 目录（生成索引、修正 name/category）                | `npx tsx scripts/docs_sync_automation.ts [--validate]`                                           | `js-yaml` |
| 生成 CHANGELOG                                                | `npx tsx scripts/generate-changelog.ts [version]`                                                | 零依赖    |
| 手动升级版本号 + tag                                          | `npx tsx scripts/bump-version.ts <major\|minor\|patch>`                                          | 零依赖    |
| pre-commit 版本升级（默认禁用，`ENABLE_VERSION_BUMP=1` 启用） | `npx tsx scripts/pre-commit-version.ts`                                                          | 零依赖    |
| 生成 `.claude-plugin/marketplace.json`                        | `npx tsx scripts/generate-plugin.ts [output-dir]`                                                | 零依赖    |
| 生成 `.well-known/agent-skills/index.json`（v1，清空 + 重建） | `npx tsx scripts/generate-well-known.ts [srcDir] [outDir] [--no-copy] [--no-clean] [--validate]` | 零依赖    |
| 校验 `.well-known/agent-skills/index.json` 是否符合 v1 schema | `node docs/schemas/agent-skills/validate-v1.cjs` 或 `npm run well-known:validate`                | 零依赖    |
| 发布前全量技能校验                                            | `bash scripts/publish.sh` / `scripts/publish.ps1`                                                | 零依赖    |

> 根 `scripts/` 在 `package.json` 中以 `npm run` 别名暴露（如 `npm run plugin:generate`）。
> **校验技能结构请用 `skills/builtin/eas-skill-creator/scripts/quick-validate.ts`（§5.2），不要用根 `scripts/` 同名/同义脚本。**

### 5.2 技能包内部脚本

| 用途                                        | 命令                                                                                                                                       | 依赖                |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------- |
| 校验单个技能                                | `npx tsx skills/builtin/eas-skill-creator/scripts/quick-validate.ts <skill-dir>`                                                           | `js-yaml`           |
| 初始化技能骨架                              | `npx tsx skills/builtin/eas-skill-creator/scripts/init-skill.ts <name> --path <dest> [--resources scripts,references,assets] [--examples]` | 零依赖              |
| 打包为 `.skill`（ZIP）                      | `npx tsx skills/builtin/eas-skill-creator/scripts/package-skill.ts <skill-dir> [output-dir]`                                               | `js-yaml` + `jszip` |
| Agent 配置：初始化 / 备份 / 校验 / 增量更新 | `npx tsx skills/builtin/eas-agent-evolution/scripts/{init,backup-config,validate-config,update}-agent.ts ...`                              | 零依赖              |
| 初始化规划三件套 / 检查完成度               | `npx tsx skills/builtin/eas-planning-writer/scripts/{init-planning-session,check-complete}.ts ...`                                         | 零依赖              |

**全量"事实上的 test suite"**（CI 跑、Agent 自检都可用）：

```bash
for s in skills/builtin/*/ skills/tools/*/; do
  [ -f "$s/SKILL.md" ] && npx tsx skills/builtin/eas-skill-creator/scripts/quick-validate.ts "$s"
done
```

> 脚本改动需谨慎，与技能内容改动**分开提交**。

## 6. 技能生命周期 (Skill Lifecycle)

技能"内部怎么做"由 [`eas-skill-creator/SKILL.md`](./skills/builtin/eas-skill-creator/SKILL.md) 完整定义。本节只约定 **Agent 工作流边界** + 创建后必须同步更新的项目级文档。

### 6.1 创建（Create）

**第一步：必须先加载这两个技能（顺序固定）**

加载技能 ≠ Read 文件路径。Agent MUST 通过 `Use Skill:` 命名空间激活，路径用 `<skill-name>/xxx` 占位符（运行时由 Agent 解析为实际安装路径）。

1. **`Use Skill: eas-skill-using`** —— 确认分类（`builtin` / `tools`）、检查是否已有可复用技能、能力索引要随之更新。`eas-skill-using` 是中央导航，**不是引用文件**，被激活后作为工作上下文的一部分存在。
2. **`Use Skill: eas-skill-creator`** —— 按其"实现 §步骤 1~7"完整执行（含需求收集、模式选择、`init-skill.ts` 初始化、内容填充、`quick-validate.ts` 校验）。

> **可选辅助**：`Use Skill: eas-skill-find` 可搜索互联网外部相似技能作为参考（不是必须步骤，仅在第一步"是否已有可复用技能"存疑时使用）。

**第二步：同步更新项目级文件**

| #   | 文件                                      | 必改                                                                                                                                                                        |
| --- | ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `AGENTS.md` §3                            | 目录树追加新技能                                                                                                                                                            |
| 2   | `README.md` + `README.en.md`              | "目录结构"块新增一行；"内置技能一览"或"工具类技能"表新增一行                                                                                                                |
| 3   | `.claude-plugin/marketplace.json`         | `plugins[]` 追加 `{name, description, source, category, author}`                                                                                                            |
| 4   | `skills/builtin/eas-skill-using/SKILL.md` | **仅 `builtin` 类别**：能力索引 + 决策辅助流程图 + 场景映射 各加一节；必要时 bump `version`。（`tools` 类技能不进入能力索引，由 Agent 按 frontmatter description 自行匹配） |
| 5   | `package.json`                            | **仅元信息**：仅当新技能引入新第三方依赖时调整 `devDependencies`；用户明确要求"不动 `package.json`"时跳过                                                                   |

> `CHANGELOG.md` 由 `scripts/generate-changelog.ts` 在发布时自动生成，**不要手动编辑**。

**第三步：自检** —— 跑 §10 验证清单 + §5.2 顶部全量循环。

### 6.2 演化（Evolve）

- 流程：`Use Skill: eas-skill-creator` → 走其"实现"节步骤 → 在该技能目录内完成。
- **项目级同步**：
  - frontmatter `description` 改了 → 同步 `README*.md` 表格描述。
  - 若是 `builtin` 技能：额外同步 `eas-skill-using` 的能力索引 + 决策辅助流程图 + 场景映射（`tools` 类技能不进入 eas-skill-using 索引）。
  - 新增 `scripts/*.ts` → §5.2 表格追加一行；引入新外部依赖 → §12「scripts/ 依赖白名单」末尾追加说明。

### 6.3 废弃（Deprecate）

- 流程：frontmatter `description` 开头加"**【已废弃】**"前缀 → 保留目录 1 个 minor 周期 → 下次 minor 时彻底删除。
- **项目级同步**（与 §6.1 反向）：§3 目录树 / `README*.md` / `marketplace.json` 一并删除；**若是 builtin 技能**，额外删除 `Use Skill: eas-skill-using` 内的能力索引条目（`tools` 技能无此条目）。

## 7. 提交与变更约定 (Commit Conventions)

由 `.husky/commit-msg` 强制校验，CI 不再二次校验。

### 7.1 三种合法前缀（正则见 `.husky/commit-msg`）

| 前缀              | 适用                                                                                                 |
| ----------------- | ---------------------------------------------------------------------------------------------------- |
| `[skill: <name>]` | 改一个技能（影响 `skills/<cat>/<name>/`）                                                            |
| `[repo]`          | 改仓库维护（根 `scripts/` / `AGENTS.md` / `README*` / `.github/` / `.husky/` / `package.json` / CI） |
| `[auto]`          | CI / release bot 写入（自动版本号、CHANGELOG 生成）                                                  |

`<name>` 必须为 hyphen-case。`<type> ∈ {feat, fix, docs, test, chore, refactor, perf, ci}`，可附 `(scope)`。

### 7.2 原则

- **Atomic 提交**：一个 commit 只对应"一个技能的一次逻辑变更"。跨技能的决策先按 §11 落档。
- 改动 `SKILL.md` / `references/*.md` / `scripts/*.ts` / `assets/*` 任一项都属于该技能。
- 项目级元信息（README / AGENTS / `eas-skill-using` 索引 / `marketplace.json`）用 `[repo]` 单独提交。

### 7.3 标准工作流

```bash
# 1. 检查现状
git status && git diff && git log --oneline -10

# 2. 暂存（精确文件，避免误带 .env）
git add <精确文件>

# 3. 提交
git commit -m "[skill: eas-skill-creator] docs: clarify naming convention"
git status && git log -1                              # 验证
```

#### 提交消息写法 (Commit Message Style)

- **单行 commit message（默认）**：首行格式 `<prefix> <type>(<scope>)?: <summary>`，summary ≤ 72 字符；适用简单变更。
- **多行 commit message（内容较多时优先使用文件）**：当变更需要说明「修复明细 / 触发背景 / 关联评审报告 / 跨节影响」时，SHOULD 使用 msg 文件 + `git commit -F <msg-file>`，**禁止在 `-m` 上塞多行**（PowerShell / Windows 下多 `-m` 参数会被解析为 pathspec）。
- **msg 文件管理三原则**：
  1. **落地位置**：在仓库根 `tmp/` 下，命名 `<YYYY-MM-DD>-<scope>.commit-msg.txt`（`tmp/` 已在 `.gitignore`，不会污染提交）
  2. **首行**：必须符合 §7.1 三种合法前缀 + `<type>`（commit-msg hook 强制）
  3. **清理**：commit 成功后 MUST 删除该 msg 文件（不留临时垃圾）；commit 失败同样清理（重新审视后再写）

```bash
# 推荐工作流（PowerShell / Windows / 内容较多的 commit）
$msg = "tmp/2026-08-03-eas-skill-creator.commit-msg.txt"
@"
[skill: eas-skill-creator] docs: remove SKILL.md reverse-reference requirement

评审发现 1 项 P0 + 3 项 P1 全部修复（评审报告: docs/decisions/0003-...）：
- P0: scripts/skill-template.txt 删除自动注入的「决策记录」节
- P1: SKILL.md / references/*.md / templates/*.md 4 处规范改为可选
"@ | Out-File -FilePath $msg -Encoding utf8

git add <精确文件>
git commit -F $msg                                    # 用文件提交
Remove-Item $msg                                      # MUST 清理（无论 commit 成败）
git log -1                                            # 验证
```

**反模式（绝对禁止）**：

- ❌ `git commit -m "msg1" -m "msg2" -m "msg3"` 多 `-m`（PowerShell 解析陷阱）
- ❌ commit 后不删 msg 文件（`tmp/` 虽在 `.gitignore`，但工作区残留会污染后续 PR 列表 / IDE 状态）
- ❌ msg 文件放在仓库根或 `skills/` 下（即便 `.gitignore` 收录，命名空间污染也不允许）

#### 决策文档关联声明 (Decision Sediment Reference)

**[MUST] 创建或更新技能时，若本次 commit 涉及决策文档（评审报告 / 需求决策 / 跨技能 ADR），commit msg MUST 在末尾或单行 summary 内显式说明关联路径**，便于 reviewer 与 git history 反查。最小化格式：

```
[skill: eas-skill-creator] docs: remove SKILL.md reverse-reference
评审依据: docs/decisions/0003-review-eas-skill-creator.md
```

**触发条件**（任一即触发 MUST）：

- 本次 commit 创建新技能（§6.1 触发需求决策）
- 本次 commit 修复评审发现项（P0/P1/P2）
- 本次 commit 改变跨技能接口 / 引入新约定（§11 跨技能决策）
- 本次 commit 涉及文档结构调整（§13.5 节模板调整等）

**最小化声明模板**：

| commit 类型                            | msg 必含字段                                      |
| -------------------------------------- | ------------------------------------------------- |
| `[skill: <name>] docs:` 评审修复       | `评审依据: docs/decisions/00NN-review-<topic>.md` |
| `[skill: <name>] feat:` 新建技能       | `决策文档: docs/decisions/00NN-<topic>.md`        |
| `[skill: <name>] docs:` 跨技能协议变更 | `关联 ADR: docs/decisions/00NN-<topic>.md`        |
| `[repo] docs:` 评审规范修订            | `触发评审: docs/decisions/00NN-review-<topic>.md` |

**反模式（绝对禁止）**：

- ❌ commit 涉及决策文档但 msg 不声明（reviewer 无法反查依据）
- ❌ 用「参考 / 详见 / 见」等模糊指针替代完整路径
- ❌ 把决策文档路径写在 commit body 之外（如 PR 描述、Slack 消息）—— 历史追溯只信 git

### 7.4 Hooks

| Hook         | 行为                                                                                       |
| ------------ | ------------------------------------------------------------------------------------------ |
| `pre-commit` | **默认禁用**（仅打印提示）；`ENABLE_VERSION_BUMP=1` 时升级版本 + 重生 CHANGELOG + 创建 tag |
| `commit-msg` | **强制**：校验首行正则；不合规直接拒绝                                                     |
| `pre-push`   | 未配置                                                                                     |

### 7.5 CI 契约

| Workflow      | 触发                                                | 动作                                                        |
| ------------- | --------------------------------------------------- | ----------------------------------------------------------- |
| `ci.yml`      | `push` / `pull_request` 到 `main` / `develop`       | 跑 §5.2 顶部全量 `quick-validate`；任一失败 → workflow 失败 |
| `release.yml` | `push` tag `easbot-skills@*` 或 `workflow_dispatch` | 创建 GitHub Release + 校验版本号格式（**不打 npm 包**）     |

> Agent 修改技能后**本地先跑一次** §5.2 顶部循环；不依赖 CI 兜底。

### 7.6 安全红线

- **NEVER** 修改 git config / 跑破坏性命令（`push --force` / `reset --hard` / `clean -f` 等） / 跳 hooks（`--no-verify`） / 强推 `main` / **自行提交未经请求的变更**——除非用户**明确**要求。

### 7.7 Amend 规则（极少用）

`git commit --amend` 仅在**全部满足**时使用：(1) 用户明确要求 / pre-commit hook 自动改文件需补入；(2) HEAD 是当前会话由你创建；(3) commit **未推送**。**commit 失败 / 已推** → NEVER amend，**新建 commit**。

## 8. 协作流程（Agent 工作流）

1. 进入仓库后先 `Read` `README.md` + 本 `AGENTS.md`。
2. 不确定改哪个技能时，`Use Skill: eas-skill-using` 激活中央导航；如需搜索生态内相似技能作参考，`Use Skill: eas-skill-find`。
3. **加载技能必须用 `Use Skill: <name>` 命名空间**，**不要**手动 `Read` `<skill>/SKILL.md` 路径。技能一旦激活即作为工作上下文的一部分存在，而不是被引用的文件。
4. 修改前对目标技能跑 `quick-validate.ts`；修改后复跑 + §10 自检。
5. 完成后给出"修改清单 + 是否通过校验 + 风险点"。

## 9. 易错点与反模式

- ❌ `SKILL.md` 堆全量内容 → ✅ 详情下沉 `references/`。
- ❌ 自创 `builtin` / `tools` 之外的分类。
- ❌ `SKILL.md` 缺 "When to Use" / "Quick Reference"。
- ❌ 把技能脚本 / 模板 / prompt 散落到仓库根目录（根 `scripts/` 仅放项目级脚本）。
- ❌ 拉其它仓库源码 / 依赖 / `package.json` 进本仓库。
- ❌ 假定 `pnpm test` / build / lint 必跑 —— CI 只验 `quick-validate`。

## 10. 验证清单（提交前自检）

- [ ] 改动文件全部位于 `skills/<cat>/<name>/` 或 §7.1 允许的 `[repo]` 范围。
- [ ] `SKILL.md` frontmatter 完整：`name`（hyphen-case、≤64）/ `description`（第三人称、≤1024）。
- [ ] `SKILL.md` 含「何时使用」+「快速参考」。
- [ ] 技能目录下无 `README.md` / `INSTALLATION_GUIDE.md` / `QUICK_REFERENCE.md`。
- [ ] `references/` 链接用标准 Markdown 相对路径（**禁止 `@` 路径引用**）。
- [ ] 用 §5.2 顶部全量循环跑过一次 `quick-validate`。
- [ ] `scripts/*.ts` 第三方 import 仅限白名单（§12「scripts/ 依赖白名单」：基础工具 `js-yaml` / `jszip`；builtin skill 通用 `@easbot/utils` / `@easbot/llm` / `@easbot/plugin`；评审显式豁免：`ai` / `@ai-sdk/provider` 仅 `eas-agent-creation/scripts/llm.ts`）。
- [ ] 提交标题遵循 §7.1 三种合法前缀之一。
- [ ] 跨技能决策按 §11 落档（先于 commit）。
- [ ] 内容评审遵循 §14 五维度清单（结构 / 内容 / 语义 / 规范 / 落地），所有 P0/P1 项必须为 0。

## 11. 决策文档与规划持久化

> **本节范围**：仅覆盖**项目级知识沉淀目录**（决策文档 / 评审报告 / 长任务规划 / 初始化协议模板）。**不**覆盖各技能产物的运行时路径；运行时产物路径遵循**"内联优先"原则** —— 由各技能 SKILL.md §输出契约 节内联维护（详见 [`docs/decisions/0016-review-dev-skills-pack-round2.md §6`](https://github.com/houjallen/agent-skills/blob/main/docs/decisions/0016-review-dev-skills-pack-round2.md#6-)）。
>
> **扩展机制**：未来若新增项目级目录规范（如 `docs/dev/` 等），按 §7 / §11 落档到 `<cwd>/docs/decisions/00NN-<topic>.md` 决策文档；§11 仅收录已稳定的项目级目录，**不收录未规范目录**。

- **单技能决策** → `<skill-name>/0001-<topic>.md`（数字递增），与该技能同生命周期。
- **跨技能决策** → `docs/decisions/00NN-<topic>.md`（`docs/` 不存在则新建），由相关技能共同引用。
- **评审报告** → `docs/decisions/00NN-review-{topic}.md`（项目级惯例，沿用既有 `0001-review-*.md` 命名；详见 §14.7「落档路径决策」）。**禁止在被评审 `SKILL.md` 末尾追加反向引用节**（污染技能内容，违反 §4 列表项 2）。
- **长任务 / 多步骤实施规划** → `<cwd>/.easbot/knowledge/tasks/<task-name>/`（`.gitignore` 忽略，**不**入仓）。
- **初始化协议模板**：`skills/builtin/eas-agent-evolution/assets/BOOTSTRAP.md` 是 Agent 自初始化协议来源，**勿**手动编辑。

> **不在 §11 范围**（避免"未规范目录"被错误引用）：
>
> - ❌ 各技能产物的运行时路径（如 dev 技能 spec / design / tasks 等） → 见各 SKILL.md §输出契约
> - ❌ 仓库根平级临时目录（如 `specs/` / `designs/` / `tasks/` / `reviews/` / `diagnoses/` / `alignments/`） → **未规范，禁止使用**（见 0016 §6.5 禁止路径表）
> - ❌ 调度状态文件路径（如 `dev-loop-state.json` / `dev-context.json`） → 见对应技能 SKILL.md frontmatter（如 `eas-dev-loop` `interrupt_resume.state_storage`）

## 12. 编码与格式基线

来源：根目录 `.editorconfig` / `.gitattributes` / skill 规范。

- **行尾**：LF（`*.md` 同）。
- **缩进**：2 空格。
- **代码注释**：中文；`console.log` 等**用户可见输出**保持英文。
- **文档语言**：正文中文，技术术语（Agent / Skill / Script / Pipeline / Reviewer / Generator / Inversion / MCP / KV-cache / ADR 等）保持英文。
- **标题**：双语形式 `## 中文 (English)`。
- **提示词主体语言**（`eas-prompt-creator` 生成的所有 prompt 文件）：**MUST 全部使用英文**。仅 frontmatter `title` 可用中英双语；正文 / 边界控制 / 示例全部英文。代码注释可中文。来源：[`eas-prompt-creator/SKILL.md §语言要求`](https://github.com/houjallen/agent-skills/blob/main/skills/builtin/eas-prompt-creator/SKILL.md)。
- **二进制白名单**（`.gitattributes`）：`*.jpg` / `*.png` / `*.gif` / `*.pdf` / `*.docx` / 字体文件。
- **scripts/ 依赖白名单**（与 §5 表格保持一致）：
  - `js-yaml` — 仅 `quick-validate.ts` / `package-skill.ts`。
  - `jszip` — 仅 `package-skill.ts`。

  **builtin skill 常用白名单补充**（与 §5.1 / §5.2 表格实际使用对齐；本表与评审 0024 同步）：
  - `@easbot/utils` — Log / Filesystem / Identifier 等基础设施工具；多个 builtin skill 使用。
  - `@easbot/llm` — LLM bootstrap + ProviderOptions 推导；用于 builtin skill 内 LLM 评审。
  - `@easbot/plugin` — ToolDefinition 接口；用于 `@easbot/llm` 注入工具。

  **特定技能豁免（评审报告显式声明）**：
  - `skills/builtin/eas-agent-creation/scripts/llm.ts`：依赖 `ai` / `@ai-sdk/provider`，因该技能实现「模型评审」op 必需 `generateText` + AI SDK LanguageModelV3 类型；评审 0024 已显式豁免此依赖。

  其它需求落地到调用方环境，不入仓。

### 12.1 Markdown 书写强制规范 (Markdown Authoring Conventions)

> **目的**：保证 `npm run format:fix` 跑 prettier 后**零语义破坏**。
>
> 配置：根目录 [`prettier.config.mjs`](https://github.com/houjallen/agent-skills/blob/main/prettier.config.mjs) 通过 `overrides` 把 `*.md` / `*.mdx` 设为 `printWidth: 100` + `proseWrap: 'preserve'`。
>
> **前置原则**：本仓库 markdown 文件 = **作者源码**（不是渲染产物）；**视觉分组 MUST 用空行或标题分隔**，不能用依赖软换行的"伪段落"。

#### 12.1.1 列表项延续段落

**正确**（prettier 不会破坏）：在列表项的延续段落前**显式空行 + 缩进**：

```markdown
- **scripts 区分**：
  - 根 `scripts/` — 维护脚本。
  - `skills/.../scripts/` — 技能脚本。

  两者都遵循 §12 规范。
```

**错误**（会被 prettier 合并到上一子项）：无空行的延续段落会被 prettier 当成「子项的延续文字」吸到上一行末尾：

```markdown
- **scripts 区分**：
  - 根 `scripts/` — 维护脚本。
  - `skills/.../scripts/` — 技能脚本。
    两者都遵循 §12 规范。 ← 被 prettier 合并到上一行
```

> **检测规则**：写完后跑 `npx prettier --check <file>.md`；若发现"独立段落被合并"——加空行。

#### 12.1.2 Blockquote 多行提示

**正确**（prettier preserve 保留）：每行独立 blockquote：

```markdown
> 本文件为 Agent 协作约定。
> 本仓库是 EASBot agent-skills 管理项目。
> 核心产物是 `skills/**/SKILL.md`。
```

**错误**：把多行提示合并成单行——prettier 不会再破坏，但**渲染上等价于单条提示**，失去独立条目的视觉分界。

#### 12.1.3 代码块内多行调用

**正确**：把长函数调用**主动断行**到 ≤ 100 字符：

```javascript
return ReactDOMServer.renderToStaticMarkup(
  React.createElement(IconComponent, {
    color,
    size: String(size),
  }),
);
```

**错误**：单行超长调用（prettier 会按 `printWidth: 100` 自动 wrap，但 wrap 后的格式可能不符合作者意图）。示例原版在 `skills/tools/eas-pptx/references/pptxgenjs.md` §Render to SVG，作者意图 3 行被合并为 1 行：

````markdown
```javascript
return ReactDOMServer.renderToStaticMarkup(
  React.createElement(IconComponent, { color, size: String(size) }),
);
```
````

> **优先主动断行**——比交给 prettier 自动 wrap 更可控。

#### 12.1.4 表格列宽

- 表格列**最长内容** MUST ≤ 100 字符（markdown 文件 `printWidth`）。
- 表格行 MUST 在前后留空行与上下文分隔。
- 列分隔符 `|` 周围保留单空格（prettier 自动规范化）。

#### 12.1.5 强制反模式 (Mandatory Anti-Patterns)

- ❌ **依赖软换行的视觉分组**（prettier 视为可合并）
- ❌ 列表项延续段落**不加空行**
- ❌ 代码块内**单行超 100 字符的函数调用**（不主动断行）
- ❌ 表格单元格超 100 字符
- ❌ 用 markdown 注释（`<!-- ... -->`）伪装语义（HTML 注释不属于 markdown 语义）

#### 12.1.6 模板语法表格（handlebars / 占位符）

模板代码块内的**表格行**含 `{{...}}` 占位符时，prettier 会把单行硬拆成多行（每列 1 行 + 独立 `|` 行），破坏模板语义。

> **错误示例**（prettier 处理后会变成下方"破坏后"形式）：

<!-- prettier-ignore-start -->
````markdown
```handlebars
{{#each items}}
| {{name}} | {{priority}} | {{description}} | {{status}} |
{{/each}}
```
````
<!-- prettier-ignore-end -->

> **破坏后**（prettier 实际输出）：
>
> ````text
> ```handlebars
> {{#each items}}
>   |
>   {{name}}
>   |
>   {{priority}}
>   |
>   {{description}}
>   |
>   {{status}}
>   |
> {{/each}}
> ```
> ````
>
> handlebars 解析时变成 8 个独立段落，模板逻辑丢失。

**强制**：含 `{{...}}` / `<%...%>` / `#{...}` 等模板语法的代码块 MUST 用 `<!-- prettier-ignore-start -->` + `<!-- prettier-ignore-end -->` 包围：

````markdown
<!-- prettier-ignore-start -->
```handlebars
{{#each items}}
| {{name}} | {{priority}} | {{description}} | {{status}} |
{{/each}}
```
<!-- prettier-ignore-end -->
````

> 例：本次发现 `skills/builtin/eas-agent-evolution/references/file-modification-rules.md` §循环块使用规范 缺此保护已被破坏。

#### 12.1.7 表格列宽强制 wrap

当表格单元格**单行内容**超 `printWidth: 100` 字符（典型场景：长 URL / i18n key + 长翻译），prettier 会**硬 wrap 到下一行**变成无 `|` 前缀的孤儿文本，破坏表格 markdown 语法：

```markdown
| key                       | zh-CN    | en-US                                                                       |
| ------------------------- | -------- | --------------------------------------------------------------------------- |
| `agent.create.success`    | 创建成功 | Created successfully                                                        |
| `key.with.very.long.name` | 短中文   | Very long English text that exceeds 100 chars and gets wrapped to next line |
```

> 上例最后一行原文是 1 行，但 prettier wrap 后第三列 `Very long English text that exceeds 100 chars and gets wrapped to next line` 变成无 `|` 前缀的孤儿行。

**强制**：

- 表格单元格内容 MUST ≤ 100 字符；超长内容**拆单元格**或**拆多列**。
- 长 URL 用 `<url>` 引用语法或 `[描述](url)` 链接语法，避免作为表格裸内容。

#### 12.1.8 嵌套代码块 / 反引号转义

代码块内嵌套代码块时（Markdown 教程 / 示例文档），prettier 会把内层 ` ``` ` 误识别为外层代码块结束符。**强制**：

- 外层用 4+ 反引号 ` ``` ` 包裹，内层用 3 反引号 ` ``` `。
- 例：

````markdown
```javascript
内层代码;
```
````

> 4 反引号外层 + 3 反引号内层 = prettier 安全识别。

#### 12.1.9 自检命令

```bash
# 单文件
npx prettier --check skills/builtin/<name>/SKILL.md

# 全量（分开两个 pattern + 单引号，PowerShell / bash 通用）
npx prettier --check '**/*.md' '**/*.mdx'

# 发现合并破坏时定位（找出"删除空行"的真正合并点）
git diff HEAD -- <file>.md | grep -E '^-[^-].*$' | head -50
```

> **改动后 MUST 跑自检**——若 `prettier --check` 通过但视觉上仍有"段落被合并"——回看 §12.1.1 加空行。

#### 12.1.10 `package.json` scripts 中的 glob 写法

`npm run` 会把脚本字符串原样传给 shell + 命令进程，但**brace expansion `**/*.{md,mdx}` 在不同 shell 下行为不一致**：

| Shell / 进程             | `**/*.{md,mdx}` 行为                                   |
| ------------------------ | ------------------------------------------------------ |
| bash (Unix)              | brace expansion 生效 → 等价于 `**/*.md` + `**/*.mdx`   |
| PowerShell               | brace expansion **部分生效**，双星 `**` 常被退化为 `*` |
| globby (prettier)        | brace expansion 生效                                   |
| globby (biome)           | **部分场景报错**（Windows 路径下 os error 123）        |
| micromatch (lint-staged) | brace expansion 生效                                   |

**强制**：

- `package.json` scripts 中用 prettier/biome 时：**MUST 用双引号 + 分开两个 pattern**：
  ```json
  "format": "biome format . && prettier --check --no-error-on-unmatched-pattern \"**/*.md\" \"**/*.mdx\"",
  "format:fix": "biome format --write . && prettier --write --no-error-on-unmatched-pattern \"**/*.md\" \"**/*.mdx\""
  ```
- 仓库无 `.mdx` 文件时加 `--no-error-on-unmatched-pattern`，否则 `npm run format` 退出码 2
- `lint-staged` 配置中 `*.{md,mdx}` 是 micromatch 处理（不是 shell），可保留 brace expansion

## 13. 提示词规范 (Prompt Conventions)

适用于**所有以本项目为场景**的提示词：`SKILL.md` 正文 / `references/*.md` / CI workflow 中 AI 调用 prompt / Agent 引导语。Skill 自身的 `name` / `description` 已在 §4 规约；本节约束**正文内容**的写法。

### 13.1 人称与语气

- `description` 用第三人称"该技能应在…"（§4 列表项 1）。
- 正文指令可用第二人称（"你应当…" / "MUST…"）；**避免**「我们」「咱们」等带入式表达。
- 禁用「非常好」「极其强大」等主观评价；用事实和场景描述代替。
- 禁用「可能」「大概」做关键结论；推测语境显式标注"推测 / 假设"。

### 13.2 中英文混排

- 正文中文；**专有名词保留英文**（§12「文档语言」列表项 + 补充：KV-cache / ADR / HOC）。
- 代码 / 命令 / 文件名 / 路径始终英文。
- 所有 `##` / `###` 标题用双语 `中文 (English)` 形式，如 `## 概述 (Overview)`。
- 首次出现的中文术语可附英文括注一次，后续不再重复。

### 13.3 指令强度词

> **本节以 [`eas-prompt-creator` 边界控制规范](https://github.com/houjallen/agent-skills/blob/main/skills/builtin/eas-prompt-creator/references/boundary-control.md) 为权威源**，AGENTS.md 提供项目级映射。

#### 13.3.1 关键词体系（5 级）

| 关键词                  | 含义                        | 适用                             | 强度 |
| ----------------------- | --------------------------- | -------------------------------- | ---- |
| `CRITICAL`              | 关键约束：覆盖所有其它指令  | 不可逆操作 / 安全红线 / 模式切换 | 最高 |
| `NEVER` / `MUST NOT`    | 绝对禁止：违反 = 失败       | 安全、不可逆操作、硬约束         | 高   |
| `MUST` / `REQUIRED`     | 强制：违反 = 契约失败       | 校验、契约、协议字段             | 高   |
| `ALWAYS`                | 必须执行的动作              | 核心工作流规则、必做操作         | 中高 |
| `SHOULD` / `SHOULD NOT` | 推荐：有理由可违反 + 需说明 | 最佳实践                         | 中   |
| `DO NOT`                | 不推荐但不绝对禁止          | 反模式、可调整项                 | 中   |
| `MAY`                   | 可选：实现者自决            | 扩展点、可选参数                 | 低   |

#### 13.3.2 优先级排序（从高到低）

1. **CRITICAL** — 覆盖所有其它指令
2. **NEVER** — 绝对禁止
3. **MUST** — 强制要求
4. **ALWAYS** — 必做操作
5. **DO NOT** — 不推荐（允许例外）

> 同一段中 `MUST` 与 `SHOULD` 不能并列表述——必选与推荐分开段落。

#### 13.3.3 措辞选用决策树

```
安全 / 不可逆操作？
├── Yes → CRITICAL 或 NEVER / MUST NOT
└── No → 核心工作流必做？
         ├── Yes → MUST / ALWAYS
         └── No → 反模式 / 不推荐？
                  ├── Yes → DO NOT
                  └── No → 最佳实践（可调整）→ SHOULD
                           └── 否则 → MAY
```

> **来源参考**：[`boundary-control.md`](https://github.com/houjallen/agent-skills/blob/main/skills/builtin/eas-prompt-creator/references/boundary-control.md) Hierarchy 节 / [`prompt-validation.md` §2.2](https://github.com/houjallen/agent-skills/blob/main/skills/builtin/eas-prompt-creator/references/prompt-validation.md)。

### 13.4 链接与代码引用

- 文件链接用相对路径：`[SKILL.md](SKILL.md)`、`[scripts/init.ts](scripts/init.ts)`。
- **禁止 `@xxx.md` 文件路径引用**（与 npm scope `@scope/pkg` 区分）。
- 行内代码一律用反引号 `` ` `` 包裹。
- 代码块必须带语言标记（` ```ts ` / ` ```bash ` / ` ```yaml `），不允许裸 ` ``` `。
- 占位符用 `<placeholder>` 形式（不用 `[...]` / `{...}`，避免与模板语法冲突）。

### 13.5 章节模板

**必填**（如适用）：

```
## 概述 (Overview)            # 1-3 句说清"是什么 / 解决什么"
## 何时使用 (When to Use)      # 触发条件 + 反场景
## 快速参考 (Quick Reference)  # 表格 / 列表，速查要点
```

**可选**：`## 核心模式 (Core Pattern)` / `## 实现 (Implementation)` / `## 常见错误 (Common Mistakes)` / `## 进阶参考 (Advanced References)` / `## 决策沉淀 (Decision Sediment)`。

> **注意**：上述可选节标题是**提示词层通用模板**（§13.5 适用于本项目所有提示词）；但具体到 builtin 技能，**禁止使用「决策沉淀 / Decision Sediment」节反向引用评审报告**（按 §4 列表项 5 / §11 / §14.7，评审报告应独立落档到 `docs/decisions/`，反向引用会污染技能上下文）。

> 「如何使用本技能」不要放首屏（§4）。

### 13.5.5 Token 预算与上下文衰减 (Token Budget & Context Decay)

> **本节以 [`eas-prompt-creator/references/prompt-validation.md` §Context Decay Curve](https://github.com/houjallen/agent-skills/blob/main/skills/builtin/eas-prompt-creator/references/prompt-validation.md) 为权威源**。

#### Token 上限

| 范围                                   | 上限                                              | 来源                   |
| -------------------------------------- | ------------------------------------------------- | ---------------------- |
| 系统提示词（自定义部分，不含工具定义） | **< 6,000 tokens**                                | prompt-validation §2.3 |
| Skill SKILL.md 主体                    | **< 500 行**                                      | §13.6 / §4 列表项 4    |
| description                            | **≤ 500 字符**（SHOULD）/ **≤ 1024 字符**（MUST） | skill-spec §9.3.2      |

#### 上下文衰减曲线（必须知晓）

| Token 累计 | 遵循度   |
| ---------- | -------- |
| < 80K      | 稳定     |
| 80K – 120K | 开始衰减 |
| > 120K     | 显著衰减 |
| > 180K     | 严重衰减 |

> **推论**：不要把"超出 6K tokens 的领域知识"塞进系统提示；改用按需加载（references/ 或工具调用）。

#### U 型注意力曲线

LLM 注意力呈 U 型分布——开头最高、中间最低、结尾次高（primacy + recency 效应）。

- **MUST 把身份 + 安全约束放在最顶部**（首次注意力峰值）
- **MUST 把关键提醒放在末尾**（末次注意力峰值）
- **SHOULD 让核心工作流位于上半部**（避开中间衰减区）

> **反模式**：在系统提示中间段放置硬约束 → 大概率被忽略。

### 13.5.6 双向约束原则 (Bidirectional Constraints)

每条工具使用规则 MUST 同时指定「做什么」+「不做什么」：

| ❌ 单向                                | ✅ 双向                                                                     |
| -------------------------------------- | --------------------------------------------------------------------------- |
| `Use the Read tool for reading files.` | `Use the Read tool for reading files instead of cat/head/tail.`             |
|                                        | `Do NOT use bash commands (cat, head, tail, sed, awk) for file operations.` |

**适用场景**：所有工具使用规则、所有"建议性"实践。**反模式**：只写"用 X"不写"不用 Y"——给 Agent 留了规避空间。

### 13.6 反模式（提示词层）

> 本节包含两类反模式：(a) **项目级规范反模式**（AGENTS.md 原 §13.6）；(b) **提示词生成反模式**（来自 [`eas-prompt-creator/references/prompt-validation.md` §Anti-Patterns](https://github.com/houjallen/agent-skills/blob/main/skills/builtin/eas-prompt-creator/references/prompt-validation.md)）。

#### 13.6.1 项目级规范反模式（Skill / SKILL.md）

| ❌ 不要                            | ✅ 应该                                       |
| ---------------------------------- | --------------------------------------------- |
| 「使用本技能当…」                  | 「该技能应在…时使用」                         |
| 「这个工具很好用」                 | 删掉 / 替换为具体能力                         |
| 「你可以…」模糊指令                | 「MUST …」「SHOULD …」明确指令                |
| README 风格"项目介绍"塞进 SKILL.md | 仅描述触发条件 + 入口；详情下沉 `references/` |
| 链接用 `@references/...`           | 用标准相对路径 `[xxx.md](references/xxx.md)`  |
| 中文段落夹杂大段英文               | 中文为主，英文仅保留专有名词 + 代码 / 命令    |
| `SKILL.md` 堆 500+ 行              | 拆到 `references/`，主入口保持 < 500 行       |

#### 13.6.2 提示词生成反模式（System Prompt 编写）

> 编写 `eas-prompt-creator` 输出的 Agent / Tool / Task / Command / Mode / Session / Feature / Context 八大类型 prompt 时 MUST 规避以下 6 类反模式：

| 反模式                                                                  | 问题                             | 解决方案                                                       |
| ----------------------------------------------------------------------- | -------------------------------- | -------------------------------------------------------------- |
| **Prompt Chains 伪装成 Agent**（`Step 1... Step 2...` 机械步骤）        | 模型机械执行而非自主决策         | 告知目标与约束，让模型决定步骤                                 |
| **Flattery Engineering**（"你是一位极其优秀、经验丰富的高级工程师..."） | 浪费 tokens；不提升输出质量      | 删除奉承语言，用 tokens 写实际规则                             |
| **Knowledge Dumps**（塞入 5000 tokens API 文档）                        | 消耗上下文窗口，加速 context rot | 按需加载（`get_api_docs` 工具调用）                            |
| **Repeating Tool Descriptions**（重复工具定义中已有的说明）             | 冗余信息                         | 只写战略引导（何时用 / 为何优先 / 优先级）                     |
| **Missing Failure Handling**（无工具失败兜底）                          | 模型无限重试失败的工具调用       | 必须含：「工具调用被拒时，不重试同一调用；分析原因后调整策略」 |
| **Ignoring Context Window Decay**（超长 prompt 无摘要策略）             | 200K context ≠ 200K 有效 context | 保持 prompt 精简 + 摘要策略 + 首尾放置关键规则                 |

> **来源**：[`prompt-validation.md` §Anti-Patterns](https://github.com/houjallen/agent-skills/blob/main/skills/builtin/eas-prompt-creator/references/prompt-validation.md)。

### 13.7 自检清单（写完提示词后）

- [ ] 标题全部为双语 `中文 (English)` 形式
- [ ] 必填三节（概述 / 何时使用 / 快速参考）齐全
- [ ] 指令强度词按 §13.3 体系选用（CRITICAL / NEVER / MUST / ALWAYS / DO NOT / SHOULD / MAY），同一段不混用 MUST 与 SHOULD
- [ ] 系统提示词（如为 Agent 提示词）自定义部分 < 6,000 tokens
- [ ] 关键内容（身份 + 安全）放最顶部；关键提醒放末尾（U 型曲线，§13.5.5）
- [ ] 工具使用规则遵循双向约束（做什么 + 不做什么，§13.5.6）
- [ ] 所有链接用相对路径、**无 `@` 路径引用**
- [ ] 代码块全部带语言标记
- [ ] 专有名词（Agent / Skill / Script 等）保留英文
- [ ] 无主观评价词（"非常好" / "极其强大"）
- [ ] 无 6 类提示词生成反模式（§13.6.2）
- [ ] `eas-prompt-creator` 生成的所有 prompt 主体内容**全部英文**（§12「提示词主体语言」列表项）
- [ ] 通过 §10 验证清单

## 14. 评审规范 (Review Specification)

> **[MUST] 权威源优先级**：本仓库的技能评审按根技能规范 [`review-spec.md` §1.3](./skills/builtin/eas-skill-creator/references/review-spec.md) 的规则执行——**宿主规范（本文件 §14）优先于根技能缺省基线**。
>
> **判据本体只有一份**：检查项 / 通过条件 / 检查方法 / 判级 / 报告结构 / 修正流程，一律以 [`review-spec.md`](./skills/builtin/eas-skill-creator/references/review-spec.md)（54 项判据 + 机械预检 + 报告模板 + 修正复验）与 [`trusted-sources.md`](./skills/builtin/eas-skill-creator/references/trusted-sources.md)（豁免清单）为准。
>
> 本节只做三件事：① 声明权威源优先级与章节映射；② 记录本仓库的**专属约定**（落档路径、项目级同步面、宿主专有判据）；③ 提供历史评审报告的引用锚点。
>
> **MUST NOT** 在本节复制或改写根技能规范的判据表——判据只有一份，在 `review-spec.md`；此处重复即产生漂移（历史上已发生：两者判级与检查项不一致）。宿主专属约定 MUST 只做两件事：**收紧判级**（本仓库更严）+ **补充本仓库专有项**；MUST NOT 另立判据、放宽根技能要求。

本节约束**如何评审一份技能 / 一份提示词 / 一组仓库级变更**。**执行方法、判据、检查命令、报告格式一律以根技能规范为准**；§10 是「自检」（开发者本人提交前快速过一遍），§14 是「评审」（多视角、按清单、有产出、可追溯），**两者不可互相替代**。

**章节映射**（本节 §14.1~§14.10 ↔ 根技能规范）：

| 本节             | 根技能规范对应位置                                                                                   | 关系                               |
| ---------------- | ---------------------------------------------------------------------------------------------------- | ---------------------------------- |
| §14.1 评审目标   | [`review-spec.md` §7](./skills/builtin/eas-skill-creator/references/review-spec.md) 五维度判据       | 目标由判据推导，MUST NOT 另立一套  |
| §14.2 评审范围   | [`review-spec.md` §1.1](./skills/builtin/eas-skill-creator/references/review-spec.md)                | 本节补充本仓库分类                 |
| §14.3 评审入口   | [`review-spec.md` §4.1 R0](./skills/builtin/eas-skill-creator/references/review-spec.md)             | 加载序列以根技能为准               |
| §14.4 评审流程   | [`review-spec.md` §4 R0~R6](./skills/builtin/eas-skill-creator/references/review-spec.md)            | 流程与阶段边界以根技能为准         |
| §14.5 五维度     | [`review-spec.md` §7](./skills/builtin/eas-skill-creator/references/review-spec.md)（**54 项判据**） | **判据唯一来源在根技能**           |
| §14.6 严重度     | [`review-spec.md` §8](./skills/builtin/eas-skill-creator/references/review-spec.md)                  | 级别与结论判定以根技能为准         |
| §14.7 产出物     | [`review-spec.md` §9](./skills/builtin/eas-skill-creator/references/review-spec.md) + 模板           | 模板唯一来源在根技能               |
| §14.8 修正与复验 | [`review-spec.md` §11](./skills/builtin/eas-skill-creator/references/review-spec.md)                 | 流程以根技能为准                   |
| §14.9 反模式     | [`review-spec.md` §12](./skills/builtin/eas-skill-creator/references/review-spec.md)                 | 以根技能为准（本节仅列宿主专有项） |
| §14.10 关系      | 本节专属                                                                                             | 项目级章节关系说明                 |

### 14.1 评审目标 (Review Goals)

> **[MUST] 目标由判据推导，MUST NOT 另立一套**：判据唯一来源在根技能规范 [`review-spec.md` §7](./skills/builtin/eas-skill-creator/references/review-spec.md)（54 项）。本节只列「本次评审要证明什么」及其对应判据组，**通过条件 MUST 以根技能规范为准**。

| #   | 目标             | 对应判据组（根技能规范）                  |
| --- | ---------------- | ----------------------------------------- |
| 1   | **符合最佳实践** | ST / CF 全部项 + 宿主 §4 / §5 / §12 / §13 |
| 2   | **目标明确**     | CN-001 / CN-002 / CN-004                  |
| 3   | **内容简洁**     | ST-008 / ST-010 / CN-006                  |
| 4   | **不混淆**       | SE-006 / SE-007                           |
| 5   | **不冲突**       | ST-007 / CF-001 + 与宿主章节无矛盾        |
| 6   | **语义明确**     | SE-001 ~ SE-005                           |
| 7   | **步骤清晰**     | AC-002 / AC-003 / AC-004                  |
| 8   | **能够落地**     | AC-001 / AC-005 / AC-008                  |

> **MUST NOT 裁剪维度**：五维度 MUST 全跑（根技能规范 §1.1）；仅允许在维度**内部**把本次不适用的检查项记为「不适用（附理由）」。

### 14.2 评审范围 (Review Scope)

> 评审对象范围以根技能规范 [`review-spec.md` §1.1](./skills/builtin/eas-skill-creator/references/review-spec.md) 为准（技能 / 技能增量 / 提示词 / 项目级文件）。本节只补充**本仓库的评审者绑定**。

| 范围             | 评审对象                                                                      | 评审者 / 必加载技能                       |
| ---------------- | ----------------------------------------------------------------------------- | ----------------------------------------- |
| **新增技能**     | `SKILL.md` + `scripts/` + `references/` + `assets/` 全量                      | `eas-skill-using` → `eas-skill-creator`   |
| **演化现有技能** | `description` / frontmatter / 必填节 / `scripts/` 增量                        | `eas-skill-using` → `eas-skill-creator`   |
| **提示词变更**   | Agent / Tool / Task / Command / Mode / Session / Feature / Context 八大类型   | 上述 + **条件**加载 `eas-prompt-creator`  |
| **项目级变更**   | `AGENTS.md` / `README*` / `marketplace.json` / `package.json` / 根 `scripts/` | `eas-skill-using` → `eas-skill-creator`   |
| **跨技能决策**   | `docs/decisions/00NN-*.md`                                                    | 上述 + **条件**加载 `eas-planning-writer` |

### 14.3 评审入口 (Review Entry)

> **[MUST] 任何评审 MUST 先完成 R0 入口加载再开始评审**（根技能规范 [`review-spec.md` §4.1](./skills/builtin/eas-skill-creator/references/review-spec.md)）。
> 即使评审者已熟悉全部规范或被评审对象为单个技能文件，仍 MUST 走完本节加载序列——目的是保证上下文含「生态全局视图 + 结构规范 + 宿主规范」三套事实，避免凭记忆评审。

#### 14.3.1 强制加载序列 (Mandatory Load Sequence)

| 步骤          | 加载对象（本仓库绑定）                                              | 对应根技能 R0 | 不可跳过理由                                                                   |
| ------------- | ------------------------------------------------------------------- | ------------- | ------------------------------------------------------------------------------ |
| **1**         | `Use Skill: eas-skill-using`（生态导航）                            | R0-1          | 确认被评审对象在生态中的位置：是否已被废弃 / 已被替代 / 与其他技能职责是否重叠 |
| **2**         | `Use Skill: eas-skill-creator`（结构规范 + 判据来源）               | R0-2          | 五维度判据与机械预检命令的**唯一来源**；不加载则判据无权威依据                 |
| **3**         | 本文件 §14（宿主评审规范）                                          | R0-3          | 权威源优先级（根技能规范 §1.3）：宿主规则优先于缺省基线                        |
| **4（条件）** | 提示词类 → `eas-prompt-creator`；跨技能决策 → `eas-planning-writer` | R0-4          | 对应维度（语义 / 落地）的判据来源与落档路径判据                                |

> **加载方式**：`Skill` 工具按 `name` 调用；**MUST NOT** 用 `Read` 直接读 SKILL.md 路径替代（§8 列表项 3）。
> **顺序硬约束**：步骤 1 → 4 是单向链。**禁止**先加载 `eas-skill-creator` 再加载 `eas-skill-using`——后者负责「是否还要评这个对象」的前置判断，先加载结构规范会浪费上下文。
> **历史别名**：既有评审报告中的「§14.3.1 步骤 3 条件分支」= 本表**步骤 4（条件加载）**。

#### 14.3.2 加载完成判定 (Load Completion Check)

步骤 1~4 视为「已加载」必须同时满足：

- [ ] 通过 `Skill` 工具以 `name` 调用（**禁止**直接 `Read` SKILL.md 路径）
- [ ] 上下文已包含该技能 SKILL.md 主体（`name + description` 不足以视为已加载）
- [ ] 已阅读该技能 §「快速参考」或等效章节，确认其触发条件、核心脚本、必填字段
- [ ] 加载后已将该技能的核心约束**回填**到本评审任务的内部 checklist（防止「加载了但没用来评判」）

> **反模式**：加载技能后直接跳到 R3 维度评审，但未对照技能 §快速参考 做实际判据——属于「加载了但未使用」，按 §14.9 视为无效评审。

#### 14.3.3 例外与豁免 (Exceptions)

- **不豁免场景**：评审任何 builtin / tools / dev 技能、任何提示词、任何跨技能决策——均 MUST 加载 §14.3.1 全量。
- **可豁免场景（仅限以下两类）**：
  - **极小变更**：仅修改错别字、链接断链修复、单行 typo——此类变更无需评审，走 §10 自检即可；评审报告可显式声明「变更低于评审阈值，已豁免」。
  - **纯文档 README 同步**：仅同步 `README*.md` / `marketplace.json` 中已被评审过的字段映射——仍 MUST 引用上游评审报告 ID。
- **豁免申请方式**：评审报告 §豁免项中列出，附「未加载 X 技能」的明确理由；缺少理由的豁免按 §14.6 视为 P1。

### 14.4 评审流程 (Review Workflow)

> **[MUST] 流程与阶段边界以根技能规范 [`review-spec.md` §4](./skills/builtin/eas-skill-creator/references/review-spec.md) R0~R6 为准**，本表是本仓库的执行映射。

| 步骤 | 阶段     | 输入                      | 输出                              | 工具                                 | Gate（不通过即停在本步）                     |
| ---- | -------- | ------------------------- | --------------------------------- | ------------------------------------ | -------------------------------------------- |
| R0   | 入口加载 | 被评审对象（文件 / 路径） | 已加载的 §14.3.1 判据上下文       | `Skill` / `Read`                     | §14.3.2 全部勾选；缺一项 = 阻塞              |
| R1   | 输入检查 | 宿主规范 + 文件清单       | 八项输入结论（根技能规范 §5）     | `Read` / `Glob` / `Grep`             | 八项全过；缺项 MUST 先补输入                 |
| R2   | 机械预检 | 文件清单 + 占位符替换     | 预检命令与退出码（根技能规范 §6） | `quick-validate` / `rg` / `prettier` | 全部 `auto` 项跑完；失败项 MUST 记为 P0      |
| R3   | 五维度   | 判据对照表 + 预检结果     | 每项「通过 / 不通过 + 证据」      | `Read` / `Grep`                      | 54 项逐条核查，MUST NOT 只跑 `auto` 项       |
| R4   | 分级     | 发现项                    | P0 / P1 / P2 / P3 分类            | 人工判定（根技能规范 §8）            | 每条发现项 MUST 有 ID / 维度 / 严重度 / 证据 |
| R5   | 产出报告 | 分级项 + 入口加载证据     | 评审报告                          | `Write`（复制 §14.7 模板填写）       | 模板 11 章节齐全；MUST NOT 自由结构          |
| R6   | 修正复验 | 评审报告                  | 修复 + 复验结果回填               | `Edit` / `Write`                     | P0 清零 + 复跑预检 + 回填「修正与复验」      |

> **阶段边界（MUST）**：
>
> - **R0~R5 属评审阶段**：只读被评审文件，唯一产出是评审报告。
> - **R6 属修正阶段**：唯一允许修改被评审文件的步骤。
> - R5 落档前 **MUST NOT** 已把修正写进被评审文件——否则报告的「证据（现状）」与实际状态不一致，结论不可复核。
> - R0~R6 全序列顺序不可跳；任一 Gate 不通过即停在该步。

### 14.5 五维度评审清单 (Five-Dimension Checklist)

> **[MUST] 判据唯一来源在根技能规范**：[`eas-skill-creator/references/review-spec.md`](./skills/builtin/eas-skill-creator/references/review-spec.md) §7（共 **54 项**判据，含 ID / 通过条件 / 检查方法 / 判级）。
>
> **MUST NOT** 在本节复制判据表——判据只有一份。评审时 MUST 加载根技能规范并逐条核查 §7。

**五维度与判据数速查**（详细判据 MUST 以根技能规范为准）：

| 维度    | 根技能规范位置                                                                        | 判据数 | 本仓库额外关注                       |
| ------- | ------------------------------------------------------------------------------------- | ------ | ------------------------------------ |
| 结构 ST | [`review-spec.md` §7.1](./skills/builtin/eas-skill-creator/references/review-spec.md) | 14 项  | 顶层字段须符合 §4 列表项 1 白名单    |
| 内容 CN | [`review-spec.md` §7.2](./skills/builtin/eas-skill-creator/references/review-spec.md) | 10 项  | `description` 须符合 skill-spec §9.3 |
| 语义 SE | [`review-spec.md` §7.3](./skills/builtin/eas-skill-creator/references/review-spec.md) | 12 项  | 指令强度词须符合 §13.3               |
| 规范 CF | [`review-spec.md` §7.4](./skills/builtin/eas-skill-creator/references/review-spec.md) | 8 项   | 依赖白名单须符合 §12                 |
| 落地 AC | [`review-spec.md` §7.5](./skills/builtin/eas-skill-creator/references/review-spec.md) | 10 项  | 项目级同步须符合 §6.1/§6.2/§6.3      |

> **合计 54 项**：15 项 `auto`（命令可判定）+ 5 项 `glob` / `grep`（文件系统 / 文本可判定）+ 34 项 `manual`（MUST 人工核查）。**MUST NOT** 以「校验全绿」替代 `manual` 项核查。

**本仓库专属判级覆盖**（根技能规范给缺省基线，本仓库按下表收紧 / 补充）：

| 判据         | 本仓库要求                                                                                 | 判级 |
| ------------ | ------------------------------------------------------------------------------------------ | ---- |
| 依赖白名单   | 仅 `js-yaml` / `jszip` / `@easbot/utils` / `@easbot/llm` / `@easbot/plugin`（§12）         | P0   |
| 项目级同步   | 新增 / 演化 / 废弃 MUST 同步 `README*` / `marketplace.json` / `eas-skill-using` 索引（§6） | P0   |
| 决策落档     | 跨技能决策 MUST 写入 `docs/decisions/00NN-*.md`（§11）                                     | P0   |
| 提交前缀     | `[skill: <name>]` / `[repo]` / `[auto]` 之一（§7.1）                                       | P0   |
| 反向引用禁令 | `SKILL.md` 末尾 MUST NOT 追加「决策记录」节（§4 列表项 5）                                 | P0   |
| 全量校验     | §5.2 顶部全量循环零失败                                                                    | P0   |
| 宿主耦合禁令 | 技能内 MUST NOT 引用宿主章节号 / 目录约定 / 项目名（根技能规范 §6.8.4 / ST-013）           | P0   |

**检查方法**：机械预检命令见 [`review-spec.md` §6](./skills/builtin/eas-skill-creator/references/review-spec.md)（含引用安全与豁免清单加载）；豁免清单见 [`trusted-sources.md`](./skills/builtin/eas-skill-creator/references/trusted-sources.md)。

### 14.6 严重度分级 (Severity Levels)

> **判级与结论判定唯一来源**：[`review-spec.md` §8](./skills/builtin/eas-skill-creator/references/review-spec.md)（§8.1 四级定义 + §8.2 结论判定）。本节 MUST NOT 另立一套。

| 级别   | 含义                                       | 处理                                                    |
| ------ | ------------------------------------------ | ------------------------------------------------------- |
| **P0** | 阻塞：违反 = 契约失败 / CI 失败 / 概念错乱 | **MUST** 修复，**禁止合入**；评审报告中明确列为 Blocker |
| **P1** | 重要：影响可读性 / 可维护性 / 一致性       | **MUST** 修复或显式豁免（评审报告中给出理由）           |
| **P2** | 推荐：风格 / 美观 / 体量优化               | **SHOULD** 修复；可在后续 PR 中处理                     |
| **P3** | 建议：锦上添花                             | **MAY** 修复；评审报告可选列出                          |

**结论判定**（根技能规范 §8.2）：

| 结论           | 判定条件                                                   |
| -------------- | ---------------------------------------------------------- |
| **通过**       | P0 = 0 且 P1 = 0                                           |
| **有条件通过** | P0 = 0 且 P1 > 0，但每项均附豁免理由（豁免 MUST 写入报告） |
| **不通过**     | P0 > 0                                                     |

> **冲突解决**：评审者与开发者对严重度有分歧时，**MUST** 在评审报告中记录双方依据，MUST NOT 静默降级。

### 14.7 评审产出物 (Review Deliverables)

> **报告模板唯一来源**：[`eas-skill-creator/references/templates/00NN-review.md`](./skills/builtin/eas-skill-creator/references/templates/00NN-review.md)（11 章节，MUST 复制后填写，**禁止自由结构**）；落档路径优先级见 [`review-spec.md` §9.1](./skills/builtin/eas-skill-creator/references/review-spec.md)，必填章节见 §9.2。

每次评审 MUST 产出**一份评审报告**（frontmatter MUST 含且仅含 7 个键：`title` / `type: review` / `date` / `reviewer` / `scope` / `status` / `related`）：

| 评审类型             | 落档位置（详见根技能 §9.1）                         | 模板                                                                                                 |
| -------------------- | --------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| 技能评审（单技能内） | 本仓库惯例：`docs/decisions/00NN-review-{topic}.md` | [`templates/00NN-review.md`](./skills/builtin/eas-skill-creator/references/templates/00NN-review.md) |
| 跨技能评审           | `docs/decisions/00NN-review-{topic}.md`             | 同上                                                                                                 |
| PR 评审              | PR 描述 / 评论（正文 MUST 引用报告路径 + 结论）     | 同上                                                                                                 |

#### 落档路径决策 (Sediment Path Decision)

> **[MUST] 本仓库落档路径**：`docs/decisions/` 下已存在 `0001-review-*.md` 系列（本仓库惯例），故单技能评审 MUST 沿用 `docs/decisions/00NN-review-{topic}.md` 命名（数字递增 + frontmatter `type: review`）；仅当宿主规范另有规定时，按根技能 §9.1 优先级取档。

**反模式（绝对禁止）**：

- ❌ 在被评审的 `SKILL.md` 末尾追加「决策记录 (Decision Sediment)」节反向引用评审报告 —— 污染技能内容（§4 列表项 5）
- ❌ 单技能评审报告同时落到 `<skill-name>/` 和 `docs/decisions/` 两处（重复落档）
- ❌ 评审报告路径与 §11 既有 `docs/decisions/00NN-*.md`（`00NN` 数字递增）冲突
- ❌ **自造报告结构**（MUST 复制根技能模板填写）

**示例**（`docs/decisions/` 现有文件）：

```
docs/decisions/
├── 0001-review-builtin-tools-skills.md       # 跨技能批量评审（评 8 个技能）
├── 0001-review-tools-doc-pdf-pptx-xlsx.md    # 跨技能批量评审（评 4 个 skills）
└── 0002-review-eas-skill-find.md             # 单技能评审（评 1 个技能，沿用 docs/decisions/）
```

#### 报告必填章节

> **MUST** 报告 11 章节齐全（根技能规范 §9.2）：① 评审对象 ② 入口加载证据 ③ 评审输入检查 ④ 机械预检结果 ⑤ 五维度评分 ⑥ 发现项明细 ⑦ 豁免项 ⑧ 修正与复验 ⑨ 结论 ⑩ 回溯链接 ⑪ 修订记录。
> **MUST NOT** 另起结构；模板缺项 MUST 在「修订记录」说明原因。

### 14.8 修正与复验 (Fix and Re-verification)

> **流程唯一来源**：[`review-spec.md` §11](./skills/builtin/eas-skill-creator/references/review-spec.md)（§11.1 修复顺序 / §11.2 复验 / §11.3 重评触发）。本节只补本仓库的提交约定。

**修复顺序**（根技能规范 §11.1）：P0 → P1 → P2/P3；**MUST NOT** 先修 P2 再修 P0。

| 评审结果       | 后续动作                                                             |
| -------------- | -------------------------------------------------------------------- |
| **通过**       | 直接 commit（遵循 §7.1 / §10 / §13.7）                               |
| **有条件通过** | 在 commit 前补齐豁免列表；评审报告附在 PR 描述                       |
| **不通过**     | 修复 P0/P1 项 → 复跑 `quick-validate` → 重新评审；**禁止**带 P0 合并 |

**复验要求**（根技能规范 §11.2）：修复后 MUST 复跑受影响的预检项（结构 → `quick-validate`；markdown → 格式检查；依赖 → 依赖检查；引用 → 引用格式检查），复验结果 MUST 回填报告「修正与复验」章节，**MUST NOT** 只在对话中口头声明。

**重评触发**（根技能规范 §11.3）：以下任一情况 MUST 重跑评审（至少重跑受影响维度 + 机械预检）：

- 修复涉及任一 P0 / P1 项；
- 新增 / 删除 `scripts/` / `references/` / `assets/`；
- 修改 frontmatter `description`（影响触发条件）；
- 项目级同步文件（`README*` / `eas-skill-using` 索引 / `marketplace.json`）发生变更；
- 评审者对修复结果存疑。

### 14.9 评审反模式 (Review Anti-Patterns)

> 通用反模式以根技能规范 [`review-spec.md` §12](./skills/builtin/eas-skill-creator/references/review-spec.md) 为准；下表仅列**本仓库专属**项。

| ❌ 不要                                                     | ✅ 应该                                                                                                                             |
| ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| **跳过 §14.3.1 强制加载序列，直接开始评审**                 | MUST 按 §14.3.1 顺序加载 `eas-skill-using` → `eas-skill-creator`（必要时再加 `eas-prompt-creator` / `eas-planning-writer`）后再开始 |
| **倒序加载（先 `eas-skill-creator` 后 `eas-skill-using`）** | 严格按 §14.3.1 顺序；中央导航必须是第一步                                                                                           |
| **只加载元数据（`name + description`）就视为已加载**        | 必须把 SKILL.md 主体加载到上下文，并按 §14.3.2 第 3 条对照 §快速参考                                                                |
| **加载后未对照技能约束做判据**（「加载了但没用来评判」）    | 加载后 MUST 将该技能的核心约束**回填**到本评审的内部 checklist（§14.3.2 第 4 条）                                                   |
| 跳过 `eas-skill-using` 直接评审                             | 先激活中央导航，确认对象在生态中的位置                                                                                              |
| 只跑 `quick-validate` 就下结论                              | `quick-validate` 只覆盖 15 项 `auto` 判据；其余 `glob` / `grep` / `manual` 项仍 MUST 人工核查                                       |
| 评审者直接 `Read` SKILL.md 路径                             | 通过 `Skill` 命名空间以 `name` 加载（§8 列表项 3）                                                                                  |
| 把评审发现写在对话里不落档                                  | 评审报告 MUST 落到 §14.7 指定路径                                                                                                   |
| P1 项无豁免理由直接放过                                     | P1 项必须 = 0 或附豁免理由，否则评审报告「不通过」                                                                                  |
| 评审与 §10 自检混为一谈                                     | §10 = 自检（开发者本人）；§14 = 评审（多视角 + 报告 + 修正复验）                                                                    |
| 跨技能评审仅在 PR 评论里写                                  | 必须落档到 `docs/decisions/00NN-*.md`（§11）                                                                                        |
| 把「评审」等同于「找 bug」                                  | 评审目标 §14.1 的 8 项缺一不可；「符合最佳实践 + 语义明确 + 步骤清晰」是评审，不是 bug 排查                                         |

### 14.10 与其他章节的关系 (Relationship with Other Sections)

| 章节               | 关系                                                                          |
| ------------------ | ----------------------------------------------------------------------------- |
| §4 SKILL.md 规约   | 评审维度 1/4 的规则来源                                                       |
| §5 可用命令        | 评审维度 5 中脚本路径规范的依据                                               |
| §6 生命周期        | 评审范围 §14.2 的分类依据                                                     |
| §7 提交与变更约定  | 评审产出物 §14.7 的 commit 前置条件                                           |
| §8 协作流程        | 评审入口 §14.3 必须遵循的加载规范                                             |
| §10 验证清单       | §10 = 自检（开发者本人，提交前快查）；§14 = 评审（多视角，提交前/合入前必走） |
| §11 决策文档       | 跨技能评审产出物 §14.7 的落档路径                                             |
| §12 编码与格式基线 | 评审维度 4 的规则来源                                                         |
| §13 提示词规范     | 评审维度 3/4 的规则来源                                                       |

> **一句话定位**：**§10 保证「能提交」，§14 保证「值得合入」。** 两者串联才能确保仓库质量。
> **与根技能的关系**：§14 是**宿主适配层**——方法与判据在根技能规范，本节只承载本仓库的专属约定（落档路径、项目级同步面、宿主专有判据）与历史报告锚点。
