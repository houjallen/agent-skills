/**
 * structure 扫描器单元测试 (Structure Scanner)
 *
 * 参考规范：temp/easbot/packages/utils/src/bus/__tests__/bus-event.test.ts
 *
 * 覆盖维度（与 review-spec §6 全局 / §7 ST-002/005/006/008/010/AC-008 对齐）：
 * - ST-002 缺 SKILL.md → P0
 * - ST-005 缺必填章节（概述 / 何时使用 / 快速参考）→ P0
 * - ST-006 含 README.md / CHANGELOG.md → P0
 * - ST-008 SKILL.md ≥ 500 行 → P1
 * - ST-010 reference ≥ 10k 字符且无目录 → P2
 * - AC-008 deliveryChecklist 声明的路径不存在 → P1
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as os from 'os';
import * as path from 'path';
import { promises as fs } from 'fs';
import { structureScanner } from '../../skills/builtin/eas-skill-creator/scripts/src/scanners/structure.js';

let tmpDir: string;
beforeEach(async () => {
  tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'struct-test-'));
});
afterEach(async () => {
  await fs.rm(tmpDir, { recursive: true, force: true });
});

async function writeSkillMd(content: string): Promise<string> {
  const p = path.join(tmpDir, 'SKILL.md');
  await fs.writeFile(p, content, 'utf8');
  return p;
}

async function writeFile(rel: string, content: string): Promise<void> {
  const abs = path.join(tmpDir, rel);
  await fs.mkdir(path.dirname(abs), { recursive: true });
  await fs.writeFile(abs, content, 'utf8');
}

describe('scanners/structure', () => {
  describe('ST-002 SKILL.md 存在性', () => {
    it('缺 SKILL.md → P0', async () => {
      const findings = await structureScanner.scan(tmpDir);
      const f = findings.find((x) => x.id === 'ST-002' && x.message.includes('SKILL.md'));
      expect(f?.severity).toBe('P0');
    });

    it('SKILL.md 存在 → 不报 ST-002 SKILL.md 缺失', async () => {
      await writeSkillMd('# 概述 (Overview)\n# 何时使用 (When to Use)\n# 快速参考 (Quick Reference)\n');
      const findings = await structureScanner.scan(tmpDir);
      const f = findings.find((x) => x.id === 'ST-002' && x.message.includes('缺 SKILL.md'));
      expect(f).toBeUndefined();
    });
  });

  describe('ST-005 必填章节', () => {
    it('缺「概述」章节 → P0', async () => {
      await writeSkillMd('# 何时使用 (When to Use)\n# 快速参考 (Quick Reference)\n');
      const findings = await structureScanner.scan(tmpDir);
      const f = findings.find((x) => x.id === 'ST-005' && x.message.includes('概述'));
      expect(f?.severity).toBe('P0');
    });

    it('缺「何时使用」章节 → P0', async () => {
      await writeSkillMd('# 概述 (Overview)\n# 快速参考 (Quick Reference)\n');
      const findings = await structureScanner.scan(tmpDir);
      const f = findings.find((x) => x.id === 'ST-005' && x.message.includes('何时使用'));
      expect(f?.severity).toBe('P0');
    });

    it('缺「快速参考」章节 → P0', async () => {
      await writeSkillMd('# 概述 (Overview)\n# 何时使用 (When to Use)\n');
      const findings = await structureScanner.scan(tmpDir);
      const f = findings.find((x) => x.id === 'ST-005' && x.message.includes('快速参考'));
      expect(f?.severity).toBe('P0');
    });

    it('三节齐全 → 不报 ST-005', async () => {
      await writeSkillMd('# 概述 (Overview)\n# 何时使用 (When to Use)\n# 快速参考 (Quick Reference)\n');
      const findings = await structureScanner.scan(tmpDir);
      const st005 = findings.filter((x) => x.id === 'ST-005');
      expect(st005).toHaveLength(0);
    });
  });

  describe('ST-006 冗余文档', () => {
    it.each(['README.md', 'INSTALLATION_GUIDE.md', 'CHANGELOG.md', 'QUICK_REFERENCE.md', 'AUTHOR.md'])('含 %s → P0', async (name) => {
      await writeSkillMd('# 概述\n# 何时使用\n# 快速参考\n');
      await writeFile(name, 'redundant');
      const findings = await structureScanner.scan(tmpDir);
      const f = findings.find((x) => x.id === 'ST-006' && x.message.includes(name));
      expect(f?.severity).toBe('P0');
    });

    it('无冗余文档 → 不报', async () => {
      await writeSkillMd('# 概述\n# 何时使用\n# 快速参考\n');
      const findings = await structureScanner.scan(tmpDir);
      const st006 = findings.filter((x) => x.id === 'ST-006');
      expect(st006).toHaveLength(0);
    });
  });

  describe('ST-008 主入口体量', () => {
    it('< 500 行 → 不报', async () => {
      await writeSkillMd('# 概述\n# 何时使用\n# 快速参考\n' + 'x\n'.repeat(100));
      const findings = await structureScanner.scan(tmpDir);
      const st008 = findings.filter((x) => x.id === 'ST-008');
      expect(st008).toHaveLength(0);
    });

    it('≥ 500 行 → P1', async () => {
      const content = '# 概述\n# 何时使用\n# 快速参考\n' + 'x\n'.repeat(500);
      await writeSkillMd(content);
      const findings = await structureScanner.scan(tmpDir);
      const f = findings.find((x) => x.id === 'ST-008' && x.message.includes('500'));
      expect(f?.severity).toBe('P1');
    });
  });

  describe('ST-010 reference 体量', () => {
    it('reference < 10k 字符 → 不报', async () => {
      await writeSkillMd('# 概述\n# 何时使用\n# 快速参考\n');
      await writeFile('references/spec.md', 'x'.repeat(5000));
      const findings = await structureScanner.scan(tmpDir);
      const st010 = findings.filter((x) => x.id === 'ST-010');
      expect(st010).toHaveLength(0);
    });

    it('reference ≥ 10k 字符 + 无目录 → P2', async () => {
      await writeSkillMd('# 概述\n# 何时使用\n# 快速参考\n');
      await writeFile('references/spec.md', 'x'.repeat(11_000));
      const findings = await structureScanner.scan(tmpDir);
      const f = findings.find((x) => x.id === 'ST-010' && x.message.includes('10k'));
      expect(f?.severity).toBe('P2');
    });

    it('reference ≥ 10k 字符 + 顶部有目录 → 不报', async () => {
      await writeSkillMd('# 概述\n# 何时使用\n# 快速参考\n');
      await writeFile('references/spec.md', '## 目录 (Table of Contents)\n\n- 1. x\n- 2. y\n' + 'x'.repeat(11_000));
      const findings = await structureScanner.scan(tmpDir);
      const st010 = findings.filter((x) => x.id === 'ST-010');
      expect(st010).toHaveLength(0);
    });
  });

  describe('scripts 目录检查', () => {
    it('SKILL.md 引用本技能 scripts/xxx.ts + 目录不存在 → P1', async () => {
      await writeSkillMd('# 概述\n# 何时使用\n# 快速参考\n运行：`scripts/init.ts`');
      const findings = await structureScanner.scan(tmpDir);
      const f = findings.find((x) => x.id === 'ST-002' && x.message.includes('scripts/'));
      expect(f?.severity).toBe('P1');
    });

    it('SKILL.md 引用本技能 scripts/xxx.ts + 目录存在 → 不报', async () => {
      await writeSkillMd('# 概述\n# 何时使用\n# 快速参考\n运行：`scripts/init.ts`');
      await writeFile('scripts/init.ts', '');
      const findings = await structureScanner.scan(tmpDir);
      const f = findings.find((x) => x.id === 'ST-002' && x.message.includes('scripts/'));
      expect(f).toBeUndefined();
    });

    it('跨技能引用（如 `eas-skill-creator/scripts/...`）→ 不触发（目录不存在时也不报）', async () => {
      await writeSkillMd('# 概述\n# 何时使用\n# 快速参考\n参考：`eas-skill-creator/scripts/init-skill.ts`');
      const findings = await structureScanner.scan(tmpDir);
      const f = findings.find((x) => x.id === 'ST-002' && x.message.includes('scripts/'));
      expect(f).toBeUndefined();
    });
  });
});
