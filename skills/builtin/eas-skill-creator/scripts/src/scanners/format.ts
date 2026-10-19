#!/usr/bin/env tsx
/**
 * 格式扫描器 (Format Scanner)
 *
 * 覆盖 review-spec §6.7 / §7 中可命令判定的格式 / 占位符作用域项：
 *   - CF-004 行尾 / 缩进（auto；P2，editorconfig 对齐）
 *   - CF-007 markdown 格式一致（auto；P2，需 prettier 调用）
 *   - ST-012 `<cwd>/...` 跨技能误用（auto 简化版；P1）
 *
 * ⚠️ prettier 调用是**可选的** —— 在没有 prettier 的项目里本扫描器 CF-007 自动跳过，
 *    仅 CF-004（行尾）/ ST-012（占位符作用域）仍生效。
 */

import { promises as fs } from 'fs';
import * as path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';
import type { Finding, Scanner } from '../types.js';
import { isExemptedByPrecedingComment, listMarkdownFiles } from '../util.js';

const execFileAsync = promisify(execFile);

/**
 * 行尾检查：扫描所有 .md / .ts 文件，命中 CRLF 行尾 → P2
 * （按规范 §6.0 推荐 LF；CRLF 仅作提示）
 */
function checkLineEndings(content: string): boolean {
  return /\r\n/.test(content);
}

/**
 * ST-012：`<cwd>/...` 仅用于「本技能 ↔ 宿主」；跨技能 MUST 用 http/https。
 *
 * 检测方式：扫描所有 .md 中出现的 `<cwd>/skills/<other-skill>/...` 这种
 * 「`<cwd>` 后立即接 `skills/<x>/`」模式 —— 这是跨技能 `<cwd>` 误用的典型形态。
 */
const CWD_CROSS_SKILL = /<cwd>\/skills\/[a-z][a-z0-9-]*\//i;

/**
 * 异步检测项目根是否有 prettier 二进制（不强制）
 */
async function hasPrettier(skillDir: string): Promise<boolean> {
  try {
    // 优先看项目级 prettier
    await fs.access(path.join(skillDir, '..', '..', 'node_modules', '.bin', 'prettier.cjs'));
    return true;
  } catch {
    try {
      await fs.access(path.join(skillDir, 'node_modules', '.bin', 'prettier.cjs'));
      return true;
    } catch {
      return false;
    }
  }
}

export const formatScanner: Scanner = {
  name: 'format',
  description: '扫描 markdown 行尾 / 占位符作用域（<cwd> 跨技能误用）/ prettier 一致性',
  async scan(skillDir: string): Promise<Finding[]> {
    const findings: Finding[] = [];
    const files = await listMarkdownFiles(skillDir);

    // CF-004：行尾（CRLF）
    for (const file of files) {
      try {
        const content = await fs.readFile(file, 'utf8');
        if (checkLineEndings(content)) {
          findings.push({
            id: 'CF-004',
            dimension: 'CF',
            severity: 'P2',
            checkMethod: 'auto',
            message: '文件含 CRLF 行尾（推荐 LF）',
            evidence: `${path.relative(skillDir, file)}`,
            fix: '用 LF 行尾（git config core.autocrlf false）',
          });
        }
      } catch {
        /* skip */
      }
    }

    // ST-012：<cwd>/skills/<x>/... 跨技能误用
    for (const file of files) {
      let content: string;
      try {
        content = await fs.readFile(file, 'utf8');
      } catch {
        continue;
      }
      const lines = content.split(/\r?\n/);
      for (let i = 0; i < lines.length; i++) {
        const l = lines[i] ?? '';
        if (!CWD_CROSS_SKILL.test(l)) continue;
        if (isExemptedByPrecedingComment(file, content, i + 1)) continue;
        findings.push({
          id: 'ST-012',
          dimension: 'ST',
          severity: 'P1',
          checkMethod: 'auto',
          message: '`<cwd>/...` 跨技能误用（<cwd> 仅限本技能 ↔ 宿主，跨技能必须用 http/https）',
          evidence: `${path.relative(skillDir, file)}:${i + 1}`,
          fix: '改 `https://github.com/<org>/<repo>/blob/...` 链接',
        });
        break; // 每文件只报一处
      }
    }

    // CF-007：prettier 格式一致（可选 — 没 prettier 时跳过）
    if (await hasPrettier(skillDir)) {
      for (const file of files) {
        const rel = path.relative(skillDir, file);
        try {
          await execFileAsync('npx', ['prettier', '--check', file], {
            cwd: skillDir,
            timeout: 30_000,
          });
        } catch (e) {
          // prettier 退出码非 0 = 格式差异
          findings.push({
            id: 'CF-007',
            dimension: 'CF',
            severity: 'P2',
            checkMethod: 'auto',
            message: 'markdown 格式与 prettier 不一致',
            evidence: rel,
            fix: '跑 `prettier --write` 后复核语义未被破坏',
          });
        }
      }
    }

    return findings;
  },
};

export default formatScanner;
