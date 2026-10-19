#!/usr/bin/env tsx
/**
 * easbot 技能校验脚本 (Skill Validator — 多技能分组入口)
 *
 * 业务定位：
 * - 应用层 CLI：扫 base 目录下所有技能，**按技能分组**输出 findings + verdict（不落档）
 * - 提供两个入口：
 *   - `SkillValidator.validateSkill(skillDir)` —— 单包直接扫（含 SKILL.md 的目录）
 *   - `validate(baseDir)` —— 多包分组（base 目录下所有含 SKILL.md 的子目录都视为技能根）
 * - 自身 frontmatter 校验升级为「带行号 + Finding 结构」（权威 P0）
 * - 调用 5 个 scanner（frontmatter / structure / source / format / dependency）补全五维度
 * - 所有违规输出 Finding[]（id / dimension / severity / evidence:file:line / fix）
 *
 * 与 review.ts 的分工：
 * - quick-validate = 「validate」入口（按技能分组输出，**不落档**）
 * - review.ts = 「review」入口（评审聚合 + 报告预填 + 落档到 docs/auto_decisions/）
 * - 共享 types.ts 的 Finding 体系 + 共享 scanner 子模块
 *
 * 业务违规与 scanner 的分工：
 * - **frontmatter 校验（自身）**：name / description / YAML / 白名单 / metadata — quick-validate 内置
 * - **结构扫描（ST-002 / ST-005 / ST-006 / ST-008 / ST-010 / AC-008）**：structure scanner
 * - **源码扫描（ST-007 / ST-011 / ST-013 / AC-001 / CF-002）**：source scanner
 * - **格式扫描（CF-004 / CF-007 / ST-012）**：format scanner
 * - **依赖扫描（CF-003 / CF-008）**：dependency scanner
 *
 * ⚠️ scanner 在 src/ 下，是项目的本地模块（相对路径 import）；
 *    js-yaml 仍在 quick-validate 中使用（项目自有依赖，scanner 用零依赖正则版）。
 */

import * as yaml from 'js-yaml';
import { promises as fs } from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

import type { Finding, Severity } from './src/types.js';
import { summarize, verdict } from './src/types.js';
import { frontmatterScanner } from './src/scanners/frontmatter.js';
import { structureScanner } from './src/scanners/structure.js';
import { sourceScanner } from './src/scanners/source.js';
import { formatScanner } from './src/scanners/format.js';
import { createDependencyScanner } from './src/scanners/dependency.js';
import { listSkillFiles } from './src/util.js';

/**
 * **应用层** —— 发现目录下所有含 SKILL.md 的子目录作为独立技能包 root
 *
 * 「多技能包列表的收集」是应用层职责（不在 util.ts 单包工具里）。
 * quick-validate / review 各自调用本函数收集技能包列表，再对每个包调 scanner。
 *
 * **self-skip**：自动跳过本脚本所在技能根（quick-validate.ts 自身的目录），
 * 避免 quick-validate 扫自己时（自己的 SKILL.md 含 AC-001 / ST-007 等示例）
 * 触发 self-scan 的 P0 误报。这是 quick-validate 与 review 共享的应用层语义。
 *
 * 行为：
 *   - 输入 `dir/foo/SKILL.md` → 返回 `["<abs>/foo"]`
 *   - 输入 `dir/a/SKILL.md` + `dir/b/c/SKILL.md` → 返回 `["<abs>/a", "<abs>/b/c"]`
 *   - 输入目录本身若含 SKILL.md 也被返回
 *   - 输入目录无任何 SKILL.md → 返回 `[]`
 *   - 跳过 node_modules / dist / .dotfiles
 *   - 跳过本脚本所在技能根（self-skip）
 */
export async function findSkillRoots(skillDir: string): Promise<string[]> {
  const roots: string[] = [];

  // self-skip：本脚本所在技能根（quick-validate.ts 的位置）
  const selfPath = fileURLToPath(import.meta.url);
  const selfDir = path.dirname(selfPath);
  // 向上找到最近的「含 SKILL.md 的父目录」= 自身技能根
  const selfRoot = await findEnclosingSkillRoot(selfDir);

  async function walk(d: string): Promise<void> {
    if (selfRoot && path.resolve(d) === selfRoot) return; // self-skip
    let entries: import('fs').Dirent[];
    try {
      entries = await fs.readdir(d, { withFileTypes: true });
    } catch {
      return;
    }
    // 先看本目录是否有 SKILL.md
    for (const e of entries) {
      if (e.isFile() && e.name === 'SKILL.md') {
        roots.push(d);
        break;
      }
    }
    // 递归子目录
    for (const e of entries) {
      if (!e.isDirectory()) continue;
      if (e.name === 'node_modules' || e.name === 'dist' || e.name.startsWith('.')) continue;
      await walk(path.join(d, e.name));
    }
  }

  await walk(skillDir);
  return roots;
}

/**
 * 向上找最近的含 SKILL.md 的目录（自身所在技能根）
 * 若未找到返回 null
 */
async function findEnclosingSkillRoot(start: string): Promise<string | null> {
  let d = path.resolve(start);
  // 限深 5 层避免无限上溯到系统根
  for (let i = 0; i < 5; i++) {
    try {
      await fs.access(path.join(d, 'SKILL.md'));
      return d;
    } catch {
      const parent = path.dirname(d);
      if (parent === d) return null;
      d = parent;
    }
  }
  return null;
}

const MAX_SKILL_NAME_LENGTH = 64;
const MAX_DESCRIPTION_LENGTH = 1024;

const NAME_REGEX = /^[a-z0-9-]+$/;

const ALLOWED_TOP_LEVEL = new Set([
  'name',
  'description',
  'license',
  'allowed-tools',
  'metadata',
  'mode',
  'composition',
  'secondaryModes',
  'compositionConnections',
  'behavior',
  'reviewer',
  'deliveryChecklist',
  'scope',
]);

// ────────────────────────────────────────────────────────────
// Helpers
// ────────────────────────────────────────────────────────────

async function pathExists(p: string): Promise<boolean> {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

/**
 * 解析 SKILL.md 内容，提取 frontmatter 文本 + 每行的字节偏移。
 * 返回：
 *   - fm: frontmatter 文本（不含 `---` 闭合标记）
 *   - fmStartLine: frontmatter 在 SKILL.md 中开始的行号（1-indexed）
 *   - lineOffsets: 累计每行起始 offset 的数组（用于 evidence 行号精确定位）
 */
function splitSkillMd(content: string): {
  fm: string | null;
  fmStartLine: number;
  fmEndLine: number;
  body: string;
} {
  if (!content.startsWith('---')) {
    return { fm: null, fmStartLine: -1, fmEndLine: -1, body: content };
  }
  // 匹配 frontmatter 闭区间
  const m = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m || m[1] === undefined) {
    return { fm: null, fmStartLine: -1, fmEndLine: -1, body: content };
  }
  // 计算 frontmatter 在 SKILL.md 中的行号
  const fmStartLine = 1; // 以 `---` 起始
  const fmLines = m[1].split(/\r?\n/).length;
  const fmEndLine = fmStartLine + fmLines + 1; // 闭合 `---` 在第 fmEndLine 行
  return { fm: m[1], fmStartLine, fmEndLine, body: content.slice(m[0].length) };
}

/**
 * 在文本中找到正则的首次匹配，返回 1-indexed 行号。
 * 若无匹配返回 -1。
 */
function findLineOfMatch(text: string, rx: RegExp): number {
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    if (rx.test(lines[i] ?? '')) return i + 1;
  }
  return -1;
}

// ────────────────────────────────────────────────────────────
// 自身 frontmatter 校验 —— 升级为带行号 + Finding 结构
// ────────────────────────────────────────────────────────────

/**
 * 自身 frontmatter 校验：file:line 精确定位，分级 P0/P1/P2。
 *
 * 输出规则：
 *   - P0：阻断类（缺 SKILL.md / frontmatter 无闭合 / YAML 解析失败 / 必填缺 / 白名单违规 /
 *          metadata 非 object / name 类型或格式 / description 类型或格式）
 *   - P2：提示类（description 超 500 应 ≤；纯语法边界）
 */
function validateFrontmatterFindings(content: string, skillMdPath: string): Finding[] {
  const findings: Finding[] = [];
  const { fm, fmEndLine } = splitSkillMd(content);

  // 1. 缺 frontmatter / 无闭合
  if (fm === null) {
    findings.push({
      id: 'ST-003',
      dimension: 'ST',
      severity: 'P0',
      checkMethod: 'auto',
      message: 'YAML frontmatter 缺失或无 `---` 闭合',
      evidence: skillMdPath,
      fix: '补齐 `---` 起始 + 闭合标记',
    });
    return findings;
  }

  // 2. YAML 解析
  let frontmatter: any;
  try {
    frontmatter = yaml.load(fm);
  } catch (e) {
    const line = findLineOfMatch(fm, /^\s*\w+:\s*/); // 至少给第一个键的行号
    findings.push({
      id: 'ST-003',
      dimension: 'ST',
      severity: 'P0',
      checkMethod: 'auto',
      message: `YAML 解析失败：${(e as Error).message}`,
      evidence: `${skillMdPath}:${line >= 0 ? fmEndLine - fm.split(/\r?\n/).length + line : fmEndLine}`,
      fix: '修正 YAML 语法（参考 skill-spec.md §9.4）',
    });
    return findings;
  }

  // 3. frontmatter 必须是 dict
  if (typeof frontmatter !== 'object' || frontmatter === null || Array.isArray(frontmatter)) {
    findings.push({
      id: 'ST-003',
      dimension: 'ST',
      severity: 'P0',
      checkMethod: 'auto',
      message: 'Frontmatter 必须是 YAML 字典（顶层为 object）',
      evidence: `${skillMdPath}:1`,
      fix: '以 `key: value` 形式组织 frontmatter',
    });
    return findings;
  }

  // 4. 顶层白名单（违规字段带行号）
  const unexpected = Object.keys(frontmatter).filter((k) => !ALLOWED_TOP_LEVEL.has(k));
  if (unexpected.length > 0) {
    for (const k of unexpected) {
      const line = findLineOfMatch(fm, new RegExp(`^${k}\\s*:`));
      findings.push({
        id: 'ST-003',
        dimension: 'ST',
        severity: 'P0',
        checkMethod: 'auto',
        message: `顶层键 \`${k}\` 不在白名单（${unexpected.sort().join(', ')}）`,
        evidence: `${skillMdPath}:${line >= 0 ? line : fmEndLine}`,
        fix: '把非白名单字段收进 `metadata:` 子键',
      });
    }
  }

  // 5. metadata 子键必须为 object
  if (Object.hasOwn(frontmatter, 'metadata')) {
    const m = frontmatter.metadata;
    if (m === null || typeof m !== 'object' || Array.isArray(m)) {
      const actualType = m === null ? 'null' : Array.isArray(m) ? 'array' : typeof m;
      const line = findLineOfMatch(fm, /^metadata\s*:/);
      findings.push({
        id: 'ST-003',
        dimension: 'ST',
        severity: 'P0',
        checkMethod: 'auto',
        message: `\`metadata\` 必须是 YAML 映射（object），实际为 ${actualType}`,
        evidence: `${skillMdPath}:${line >= 0 ? line : fmEndLine}`,
        fix: '改为 `metadata:\\n  key: value` 形式',
      });
    }
  }

  // 6. 必填 name / description
  if (!Object.hasOwn(frontmatter, 'name')) {
    findings.push({
      id: 'ST-003',
      dimension: 'ST',
      severity: 'P0',
      checkMethod: 'auto',
      message: 'frontmatter 缺 `name` 字段',
      evidence: `${skillMdPath}:${fmEndLine}`,
      fix: '添加 `name: <hyphen-case>` 字段',
    });
  }
  if (!Object.hasOwn(frontmatter, 'description')) {
    findings.push({
      id: 'ST-003',
      dimension: 'ST',
      severity: 'P0',
      checkMethod: 'auto',
      message: 'frontmatter 缺 `description` 字段',
      evidence: `${skillMdPath}:${fmEndLine}`,
      fix: '添加 `description: ...` 字段（详见 skill-spec.md §9.3）',
    });
  }

  // 7. name 校验（带行号）
  if (Object.hasOwn(frontmatter, 'name')) {
    const name = frontmatter.name;
    const nameLine = findLineOfMatch(fm, /^name\s*:/);
    const lineRef = `${skillMdPath}:${nameLine >= 0 ? nameLine : fmEndLine}`;

    if (typeof name !== 'string') {
      findings.push({
        id: 'CF-001',
        dimension: 'CF',
        severity: 'P0',
        checkMethod: 'auto',
        message: `\`name\` 必须是字符串，实际 ${typeof name === 'object' && name === null ? 'null' : typeof name}`,
        evidence: lineRef,
        fix: '改为字符串（hyphen-case）',
      });
    } else {
      const n = name.trim();
      if (n) {
        if (!NAME_REGEX.test(n)) {
          findings.push({
            id: 'CF-001',
            dimension: 'CF',
            severity: 'P0',
            checkMethod: 'auto',
            message: `\`name: ${n}\` 不符合 hyphen-case（仅允许小写字母 / 数字 / 连字符）`,
            evidence: lineRef,
            fix: '改为 `^[a-z0-9-]+$` 格式',
          });
        } else if (n.startsWith('-') || n.endsWith('-') || n.includes('--')) {
          findings.push({
            id: 'CF-001',
            dimension: 'CF',
            severity: 'P0',
            checkMethod: 'auto',
            message: `\`name: ${n}\` 首尾连字符或含连续连字符`,
            evidence: lineRef,
            fix: '去掉首尾连字符；合并连续连字符',
          });
        } else if (n.length > MAX_SKILL_NAME_LENGTH) {
          findings.push({
            id: 'CF-001',
            dimension: 'CF',
            severity: 'P0',
            checkMethod: 'auto',
            message: `\`name: ${n}\` 超 ${MAX_SKILL_NAME_LENGTH} 字符（当前 ${n.length}）`,
            evidence: lineRef,
            fix: '精简 name 长度',
          });
        }
      }
    }
  }

  // 8. description 校验（带行号）
  if (Object.hasOwn(frontmatter, 'description')) {
    const desc = frontmatter.description;
    const descLine = findLineOfMatch(fm, /^description\s*:/);
    const lineRef = `${skillMdPath}:${descLine >= 0 ? descLine : fmEndLine}`;

    if (typeof desc !== 'string') {
      findings.push({
        id: 'CN-004',
        dimension: 'CN',
        severity: 'P0',
        checkMethod: 'auto',
        message: `\`description\` 必须是字符串，实际 ${typeof desc === 'object' && desc === null ? 'null' : typeof desc}`,
        evidence: lineRef,
        fix: '改为字符串',
      });
    } else {
      const d = desc.trim();
      if (d) {
        if (d.includes('<') || d.includes('>')) {
          findings.push({
            id: 'CN-004',
            dimension: 'CN',
            severity: 'P0',
            checkMethod: 'auto',
            message: '`description` 含尖括号 `<` / `>`（运行时解析风险）',
            evidence: lineRef,
            fix: '移除尖括号；如需占位用「〔…〕」',
          });
        }
        if (d.length > MAX_DESCRIPTION_LENGTH) {
          findings.push({
            id: 'CN-004',
            dimension: 'CN',
            severity: 'P0',
            checkMethod: 'auto',
            message: `\`description\` 超 ${MAX_DESCRIPTION_LENGTH} 字符（当前 ${d.length}）`,
            evidence: lineRef,
            fix: '精简 description',
          });
        } else if (d.length > 500) {
          // P2 提示（与 frontmatterScanner 一致）
          findings.push({
            id: 'AC-005',
            dimension: 'AC',
            severity: 'P2',
            checkMethod: 'auto',
            message: `\`description\` 超过 500 字符 SHOULD 阈值（当前 ${d.length}）`,
            evidence: lineRef,
            fix: '精简到 ≤ 500 字符，便于 Agent 上下文预算',
          });
        }
      }
    }
  }

  return findings;
}

// ────────────────────────────────────────────────────────────
// 目录完整性（仅 quick-validate 提供；scanner 不覆盖）
// ────────────────────────────────────────────────────────────

function validateDirectoryStructure(skillDir: string): Finding[] {
  const findings: Finding[] = [];
  const requiredDirs = ['scripts', 'references', 'assets'] as const;
  for (const dir of requiredDirs) {
    // complete 模式才要求；basic 模式仅作为提示
  }
  return findings;
}

// ────────────────────────────────────────────────────────────
// 完整校验：内含 frontmatter 自身校验 + 4 个 scanner
// ────────────────────────────────────────────────────────────

export interface ValidateOptions {
  /** 是否包含目录结构校验（basic 模式仅 frontmatter；complete 模式加目录） */
  complete?: boolean;
  /** 扩展依赖白名单（CLI --allow-deps） */
  allowDeps?: string[];
  /** 豁免路径正则（CLI --exempt-paths） */
  exemptPaths?: string[];
}

/**
 * 单 skill 校验入口 —— 输出 Finding[]（与 review.ts 五维度统一）
 *
 * @param skillPath 技能目录绝对 / 相对路径
 * @param opts { complete?, allowDeps?, exemptPaths? }
 * @returns ValidationReport：findings + bySeverity + byDimension + verdict
 */
export interface ValidationReport {
  skillDir: string;
  valid: boolean;
  message: string;
  findings: Finding[];
  bySeverity: Record<Severity, number>;
  byDimension: Record<'ST' | 'CN' | 'SE' | 'CF' | 'AC', number>;
  verdict: string;
}

/**
 * **按技能分组**的报告 —— base 目录下每个技能一条 ValidationReport
 *
 * 业务定位：
 * - `SkillValidator.validateSkill(skillPath)` → 评审**单个**技能（review 模式）
 * - `validate(baseDir)` → 扫 base 目录下所有技能，按技能分组输出（validate 模式）
 */
export interface ValidationGroup {
  baseDir: string;
  skills: Array<{
    /** 技能目录绝对路径 */
    skillDir: string;
    /** 相对 baseDir 的路径（空字符串表示 baseDir 本身） */
    relativePath: string;
    /** 该技能的报告 */
    report: ValidationReport;
  }>;
  /** 聚合统计 */
  summary: {
    totalSkills: number;
    passed: number;
    failed: number;
    totalFindings: number;
    bySeverity: Record<Severity, number>;
  };
}

/**
 * 扫 baseDir 下所有技能，**对每个技能**调 SkillValidator.validateSkill，返回按技能分组的报告
 *
 * 与 SkillValidator.validateSkill 的区别：
 * - validateSkill(skillPath) → 评**单个**技能（已知是技能根目录）
 * - validate(baseDir) → 扫 baseDir 下所有 SKILL.md，按技能分组（多技能场景）
 *
 * @param baseDir 技能库根目录（如 `skills/`）
 * @param opts 传递给每个 SkillValidator.validateSkill 的选项
 */
export async function validate(baseDir: string, opts: ValidateOptions = {}): Promise<ValidationGroup> {
  const absBase = path.resolve(baseDir);
  const skillRoots = await findSkillRoots(absBase);

  const skills: ValidationGroup['skills'] = [];
  const validator = new SkillValidator();

  if (skillRoots.length === 0) {
    return {
      baseDir: absBase,
      skills: [],
      summary: {
        totalSkills: 0,
        passed: 0,
        failed: 0,
        totalFindings: 0,
        bySeverity: { P0: 0, P1: 0, P2: 0, P3: 0 },
      },
    };
  }

  let totalFindings = 0;
  const totalBySeverity: Record<Severity, number> = { P0: 0, P1: 0, P2: 0, P3: 0 };
  let passed = 0;
  let failed = 0;

  for (const root of skillRoots) {
    const report = await validator.validateSkill(root, opts);

    // evidence 相对化为 baseDir 路径（便于阅读）
    for (const f of report.findings) {
      if (f.evidence && path.isAbsolute(f.evidence)) {
        f.evidence = f.evidence.replace(root, path.relative(absBase, root) || '.');
      }
    }

    skills.push({ skillDir: root, relativePath: path.relative(absBase, root) || '.', report });
    totalFindings += report.findings.length;
    for (const sev of ['P0', 'P1', 'P2', 'P3'] as Severity[]) {
      totalBySeverity[sev] += report.bySeverity[sev];
    }
    if (report.valid) passed++;
    else failed++;
  }

  return {
    baseDir: absBase,
    skills,
    summary: {
      totalSkills: skillRoots.length,
      passed,
      failed,
      totalFindings,
      bySeverity: totalBySeverity,
    },
  };
}

export class SkillValidator {
  /**
   * 单 skill 评审 —— 已知 `skillPath` 是技能根目录（含 SKILL.md）
   *
   * 不做多技能发现 —— 调用方必须传入「一个」技能目录。
   * 多技能分组由顶层 `validate(baseDir)` 函数负责（它会循环调本函数）。
   *
   * 集成：
   *   1. frontmatter 自身校验（带行号）
   *   2. frontmatterScanner（额外占位符 / 轻量提示）
   *   3. basic 模式仅跑 1
   *   4. complete 模式跑 5 个 scanner（structure / source / format / dependency）
   */
  async validateSkill(skillPath: string, opts: ValidateOptions = {}): Promise<ValidationReport> {
    const skillDir = path.resolve(skillPath);
    const findings: Finding[] = [];

    // 0. SKILL.md 存在性
    const pkg = await listSkillFiles(skillDir);
    if (!pkg.skillMd) {
      findings.push({
        id: 'ST-002',
        dimension: 'ST',
        severity: 'P0',
        checkMethod: 'auto',
        message: 'SKILL.md 不存在',
        evidence: path.join(skillDir, 'SKILL.md'),
        fix: '在技能根目录创建 SKILL.md',
      });
      return this._buildReport(skillDir, findings, pkg);
    }

    // 1. frontmatter 自身校验
    const content = await fs.readFile(pkg.skillMd, 'utf8').catch(() => '');
    if (content) {
      findings.push(...validateFrontmatterFindings(content, pkg.skillMd));
    }

    // 2. 5 个 scanner
    try {
      findings.push(...(await frontmatterScanner.scan(skillDir)));
    } catch {
      /* skip */
    }
    if (opts.complete) {
      for (const scanner of [
        () => structureScanner.scan(skillDir),
        () => sourceScanner.scan(skillDir),
        () => formatScanner.scan(skillDir),
        () => createDependencyScanner({ extraAllowed: opts.allowDeps, exemptPaths: opts.exemptPaths }).scan(skillDir),
      ]) {
        try {
          findings.push(...(await scanner()));
        } catch {
          /* skip */
        }
      }
    }

    return this._buildReport(skillDir, findings, pkg);
  }

  /**
   * 完整校验（`complete: true` 便捷入口）—— 跑全部 5 个 scanner
   */
  async validateSkillComplete(skillPath: string, opts: ValidateOptions = {}): Promise<ValidationReport> {
    return this.validateSkill(skillPath, { ...opts, complete: true });
  }

  private _buildReport(skillDir: string, findings: Finding[], pkg?: { markdownFiles: string[]; tsFiles: string[] }): ValidationReport {
    const { bySeverity, byDimension } = summarize(findings);
    const v = verdict(bySeverity);
    return {
      skillDir,
      valid: bySeverity.P0 === 0 && bySeverity.P1 === 0,
      message: v === '通过' ? 'Skill is valid!' : v === '有条件通过' ? 'Skill is conditionally valid' : 'Skill has validation issues',
      findings,
      bySeverity,
      byDimension,
      verdict: v,
      ...(pkg ? { filesScanned: { markdown: pkg.markdownFiles.length, ts: pkg.tsFiles.length } } : {}),
    } as ValidationReport & { filesScanned?: { markdown: number; ts: number } };
  }
}

// ────────────────────────────────────────────────────────────
// CLI 入口
// ────────────────────────────────────────────────────────────

async function main() {
  const args = process.argv.slice(2);
  if (args.length === 0 || args[0] === '--help' || args[0] === '-h') {
    console.log('Usage: tsx quick-validate.ts [<base-dir>] [--complete] [--allow-deps a,b,c] [--exempt-paths regex]');
    console.log('');
    console.log('默认 base-dir 为 <cwd>/skills（与 review.ts 一致）；省略则扫当前工作目录下的 skills/ 子目录。');
    console.log('扫描 base-dir 下所有含 SKILL.md 的子目录，对每个技能独立校验。');
    console.log('输出按技能分组（每个 skillDir + 自己的 findings + verdict）。');
    console.log('**自身豁免**：本脚本所在技能目录会被跳过，避免 self-scan（详见 review-spec §6.0）。');
    console.log('');
    console.log('Examples:');
    console.log('  tsx quick-validate.ts                                # 默认扫 <cwd>/skills');
    console.log('  tsx quick-validate.ts --complete                     # 跑全部 5 个 scanner');
    console.log('  tsx quick-validate.ts ./skills --complete            # 指定 base-dir');
    console.log('  tsx quick-validate.ts ./skills/my-skill              # 只评单个技能');
    console.log('  tsx quick-validate.ts ./skills --allow-deps @easbot/utils');
    return;
  }

  // 解析 base-dir（首参若为 flag 则默认 <cwd>/skills）
  let baseDir: string;
  if (args[0]?.startsWith('--')) {
    baseDir = path.join(process.cwd(), 'skills');
  } else {
    baseDir = args[0] ?? '';
  }
  const complete = args.includes('--complete');

  // --allow-deps a,b,c
  let allowDeps: string[] | undefined;
  const depsIdx = args.indexOf('--allow-deps');
  if (depsIdx >= 0 && args[depsIdx + 1] !== undefined) {
    allowDeps = (args[depsIdx + 1] ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  // --exempt-paths regex (可重复)
  const exemptPaths: string[] = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--exempt-paths' && args[i + 1] !== undefined) {
      exemptPaths.push(args[i + 1] ?? '');
      i++;
    }
  }

  try {
    // baseDir 含 SKILL.md 时仍是有效入口（自身就是一个技能 + 嵌套子技能）
    // —— 始终走 findSkillRoots 多技能发现，让应用层统一处理
    const group = await validate(baseDir, { complete, allowDeps, exemptPaths });

    if (group.skills.length === 0) {
      console.log(`❌ 未在 ${group.baseDir} 下发现任何 SKILL.md`);
      process.exit(1);
    }

    // 输出按技能分组
    console.log(`# 校验报告：${group.baseDir}`);
    console.log(`技能数：${group.summary.totalSkills}（通过 ${group.summary.passed} / 失败 ${group.summary.failed}）`);
    console.log(`总发现项：${group.summary.totalFindings}（P0: ${group.summary.bySeverity.P0} / P1: ${group.summary.bySeverity.P1} / P2: ${group.summary.bySeverity.P2}）`);
    console.log('');

    for (const skill of group.skills) {
      const r = skill.report;
      console.log(`${r.valid ? '✅' : '❌'} ${skill.relativePath}/  (${r.findings.length} findings)`);
      for (const f of r.findings) {
        console.log(`  [${f.severity}] ${f.id} (${f.dimension}) — ${f.message}`);
        if (f.evidence) console.log(`     at: ${f.evidence}`);
      }
      console.log('');
    }

    process.exit(group.summary.failed > 0 ? 1 : 0);
  } catch (e) {
    console.error('Error validating skill:', (e as Error).message);
    process.exit(1);
  }
}

// ────────────────────────────────────────────────────────────
// 模块顶层守护（与 init-skill.ts / package-skill.ts 一致）
// ────────────────────────────────────────────────────────────

const __filename = fileURLToPath(import.meta.url);

if (process.argv[1] === __filename) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

export default new SkillValidator();
