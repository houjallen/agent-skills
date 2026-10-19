/**
 * frontmatter 扫描器单元测试 (Frontmatter Scanner)
 *
 * 参考规范：temp/easbot/packages/utils/src/bus/__tests__/bus-event.test.ts
 *
 * 覆盖维度：
 * - ST-003 必填字段（name / description）缺失 → P2 提示
 * - ST-003 顶层 13 键白名单（白名单外 → P2 提示）
 * - ST-004 metadata-only 字段（category/version/author/compatibility/tags）在顶层 → P2
 * - CF-001 name 不符合 hyphen-case → P2
 * - CN-004 description 含尖括号 → P0（正则可判，置信度高）
 * - CN-004 description 超 1024 字符 → P2 提示（多行截断可能误报）
 * - AC-005 description 超 500 SHOULD 阈值 → P2
 * - CF-006 占位符残留（[TODO:] / {skill-name} / <YYYY-MM-DD>）→ P1
 * - 教学展示豁免（前置 HTML 注释）→ 不报
 *
 * 注意：本扫描器零外部依赖，用纯文本正则解析 frontmatter；
 * 权威 P0 由宿主 quick-validate 兜底——本扫描器只做 P2 提示。
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as os from 'os';
import * as path from 'path';
import { promises as fs } from 'fs';
import { frontmatterScanner } from '../../skills/builtin/eas-skill-creator/scripts/src/scanners/frontmatter.js';
import type { Finding } from '../../skills/builtin/eas-skill-creator/scripts/src/types.js';

let tmpDir: string;
beforeEach(async () => {
  tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'fm-test-'));
});
afterEach(async () => {
  await fs.rm(tmpDir, { recursive: true, force: true });
});

async function writeSkillMd(content: string): Promise<string> {
  const p = path.join(tmpDir, 'SKILL.md');
  await fs.writeFile(p, content, 'utf8');
  return p;
}

const VALID_FM = `---
name: my-skill
description: A test skill
license: MIT
metadata:
  category: builtin
  version: 1.0.0
  author: tester
  compatibility: node >= 18
  tags: [a, b]
---
# 内容`;

describe('scanners/frontmatter', () => {
  describe('SKILL.md 存在性', () => {
    it('目录无 SKILL.md → ST-003 P0', async () => {
      const findings = await frontmatterScanner.scan(tmpDir);
      const missing = findings.find((f) => f.message.includes('SKILL.md 不存在'));
      expect(missing).toBeDefined();
      expect(missing?.severity).toBe('P0');
    });
  });

  describe('frontmatter 闭合', () => {
    it('缺第二个 --- 闭合 → P0', async () => {
      await writeSkillMd('---\nname: foo\n# 缺闭合');
      const findings = await frontmatterScanner.scan(tmpDir);
      const bad = findings.find((f) => f.message.includes('frontmatter 格式非法'));
      expect(bad).toBeDefined();
      expect(bad?.severity).toBe('P0');
    });

    it('缺第一个 --- 开头 → P0', async () => {
      await writeSkillMd('name: foo\ndescription: x\n---\n# 内容');
      const findings = await frontmatterScanner.scan(tmpDir);
      const bad = findings.find((f) => f.message.includes('frontmatter 格式非法'));
      expect(bad).toBeDefined();
    });
  });

  describe('ST-003 必填字段（提示性 P2）', () => {
    it('缺 name → P2 提示', async () => {
      await writeSkillMd('---\ndescription: x\n---\n# 内容');
      const findings = await frontmatterScanner.scan(tmpDir);
      const f = findings.find((x) => x.id === 'ST-003' && x.message.includes('name'));
      expect(f?.severity).toBe('P2');
    });

    it('缺 description → P2 提示', async () => {
      await writeSkillMd('---\nname: my-skill\n---\n# 内容');
      const findings = await frontmatterScanner.scan(tmpDir);
      const f = findings.find((x) => x.id === 'ST-003' && x.message.includes('description'));
      expect(f?.severity).toBe('P2');
    });

    it('同时缺 name / description → 2 条 P2', async () => {
      await writeSkillMd('---\nlicense: MIT\n---\n# 内容');
      const findings = await frontmatterScanner.scan(tmpDir);
      const st003 = findings.filter((x) => x.id === 'ST-003' && x.severity === 'P2');
      expect(st003).toHaveLength(2);
    });
  });

  describe('ST-003 顶层白名单（提示性 P2）', () => {
    it('顶层含 whitelist 外键 → P2 提示', async () => {
      await writeSkillMd('---\nname: x\ndescription: y\nfoo: bar\n---\n# 内容');
      const findings = await frontmatterScanner.scan(tmpDir);
      const f = findings.find((x) => x.id === 'ST-003' && x.message.includes('白名单外键') && x.message.includes('foo'));
      expect(f?.severity).toBe('P2');
    });

    it('全部 13 键白名单内 → 不报', async () => {
      const fm = [
        'name: my-skill',
        'description: x',
        'license: MIT',
        'allowed-tools: read',
        'metadata:',
        '  category: builtin',
        'mode: reviewer',
        'composition: single',
        'secondaryModes: []',
        'compositionConnections: []',
        'behavior: {}',
        'reviewer:',
        '  checklist:',
        '    filePath: x',
        'deliveryChecklist: []',
        'scope: general',
      ].join('\n');
      await writeSkillMd(`---\n${fm}\n---\n# 内容`);
      const findings = await frontmatterScanner.scan(tmpDir);
      const whitelistViolations = findings.filter((x) => x.id === 'ST-003' && x.message.includes('白名单外键'));
      expect(whitelistViolations).toHaveLength(0);
    });
  });

  describe('ST-004 metadata-only 字段', () => {
    it.each(['category', 'version', 'author', 'compatibility', 'tags'])('%s 在顶层 → P2 提示', async (key) => {
      await writeSkillMd(`---\nname: x\ndescription: y\n${key}: foo\n---\n# 内容`);
      const findings = await frontmatterScanner.scan(tmpDir);
      const f = findings.find((x) => x.id === 'ST-004' && x.message.includes(`\`${key}\``));
      expect(f?.severity).toBe('P2');
    });

    it('compatibility 在 metadata 内 → 不报 ST-004', async () => {
      await writeSkillMd('---\nname: x\ndescription: y\nmetadata:\n  compatibility: node >= 18\n---\n# 内容');
      const findings = await frontmatterScanner.scan(tmpDir);
      const st004 = findings.filter((x) => x.id === 'ST-004');
      expect(st004).toHaveLength(0);
    });
  });

  describe('CF-001 命名规范（提示性 P2）', () => {
    it('含大写 → P2', async () => {
      await writeSkillMd('---\nname: MySkill\ndescription: y\n---\n# 内容');
      const findings = await frontmatterScanner.scan(tmpDir);
      const f = findings.find((x) => x.id === 'CF-001' && x.message.includes('hyphen-case'));
      expect(f?.severity).toBe('P2');
    });

    it('含下划线 → P2', async () => {
      await writeSkillMd('---\nname: my_skill\ndescription: y\n---\n# 内容');
      const findings = await frontmatterScanner.scan(tmpDir);
      const f = findings.find((x) => x.id === 'CF-001' && x.message.includes('hyphen-case'));
      expect(f?.severity).toBe('P2');
    });

    it('首字符为连字符 → P2', async () => {
      await writeSkillMd('---\nname: -bad\ndescription: y\n---\n# 内容');
      const findings = await frontmatterScanner.scan(tmpDir);
      const f = findings.find((x) => x.id === 'CF-001' && x.message.includes('连字符'));
      expect(f?.severity).toBe('P2');
    });

    it('超 64 字符 → P2', async () => {
      const longName = 'a'.repeat(65);
      await writeSkillMd(`---\nname: ${longName}\ndescription: y\n---\n# 内容`);
      const findings = await frontmatterScanner.scan(tmpDir);
      const f = findings.find((x) => x.id === 'CF-001' && x.message.includes('64'));
      expect(f?.severity).toBe('P2');
    });

    it('合法 hyphen-case → 不报', async () => {
      await writeSkillMd('---\nname: my-cool-skill\ndescription: y\n---\n# 内容');
      const findings = await frontmatterScanner.scan(tmpDir);
      const cf001 = findings.filter((x) => x.id === 'CF-001');
      expect(cf001).toHaveLength(0);
    });
  });

  describe('CN-004 description 字符', () => {
    it('description 含尖括号 `<` → P0', async () => {
      await writeSkillMd('---\nname: x\ndescription: a <b> c\n---\n# 内容');
      const findings = await frontmatterScanner.scan(tmpDir);
      const f = findings.find((x) => x.id === 'CN-004' && x.message.includes('尖括号'));
      expect(f?.severity).toBe('P0');
    });

    it('description 含尖括号 `>` → P0', async () => {
      await writeSkillMd('---\nname: x\ndescription: a >b\n---\n# 内容');
      const findings = await frontmatterScanner.scan(tmpDir);
      const f = findings.find((x) => x.id === 'CN-004' && x.message.includes('尖括号'));
      expect(f?.severity).toBe('P0');
    });

    it('description 超 1024 字符 → P2 提示', async () => {
      const long = 'x'.repeat(1100);
      await writeSkillMd(`---\nname: x\ndescription: ${long}\n---\n# 内容`);
      const findings = await frontmatterScanner.scan(tmpDir);
      const f = findings.find((x) => x.id === 'CN-004' && x.message.includes('1024'));
      expect(f?.severity).toBe('P2');
    });

    it('description 在 500~1024 之间 → AC-005 P2', async () => {
      const mid = 'x'.repeat(600);
      await writeSkillMd(`---\nname: x\ndescription: ${mid}\n---\n# 内容`);
      const findings = await frontmatterScanner.scan(tmpDir);
      const f = findings.find((x) => x.id === 'AC-005' && x.message.includes('500'));
      expect(f?.severity).toBe('P2');
    });

    it('description 短 → 不报 AC-005 / CN-004', async () => {
      await writeSkillMd('---\nname: x\ndescription: short\n---\n# 内容');
      const findings = await frontmatterScanner.scan(tmpDir);
      const ac005 = findings.filter((x) => x.id === 'AC-005' || (x.id === 'CN-004' && !x.message.includes('尖括号')));
      expect(ac005).toHaveLength(0);
    });
  });

  describe('CF-006 占位符残留', () => {
    it('[TODO: foo] 残留 → P1', async () => {
      await writeSkillMd('---\nname: x\ndescription: y\n---\n# 内容\n[TODO: 补全这里]');
      const findings = await frontmatterScanner.scan(tmpDir);
      const f = findings.find((x) => x.id === 'CF-006' && x.message.includes('TODO'));
      expect(f?.severity).toBe('P1');
    });

    it('{skill-name} 残留（无教学注释）→ P1', async () => {
      await writeSkillMd('---\nname: x\ndescription: y\n---\n# 内容\n请把 {skill-name} 替换为真实值');
      const findings = await frontmatterScanner.scan(tmpDir);
      const f = findings.find((x) => x.id === 'CF-006' && x.message.includes('placeholder'));
      expect(f?.severity).toBe('P1');
    });

    it('{skill-name} 在教学展示块内 → 不报', async () => {
      await writeSkillMd(['---', 'name: x', 'description: y', '---', '# 内容', '<!-- 以下为模板示例展示 -->', '文件路径：`{skill-name}/SKILL.md`'].join('\n'));
      const findings = await frontmatterScanner.scan(tmpDir);
      const placeholderHits = findings.filter((x) => x.id === 'CF-006' && x.message.includes('placeholder'));
      expect(placeholderHits).toHaveLength(0);
    });

    it('无任何占位符 → 不报', async () => {
      await writeSkillMd(VALID_FM);
      const findings = await frontmatterScanner.scan(tmpDir);
      const cf006 = findings.filter((x) => x.id === 'CF-006');
      expect(cf006).toHaveLength(0);
    });
  });

  describe('完整合法 SKILL.md', () => {
    it('VALID_FM → 0 严重度 ≥ P0 命中（仅 0~N 个 P2 提示）', async () => {
      await writeSkillMd(VALID_FM);
      const findings = await frontmatterScanner.scan(tmpDir);
      const p0 = findings.filter((f: Finding) => f.severity === 'P0');
      // 严格 P0 仅在「缺 SKILL.md / 缺 frontmatter 闭合 / description 含尖括号」时触发
      // VALID_FM 三者都没有 → 0 P0
      expect(p0).toHaveLength(0);
    });
  });
});
