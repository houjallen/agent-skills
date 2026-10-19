# CONTRIBUTING 模板 (CONTRIBUTING Template)

> **适用**：开源/团队项目。规范贡献流程。
> **必填章节**：如何贡献 / 开发流程 / 提 PR 流程 / 测试要求 / 行为准则

---

```markdown
# 贡献指南 (Contributing Guide)

> 感谢您对 <project-name> 的关注！本文档说明如何参与项目贡献。

## 行为准则 (Code of Conduct)

参与本项目即表示您同意遵守 [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md)。不当行为可通过 <联系邮箱> 报告。

## 如何贡献 (How to Contribute)

### 报告 Bug

- 在 [Issues](issues-url) 提交
- 必填：复现步骤 / 期望行为 / 实际行为 / 环境信息
- 标签：`bug`

### 提议功能

- 在 [Issues](issues-url) 提交
- 说明：动机 / 方案 / 替代方案 / 影响范围
- 标签：`enhancement`

### 提 PR

详见下方「提 PR 流程」。

## 开发流程 (Development Workflow)

### 1. 准备环境

\`\`\`bash

# 克隆 + 进入

git clone <repository-url>
cd <project-name>

# 安装依赖

<pkg-manager> install

# 验证环境

<pkg-manager> test
<pkg-manager> lint
\`\`\`

### 2. 创建分支

从 `main` 拉分支：

\`\`\`bash
git checkout main
git pull origin main
git checkout -b feature/<scope>-<name>

# 或

git checkout -b fix/<scope>-<name>
\`\`\`

分支命名规范：

- `feature/<scope>-<name>` —— 新功能
- `fix/<scope>-<name>` —— Bug 修复
- `docs/<scope>-<name>` —— 仅文档变更
- `refactor/<scope>-<name>` —— 重构
- `chore/<scope>-<name>` —— 工具/构建变更

### 3. 开发

- 遵循项目代码规范（详见 [`AGENTS.md`](./AGENTS.md) 或 `CONTRIBUTING.md`）
- 每个 PR 必须配套单元测试
- 遵循 commit message 规范（见下）

### 4. 提交 (Commit)

格式：`<type>(<scope>): <description>`

- `type`: `feat` / `fix` / `docs` / `test` / `chore` / `refactor` / `perf` / `ci`
- `scope`: 模块/包名（可省略）
- `description`: 简要说明，≤72 字符

示例：

\`\`\`bash
git commit -m "feat(agent): add new tool for file search"
git commit -m "fix(llm): handle empty response gracefully"
\`\`\`

### 5. 推送到远端

\`\`\`bash
git push origin feature/<scope>-<name>
\`\`\`

## 提 PR 流程 (Pull Request Process)

### 1. 创建 PR

- 在 GitHub/GitLab 创建 PR
- 标题遵循 commit message 规范
- 描述包含：
  - 背景 / 动机
  - 主要变更
  - 测试覆盖
  - 关联 Issue

### 2. CI 检查

PR 必须通过 CI：

- ✅ Lint
- ✅ Type check
- ✅ Unit tests
- ✅ E2E tests（如有）
- ✅ Code coverage 阈值

### 3. 评审 (Review)

- 至少 1 名 Maintainer 评审通过
- 评审标准（详见 [AGENTS.md §评审规范](./AGENTS.md)或宿主等效文件）：
  - 命名规范
  - 测试覆盖
  - 文档同步
  - 错误处理
  - 性能影响

### 4. 合并

- Maintainer 合并（通常 Squash and Merge）
- 删除分支

## 测试要求 (Testing Requirements)

### 单元测试

\`\`\`bash

# 跑全部测试

<pkg-manager> test

# 跑单个包

<pkg-manager> --filter <package-name> test

# 跑单个测试文件

# （具体命令视项目）

\`\`\`

覆盖率要求：≥<X>%

### 集成测试 / E2E

- 新功能必须配套集成测试
- 复杂功能配套 E2E 测试

## 文档要求 (Documentation)

代码变更必须同步：

- ✅ 修改 API → 更新 `docs/api/` 或包 README
- ✅ 修改 CLI → 更新 `README.md` 命令说明
- ✅ 修改配置项 → 更新 `docs/configuration.md`
- ✅ 重大决策 → 写 ADR (`docs/decisions/00NN-xxx.md`)

详见 [AGENTS.md § 文档同步](./AGENTS.md)（或宿主等效文件）。

## 发布流程 (Release Process)

（仅 Maintainer 适用）

- 版本管理：详见宿主项目 `AGENTS.md` § 版本管理（或宿主等效文件）
- 发布：通过 CI 自动发布
- 每次发布必须更新 `CHANGELOG.md`

## 联系方式 (Contact)

- Issues: <issues-url>
- Discussions: <discussions-url>
- Email: <contact-email>

## 许可证 (License)

贡献的代码按项目 [<license>](./LICENSE) 许可证发布。
```

---

## 评审清单

- [ ] 5 大必填章节齐全
- [ ] 命令与 `package.json` scripts 一致（§3.5）
- [ ] 链接全部有效（指向实际存在的文件）
- [ ] 测试要求与 CI 配置一致
- [ ] 双语版本章节结构对齐（如有翻译）

## 必填命令清单（务必可执行）

```
git clone / git checkout / pnpm install / pnpm test / pnpm lint / pnpm build
```

任一命令失效 → P0 修复。

## 跨语言项目注意

- Java：用 `mvn` / `gradle` 替代 `<pkg-manager>`
- Python：用 `pip` / `poetry` / `uv`
- Go：用 `go build` / `go test`
- Rust：用 `cargo`
