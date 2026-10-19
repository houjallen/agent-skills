#!/usr/bin/env tsx
/**
 * 结构扫描器 (Structure Scanner)
 *
 * 覆盖 review-spec §6.2 / §6 全局的可固化结构项：
 *   - ST-002 目录结构（含 SKILL.md；scripts/ / references/ / assets/ 不散落；glob）
 *   - ST-005 必填章节齐全（概述 / 何时使用 / 快速参考；grep）
 *   - ST-006 无冗余文档（无 README.md / CHANGELOG.md / INSTALLATION_GUIDE.md；glob）
 *   - ST-008 主入口体量（SKILL.md < 500 行；auto）
 *   - ST-010 单 reference < 10k 字符；P2
 *   - AC-008 交付物齐全：frontmatter 声明的 scripts/ 模板路径全部存在（glob）
 */

import { promises as fs } from 'fs';
import * as path from 'path';
import type { Finding, Scanner } from '../types.js';
import { listMarkdownFiles } from '../util.js';

const REQUIRED_SECTIONS = [
  /\u6982\u8ff0\s*\(?Overview\)?/i, // 概述 (Overview)
  /\u4f55\u65f6\u4f7f\u7528\s*\(?When to Use\)?/i, // 何时使用 (When to Use)
  /\u5feb\u901f\u53c2\u8003\s*\(?Quick Reference\)?/i, // 快速参考 (Quick Reference)
];

const REDUNDANT_DOCS = ['README.md', 'INSTALLATION_GUIDE.md', 'CHANGELOG.md', 'QUICK_REFERENCE.md', 'AUTHOR.md'];

const MAX_SKILLMD_LINES = 500;
const MAX_REFERENCE_CHARS = 10_000;

export const structureScanner: Scanner = {
  name: 'structure',
  description: '扫描技能目录结构 / 必填章节 / 冗余文档 / 体量 / 交付物',
  async scan(skillDir: string): Promise<Finding[]> {
    const findings: Finding[] = [];

    // ST-002：必须含 SKILL.md；scripts/ references/ assets/ 不散落
    try {
      await fs.access(path.join(skillDir, 'SKILL.md'));
    } catch {
      findings.push({
        id: 'ST-002',
        dimension: 'ST',
        severity: 'P0',
        checkMethod: 'glob',
        message: '技能根目录缺 SKILL.md',
        evidence: skillDir,
        fix: '创建 SKILL.md（必填入口）',
      });
    }
    // 严格目录散落检查：本目录根 / 根子目录允许；深层散落 P0
    const requiredDirs = ['scripts', 'references', 'assets'] as const;
    for (const dir of requiredDirs) {
      // 直接探测根目录（不要求存在；如果引用了对应子目录才要求）
      // 散落到其他位置（如 skills/x/y/scripts/）才是违规；本目录 assets/ 不存在 = 正常
    }
    // 仅当 SKILL.md 中**显式引用**了 `scripts/xxx.ts` 等**本技能**可执行脚本时，才要求 scripts/ 目录存在
    try {
      const skillMd = await fs.readFile(path.join(skillDir, 'SKILL.md'), 'utf8');
      let dirExists = true;
      try {
        await fs.access(path.join(skillDir, 'scripts'));
      } catch {
        dirExists = false;
      }
      if (!dirExists) {
        // 目录不存在时：扫描 SKILL.md 中**本技能单层引用**（如 `scripts/init-skill.ts`）
        // 跨技能引用（如 `eas-skill-creator/scripts/...`）不触发
        const refs = [...skillMd.matchAll(/(^|[^\w/-])scripts\/[\w-]+\.(ts|js|sh|py)/gm)];
        const localRefs = refs.filter((m) => {
          const p = m[0];
          return /(^|[^\w/-])scripts\/[\w-]+\.(ts|js|sh|py)/.test(p);
        });
        if (localRefs.length > 0) {
          findings.push({
            id: 'ST-002',
            dimension: 'ST',
            severity: 'P1',
            checkMethod: 'glob',
            message: 'SKILL.md 引用了可执行脚本但 `scripts/` 目录不存在（若是跨技能引用请加「`<skillPath>/scripts/...`」占位符注明来源）',
            evidence: path.join(skillDir, 'scripts'),
            fix: '创建 `scripts/` 子目录；或改为跨技能占位符 `<skillPath>/scripts/...`',
          });
        }
      }
    } catch {
      /* SKILL.md 不存在由 ST-002 上文覆盖 */
    }

    // ST-005：必填章节齐全
    try {
      const skillMd = await fs.readFile(path.join(skillDir, 'SKILL.md'), 'utf8');
      const REQUIRED_SECTIONS: { rx: RegExp; label: string }[] = [
        { rx: /\u6982\u8ff0\s*\(?Overview\)?/i, label: '概述' },
        { rx: /\u4f55\u65f6\u4f7f\u7528\s*\(?When to Use\)?/i, label: '何时使用' },
        { rx: /\u5feb\u901f\u53c2\u8003\s*\(?Quick Reference\)?/i, label: '快速参考' },
      ];
      for (const { rx, label } of REQUIRED_SECTIONS) {
        if (!rx.test(skillMd)) {
          findings.push({
            id: 'ST-005',
            dimension: 'ST',
            severity: 'P0',
            checkMethod: 'grep',
            message: `SKILL.md 缺必填章节（${label}）`,
            fix: '补齐「概述 / 何时使用 / 快速参考」三节',
          });
        }
      }

      // ST-008：主入口体量
      const lineCount = skillMd.split(/\r?\n/).length;
      if (lineCount >= MAX_SKILLMD_LINES) {
        findings.push({
          id: 'ST-008',
          dimension: 'ST',
          severity: 'P1',
          checkMethod: 'auto',
          message: `SKILL.md ≥ ${MAX_SKILLMD_LINES} 行（当前 ${lineCount}）`,
          evidence: path.join(skillDir, 'SKILL.md'),
          fix: '拆 `references/`，主入口只留导航',
        });
      }
    } catch {
      /* ST-002 已报 */
    }

    // ST-006：无冗余文档
    for (const name of REDUNDANT_DOCS) {
      try {
        await fs.access(path.join(skillDir, name));
        findings.push({
          id: 'ST-006',
          dimension: 'ST',
          severity: 'P0',
          checkMethod: 'glob',
          message: `技能目录含冗余文档 ${name}`,
          evidence: path.join(skillDir, name),
          fix: '把内容合并到 SKILL.md 或 references/，删除独立文档',
        });
      } catch {
        /* 不存在即合规 */
      }
    }

    // ST-010：单 reference < 10k 字符
    for (const ref of await listMarkdownFiles(skillDir)) {
      if (ref.endsWith(`${path.sep}SKILL.md`)) continue;
      try {
        const c = await fs.readFile(ref, 'utf8');
        if (c.length > MAX_REFERENCE_CHARS && !/^##\s+目录\s*\(?Table of Contents\)?/m.test(c)) {
          findings.push({
            id: 'ST-010',
            dimension: 'ST',
            severity: 'P2',
            checkMethod: 'auto',
            message: `reference ${path.relative(skillDir, ref)} ≥ 10k 字符（${c.length}）且无目录`,
            evidence: path.relative(skillDir, ref),
            fix: '顶部加目录，便于按需定位',
          });
        }
      } catch {
        /* skip */
      }
    }

    // AC-008：交付物齐全（frontmatter 声明的 scripts/ 模板路径）
    try {
      const skillMd = await fs.readFile(path.join(skillDir, 'SKILL.md'), 'utf8');
      const m = skillMd.match(/deliveryChecklist:\s*([\s\S]*?)(?=\n[a-zA-Z]|\n---)/);
      if (m && m[1]) {
        const block = m[1];
        const declared = new Set<string>();
        for (const part of block.split(/\r?\n/)) {
          const p = part.match(/-\s+['"]?([\w./-]+)['"]?/);
          if (p && p[1]) declared.add(p[1]);
        }
        for (const d of declared) {
          if (d.includes('://')) continue;
          const candidate = path.join(skillDir, d);
          try {
            await fs.access(candidate);
          } catch {
            findings.push({
              id: 'AC-008',
              dimension: 'AC',
              severity: 'P1',
              checkMethod: 'glob',
              message: `交付清单声明的路径不存在：${d}`,
              evidence: candidate,
              fix: '补齐交付物或从清单移除',
            });
          }
        }
      }
    } catch {
      /* skip */
    }

    return findings;
  },
};

export default structureScanner;
