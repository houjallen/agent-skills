# 脚本规范 (Script Specification)

## 概述 (Overview)

本文档定义 Skill 脚本的编写规范。

> **统一 TypeScript**：本技能仅维护 TypeScript 实现（`.ts`），不提供 Python 平行版本。所有 Skill 脚本 MUST 使用 TypeScript 编写。

## 设计原则 (Design Principles)

### 1. 零外部依赖 (Zero External Dependencies) — **分层约束**

按脚本角色分两层依赖策略：

#### 1.1 通用脚本层（MUST 零外部依赖）

适用于被**其他宿主 / 通用工具**直接调用的脚本：

- 纯扫描器（auto / glob / grep 检查项）
- 单包工具（文件清单 / 文本读取 / 豁免识别 / 占位符识别）
- 类型与结果聚合（Finding / summarize / verdict）
- 报告生成器（评审报告预填模板）

约束：

- **MUST** 仅使用 Node.js 内置模块（`fs` / `fs/promises`、`path`、`url`、`node:zlib`、`node:stream` 等）
- **MUST NOT** 引入任何第三方依赖（无 `js-yaml` / `jszip`、也无 easbot 生态的 scoped 包如 utils / llm / plugin）
- **MUST** 用纯文本正则 / 手写解析处理 YAML / frontmatter（不做完整 YAML 解析；需要完整解析时由宿主自带的 quick-validate 兜底）
- **可被任意宿主 Agent 应用直接使用**——不与特定仓库的 npm 依赖绑定

#### 1.2 宿主核心脚本层（允许项目级 npm 依赖）

适用于**本仓库专用**的 `scripts/` 核心 CLI（如技能初始化 / 校验 / 评审 / 打包）。

约束：

- 这类脚本作为**宿主项目自带的 npm 依赖消费方**，**不内嵌到其他宿主的脚本运行时**
- 依赖通过宿主 `package.json` 的 `dependencies` 字段声明（如 `js-yaml` / `jszip`）
- 通用校验逻辑（scanner + util + types + report）应沉淀到上文「通用脚本层」子模块，**保持零依赖**——这是「分层」的核心目的

#### 1.3 例外

仅当 Node 内置模块确实无法满足需求时（如 PDF 处理、图像编解码、复杂 YAML 嵌套），可引入第三方库，且 MUST：

- 在 SKILL.md 的「核心脚本」或脚本文件头注释中**显式标注**新增依赖及理由
- 在 `package.json` 中**固定版本**（禁止 `^` / `~` / `*` 范围）
- 提供**等价 Node 内置方案评估**（评审时核查是否真的无法用内置实现）

### 2. 类型安全 (Type Safety)

- TypeScript 使用完整类型定义
- 明确的入参 / 返回值类型
- 禁止 `any` 滥用（必要时用 `unknown`）
- ESM 模块：`import type { ... } from './xxx.js'`（`verbatimModuleSyntax: true` 必须）

### 3. 可维护性 (Maintainability)

- 清晰的函数边界（每个函数单一职责）
- 适当的注释（中文为主，专有名词保留英文）
- 易于测试（纯函数 + 副作用显式标注）

## 文件结构 (File Structure)

### 应用层 CLI 模板

```typescript
#!/usr/bin/env tsx
/**
 * 脚本功能描述（中文）
 *
 * 业务定位：本脚本做什么 / 在哪个场景用 / 与其他脚本的分工
 */

import { promises as fs } from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
// 项目内子模块（相对路径 .js 后缀 ESM 强制）
import { xxx } from './src/yyy.js';

async function main() {
  // 1. CLI 参数解析
  // 2. 业务调用
  // 3. 输出 + 退出码
}

// 模块顶层守护（仅作为 CLI 入口执行时跑 main；被 import 时不跑）
const __filename = fileURLToPath(import.meta.url);
if (process.argv[1] === __filename) {
  main().catch((err) => {
    console.error('Error:', err);
    process.exit(1);
  });
}
```

### Scanner 模板

```typescript
#!/usr/bin/env tsx
/**
 * xxx 扫描器 (Xxx Scanner)
 *
 * 覆盖 review-spec §X 中可固化的检查项：
 *   - ID-1 ... (P0/P1/P2)
 *   - ID-2 ...
 *
 * 接口契约：scan(skillDir: string): Promise<Finding[]>
 * 抛错视为整扫描器失败（应用层 try-catch 兜底）。
 */

import { promises as fs } from 'fs';
import type { Finding, Scanner } from '../types.js';
import { someUtil } from '../util.js';

export const xxxScanner: Scanner = {
  name: 'xxx',
  description: '...',
  async scan(skillDir) {
    // ...
    return findings;
  },
};

export default xxxScanner;
```

## CLI 模式 (CLI Convention)

应用层 CLI 脚本统一以下约定：

### 参数格式

- 位置参数：第一个非 flag 参数为「base-dir」或「skill-dir」
- flag 参数：长短选项（如 `--complete` / `--allow-deps a,b,c` / `--exempt-paths regex`）
- `--help` / `-h`：打印 usage 并退出

### 默认 base-dir

不传 base-dir 时，CLI 默认 `<cwd>/skills`（即扫当前工作目录下的 `skills/` 子目录）——与大多数宿主项目的技能目录约定一致。

### self-skip

CLI 默认跳过**本脚本所在技能根**——避免 self-scan 触发反模式示例的 P0 误报。

### 退出码

| 退出码 | 语义                                             |
| ------ | ------------------------------------------------ |
| 0      | 通过 / 有条件通过（P0 = 0 且 P1 = 0 / 全部豁免） |
| 1      | 不通过（P0 > 0）/ 扫描失败 / CLI 错误            |

## 模式特定脚本 (Mode-Specific Scripts)

| 模式             | 适用脚本                                                     | 形态要求                                                |
| ---------------- | ------------------------------------------------------------ | ------------------------------------------------------- |
| **Tool Wrapper** | 提供 API 调用的辅助脚本（如 `helper.ts`）                    | 单一导出函数 + 错误抛出                                 |
| **Generator**    | 提供模板生成和校验的脚本（如 `init-skill.ts`）               | 接收参数 + 生成目录 + 报告                              |
| **Reviewer**     | 提供自动化检查的脚本（如 `quick-validate.ts` / `review.ts`） | `scan(skillDir)` 接口 + `Finding[]` 输出 + 严重度分级   |
| **Inversion**    | 提供澄清 / 前置问题的脚本                                    | 多阶段 gate + frontmatter `behavior.gate.phases`        |
| **Pipeline**     | 提供流水线各步骤的执行脚本                                   | `behavior.sequence.steps` 步骤序列 + 入口/出口/失败策略 |

## 最佳实践 (Best Practices)

- 使用 Node.js 内置模块（`fs`, `path`, `url`）——**仅 §1.2 应用层可引入 §1.1 不允许的第三方依赖**
- 提供中文注释（专有名词 / 输出保留英文）
- 包含错误处理（`try-catch` + `async/await`）
- 进程正确退出（成功不调 `process.exit(0)`，异常必须 `process.exit(1)`）
- Shebang 行使用 `#!/usr/bin/env node` 或 `#!/usr/bin/env tsx`（`node` 用于编译后产物 / `tsx` 用于直接运行 TS 源）

## 错误处理 (Error Handling)

- TypeScript: try-catch + async/await
- 错误时统一 `process.exit(1)`
- 不静默吞错，必须打印可读错误信息（含错误来源 + 修复建议）
- scanner 内部抛错：应用层 try-catch 兜底（**单 scanner 失败不影响其他 scanner**）
