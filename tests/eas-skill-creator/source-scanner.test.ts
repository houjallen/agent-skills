/**
 * source 扫描器单元测试 (Source Scanner)
 *
 * 参考规范：temp/easbot/packages/utils/src/bus/__tests__/bus-event.test.ts
 *
 * 覆盖维度（与 review-spec §6.3 / §6.4 / §6.8 对齐）：
 * - ST-007 `@` 路径引用 → P0
 * - AC-001 硬编码 `skills/<cat>/<n>/scripts/xxx` → P0
 * - ST-011 `file://` 协议 / `../..` 越界 / 裸绝对路径 → P0
 * - ST-013 宿主耦合：AGENTS.md §N / 章节号 / 宿主项目名硬编码 → P0
 * - CF-002 代码块无语言标记 → P1（ASCII 树图 / 教学展示豁免）
 *
 * 注意：扫描器跳过 references/templates/ 与 assets/。
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as os from 'os';
import * as path from 'path';
import { promises as fs } from 'fs';
import { sourceScanner } from '../../skills/builtin/eas-skill-creator/scripts/src/scanners/source.js';

let tmpDir: string;
beforeEach(async () => {
  tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'src-test-'));
});
afterEach(async () => {
  await fs.rm(tmpDir, { recursive: true, force: true });
});

async function writeMd(rel: string, content: string): Promise<string> {
  const abs = path.join(tmpDir, rel);
  await fs.mkdir(path.dirname(abs), { recursive: true });
  await fs.writeFile(abs, content, 'utf8');
  return abs;
}

const byId = (findings: Awaited<ReturnType<typeof sourceScanner.scan>>, id: string) => findings.filter((f) => f.id === id);

describe('scanners/source', () => {
  describe('ST-007 `@` 路径引用', () => {
    it('`@references/foo.md` → P0', async () => {
      await writeMd('SKILL.md', '# x\n');
      await writeMd('references/spec.md', '请看 [@references/spec.md](@references/spec.md)');
      const findings = await sourceScanner.scan(tmpDir);
      const f = byId(findings, 'ST-007').find((x) => x.message.includes('@'));
      expect(f?.severity).toBe('P0');
    });

    it('在 HTML 注释「反模式教学展示」内 → 不报', async () => {
      await writeMd('SKILL.md', '# x\n');
      await writeMd('references/spec.md', '<!-- 以下代码块为反模式教学展示 -->\n```\n@references/foo.md\n```');
      const findings = await sourceScanner.scan(tmpDir);
      const hits = byId(findings, 'ST-007');
      expect(hits).toHaveLength(0);
    });
  });

  describe('AC-001 硬编码 scripts 路径', () => {
    it('`skills/builtin/foo/scripts/x.ts` → P0', async () => {
      await writeMd('SKILL.md', '# x\n');
      await writeMd('references/spec.md', '运行：\n```bash\nnpx tsx skills/builtin/foo/scripts/x.ts\n```');
      const findings = await sourceScanner.scan(tmpDir);
      const f = byId(findings, 'AC-001').find((x) => x.message.includes('硬编码'));
      expect(f?.severity).toBe('P0');
    });

    it('本技能 `scripts/xxx.ts` 单层引用（合法）→ 不报 AC-001', async () => {
      await writeMd('SKILL.md', '# x\n');
      await writeMd('references/spec.md', '运行：\n`scripts/init-skill.ts`');
      const findings = await sourceScanner.scan(tmpDir);
      const hits = byId(findings, 'AC-001');
      expect(hits).toHaveLength(0);
    });

    it('跨技能 `eas-skill-creator/scripts/xxx.ts` 引用 → 不报 AC-001', async () => {
      await writeMd('SKILL.md', '# x\n');
      await writeMd('references/spec.md', '其他技能：\n`eas-skill-creator/scripts/quick-validate.ts`');
      const findings = await sourceScanner.scan(tmpDir);
      const hits = byId(findings, 'AC-001');
      expect(hits).toHaveLength(0);
    });
  });

  describe('ST-011 引用安全', () => {
    it('`file://` 协议 → P0', async () => {
      await writeMd('SKILL.md', '# x\n');
      await writeMd('references/spec.md', '看 [这里](file:///C:/abs/x.md)');
      const findings = await sourceScanner.scan(tmpDir);
      const f = byId(findings, 'ST-011').find((x) => x.message.includes('file://'));
      expect(f?.severity).toBe('P0');
    });

    it('`../..` 越界相对路径 → P0', async () => {
      await writeMd('SKILL.md', '# x\n');
      await writeMd('references/spec.md', '看 [它](../../other-skill/x.md)');
      const findings = await sourceScanner.scan(tmpDir);
      const f = byId(findings, 'ST-011').find((x) => x.message.includes('越界'));
      expect(f?.severity).toBe('P0');
    });

    it('Windows 裸绝对路径 → P0', async () => {
      await writeMd('SKILL.md', '# x\n');
      await writeMd('references/spec.md', '看 [它](C:\\abs\\x.md)');
      const findings = await sourceScanner.scan(tmpDir);
      const f = byId(findings, 'ST-011').find((x) => x.message.includes('Windows'));
      expect(f?.severity).toBe('P0');
    });

    it('Unix 裸绝对路径 /home/foo → P0', async () => {
      await writeMd('SKILL.md', '# x\n');
      await writeMd('references/spec.md', '看 [它](/home/user/x.md)');
      const findings = await sourceScanner.scan(tmpDir);
      const f = byId(findings, 'ST-011').find((x) => x.message.includes('Unix'));
      expect(f?.severity).toBe('P0');
    });

    it('相对路径 `[x](references/x.md)` → 不报', async () => {
      await writeMd('SKILL.md', '# x\n');
      await writeMd('references/spec.md', '看 [x](references/x.md)');
      const findings = await sourceScanner.scan(tmpDir);
      const hits = byId(findings, 'ST-011');
      expect(hits).toHaveLength(0);
    });

    it('http/https 外链 → 不报', async () => {
      await writeMd('SKILL.md', '# x\n');
      await writeMd('references/spec.md', '看 [x](https://example.com/x.md)');
      const findings = await sourceScanner.scan(tmpDir);
      const hits = byId(findings, 'ST-011');
      expect(hits).toHaveLength(0);
    });
  });

  describe('ST-013 宿主耦合', () => {
    it('`AGENTS.md §N` 引用 → P0', async () => {
      await writeMd('SKILL.md', '# x\n');
      await writeMd('references/spec.md', '见 AGENTS.md §14.5 规则');
      const findings = await sourceScanner.scan(tmpDir);
      const f = byId(findings, 'ST-013').find((x) => x.message.includes('章节号'));
      expect(f?.severity).toBe('P0');
    });

    it('自身文件内引用（如 `skill-spec.md §4.3`）→ 不报', async () => {
      await writeMd('SKILL.md', '# x\n');
      await writeMd('references/spec.md', '见 [skill-spec.md §4.3](skill-spec.md) 一致');
      const findings = await sourceScanner.scan(tmpDir);
      const hits = byId(findings, 'ST-013');
      expect(hits).toHaveLength(0);
    });

    it('目录项 ` - [7. 五维度](#...)` → 不报', async () => {
      await writeMd('SKILL.md', '# x\n');
      await writeMd('references/spec.md', '- [5. 输入检查](#5)\n- [6. 预检](#6)');
      const findings = await sourceScanner.scan(tmpDir);
      const hits = byId(findings, 'ST-013');
      expect(hits).toHaveLength(0);
    });

    it('`本项目（EASBot agent-skills）` → P0', async () => {
      await writeMd('SKILL.md', '# x\n');
      await writeMd('references/spec.md', '本项目（EASBot agent-skills）使用 ...');
      const findings = await sourceScanner.scan(tmpDir);
      const f = byId(findings, 'ST-013').find((x) => x.message.includes('项目名'));
      expect(f?.severity).toBe('P0');
    });
  });

  describe('CF-002 代码块无语言标记', () => {
    it('纯裸代码块 → P1', async () => {
      await writeMd('SKILL.md', '# x\n');
      await writeMd('references/spec.md', '```\nnpm install\nnpm test\n```');
      const findings = await sourceScanner.scan(tmpDir);
      const f = byId(findings, 'CF-002').find((x) => x.message.includes('无语言标记'));
      expect(f?.severity).toBe('P1');
    });

    it('有语言标记 ```bash → 不报', async () => {
      await writeMd('SKILL.md', '# x\n');
      await writeMd('references/spec.md', '```bash\nnpm install\n```');
      const findings = await sourceScanner.scan(tmpDir);
      const hits = byId(findings, 'CF-002');
      expect(hits).toHaveLength(0);
    });

    it('ASCII 树图（`├──`） → 不报（豁免）', async () => {
      await writeMd('SKILL.md', '# x\n');
      await writeMd('references/spec.md', '```\n├── a.ts\n├── b.ts\n```');
      const findings = await sourceScanner.scan(tmpDir);
      const hits = byId(findings, 'CF-002');
      expect(hits).toHaveLength(0);
    });

    it('ASCII 树图前缀为 `src/` → 不报（向下 3 行内含 `├──`）', async () => {
      // 代码块第一行是 `src/`（普通文字），紧邻下一行含 `├──` 仍豁免
      await writeMd('SKILL.md', '# x\n');
      await writeMd('references/spec.md', '```\nsrc/\n├── a.ts\n├── b.ts\n```');
      const findings = await sourceScanner.scan(tmpDir);
      const hits = byId(findings, 'CF-002');
      expect(hits).toHaveLength(0);
    });

    it('ASCII 流程图（`→`） → 不报（豁免）', async () => {
      await writeMd('SKILL.md', '# x\n');
      await writeMd('references/spec.md', '```\nA → B → C → 完成\n```');
      const findings = await sourceScanner.scan(tmpDir);
      const hits = byId(findings, 'CF-002');
      expect(hits).toHaveLength(0);
    });
  });

  describe('嵌套代码块闭合', () => {
    it('外层 ```bash 包裹的内层 ``` 是闭合符 → 不报 CF-002', async () => {
      await writeMd('SKILL.md', '# x\n');
      await writeMd('references/spec.md', '```bash\n# 命令\ninner-text\n```\n更多内容');
      const findings = await sourceScanner.scan(tmpDir);
      const hits = byId(findings, 'CF-002');
      expect(hits).toHaveLength(0);
    });
  });

  describe('模板目录豁免', () => {
    it('references/templates/ 下的占位符 → 不报 ST-013', async () => {
      await writeMd('SKILL.md', '# x\n');
      await writeMd('references/templates/tpl.md', '见 AGENTS.md §14.5');
      const findings = await sourceScanner.scan(tmpDir);
      const hits = byId(findings, 'ST-013');
      expect(hits).toHaveLength(0);
    });

    it('assets/ 下的占位符 → 不报 ST-013', async () => {
      await writeMd('SKILL.md', '# x\n');
      await writeMd('assets/tpl.md', '见 AGENTS.md §14.5');
      const findings = await sourceScanner.scan(tmpDir);
      const hits = byId(findings, 'ST-013');
      expect(hits).toHaveLength(0);
    });
  });
});
