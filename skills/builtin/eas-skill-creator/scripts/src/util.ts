#!/usr/bin/env tsx
/**
 * 扫描器通用工具 (Scanner Utilities)
 *
 * 职责边界（重要）：
 * - 本文件**只**封装「**一个**技能包」内的文件读取 / 豁免识别 / 占位符识别
 * - 「多个技能包列表」的收集**不属于本文件**（是应用层职责，由 validate / review 负责）
 *
 * 提供：
 * - 文本 / 文件读取
 * - 豁免区识别（教学展示块 / 模板文件 / 注释行等）
 * - 占位符识别（`<cwd>` / `<skillPath>` 等不是真绝对路径）
 * - **单个**技能包的文件清单（listSkillFiles，根目录 SKILL.md）
 *
 * 不提供：
 * - 多技能发现（findSkillRoots）—— 在 quick-validate.ts / review.ts 应用层
 */

import { promises as fs } from 'fs';
import * as path from 'path';

export async function readText(p: string): Promise<string> {
  return await fs.readFile(p, 'utf8');
}

/**
 * 递归列出目录下所有 .md 文件（保留旧 API，scanner 内部仍可用）
 */
export async function listMarkdownFiles(dir: string): Promise<string[]> {
  const out: string[] = [];
  async function walk(d: string): Promise<void> {
    let entries: import('fs').Dirent[];
    try {
      entries = await fs.readdir(d, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      const full = path.join(d, e.name);
      if (e.isDirectory()) {
        if (e.name === 'node_modules' || e.name === 'dist' || e.name.startsWith('.')) continue;
        await walk(full);
      } else if (e.isFile() && e.name.endsWith('.md')) {
        out.push(full);
      }
    }
  }
  await walk(dir);
  return out;
}

/**
 * 递归列出目录下所有 .ts 文件（不含 .test.ts / .spec.ts）
 */
export async function listTsFiles(dir: string): Promise<string[]> {
  const out: string[] = [];
  async function walk(d: string): Promise<void> {
    let entries: import('fs').Dirent[];
    try {
      entries = await fs.readdir(d, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      const full = path.join(d, e.name);
      if (e.isDirectory()) {
        if (e.name === 'node_modules' || e.name === 'dist' || e.name.startsWith('.')) continue;
        await walk(full);
      } else if (e.isFile() && e.name.endsWith('.ts')) {
        // 排除测试文件
        if (/\.(test|spec)\.(ts|tsx|jsx)$/.test(e.name)) continue;
        out.push(full);
      }
    }
  }
  await walk(dir);
  return out;
}

/**
 * **单个**技能包的文件清单
 *
 * 「单个技能包」语义：传入 `skillDir` 应是一个**已知是技能根目录**的目录（含 SKILL.md）。
 * 只在该目录**根**匹配 SKILL.md（不递归找嵌套技能 —— 那是应用层职责）。
 *
 * 字段：
 * - skillMd：根目录 SKILL.md 绝对路径；不存在则为 null
 * - markdownFiles：技能包下全部 .md（含 SKILL.md）
 * - tsFiles：技能包下全部 .ts（不含 .test.ts / .spec.ts）
 *
 * 跳过：node_modules / dist / .dotfiles（与 scanner 一致）
 */
export interface SkillPackageFiles {
  /** SKILL.md 绝对路径；不存在则为 null */
  skillMd: string | null;
  /** 技能包下全部 .md（含 SKILL.md）绝对路径 */
  markdownFiles: string[];
  /** 技能包下全部 .ts（含 scripts/ 但不含 .test.ts）绝对路径 */
  tsFiles: string[];
}

export async function listSkillFiles(skillDir: string): Promise<SkillPackageFiles> {
  const markdownFiles: string[] = [];
  const tsFiles: string[] = [];
  let skillMd: string | null = null;

  // 仅在根目录匹配 SKILL.md（单技能包语义）
  try {
    const rootEntries = await fs.readdir(skillDir, { withFileTypes: true });
    for (const e of rootEntries) {
      if (e.isFile() && e.name === 'SKILL.md') {
        skillMd = path.join(skillDir, 'SKILL.md');
        break;
      }
    }
  } catch {
    /* 根目录读失败 → skillMd 保持 null */
  }

  async function walk(d: string): Promise<void> {
    let entries: import('fs').Dirent[];
    try {
      entries = await fs.readdir(d, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      const full = path.join(d, e.name);
      if (e.isDirectory()) {
        if (e.name === 'node_modules' || e.name === 'dist' || e.name.startsWith('.')) continue;
        await walk(full);
        continue;
      }
      if (!e.isFile()) continue;
      if (e.name.endsWith('.md')) {
        markdownFiles.push(full);
        continue;
      }
      if (e.name.endsWith('.ts')) {
        // 排除测试文件
        if (/\.(test|spec)\.(ts|tsx|jsx)$/.test(e.name)) continue;
        tsFiles.push(full);
      }
    }
  }

  await walk(skillDir);
  return { skillMd, markdownFiles, tsFiles };
}

/** 向后兼容：旧 API（保留给 4 个 scanner） */
export async function listAllSkillFiles(skillDir: string): Promise<SkillPackageFiles> {
  return listSkillFiles(skillDir);
}

/**
 * 检查路径是否在「教学展示豁免」内（与 review-spec §6.0 自检豁免五类一致）：
 * 1. 紧邻的上文含 `<!-- ... 反模式 ... 教学展示 ... -->` 注释（prettier-ignore 也算）
 * 2. 路径命中 `references/templates/` 模板目录（模板内占位符是设计的一部分）
 * 3. 路径命中 `<cwd>` / `<skillPath>` / `<skill-dir>` / `<skill-md>` 占位符表述
 * 4. **ASCII 树图 / 流程图**（含 `├──` / `└──` / `→` / `│` 等艺术字符）——常见于
 *    树形结构展示、流程示意；无语言标记的纯文本块按本规范豁免
 *
 * 命中返回行号集合（用于扫描器过滤命中项）
 */
export function isExemptedByPrecedingComment(filePath: string, content: string, matchLine: number): boolean {
  const lines = content.split(/\r?\n/);
  // 向上查 20 行（教学展示块的 HTML 注释常在反模式代码块前 5-20 行）
  for (let i = matchLine - 1; i >= Math.max(0, matchLine - 20); i--) {
    const l = lines[i] ?? '';
    if (l.includes('prettier-ignore') || l.match(/<!--.*(?:禁止|反模式|教学|豁免|禁止写法|为「|规范禁止|展示)/) || /[├└│┌┐┘┤┴┬┼]|──|→|^\s*\|/.test(l)) {
      return true;
    }
  }
  return false;
}

/**
 * 占位符形式（如 `<cwd>/xxx` / `<skillPath>/xxx`）不是真绝对路径，扫描器 MUST NOT 误判
 */
export function looksLikePlaceholder(s: string): boolean {
  return /<cwd>|<skillPath>|<skill-dir>|<skill-md>|<skill-name>|\{skill-name\}|\{topic\}/.test(s);
}

export function isInTemplateDir(filePath: string): boolean {
  // `references/templates/` 下的模板文件（设计的一部分）
  // `assets/` 下的模板文件（与 templates/ 同等）
  return /[/\\]references[/\\]templates[/\\]|[/\\]assets[/\\]/.test(filePath);
}
