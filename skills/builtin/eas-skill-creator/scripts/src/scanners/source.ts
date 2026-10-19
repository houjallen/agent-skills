#!/usr/bin/env tsx
/**
 * 源码扫描器 (Source Scanner)
 *
 * 覆盖 review-spec §6.3 / §6.8 / §6.4 全部可命令判定的引用安全 / 宿主耦合 / 代码块 / @ 引用项：
 *   - ST-007 @ 路径引用（P0；§6.3）
 *   - AC-001 skills/<cat>/<n>/scripts/ 硬编码路径（P0；§6.3）
 *   - ST-011 file:// 协议 / ../.. 越界 / 裸绝对路径（P0；§6.8.3）
 *   - ST-013 宿主耦合：AGENTS.md §N / 宿主目录约定 / 项目名（P0；§6.8.4）
 *   - CF-002 代码块语言标记（P1；§6.4）
 *
 * 自检豁免：教学展示块（紧邻 HTML 注释声明）+ `<cwd>` / `<skillPath>` 等占位符 + 模板目录
 * ——与 review-spec §6.0 自检豁免五类一致。
 */

import { promises as fs } from 'fs';
import * as path from 'path';
import type { Finding, Scanner } from '../types.js';
import { isExemptedByPrecedingComment, isInTemplateDir, listMarkdownFiles, looksLikePlaceholder } from '../util.js';

interface Hit {
  file: string;
  line: number;
  text: string;
}

function findHits(content: string, file: string, regex: RegExp): Hit[] {
  const out: Hit[] = [];
  const lines = content.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i] ?? '';
    if (regex.test(l)) {
      out.push({ file, line: i + 1, text: l });
    }
  }
  return out;
}

export const sourceScanner: Scanner = {
  name: 'source',
  description: '扫描 .md 文件中的引用安全 / 宿主耦合 / @ 引用 / 代码块语言标记',
  async scan(skillDir: string): Promise<Finding[]> {
    const findings: Finding[] = [];
    const files = await listMarkdownFiles(skillDir);
    const inTemplate = (f: string) => isInTemplateDir(f);

    // §6.3 @ 路径引用
    const AT_REF = /@[a-zA-Z0-9_-]+\//;
    // §6.3 硬编码 scripts 路径
    const HARDCODED_SCRIPT = /skills\/[a-z]+\/[a-z-]+\/scripts\//;
    // §6.8.3 file:// 协议
    const FILE_PROTO = /\]\(file:\/\//;
    // §6.8.3 ../.. 越界
    const PARENT_TRAV = /\]\(\.\.\/\.\./;
    // §6.8.3 裸绝对路径
    const BARE_ABS_WIN = /\]\([A-Za-z]:\\/;
    const BARE_ABS_UNIX = /\]\(\/(?:home|Users|tmp|var|opt|usr)\//;
    // §6.8.4 宿主章节号 / 文件名 + 章节号
    const HOST_SECTION = /AGENTS\.md\s*§\d|§\d{1,2}\.\d/;
    // §6.4 无语言标记代码块起始行（用游标法识别起始/闭合，不再用单行正则）

    for (const file of files) {
      let content: string;
      try {
        content = await fs.readFile(file, 'utf8');
      } catch {
        continue;
      }

      // ST-007：@ 路径引用
      for (const h of findHits(content, file, AT_REF)) {
        if (isExemptedByPrecedingComment(file, content, h.line)) continue;
        findings.push({
          id: 'ST-007',
          dimension: 'ST',
          severity: 'P0',
          checkMethod: 'auto',
          message: '`@` 前缀引用（非标准 Markdown）',
          evidence: `${path.relative(skillDir, h.file)}:${h.line}`,
          fix: '改为标准 Markdown 相对链接 `[x](references/x.md)`',
        });
      }

      // AC-001：硬编码 scripts 路径
      for (const h of findHits(content, file, HARDCODED_SCRIPT)) {
        if (isExemptedByPrecedingComment(file, content, h.line)) continue;
        if (looksLikePlaceholder(h.text)) continue;
        if (inTemplate(file)) continue;
        findings.push({
          id: 'AC-001',
          dimension: 'AC',
          severity: 'P0',
          checkMethod: 'auto',
          message: '硬编码 `skills/<cat>/<n>/scripts/` 路径',
          evidence: `${path.relative(skillDir, h.file)}:${h.line}`,
          fix: '改 `scripts/xxx.ts` 或 `<skillPath>/scripts/xxx.ts`',
        });
      }

      // ST-011：file:// / ../.. / 裸绝对路径
      for (const h of findHits(content, file, FILE_PROTO)) {
        if (isExemptedByPrecedingComment(file, content, h.line)) continue;
        findings.push({
          id: 'ST-011',
          dimension: 'ST',
          severity: 'P0',
          checkMethod: 'auto',
          message: '使用 `file://` 协议（绝对路径泄漏 + 换机失效）',
          evidence: `${path.relative(skillDir, h.file)}:${h.line}`,
          fix: '改相对路径；白名单外跨项目引用改 `<cwd>/...` 表述',
        });
      }
      for (const h of findHits(content, file, PARENT_TRAV)) {
        if (isExemptedByPrecedingComment(file, content, h.line)) continue;
        if (inTemplate(file)) continue;
        findings.push({
          id: 'ST-011',
          dimension: 'ST',
          severity: 'P0',
          checkMethod: 'auto',
          message: '`../..` 越界相对路径（破坏技能自包含性）',
          evidence: `${path.relative(skillDir, h.file)}:${h.line}`,
          fix: '改 `<skillPath>` 占位符或 `<cwd>/...` 表述',
        });
      }
      for (const h of findHits(content, file, BARE_ABS_WIN)) {
        if (isExemptedByPrecedingComment(file, content, h.line)) continue;
        if (looksLikePlaceholder(h.text)) continue;
        findings.push({
          id: 'ST-011',
          dimension: 'ST',
          severity: 'P0',
          checkMethod: 'auto',
          message: 'Windows 裸绝对路径（换机失效 + 泄漏主机信息）',
          evidence: `${path.relative(skillDir, h.file)}:${h.line}`,
          fix: '改相对路径或 `<cwd>/...` 占位符',
        });
      }
      for (const h of findHits(content, file, BARE_ABS_UNIX)) {
        if (isExemptedByPrecedingComment(file, content, h.line)) continue;
        if (looksLikePlaceholder(h.text)) continue;
        findings.push({
          id: 'ST-011',
          dimension: 'ST',
          severity: 'P0',
          checkMethod: 'auto',
          message: 'Unix 裸绝对路径',
          evidence: `${path.relative(skillDir, h.file)}:${h.line}`,
          fix: '改相对路径或 `<cwd>/...` 占位符',
        });
      }

      // ST-013：宿主耦合（章节号 / 项目名）
      // 排除：自身文件内引用（如 `[skill-spec.md §4.3]` / `[review-spec.md §8.1]`）——
      // 这些是技能内部引用，合法。ST-013 判定见 review-spec §6.8.4。
      for (const h of findHits(content, file, HOST_SECTION)) {
        if (isExemptedByPrecedingComment(file, content, h.line)) continue;
        if (inTemplate(file)) continue;
        // 同行若是自身/同级文件引用（含 `.md` 链接 + 章节号），则视为合法
        // 例：`见 review-spec §6.8.4` / `与 [skill-spec.md §4.3] 一致` / `见 §1.3`（本文件自身）
        // 目录项 ` - [7. 五维度检查清单](#7-五维度检查清单-...)` 也合法（顶部 TOC）
        if (
          /skill-spec\.md|review-spec\.md|workflows\.md|trusted-sources\.md|pattern-type-definition\.md|technique-type-definition\.md|reference-type-definition\.md|script-specification\.md|requirements-gathering\.md|persuasion-principles\.md|progressive-disclosure-patterns\.md|translation-guidelines\.md|design-decisions\.md|requirement-decision-guide\.md|usage-example\.md/.test(
            h.text,
          ) ||
          /见\s*§\d|本节|本规范|本文件|本技能|与\s*\[?[\w-]+\.md\s*§?\d?|^-\s*\[/.test(h.text)
        ) {
          continue;
        }
        findings.push({
          id: 'ST-013',
          dimension: 'ST',
          severity: 'P0',
          checkMethod: 'grep',
          message: '宿主章节号 / 文件名 + 章节号（宿主耦合）',
          evidence: `${path.relative(skillDir, h.file)}:${h.line}`,
          fix: '改为需求自述；需引用宿主文件用 `<cwd>/...` 占位符（见 review-spec §6.8.4）',
        });
      }
      const HOST_PROJECT_NAME = /EASBot agent-skills|本项目（EASBot/;
      for (const h of findHits(content, file, HOST_PROJECT_NAME)) {
        if (isExemptedByPrecedingComment(file, content, h.line)) continue;
        findings.push({
          id: 'ST-013',
          dimension: 'ST',
          severity: 'P0',
          checkMethod: 'grep',
          message: '宿主项目名硬编码（宿主耦合）',
          evidence: `${path.relative(skillDir, h.file)}:${h.line}`,
          fix: '改为「宿主项目」等泛化表述',
        });
      }

      // CF-002：无语言标记代码块
      const lines = content.split(/\r?\n/);
      const relFile = path.relative(skillDir, file);
      // 维护一个「上一个非空代码块起始行」游标，用于正确识别闭合符
      let lastFenceStart = -1;
      const ASCII_ART_RE = /[├└│┌┐┘┤┴┬┼]|──|→|^\s*\|/;
      for (let i = 0; i < lines.length; i++) {
        const l = lines[i] ?? '';
        const trimmed = l.trim();
        if (/^```/.test(trimmed)) {
          if (lastFenceStart === -1) {
            // 起始行：检查是否有语言标记
            if (!/^```[a-zA-Z0-9_-]/.test(trimmed)) {
              // 裸起始：向下查 3 行内是否含 ASCII 艺术字符（树图 / 流程图）
              let hasAsciiArt = false;
              for (let j = i + 1; j <= Math.min(lines.length - 1, i + 3); j++) {
                if (ASCII_ART_RE.test(lines[j] ?? '')) {
                  hasAsciiArt = true;
                  break;
                }
                // 遇到 ``` 闭合符就停
                if (/^```/.test((lines[j] ?? '').trim())) break;
              }
              if (!hasAsciiArt) {
                if (!isExemptedByPrecedingComment(file, content, i + 1)) {
                  findings.push({
                    id: 'CF-002',
                    dimension: 'CF',
                    severity: 'P1',
                    checkMethod: 'auto',
                    message: '代码块无语言标记',
                    evidence: `${relFile}:${i + 1}`,
                    fix: '加语言标记（如 ```bash / ```yaml）；ASCII 树图 / 流程图豁免',
                  });
                }
              }
            }
            lastFenceStart = i;
          } else {
            // 闭合符：重置
            lastFenceStart = -1;
          }
        }
      }
    }

    return findings;
  },
};

export default sourceScanner;
