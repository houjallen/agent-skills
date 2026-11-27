#!/usr/bin/env node
/**
 * Creation 工具 standalone CLI 主入口（src/cli.ts → dist/cli.mjs）
 *
 * 设计依据：对标 `@easbot/memory` / `@easbot/codebase` 的 src/cli.ts
 *
 * **两步初始化**（决策 0049-agent-cli-init-pattern）：
 *   1. loadEnv() —— 动态 import 避免 xdg-basedir 提前缓存
 *   2. Log.init() —— 接住 --log-level / --print-logs / --debug
 *
 * **worktree**：独立 CLI 场景下走 --cwd 优先，否则 process.cwd()。
 * 通过 `Instance.init(directory)` 把路径注入到 host shim。
 *
 * **全局选项**（与 agent 一致）：
 *   --cwd <dir>           worktree 目录
 *   --log-level <L>       DEBUG | INFO | WARN | ERROR（默认 INFO）
 *   --print-logs          把日志打印到 stderr
 *   --debug               等价于 --log-level DEBUG
 *
 * **独立 CLI flag 拦截**：
 *   --help / -h           输出 usage
 *   --version / -v        输出 package.json 版本号
 *
 * **finally 兜底**：
 *   - Instance.dispose() —— 释放当前 directory 的 state 缓存
 *   - Log.close()        —— 关闭日志文件句柄
 *
 * 用法：
 *   tsx src/cli.ts create --requirement "..." [--scope project|global]
 *   tsx src/cli.ts evolve [--dryRun]
 *   tsx src/cli.ts assess [--windowDays 7]
 *   tsx src/cli.ts list [--mode ...] [--limit 20]
 *   tsx src/cli.ts apply-plan --planId ... --approvedBy ...
 */

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));

/**
 * 读取本 CLI 包（scripts/package.json）的 version。
 *
 * 这是可独立发布的 npm 包（@eas-skills/eas-agent-creation），
 * 版本真源是 scripts/package.json；发布后 dist/cli.mjs 与 src/cli.ts
 * 的 __dirname 分别是 scripts/dist 与 scripts/src，两者上一级均为 scripts。
 */
function getVersion(): string {
  const candidates = [
    join(__dirname, '..', 'package.json'), // src/cli.ts | dist/cli.mjs → scripts/package.json
  ];
  for (const p of candidates) {
    try {
      const pkg = JSON.parse(readFileSync(p, 'utf-8')) as { version?: string };
      if (typeof pkg.version === 'string' && pkg.version.length > 0) {
        return pkg.version;
      }
    } catch {
      // 试下一个候选路径
    }
  }
  return '0.0.0';
}

interface GlobalLogOptions {
  logLevel: 'DEBUG' | 'INFO' | 'WARN' | 'ERROR';
  printLogs: boolean;
  debug: boolean;
  cwd?: string;
}

const VALID_LOG_LEVELS = new Set(['DEBUG', 'INFO', 'WARN', 'ERROR']);

function parseGlobalOptions(argv: readonly string[]): GlobalLogOptions {
  const opts: GlobalLogOptions = {
    logLevel: 'INFO',
    printLogs: false,
    debug: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (!arg) continue;

    if (arg === '--cwd' && i + 1 < argv.length) {
      const next = argv[i + 1];
      if (next && !next.startsWith('-')) {
        opts.cwd = next;
        i++;
      }
    } else if (arg.startsWith('--cwd=')) {
      opts.cwd = arg.slice('--cwd='.length);
    } else if (arg === '--log-level' && i + 1 < argv.length) {
      const next = argv[i + 1];
      if (next && !next.startsWith('-')) {
        const upper = next.toUpperCase();
        if (VALID_LOG_LEVELS.has(upper)) {
          opts.logLevel = upper as GlobalLogOptions['logLevel'];
          i++;
        }
      }
    } else if (arg.startsWith('--log-level=')) {
      const upper = arg.slice('--log-level='.length).toUpperCase();
      if (VALID_LOG_LEVELS.has(upper)) {
        opts.logLevel = upper as GlobalLogOptions['logLevel'];
      }
    } else if (arg === '--print-logs') {
      opts.printLogs = true;
    } else if (arg === '--debug') {
      opts.debug = true;
    }
  }
  return opts;
}

/**
 * 把全局 flag（--cwd / --log-level / --print-logs / --debug）从 argv 里剔除，
 * 剩下的传给 tool.ts 的 main()。
 */
function stripGlobalOptions(argv: readonly string[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (!arg) continue;

    if (
      arg === '--cwd' ||
      arg === '--log-level' ||
      (arg.startsWith('--cwd=') && false) || // handled below
      (arg.startsWith('--log-level=') && false)
    ) {
      // 已知 value-taking flag：跳过当前 + 下一个
      i++;
      continue;
    }
    if (arg.startsWith('--cwd=') || arg.startsWith('--log-level=')) {
      continue;
    }
    if (arg === '--print-logs' || arg === '--debug') {
      continue;
    }
    out.push(arg);
  }
  return out;
}

/**
 * 输出 usage（独立 CLI 拦截 --help / -h 时使用）。
 */
function renderHelp(): void {
  const lines = [
    'Usage: tsx src/cli.ts <command> [options]',
    '',
    'Commands:',
    '  create       Create a new AI skill',
    '  evolve       Run skill evolution engine',
    '  assess       Perform skill self-assessment',
    '  list         List registered skills',
    '  apply-plan   Apply an evolution plan',
    '  review       LLM-based skill review (--skillName, --temperature, --topP, --topK, --variant)',
    '',
    'Global Options:',
    '  --cwd <dir>           Worktree directory (default: process.cwd())',
    '  --log-level <L>       DEBUG | INFO | WARN | ERROR (default: INFO)',
    '  --print-logs          Print logs to stderr',
    '  --debug               Equivalent to --log-level DEBUG',
    '  --version / -v        Print version',
    '  --help / -h           Print this help',
    '',
  ];
  process.stdout.write(lines.join('\n'));
}

/**
 * 主流程。
 *
 * 初始化顺序（对标 @easbot/memory）：
 *   1. loadEnv()                  —— 动态 import 避免 xdg-basedir 提前缓存
 *   2. Global.init()              —— 创建 ~/.easbot 全局目录（XDG 兼容），必须在 Log.init 前
 *   3. parseGlobalOptions + help/version 拦截
 *   4. Log.init()                 —— 接住 --log-level / --print-logs / --debug（此时 Global.Path.log 已就绪）
 *   5. Instance.init(cwd)         —— 注入路径（依赖 Global.init 完成）
 *   6. runOp(remaining)           —— 走 toolArgsSchema 校验 + toolDefinition.execute
 */
async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const version = getVersion();

  // **第一步**：loadEnv（动态 import 避免 xdg-basedir 提前缓存）
  const { loadEnv, Log, Filesystem } = await import('@easbot/utils');
  await loadEnv();

  // 默认英文
  if (!process.env.EASBOT_LANG) {
    process.env.EASBOT_LANG = 'en-US';
  }

  // **第二步**：Global.init —— 创建 ~/.easbot 全局目录（XDG 兼容）
  // 必须在 Log.init 之前：Global.init 会设置 EASBOT_*_PATH 环境变量，
  // Log.init 用 Global.Path.log 决定 logDir；不先 init Global，Log.init 会拿到错的路径。
  try {
    const { Global } = await import('./global');
    await Global.init();
  } catch (err) {
    // Log 未初始化前只能用 console.warn；这里不 throw，让 CLI 继续
    // eslint-disable-next-line no-console
    console.warn(`global:init failed; falling back to process.cwd() — ${err instanceof Error ? err.message : String(err)}`);
  }

  // **第三步**：独立 CLI flag 拦截（必须在 Log.init 之前，便于 --help 走快路径）
  const globalOpts = parseGlobalOptions(args);
  if (args.length === 0 || args[0] === '--help' || args[0] === '-h') {
    renderHelp();
    return;
  }
  if (args[0] === '--version' || args[0] === '-v') {
    process.stdout.write(`${version}\n`);
    return;
  }

  // **第四步**：Log.init（Global.init 已就绪，直接用 Global.Path.log）
  const { Global: GlobalNs } = await import('./global');
  const logDir = GlobalNs.Path.log;
  const isDevelopment = process.env.NODE_ENV === 'development';
  await Log.init({
    logDir,
    print: globalOpts.printLogs,
    dev: globalOpts.debug || isDevelopment,
    level: globalOpts.logLevel,
  });

  // **第五步**：Instance.init(cwd) —— 注入路径
  // 用 then 链：Instance.init resolve 后才执行 runOp，
  // 保证 toolDefinition.execute 内部依赖的 Instance.directory 已被正确注入。
  const cwd = globalOpts.cwd ?? process.cwd();
  const { Instance } = await import('./project/instance');
  const remaining = stripGlobalOptions(args);

  await Instance.init(cwd).then(async () => {
    // **第六步（a）**：bootstrapLanguageModel —— 从 .easbot/easbot.json 读 `model` 声明 language 模型
    // 失败时只 warn（不阻塞 CLI）；日志级别受 --log-level 控制（P2-11）
    await bootstrapLanguageModel({ logLevel: globalOpts.logLevel });

    // **第六步（b）**：通过 toolArgsSchema 校验 argv，调 toolDefinition.execute
    const code = await runOp(remaining);
    if (code !== 0) {
      process.exitCode = code;
    }
  });
}

/**
 * bootstrapLanguageModel —— 声明 language 模型标识，供 `review` / `assess` 的 LLM 评审使用。
 *
 * 参照 @easbot/memory 的独立 CLI 模式（v0.4 `@easbot/llm` 模型层契约）：
 *   1) setAdapterRegistry：把本技能的 Global / Instance 适配给 `@easbot/llm`
 *      （`Config.get()` 需要 global + instance provider）
 *   2) `Llm.ensureInitialized()`：读顶层 `easbot.json` 的 `model` 字段并声明给
 *      `ModelManager`；归一 / 兜底 / 实例化由 `@easbot/llm` 内部闭环
 *   3) 失败时只 warn（CLI 继续），review 会显式报 "language model is not configured"
 */
async function bootstrapLanguageModel(opts: { logLevel: GlobalLogOptions['logLevel'] }): Promise<void> {
  try {
    const [{ setAdapterRegistry }, { Global: GlobalNs }, { Instance: InstanceNs }, { Llm, formatModelRef }] = await Promise.all([
      import('@easbot/llm'),
      import('./global'),
      import('./project/instance'),
      import('./llm'),
    ]);

    setAdapterRegistry({
      config: undefined,
      instance: {
        getDirectory: () => InstanceNs.directory,
        getWorktree: () => InstanceNs.worktree,
      },
      global: {
        home: GlobalNs.Path.home,
        data: GlobalNs.Path.data,
        cache: GlobalNs.Path.cache,
        config: GlobalNs.Path.config,
        state: GlobalNs.Path.state,
        log: GlobalNs.Path.log,
        bin: GlobalNs.Path.bin,
      },
      installation: {
        getVersion: () => getVersion(),
        getChannel: () => 'local',
        getUserAgent: () => `easbot-creation/${getVersion()}`,
      },
    });

    await Llm.ensureInitialized();

    // P2-11：模型注入结果不再用 console.log 无条件输出。
    //   - DEBUG 模式 → 输出到 stderr（开发调试）
    //   - 其他级别 → 完全静默
    if (opts.logLevel === 'DEBUG') {
      process.stderr.write(`[llm] language model: ${formatModelRef(Llm.getLanguage())}\n`);
    }
  } catch (err) {
    // 注入失败不阻塞 CLI：review 走 "language model is not configured" 友好降级（exit 2）
    process.stderr.write(`[llm] bootstrap failed; review will be unavailable — ${err instanceof Error ? err.message : String(err)}\n`);
  }
}

/**
 * 把 CLI argv 通过 toolDefinition.args 的 zod schema 校验并转换，
 * 然后调 toolDefinition.execute(args, ctx)。
 *
 * 关键设计：argv 解析**严格依赖 schema**，而非手工写 flag 列表。
 * 这样 tool.ts 加新 op / 新字段时，CLI 入口不需要改任何代码。
 *
 * 支持两种调用风格：
 *   1) --op <op> --<key> <value> ...      ← 友好 CLI 风格（自动按 schema 转换类型）
 *   2) --args '<json>'                     ← 直接传 JSON 参数（与 LLM tool_call 等价）
 *   3) <op> --<key> <value> ...            ← 第一个非 flag token 作为 op
 */
async function runOp(argv: string[]): Promise<number> {
  if (argv.length === 0) {
    process.stderr.write('Error: missing operation\n');
    return 2;
  }

  const { toolDefinition, toolArgsSchema } = await import('./tool');
  const { Instance } = await import('./project/instance');
  const z = await import('zod');

  // 1) 单遍扫描 argv，提取 op / --args JSON，并识别「真正的 positional op」。
  //
  // 关键：flag 的 value 不是 positional token —— 必须按 schema 跳过 value，
  // 否则 `--op create --requirement "..."` 会把 "create" / "..." 误判为 positional
  // （boolean flag 不消费 value，array/string flag 消费下一个 token）。
  let opFromFlag: string | undefined;
  let jsonArgs: string | undefined;
  const positionalTokens: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (!arg) continue;

    if (arg === '--op') {
      opFromFlag = argv[++i];
    } else if (arg.startsWith('--op=')) {
      opFromFlag = arg.slice('--op='.length);
    } else if (arg === '--args') {
      jsonArgs = argv[++i];
    } else if (arg.startsWith('--args=')) {
      jsonArgs = arg.slice('--args='.length);
    } else if (arg.startsWith('--')) {
      // 其它 flag：按 schema 判定是否消费下一个 token
      const fieldSchema = (toolDefinition.args as Record<string, unknown>)[arg.slice(2)];
      if (fieldSchema) {
        const unwrapped = (fieldSchema as any)._def?.innerType ?? fieldSchema;
        const isBoolean = (unwrapped as any)._def?.typeName === 'ZodBoolean' || unwrapped instanceof z.ZodBoolean;
        if (!isBoolean) {
          const next = argv[i + 1];
          if (next !== undefined && !next.startsWith('--')) i++;
        }
      }
    } else {
      positionalTokens.push(arg);
    }
  }

  // 2) P2-4：互斥检查（--args 与 --op/<op> 互斥 — cli.md §概述 已声明但代码未强制）
  if (jsonArgs !== undefined && (opFromFlag !== undefined || positionalTokens.length > 0)) {
    process.stderr.write('Error: --args is mutually exclusive with --op/<op>\n');
    return 2;
  }
  if (opFromFlag !== undefined && positionalTokens.length > 0) {
    process.stderr.write('Error: --op is mutually exclusive with positional <op>\n');
    return 2;
  }

  // 第一个 positional token 作为 op（友好 CLI 风格）；--args 形态下 op 来自 JSON 的 operation 字段
  const op = opFromFlag ?? positionalTokens[0];
  if (!op && jsonArgs === undefined) {
    process.stderr.write('Error: operation is required (use --op <op> or pass <op> as first arg)\n');
    return 2;
  }

  // 3) 拼装 args：用 tool.ts 暴露的真实可执行 schema 做字段类型转换
  const raw: Record<string, unknown> = { operation: op };

  if (jsonArgs !== undefined) {
    try {
      const parsed = JSON.parse(jsonArgs) as Record<string, unknown>;
      Object.assign(raw, parsed);
    } catch (err) {
      process.stderr.write(`Error: --args is not valid JSON: ${err instanceof Error ? err.message : String(err)}\n`);
      return 2;
    }
  } else {
    // 把 <op> / --op / --args 之外的 --flag 收集出来，按 schema 类型转换
    for (let i = 0; i < argv.length; i++) {
      const tok = argv[i];
      if (!tok?.startsWith('--')) continue;
      // 跳过已识别的 --op / --args
      if (tok === '--op' || tok.startsWith('--op=')) {
        if (tok === '--op') i++;
        continue;
      }
      if (tok === '--args' || tok.startsWith('--args=')) {
        if (tok === '--args') i++;
        continue;
      }
      // 注：op 本身（第一个非 flag token）不带 '--' 前缀，
      // 上面 `if (!tok?.startsWith('--')) continue;` 已保证此处 tok 必带 '--'，
      // 因此不必再 `if (tok === op) continue;`（永真且死代码）

      const key = tok.slice(2);
      const fieldSchema = (toolDefinition.args as Record<string, unknown>)[key];
      if (!fieldSchema) continue; // schema 里没有，跳过

      // boolean 字段：flag 出现即为 true
      // 注意：ZodOptional<ZodBoolean> 包装层也要剥掉再判断
      const unwrapped = (fieldSchema as any)._def?.innerType ?? fieldSchema;
      const typeName = (unwrapped as any)._def?.typeName;
      if (typeName === 'ZodBoolean' || unwrapped instanceof z.ZodBoolean) {
        raw[key] = true;
        continue;
      }

      // array 字段（ZodArray）：flag value 是 CSV，拆成数组
      // 例如 --hints "a,b,c" → ['a','b','c']
      if (typeName === 'ZodArray' || unwrapped instanceof z.ZodArray) {
        const next = argv[i + 1];
        if (next === undefined || next.startsWith('--')) {
          raw[key] = [];
        } else {
          raw[key] = next
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
          i++;
        }
        continue;
      }

      // 其他字段：取下一个 token 作为 value
      const next = argv[i + 1];
      if (next === undefined) {
        raw[key] = true;
      } else {
        raw[key] = next;
        i++;
      }
    }
  }

  // 4) 用 tool.ts 的真实 schema 校验 / 转换（处理 enum、min(10)、array of string 等）
  // 注：toolDefinition.execute 内部用 operationSchema（discriminated union），
  // 这里为了对齐也用同一个 schema，让 TS 在 runOperation 分支里能 narrow 必填字段
  let parsedArgs: Record<string, unknown>;
  try {
    const { operationSchema } = await import('./tool');
    parsedArgs = operationSchema.parse(raw) as Record<string, unknown>;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    process.stderr.write(`Error: invalid arguments: ${msg}\n`);
    return 2;
  }

  // 5) 构造 ToolContext（对齐 host 调用形态）
  const ctx = {
    sessionId: `cli-${Date.now()}`,
    messageId: `msg-${Date.now()}`,
    agent: 'creation-cli',
    directory: Instance.directory,
    worktree: Instance.worktree,
    abort: new AbortController().signal,
    metadata: (_input: { title?: string; metadata?: Record<string, unknown> }): void => {
      // CLI 场景下无外部元数据消费者，no-op
    },
    ask: async (_input: { permission: string; patterns: string[]; always: string[]; metadata: Record<string, unknown> }): Promise<void> => {
      // CLI 场景下无权限系统，no-op（直接放行）
    },
  };

  // 6) 调 toolDefinition.execute —— 与 host / @easbot/llm 注入后行为完全一致
  // 注：@easbot/types 的 ToolDefinition.execute 为必填，无需判空
  try {
    const output = await toolDefinition.execute(parsedArgs, ctx);
    process.stdout.write(`${output}\n`);
    return 0;
  } catch (err) {
    // NamedError（来自 @easbot/utils）携带结构化 data: { code, message, exitCode, ... }
    // 让 CreationError.ReviewFailed 这类错误能精确给出 exit code（用户错误=2，系统错误=3）
    const anyErr = err as { data?: { exitCode?: number; message?: string }; message?: string };
    if (anyErr && typeof anyErr === 'object' && anyErr.data && typeof anyErr.data.exitCode === 'number') {
      const detail = anyErr.data.message ?? anyErr.message ?? String(err);
      const payload = { error: detail, ...anyErr.data };
      process.stderr.write(`${JSON.stringify(payload, null, 2)}\n`);
      return anyErr.data.exitCode;
    }
    const msg = err instanceof Error ? err.message : String(err);
    process.stderr.write(`Error: ${msg}\n`);
    return 1;
  }
}

main()
  .catch((err: unknown) => {
    // eslint-disable-next-line no-console
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    try {
      const { Log } = await import('@easbot/utils');
      const { Instance } = await import('./project/instance');
      await Instance.dispose();
      await Log.close();
    } catch {
      // ignore
    }
    process.exit(process.exitCode ?? 0);
  });
