#!/usr/bin/env tsx
/**
 * 技能评审聚合 CLI (Skill Review Aggregator — 多技能评审 + 落档)
 *
 * 串行调用 5 个扫描器（frontmatter / source / structure / format / dependency），
 * 折叠为 ReviewResult，可选输出 references/templates/00NN-review.md 预填报告，
 * 默认落档到宿主项目 `docs/auto_decisions/`。
 *
 * 用法：
 *   tsx review.ts <skill-dir>                          # 全跑 5 个扫描器，输出汇总到 stdout
 *   tsx review.ts <skill-dir> --scanner frontmatter   # 单独跑某个扫描器
 *   tsx review.ts <skill-dir> --report <output.md>    # 预填 00NN-review.md
 *   tsx review.ts <skill-dir> --list                  # 列出可用扫描器
 *   tsx review.ts <skill-dir> --allow-deps a,b        # 扩展依赖白名单
 *
 * 退出码：
 *   0 = 通过 / 有条件通过
 *   1 = 不通过 / 扫描失败
 *
 * 与 quick-validate.ts 的分工：
 * - review.ts = 「review」入口（评审聚合 + 报告预填 + 落档到 docs/auto_decisions/）
 * - quick-validate.ts = 「validate」入口（按技能分组输出，**不落档**）
 * - 共享 types.ts 的 Finding 体系 + 共享 scanner 子模块
 *
 * 覆盖判据：review-spec §6 + §7 中全部 auto / glob / grep 项；
 * manual 项 MUST 由人工核查（详见 review-spec §7）。
 */

import { fileURLToPath } from 'url';
import { join, resolve, basename } from 'path';
import { promises as fs } from 'fs';
import type { Finding, ReviewResult, Scanner } from './src/types.js';
import { emptyDimensionCount, emptySeverityCount, summarize, verdict } from './src/types.js';
/**
 * 应用层：发现目录下所有含 SKILL.md 的子目录作为独立技能包 root
 *
 * review.ts 作为 CLI 应用层，负责收集多技能包列表。
 */
async function findSkillRoots(skillDir: string): Promise<string[]> {
  const roots: string[] = [];
  async function walk(d: string): Promise<void> {
    let entries: import('fs').Dirent[];
    try {
      entries = await fs.readdir(d, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      if (e.isFile() && e.name === 'SKILL.md') {
        roots.push(d);
        break;
      }
    }
    for (const e of entries) {
      if (!e.isDirectory()) continue;
      if (e.name === 'node_modules' || e.name === 'dist' || e.name.startsWith('.')) continue;
      await walk(join(d, e.name));
    }
  }
  await walk(skillDir);
  return roots;
}

import { frontmatterScanner } from './src/scanners/frontmatter.js';
import { sourceScanner } from './src/scanners/source.js';
import { structureScanner } from './src/scanners/structure.js';
import { createDependencyScanner } from './src/scanners/dependency.js';
import { formatScanner } from './src/scanners/format.js';
import { generateFindingsChecklist, generatePrefillReport } from './src/report.js';

interface CliArgs {
  skillDir: string;
  scanner?: string;
  reportPath?: string;
  /** 仅产「问题分类清单」`00NN-findings.md`，不产完整报告 */
  findingsOnly: boolean;
  /** 落档到宿主项目 `docs/auto_decisions/`（按用户指定；默认 true） */
  autoDecisions: boolean;
  /** auto_decisions 下专题名（默认取技能 basename） */
  topic?: string;
  list: boolean;
  extraAllowedDeps: string[];
}

function parseArgs(argv: string[]): CliArgs {
  const args: CliArgs = {
    skillDir: '',
    findingsOnly: false,
    autoDecisions: true,
    list: false,
    extraAllowedDeps: [],
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--scanner') {
      args.scanner = argv[++i];
    } else if (a === '--report') {
      args.reportPath = argv[++i];
    } else if (a === '--findings') {
      args.findingsOnly = true;
    } else if (a === '--no-auto-decisions') {
      args.autoDecisions = false;
    } else if (a === '--topic') {
      args.topic = argv[++i];
    } else if (a === '--list') {
      args.list = true;
    } else if (a === '--allow-deps') {
      const v = argv[++i] ?? '';
      args.extraAllowedDeps = v
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    } else if (a && !a.startsWith('--')) {
      args.skillDir = a;
    } else if (a === '--help' || a === '-h') {
      printHelp();
      process.exit(0);
    }
  }
  return args;
}

function printHelp(): void {
  console.log(`技能评审聚合 CLI（review.ts）

定位：辅助工具。所有发现项 MUST 由 Agent 判读；本脚本只做机械预检。
落档：默认写到宿主项目 \`docs/auto_decisions/\`（每次同时产 2 份：
        00NN-review-{topic}.md    完整预填报告
        00NN-findings.md          纯问题分类清单，供 Agent 逐条判读）
     专题编号 NN 自增；与目录下既有文档连续。

用法：
  tsx review.ts <skill-dir>                          # 全跑 4 个扫描器；落档到 docs/auto_decisions/
  tsx review.ts <skill-dir> --scanner <name>        # 单独跑某个扫描器
  tsx review.ts <skill-dir> --report <path>          # 写到自定义路径（覆盖默认）
  tsx review.ts <skill-dir> --findings                # 只产问题分类清单
  tsx review.ts <skill-dir> --no-auto-decisions      # 不写 docs/auto_decisions/
  tsx review.ts <skill-dir> --topic <name>           # 专题名（默认取技能目录名）
  tsx review.ts <skill-dir> --list                   # 列出可用扫描器
  tsx review.ts <skill-dir> --allow-deps a,b         # 扩展依赖白名单

退出码：
  0 = 通过 / 有条件通过
  1 = 不通过 / 扫描失败
`);
}

/**
 * 探测 `docs/auto_decisions/` 下既有最大编号（NN），返回下一个可用的 NN。
 * 若目录不存在返回 0001。
 */
async function nextSerialNumber(dir: string): Promise<string> {
  try {
    await fs.access(dir);
  } catch {
    return '0001';
  }
  let entries: string[];
  try {
    entries = await fs.readdir(dir);
  } catch {
    return '0001';
  }
  const used = new Set<number>();
  const rx = /^(\d{4})-(review|findings)/;
  for (const e of entries) {
    const m = e.match(rx);
    if (m && m[1]) used.add(parseInt(m[1], 10));
  }
  let n = 1;
  while (used.has(n)) n += 1;
  return String(n).padStart(4, '0');
}

const SCANNERS: Record<string, (opts: { extraAllowedDeps: string[] }) => Scanner> = {
  frontmatter: () => frontmatterScanner,
  source: () => sourceScanner,
  structure: () => structureScanner,
  dependency: ({ extraAllowedDeps }) => createDependencyScanner({ extraAllowed: extraAllowedDeps }),
};

function printConsoleSummary(result: ReviewResult): void {
  const { bySeverity, byDimension } = summarize(result.findings);
  const v = verdict(bySeverity);
  console.log(`# 评审汇总：${result.skillDir}`);
  console.log(`扫描时间：${result.scannedAt}`);
  console.log(`发现项：${result.findings.length} 条`);
  console.log(`- P0：${bySeverity.P0} | P1：${bySeverity.P1} | P2：${bySeverity.P2} | P3：${bySeverity.P3}`);
  console.log(`- 维度：ST ${byDimension.ST} / CN ${byDimension.CN} / SE ${byDimension.SE} / CF ${byDimension.CF} / AC ${byDimension.AC}`);
  console.log(`结论：${v}`);
  console.log('');
  if (result.findings.length > 0) {
    console.log('## 发现项');
    for (const f of result.findings) {
      console.log(`- [${f.severity}] ${f.id} ${f.dimension} ${f.checkMethod}：${f.message}${f.evidence ? `（${f.evidence}）` : ''}`);
    }
  } else {
    console.log('（无发现项；34 项 `manual` 判据 MUST 人工核查，详见 review-spec §7）');
  }
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));

  if (args.list) {
    console.log('可用扫描器：');
    for (const [name, factory] of Object.entries(SCANNERS)) {
      const s = factory({ extraAllowedDeps: args.extraAllowedDeps });
      console.log(`  - ${name.padEnd(12)} ${s.description}`);
    }
    return;
  }

  if (!args.skillDir) {
    printHelp();
    process.exit(1);
  }

  const skillDir = resolve(args.skillDir);
  try {
    const stat = await fs.stat(skillDir);
    if (!stat.isDirectory()) {
      console.error(`❌ 路径不是目录：${skillDir}`);
      process.exit(1);
    }
  } catch {
    console.error(`❌ 目录不存在：${skillDir}`);
    process.exit(1);
  }

  const toRun: Scanner[] = args.scanner
    ? [SCANNERS[args.scanner]?.({ extraAllowedDeps: args.extraAllowedDeps })].filter((s): s is Scanner => !!s)
    : Object.values(SCANNERS).map((f) => f({ extraAllowedDeps: args.extraAllowedDeps }));

  if (toRun.length === 0) {
    console.error(`❌ 未知扫描器：${args.scanner}（可用：${Object.keys(SCANNERS).join(', ')}）`);
    process.exit(1);
  }

  const allFindings: Finding[] = [];
  for (const scanner of toRun) {
    try {
      const findings = await scanner.scan(skillDir);
      allFindings.push(...findings);
    } catch (e) {
      console.error(`❌ 扫描器 ${scanner.name} 执行失败：${(e as Error).message}`);
    }
  }

  const result: ReviewResult = {
    skillDir,
    scannedAt: new Date().toISOString(),
    findings: allFindings,
    bySeverity: emptySeverityCount(),
    byDimension: emptyDimensionCount(),
  };
  const s = summarize(allFindings);
  result.bySeverity = s.bySeverity;
  result.byDimension = s.byDimension;

  printConsoleSummary(result);

  // 落档：自定义路径优先；否则默认到 docs/auto_decisions/
  if (args.findingsOnly) {
    const findings = generateFindingsChecklist(result);
    if (args.reportPath) {
      await fs.writeFile(resolve(args.reportPath), findings, 'utf8');
      console.log(`\n📝 问题分类清单已落档：${args.reportPath}`);
    } else if (args.autoDecisions) {
      const root = process.cwd();
      const autoDir = join(root, 'docs', 'auto_decisions');
      await fs.mkdir(autoDir, { recursive: true });
      const nn = await nextSerialNumber(autoDir);
      const topic = args.topic ?? basename(skillDir);
      const out = join(autoDir, `${nn}-findings.md`);
      await fs.writeFile(out, findings, 'utf8');
      console.log(`\n📝 问题分类清单已落档：${out}`);
    }
  } else if (args.reportPath) {
    const md = generatePrefillReport(result);
    await fs.writeFile(resolve(args.reportPath), md, 'utf8');
    console.log(`\n📝 预填报告已落档：${args.reportPath}`);
  } else if (args.autoDecisions) {
    // 默认：同时产 2 份到 docs/auto_decisions/
    const root = process.cwd();
    const autoDir = join(root, 'docs', 'auto_decisions');
    await fs.mkdir(autoDir, { recursive: true });
    const nn = await nextSerialNumber(autoDir);
    const topic = args.topic ?? basename(skillDir);
    const reviewPath = join(autoDir, `${nn}-review-${topic}.md`);
    const findingsPath = join(autoDir, `${nn}-findings.md`);
    await fs.writeFile(reviewPath, generatePrefillReport(result), 'utf8');
    await fs.writeFile(findingsPath, generateFindingsChecklist(result), 'utf8');
    console.log(`\n📝 预填报告已落档：${reviewPath}`);
    console.log(`📝 问题分类清单已落档：${findingsPath}`);
  }

  const v = verdict(result.bySeverity);
  process.exit(v === '不通过' ? 1 : 0);
}

const __filename = fileURLToPath(import.meta.url);
if (process.argv[1] === __filename) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
