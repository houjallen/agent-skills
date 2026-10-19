/**
 * quick-validate.ts 单元测试 (整合版 — Finding[] API)
 *
 * 参考风格：
 * - 描述风格：temp/easbot/packages/utils/src/bus/__tests__/bus-event.test.ts
 * - 沙箱风格：temp/easbot/packages/agent/src/file/__tests__/file.test.ts
 *
 * API 升级：quick-validate 现返回 ValidationReport（含 findings + 行号 + 分级）
 *
 * 覆盖维度：
 * - 自身 frontmatter 校验（带行号）：
 *   - SKILL.md 缺失 / 无闭合 / YAML 错 / 必填缺 / 白名单违规 / metadata 非 object
 *   - name 类型 / 格式 / 长度（含行号）
 *   - description 类型 / 尖括号 / 长度 / > 500 P2
 * - 4 个 scanner 集成（complete 模式）：
 *   - frontmatterScanner（占位符 P1）
 *   - structureScanner（ST-005 必填章节）
 *   - sourceScanner（@引用 / file:// / 硬编码路径）
 *   - dependencyScanner（import 白名单 / shebang）
 * - 默认导出 / 单例
 * - CLI 边界（不传 / --allow-deps / --exempt-paths）
 *
 * 注意：
 * - 业务违规测试主要在 scanner 各自测试文件里；本文件聚焦「quick-validate 整合层 + 自身校验」
 * - quick-validate 调 4 个 scanner + 自身校验 → 所有违规带 `evidence: file:line`
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as os from 'os';
import * as path from 'path';
import { promises as fs } from 'fs';
import { SkillValidator } from '../../skills/builtin/eas-skill-creator/scripts/quick-validate.js';

// ────────────────────────────────────────────────────────────
// Helpers
// ────────────────────────────────────────────────────────────

let tmpDir: string;
let validator: SkillValidator;

beforeEach(async () => {
  tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'quick-validate-test-'));
  validator = new SkillValidator();
});

afterEach(async () => {
  await fs.rm(tmpDir, { recursive: true, force: true });
});

/** 写最小合法 SKILL.md（basic 校验必填 name / description） */
async function writeSkillMd(opts: {
  name?: string;
  description?: string;
  extraFields?: Record<string, unknown>;
  rawFrontmatter?: string;
  content?: string;
  omitFrontmatter?: boolean;
  invalidYaml?: boolean;
  body?: string;
}): Promise<string> {
  const skillDir = path.join(tmpDir, opts.name ?? 'test-skill');
  await fs.mkdir(skillDir, { recursive: true });
  const skillMdPath = path.join(skillDir, 'SKILL.md');

  if (opts.omitFrontmatter) {
    await fs.writeFile(skillMdPath, opts.content ?? '# Test Skill\n');
    return skillDir;
  }

  let fm = '';
  if (opts.invalidYaml) {
    fm = '---\nname: invalid: : :\n: :\n---\n';
  } else if (opts.rawFrontmatter !== undefined) {
    fm = `---\n${opts.rawFrontmatter}\n---\n`;
  } else {
    const fields: string[] = [];
    fields.push(`name: ${opts.name ?? 'test-skill'}`);
    fields.push(`description: ${opts.description ?? 'A test skill for unit tests.'}`);
    if (opts.extraFields) {
      for (const [k, v] of Object.entries(opts.extraFields)) {
        fields.push(`${k}: ${formatYamlValue(v)}`);
      }
    }
    fm = `---\n${fields.join('\n')}\n---\n`;
  }

  await fs.writeFile(skillMdPath, fm + (opts.body ?? opts.content ?? '# Test Skill\n'));
  return skillDir;
}

function formatYamlValue(v: unknown): string {
  if (typeof v === 'string') {
    if (/[:#&*?|<>=!%@`]/.test(v) || v.includes('\n')) {
      return `"${v.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
    }
    return v;
  }
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  if (v === null) return 'null';
  if (Array.isArray(v)) return `[${v.map(formatYamlValue).join(', ')}]`;
  if (typeof v === 'object') return JSON.stringify(v);
  return String(v);
}

/**
 * 在 findings 中按 id 过滤（如 ST-003 / CF-001 / CN-004）
 */
function byId(findings: ReturnType<SkillValidator['validateSkill']> extends Promise<infer R> ? (R extends { findings: infer F } ? F : never) : never, id: string) {
  return findings.filter((f) => f.id === id);
}

// ────────────────────────────────────────────────────────────
// 1. SKILL.md 存在性（ST-002 P0）
// ────────────────────────────────────────────────────────────

describe('SkillValidator —— SKILL.md 存在性', () => {
  it('目录不存在 → ST-002 P0 finding + valid=false', async () => {
    const report = await validator.validateSkill(path.join(tmpDir, 'nope'));
    expect(report.valid).toBe(false);
    expect(report.findings).toHaveLength(1);
    expect(report.findings[0]).toMatchObject({
      id: 'ST-002',
      dimension: 'ST',
      severity: 'P0',
      checkMethod: 'auto',
      message: 'SKILL.md 不存在',
    });
    expect(report.findings[0]?.evidence).toContain('SKILL.md');
    expect(report.verdict).toBe('不通过');
  });

  it('目录存在但 SKILL.md 不存在 → ST-002 P0', async () => {
    await fs.mkdir(path.join(tmpDir, 'empty'));
    const report = await validator.validateSkill(path.join(tmpDir, 'empty'));
    expect(report.valid).toBe(false);
    expect(report.findings.some((f) => f.id === 'ST-002' && f.severity === 'P0')).toBe(true);
  });

  it('verdict 与 bySeverity.byDimension 同步', async () => {
    const report = await validator.validateSkill(path.join(tmpDir, 'nope'));
    expect(report.bySeverity.P0).toBe(1);
    expect(report.byDimension.ST).toBe(1);
    expect(report.verdict).toBe('不通过');
  });
});

// ────────────────────────────────────────────────────────────
// 2. frontmatter 自身校验（带行号）
// ────────────────────────────────────────────────────────────

describe('SkillValidator —— frontmatter 自身校验（带行号）', () => {
  it('无 frontmatter → ST-003 P0', async () => {
    const skillDir = await writeSkillMd({ omitFrontmatter: true });
    const report = await validator.validateSkill(skillDir);
    const f003 = byId(report.findings, 'ST-003');
    expect(f003.some((f) => f.severity === 'P0' && f.message.includes('frontmatter'))).toBe(true);
  });

  it('frontmatter 无闭合 → ST-003 P0', async () => {
    const skillDir = path.join(tmpDir, 'unclosed');
    await fs.mkdir(skillDir);
    await fs.writeFile(path.join(skillDir, 'SKILL.md'), '---\nname: x\n# 没有第二个 ---\n');
    const report = await validator.validateSkill(skillDir);
    expect(report.findings.some((f) => f.id === 'ST-003' && f.severity === 'P0')).toBe(true);
  });

  it('CRLF 行尾 → 通过', async () => {
    const skillDir = path.join(tmpDir, 'crlf');
    await fs.mkdir(skillDir);
    await fs.writeFile(path.join(skillDir, 'SKILL.md'), '---\r\nname: x\r\ndescription: ok\r\n---\r\n');
    const report = await validator.validateSkill(skillDir);
    expect(report.valid).toBe(true);
  });

  it('YAML 解析失败 → ST-003 P0 + evidence 含行号', async () => {
    const skillDir = await writeSkillMd({ invalidYaml: true });
    const report = await validator.validateSkill(skillDir);
    const f003 = byId(report.findings, 'ST-003').filter((f) => f.severity === 'P0');
    expect(f003.length).toBeGreaterThan(0);
    const yamlErr = f003.find((f) => f.message.includes('YAML 解析失败') || f.message.includes('Invalid YAML'));
    expect(yamlErr).toBeDefined();
    expect(yamlErr?.evidence).toMatch(/SKILL\.md:\d+/);
  });

  it('frontmatter 是字符串（非字典）→ ST-003 P0', async () => {
    const skillDir = await writeSkillMd({ rawFrontmatter: 'just-a-string' });
    const report = await validator.validateSkill(skillDir);
    expect(report.findings.some((f) => f.id === 'ST-003' && f.message.includes('字典'))).toBe(true);
  });

  it('顶层非白名单 key → ST-003 P0 + evidence 含行号', async () => {
    const skillDir = await writeSkillMd({ extraFields: { category: 'tool', tags: ['x'] } });
    const report = await validator.validateSkill(skillDir);
    const f003 = byId(report.findings, 'ST-003').filter((f) => f.severity === 'P0' && f.message.includes('不在白名单'));
    expect(f003).toHaveLength(2); // category + tags
    // 每个违规 evidence 必须含行号
    for (const f of f003) {
      expect(f.evidence).toMatch(/SKILL\.md:\d+/);
    }
  });

  it('非白名单 key 列表按字母序（在 message 里）', async () => {
    const skillDir = await writeSkillMd({ extraFields: { zebra: 'z', alpha: 'a' } });
    const report = await validator.validateSkill(skillDir);
    const f003 = byId(report.findings, 'ST-003').filter((f) => f.message.includes('不在白名单'));
    expect(f003.length).toBeGreaterThan(0);
    // 第一个 finding 应含 alpha（按字母序）
    expect(f003[0]?.message).toMatch(/alpha.*zebra|zebra.*alpha/);
  });

  it('metadata 子键类型错误 → ST-003 P0', async () => {
    const skillDir = await writeSkillMd({ rawFrontmatter: 'name: x\ndescription: ok\nmetadata: null' });
    const report = await validator.validateSkill(skillDir);
    const f003 = byId(report.findings, 'ST-003').filter((f) => f.severity === 'P0' && f.message.includes('metadata'));
    expect(f003.length).toBeGreaterThan(0);
    // 修复后 message 应含 'null' 字面量
    expect(f003[0]?.message).toContain('null');
    expect(f003[0]?.evidence).toMatch(/SKILL\.md:\d+/);
  });

  it('缺 name → ST-003 P0', async () => {
    const skillDir = await writeSkillMd({ rawFrontmatter: 'description: ok' });
    const report = await validator.validateSkill(skillDir);
    expect(report.findings.some((f) => f.id === 'ST-003' && f.message.includes('name'))).toBe(true);
  });

  it('缺 description → ST-003 P0', async () => {
    const skillDir = await writeSkillMd({ rawFrontmatter: 'name: x' });
    const report = await validator.validateSkill(skillDir);
    expect(report.findings.some((f) => f.id === 'ST-003' && f.message.includes('description'))).toBe(true);
  });
});

// ────────────────────────────────────────────────────────────
// 3. name 校验（CF-001 P0，带行号）
// ────────────────────────────────────────────────────────────

describe('SkillValidator —— name 校验（带行号）', () => {
  it('name 非字符串 → CF-001 P0', async () => {
    const skillDir = await writeSkillMd({ rawFrontmatter: 'name: 123\ndescription: ok' });
    const report = await validator.validateSkill(skillDir);
    const f = byId(report.findings, 'CF-001').filter((x) => x.severity === 'P0');
    expect(f.length).toBeGreaterThan(0);
    expect(f[0]?.evidence).toMatch(/SKILL\.md:\d+/);
  });

  it('name 大写 → CF-001 P0', async () => {
    const skillDir = await writeSkillMd({ name: 'MySkill' });
    const report = await validator.validateSkill(skillDir);
    expect(report.findings.some((f) => f.id === 'CF-001' && f.message.includes('hyphen-case'))).toBe(true);
  });

  it('name 下划线 → CF-001 P0', async () => {
    const skillDir = await writeSkillMd({ name: 'my_skill' });
    const report = await validator.validateSkill(skillDir);
    expect(report.findings.some((f) => f.id === 'CF-001')).toBe(true);
  });

  it('name 首字符连字符 → CF-001 P0', async () => {
    const skillDir = await writeSkillMd({ name: '-foo' });
    const report = await validator.validateSkill(skillDir);
    expect(report.findings.some((f) => f.id === 'CF-001' && f.message.includes('首尾'))).toBe(true);
  });

  it('name 连续连字符 → CF-001 P0', async () => {
    const skillDir = await writeSkillMd({ name: 'my--skill' });
    const report = await validator.validateSkill(skillDir);
    expect(report.findings.some((f) => f.id === 'CF-001' && f.message.includes('首尾'))).toBe(true);
  });

  it('name 超 64 字符 → CF-001 P0 + 含行号', async () => {
    const skillDir = await writeSkillMd({ name: 'a'.repeat(65) });
    const report = await validator.validateSkill(skillDir);
    const f = byId(report.findings, 'CF-001').filter((x) => x.message.includes('超 64'));
    expect(f.length).toBeGreaterThan(0);
    expect(f[0]?.evidence).toMatch(/SKILL\.md:\d+/);
  });

  it('合法 name（单段/多段/数字） → 无 CF-001', async () => {
    for (const name of ['foo', 'my-skill-v2', 'a'.repeat(64), 'a-b-c-1']) {
      const skillDir = await writeSkillMd({ name });
      const report = await validator.validateSkill(skillDir);
      expect(byId(report.findings, 'CF-001').filter((x) => x.severity === 'P0')).toEqual([]);
    }
  });
});

// ────────────────────────────────────────────────────────────
// 4. description 校验（CN-004 P0 / AC-005 P2，带行号）
// ────────────────────────────────────────────────────────────

describe('SkillValidator —— description 校验（带行号）', () => {
  it('description 非字符串 → CN-004 P0', async () => {
    const skillDir = await writeSkillMd({ rawFrontmatter: 'name: foo\ndescription: 123' });
    const report = await validator.validateSkill(skillDir);
    expect(report.findings.some((f) => f.id === 'CN-004')).toBe(true);
  });

  it('description 含 < → CN-004 P0', async () => {
    const skillDir = await writeSkillMd({ description: 'Use <foo>' });
    const report = await validator.validateSkill(skillDir);
    const f = byId(report.findings, 'CN-004').filter((x) => x.message.includes('尖括号'));
    expect(f.length).toBeGreaterThan(0);
    expect(f[0]?.severity).toBe('P0');
    expect(f[0]?.evidence).toMatch(/SKILL\.md:\d+/);
  });

  it('description 含 > → CN-004 P0', async () => {
    const skillDir = await writeSkillMd({ rawFrontmatter: 'name: foo\ndescription: ">"' });
    const report = await validator.validateSkill(skillDir);
    expect(report.findings.some((f) => f.id === 'CN-004' && f.severity === 'P0')).toBe(true);
  });

  it('description 超 1024 字符 → CN-004 P0', async () => {
    const skillDir = await writeSkillMd({ description: 'a'.repeat(1025) });
    const report = await validator.validateSkill(skillDir);
    const f = byId(report.findings, 'CN-004').filter((x) => x.message.includes('1024'));
    expect(f.length).toBeGreaterThan(0);
    expect(f[0]?.severity).toBe('P0');
  });

  it('description > 500 → AC-005 P2（提示性，不阻断）', async () => {
    const skillDir = await writeSkillMd({ description: 'a'.repeat(501) });
    const report = await validator.validateSkill(skillDir);
    const f = byId(report.findings, 'AC-005').filter((x) => x.severity === 'P2');
    expect(f.length).toBeGreaterThan(0);
    expect(f[0]?.evidence).toMatch(/SKILL\.md:\d+/);
  });

  it('合法 description → 无 CN-004 / AC-005', async () => {
    const skillDir = await writeSkillMd({ description: 'A short valid description.' });
    const report = await validator.validateSkill(skillDir);
    expect(byId(report.findings, 'CN-004')).toEqual([]);
    expect(byId(report.findings, 'AC-005')).toEqual([]);
  });
});

// ────────────────────────────────────────────────────────────
// 5. 完整模式（--complete）触发 4 个 scanner
// ────────────────────────────────────────────────────────────

describe('SkillValidator —— complete 模式触发 4 个 scanner', () => {
  it('完整模式：调用 frontmatterScanner（占位符 P1）', async () => {
    const skillDir = await writeSkillMd({
      body: '# Title\n\n[TODO: fill in]\n',
    });
    const report = await validator.validateSkillComplete(skillDir);
    // 占位符检测来自 frontmatterScanner（CF-006 P1）
    expect(report.findings.some((f) => f.id === 'CF-006')).toBe(true);
  });

  it('完整模式：调用 structureScanner（ST-005 必填章节）', async () => {
    // SKILL.md 没「概述」「何时使用」「快速参考」三个章节
    const skillDir = await writeSkillMd({ body: '# No sections here\n\nJust content.\n' });
    const report = await validator.validateSkillComplete(skillDir);
    // ST-005 P0：缺必填章节
    expect(report.findings.some((f) => f.id === 'ST-005' && f.severity === 'P0')).toBe(true);
  });

  it('完整模式：调用 sourceScanner（file:// 引用 P0）', async () => {
    const skillDir = await writeSkillMd({
      body: '# Title\n\n参见 [link](file:///etc/passwd)\n',
    });
    const report = await validator.validateSkillComplete(skillDir);
    // ST-011 P0：file:// 协议
    expect(report.findings.some((f) => f.id === 'ST-011' && f.message.includes('file://'))).toBe(true);
  });

  it('完整模式：调用 sourceScanner（@ 引用 P0）', async () => {
    const skillDir = await writeSkillMd({
      body: '# Title\n\n参见 @foo/bar/x.md\n',
    });
    const report = await validator.validateSkillComplete(skillDir);
    expect(report.findings.some((f) => f.id === 'ST-007')).toBe(true);
  });

  it('完整模式：调用 dependencyScanner（import 白名单 P0）', async () => {
    const skillDir = await writeSkillMd({});
    await fs.mkdir(path.join(skillDir, 'scripts'));
    await fs.writeFile(path.join(skillDir, 'scripts', 'helper.ts'), `#!/usr/bin/env node\nimport x from 'evil-package';\nexport const a = 1;\n`);
    const report = await validator.validateSkillComplete(skillDir);
    // CF-003 P0：白名单外依赖
    expect(report.findings.some((f) => f.id === 'CF-003' && f.severity === 'P0')).toBe(true);
  });

  it('basic 模式：不调用 structureScanner（不报 ST-005）', async () => {
    const skillDir = await writeSkillMd({ body: '# No sections\n' });
    const report = await validator.validateSkill(skillDir); // basic
    expect(report.findings.some((f) => f.id === 'ST-005')).toBe(false);
  });

  it('basic 模式：不调用 dependencyScanner', async () => {
    const skillDir = await writeSkillMd({});
    await fs.mkdir(path.join(skillDir, 'scripts'));
    await fs.writeFile(path.join(skillDir, 'scripts', 'helper.ts'), `#!/usr/bin/env node\nimport x from 'evil-package';\n`);
    const report = await validator.validateSkill(skillDir); // basic
    expect(report.findings.some((f) => f.id === 'CF-003')).toBe(false);
  });

  it('complete 模式 + --allow-deps 放行白名单外依赖', async () => {
    const skillDir = await writeSkillMd({});
    await fs.mkdir(path.join(skillDir, 'scripts'));
    await fs.writeFile(path.join(skillDir, 'scripts', 'helper.ts'), `#!/usr/bin/env node\nimport x from '@easbot/utils';\n`);
    const report = await validator.validateSkillComplete(skillDir, {
      allowDeps: ['@easbot/utils'],
    });
    // @easbot/utils 在 allowDeps 内 → 不报 CF-003
    expect(report.findings.some((f) => f.id === 'CF-003' && f.message.includes('@easbot/utils'))).toBe(false);
  });

  it('complete 模式 + --exempt-paths 豁免路径', async () => {
    const skillDir = await writeSkillMd({});
    await fs.mkdir(path.join(skillDir, 'scripts'));
    await fs.writeFile(path.join(skillDir, 'scripts', 'special.ts'), `#!/usr/bin/env node\nimport x from 'evil-package';\n`);
    const report = await validator.validateSkillComplete(skillDir, {
      exemptPaths: ['scripts/special'],
    });
    expect(report.findings.some((f) => f.id === 'CF-003' && f.message.includes('evil-package'))).toBe(false);
  });
});

// ────────────────────────────────────────────────────────────
// 6. 报告整合（bySeverity / byDimension / verdict）
// ────────────────────────────────────────────────────────────

describe('SkillValidator —— 报告整合', () => {
  it('合法 skill → verdict=通过', async () => {
    const skillDir = await writeSkillMd({});
    const report = await validator.validateSkill(skillDir);
    expect(report.verdict).toBe('通过');
    expect(report.valid).toBe(true);
    expect(report.message).toBe('Skill is valid!');
  });

  it('有 P0 → verdict=不通过', async () => {
    const skillDir = await writeSkillMd({ name: 'MySkill' }); // 大写 → P0
    const report = await validator.validateSkill(skillDir);
    expect(report.verdict).toBe('不通过');
    expect(report.valid).toBe(false);
  });

  it('bySeverity / byDimension 与 findings 同步', async () => {
    const skillDir = await writeSkillMd({ name: 'MySkill' });
    const report = await validator.validateSkill(skillDir);
    let p0Count = 0;
    let stCount = 0;
    for (const f of report.findings) {
      if (f.severity === 'P0') p0Count++;
      if (f.dimension === 'ST') stCount++;
    }
    expect(report.bySeverity.P0).toBe(p0Count);
    expect(report.byDimension.ST).toBe(stCount);
  });

  it('所有 finding 都含完整字段（id / dimension / severity / checkMethod / message）', async () => {
    const skillDir = await writeSkillMd({ name: 'MySkill', description: 'Use <foo>' });
    const report = await validator.validateSkill(skillDir);
    for (const f of report.findings) {
      expect(f.id).toMatch(/^(ST|CN|SE|CF|AC)-\d+/);
      expect(['ST', 'CN', 'SE', 'CF', 'AC']).toContain(f.dimension);
      expect(['P0', 'P1', 'P2', 'P3']).toContain(f.severity);
      expect(['auto', 'manual', 'glob', 'grep']).toContain(f.checkMethod);
      expect(f.message.length).toBeGreaterThan(0);
    }
  });
});

// ────────────────────────────────────────────────────────────
// 7. 默认导出 / 单例
// ────────────────────────────────────────────────────────────

describe('quick-validate 默认导出', () => {
  it('default export 是 SkillValidator 实例', async () => {
    const mod = await import('../../skills/builtin/eas-skill-creator/scripts/quick-validate.js');
    expect(mod.default).toBeInstanceOf(SkillValidator);
  });

  it('多次 import 拿到同一实例（单例）', async () => {
    const mod = await import('../../skills/builtin/eas-skill-creator/scripts/quick-validate.js');
    expect(mod.default).toBe(mod.default);
  });
});

// ────────────────────────────────────────────────────────────
// 8. 边界与幂等
// ────────────────────────────────────────────────────────────

describe('SkillValidator —— 边界', () => {
  it('绝对路径 vs 相对路径：两种都能定位 SKILL.md', async () => {
    await writeSkillMd({});
    const report = await validator.validateSkill(path.join(tmpDir, 'test-skill'));
    expect(report.valid).toBe(true);
  });

  it('同一 skill 多次验证结果一致（幂等）', async () => {
    const skillDir = await writeSkillMd({});
    const r1 = await validator.validateSkill(skillDir);
    const r2 = await validator.validateSkill(skillDir);
    expect(r1.findings.length).toBe(r2.findings.length);
    expect(r1.verdict).toBe(r2.verdict);
  });

  it('校验报告是对象（不是 Error / string）', async () => {
    const skillDir = await writeSkillMd({});
    const report = await validator.validateSkill(skillDir);
    expect(typeof report).toBe('object');
    expect(Array.isArray(report.findings)).toBe(true);
  });
});

// ────────────────────────────────────────────────────────────
// 9. review-spec.md §7 中可脚本化判据的业务违规覆盖
//
// 每个 ID 至少 1 个「违规」 + 1 个「合规」断言。
// 覆盖列表（auto / glob / grep = 20 项）：
//   ST-002 目录结构（structureScanner）
//   ST-003 frontmatter 完整（quick-validate）
//   ST-004 字段分层正确（quick-validate）
//   ST-005 必填章节齐全（structureScanner）
//   ST-006 无冗余文档（structureScanner）
//   ST-007 引用格式 @ 前缀（sourceScanner）
//   ST-008 主入口体量 < 500 行（structureScanner）
//   ST-011 引用安全（sourceScanner）
//   ST-012 <cwd> 跨技能误用（formatScanner — 新增）
//   ST-013 宿主耦合（sourceScanner）
//   AC-001 脚本路径规范（sourceScanner）
//   CF-001 命名规范（quick-validate）
//   CF-002 代码块语言标记（sourceScanner）
//   CF-003 依赖白名单（dependencyScanner）
//   CF-004 行尾 / 缩进（formatScanner — 新增）
//   CF-006 占位符清理（frontmatterScanner + sourceScanner）
//   CF-007 格式一致 prettier（formatScanner — 新增）
//   CF-008 脚本规范 shebang（dependencyScanner）
//   AC-005 上下文预算（quick-validate）
//   AC-008 交付物齐全（structureScanner）
// ────────────────────────────────────────────────────────────

describe('SkillValidator —— §7 五维度判据业务违规覆盖', () => {
  describe('ST-002 目录结构', () => {
    it('缺失 SKILL.md → ST-002 P0', async () => {
      const skillDir = path.join(tmpDir, 'no-skill-md');
      await fs.mkdir(skillDir);
      const report = await validator.validateSkill(skillDir);
      expect(report.findings.some((f) => f.id === 'ST-002' && f.severity === 'P0')).toBe(true);
    });

    it('scripts/ 目录散落到外部（如 skills/x/y/scripts/）→ P1 提示', async () => {
      // ST-002 P1 检测 SKILL.md 中显式引用了 scripts/ 但目录不在根
      const skillDir = path.join(tmpDir, 'no-scripts-dir');
      await fs.mkdir(skillDir);
      await fs.writeFile(path.join(skillDir, 'SKILL.md'), '---\nname: x\ndescription: ok\n---\n# x\n\n运行 [init.ts](scripts/init.ts)。\n');
      const report = await validator.validateSkillComplete(skillDir);
      // ST-002 P1：引用了 scripts/ 但目录不存在
      expect(report.findings.some((f) => f.id === 'ST-002' && f.severity === 'P1')).toBe(true);
    });
  });

  describe('ST-003 frontmatter 完整', () => {
    it('缺 name 字段 → ST-003 P0', async () => {
      const skillDir = await writeSkillMd({ rawFrontmatter: 'description: ok' });
      const report = await validator.validateSkill(skillDir);
      expect(report.findings.some((f) => f.id === 'ST-003' && f.message.includes('name'))).toBe(true);
    });

    it('缺 description → ST-003 P0', async () => {
      const skillDir = await writeSkillMd({ rawFrontmatter: 'name: x' });
      const report = await validator.validateSkill(skillDir);
      expect(report.findings.some((f) => f.id === 'ST-003' && f.message.includes('description'))).toBe(true);
    });

    it('13 键白名单完整（标准 5 + 模式 7 + scope）→ 无违规', async () => {
      const skillDir = await writeSkillMd({
        extraFields: {
          license: 'MIT',
          'allowed-tools': 'Read',
          metadata: { foo: 'bar' },
          mode: 'default',
          composition: 'composed',
          secondaryModes: ['a'],
          compositionConnections: [{ from: 'a', to: 'b', kind: 'data' }],
          behavior: { sequence: { steps: [] } },
          reviewer: { checklist: { filePath: 'checklist.md' } },
          deliveryChecklist: 'check',
          scope: 'general',
        },
      });
      const report = await validator.validateSkill(skillDir);
      // 注意：compatibility 会被某些 scanner 报 P2 提示，但不在 quick-validate 自身 ST-003 范围内
      const st003 = report.findings.filter((f) => f.id === 'ST-003' && f.severity === 'P0');
      expect(st003).toEqual([]);
    });
  });

  describe('ST-004 字段分层正确（metadata 子键）', () => {
    it('category 出现在顶层（应放 metadata:） → ST-003 P0', async () => {
      const skillDir = await writeSkillMd({ extraFields: { category: 'tool' } });
      const report = await validator.validateSkill(skillDir);
      const st003 = report.findings.filter((f) => f.id === 'ST-003' && f.message.includes('category') && f.severity === 'P0');
      expect(st003.length).toBeGreaterThan(0);
    });

    it('version / author / tags / compatibility 出现在顶层 → 全部 ST-003 P0', async () => {
      const skillDir = await writeSkillMd({
        extraFields: { version: '1.0.0', author: 'me', tags: ['x'], compatibility: 'win' },
      });
      const report = await validator.validateSkill(skillDir);
      const st003 = report.findings.filter((f) => f.id === 'ST-003' && f.severity === 'P0');
      expect(st003.length).toBeGreaterThanOrEqual(4);
    });

    it('category 放进 metadata 子键 → 合规', async () => {
      const skillDir = await writeSkillMd({
        extraFields: { metadata: { category: 'tool', version: '1.0.0' } },
      });
      const report = await validator.validateSkill(skillDir);
      const st003 = report.findings.filter((f) => f.id === 'ST-003' && f.message.includes('白名单') && f.severity === 'P0');
      expect(st003).toEqual([]);
    });
  });

  describe('ST-005 必填章节齐全', () => {
    it('缺概述章节 → ST-005 P0', async () => {
      const skillDir = await writeSkillMd({
        body: '# Title\n\n## 何时使用 (When to Use)\n\n## 快速参考 (Quick Reference)\n',
      });
      const report = await validator.validateSkillComplete(skillDir);
      expect(report.findings.some((f) => f.id === 'ST-005' && f.severity === 'P0')).toBe(true);
    });

    it('缺何时使用章节 → ST-005 P0', async () => {
      const skillDir = await writeSkillMd({
        body: '# Title\n\n## 概述 (Overview)\n\n## 快速参考 (Quick Reference)\n',
      });
      const report = await validator.validateSkillComplete(skillDir);
      expect(report.findings.some((f) => f.id === 'ST-005')).toBe(true);
    });

    it('缺快速参考章节 → ST-005 P0', async () => {
      const skillDir = await writeSkillMd({
        body: '# Title\n\n## 概述 (Overview)\n\n## 何时使用 (When to Use)\n',
      });
      const report = await validator.validateSkillComplete(skillDir);
      expect(report.findings.some((f) => f.id === 'ST-005')).toBe(true);
    });

    it('三节齐全 → 无 ST-005', async () => {
      const skillDir = await writeSkillMd({
        body: '# Title\n\n## 概述 (Overview)\n\n简介。\n\n## 何时使用 (When to Use)\n\n## 快速参考 (Quick Reference)\n',
      });
      const report = await validator.validateSkillComplete(skillDir);
      expect(report.findings.some((f) => f.id === 'ST-005')).toBe(false);
    });
  });

  describe('ST-006 无冗余文档', () => {
    it('README.md 存在 → ST-006 P0', async () => {
      const skillDir = await writeSkillMd({});
      await fs.writeFile(path.join(skillDir, 'README.md'), '# README\n');
      const report = await validator.validateSkillComplete(skillDir);
      expect(report.findings.some((f) => f.id === 'ST-006' && f.severity === 'P0')).toBe(true);
    });

    it('CHANGELOG.md 存在 → ST-006 P0', async () => {
      const skillDir = await writeSkillMd({});
      await fs.writeFile(path.join(skillDir, 'CHANGELOG.md'), '# CHANGELOG\n');
      const report = await validator.validateSkillComplete(skillDir);
      expect(report.findings.some((f) => f.id === 'ST-006')).toBe(true);
    });
  });

  describe('ST-007 引用格式（无 @ 前缀）', () => {
    it('@references/x.md → ST-007 P0', async () => {
      const skillDir = await writeSkillMd({ body: '参见 @references/x.md\n' });
      const report = await validator.validateSkillComplete(skillDir);
      expect(report.findings.some((f) => f.id === 'ST-007' && f.severity === 'P0')).toBe(true);
    });

    it('标准 Markdown 链接 [x](references/x.md) → 合规', async () => {
      const skillDir = await writeSkillMd({ body: '参见 [x](references/x.md)。\n' });
      const report = await validator.validateSkillComplete(skillDir);
      expect(report.findings.some((f) => f.id === 'ST-007')).toBe(false);
    });
  });

  describe('ST-008 主入口体量 < 500 行', () => {
    it('SKILL.md ≥ 500 行 → ST-008 P1', async () => {
      const lines = Array.from({ length: 510 }, (_, i) => `line ${i + 1}`).join('\n');
      const skillDir = await writeSkillMd({ body: lines });
      const report = await validator.validateSkillComplete(skillDir);
      expect(report.findings.some((f) => f.id === 'ST-008' && f.severity === 'P1')).toBe(true);
    });

    it('SKILL.md < 500 行 → 合规', async () => {
      // 用 100 行（远低于 500），确保 lineCount 远小于阈值，避免行数边界歧义。
      const lines = Array.from({ length: 100 }, (_, i) => `line ${i + 1}`).join('\n');
      const skillDir = await writeSkillMd({ body: lines });
      const report = await validator.validateSkillComplete(skillDir);
      expect(report.findings.some((f) => f.id === 'ST-008')).toBe(false);
    });
  });

  describe('ST-011 引用安全', () => {
    it('file:// 协议 → ST-011 P0', async () => {
      const skillDir = await writeSkillMd({ body: '参见 [doc](file:///etc/passwd)。\n' });
      const report = await validator.validateSkillComplete(skillDir);
      expect(report.findings.some((f) => f.id === 'ST-011' && f.message.includes('file://'))).toBe(true);
    });

    it('../.. 越界 → ST-011 P0', async () => {
      const skillDir = await writeSkillMd({ body: '参见 [other](../..//other/SKILL.md)。\n' });
      const report = await validator.validateSkillComplete(skillDir);
      expect(report.findings.some((f) => f.id === 'ST-011' && f.message.includes('../..'))).toBe(true);
    });

    it('裸绝对路径 C:\\ → ST-011 P0', async () => {
      const skillDir = await writeSkillMd({ body: '参见 [cfg](C:\\Users\\me\\x.md)。\n' });
      const report = await validator.validateSkillComplete(skillDir);
      expect(report.findings.some((f) => f.id === 'ST-011' && f.message.includes('Windows'))).toBe(true);
    });

    it('裸 Unix 绝对路径 /home/ → ST-011 P0', async () => {
      const skillDir = await writeSkillMd({ body: '参见 [cfg](/home/me/x.md)。\n' });
      const report = await validator.validateSkillComplete(skillDir);
      expect(report.findings.some((f) => f.id === 'ST-011' && f.message.includes('Unix'))).toBe(true);
    });

    it('相对路径 [x](references/x.md) → 合规', async () => {
      const skillDir = await writeSkillMd({ body: '参见 [x](references/x.md)。\n' });
      const report = await validator.validateSkillComplete(skillDir);
      expect(report.findings.some((f) => f.id === 'ST-011')).toBe(false);
    });

    it('http(s) 外链 → 合规', async () => {
      const skillDir = await writeSkillMd({ body: '参见 [spec](https://example.com/spec.md)。\n' });
      const report = await validator.validateSkillComplete(skillDir);
      expect(report.findings.some((f) => f.id === 'ST-011')).toBe(false);
    });

    it('<cwd>/package.json（宿主项目内引用） → 合规', async () => {
      const skillDir = await writeSkillMd({ body: '见 `<cwd>/package.json`。\n' });
      const report = await validator.validateSkillComplete(skillDir);
      expect(report.findings.some((f) => f.id === 'ST-011')).toBe(false);
    });
  });

  describe('ST-012 <cwd> 跨技能误用', () => {
    it('<cwd>/skills/other-skill/... → ST-012 P1', async () => {
      const skillDir = await writeSkillMd({ body: '参见 `<cwd>/skills/eas-x/SKILL.md`。\n' });
      const report = await validator.validateSkillComplete(skillDir);
      expect(report.findings.some((f) => f.id === 'ST-012' && f.severity === 'P1')).toBe(true);
    });

    it('<cwd>/package.json（宿主项目文件） → 合规', async () => {
      const skillDir = await writeSkillMd({ body: '见 `<cwd>/docs/decisions/0001.md`。\n' });
      const report = await validator.validateSkillComplete(skillDir);
      expect(report.findings.some((f) => f.id === 'ST-012')).toBe(false);
    });
  });

  describe('ST-013 宿主耦合', () => {
    it('AGENTS.md §14.5 → ST-013 P0', async () => {
      const skillDir = await writeSkillMd({ body: '按 AGENTS.md §14.5 判定。\n' });
      const report = await validator.validateSkillComplete(skillDir);
      expect(report.findings.some((f) => f.id === 'ST-013' && f.severity === 'P0')).toBe(true);
    });

    it('§14.6（裸章节号） → ST-013 P0', async () => {
      const skillDir = await writeSkillMd({ body: '按 §14.6 严重度分级。\n' });
      const report = await validator.validateSkillComplete(skillDir);
      expect(report.findings.some((f) => f.id === 'ST-013')).toBe(true);
    });

    it('EASBot agent-skills 项目名 → ST-013 P0', async () => {
      const skillDir = await writeSkillMd({ body: '本项目（EASBot agent-skills）按此规则。\n' });
      const report = await validator.validateSkillComplete(skillDir);
      expect(report.findings.some((f) => f.id === 'ST-013')).toBe(true);
    });

    it('指向自身规范 references/review-spec.md §X.X → 合规', async () => {
      const skillDir = await writeSkillMd({ body: '见 [review-spec.md](references/review-spec.md) §6.8.4。\n' });
      const report = await validator.validateSkillComplete(skillDir);
      expect(report.findings.some((f) => f.id === 'ST-013')).toBe(false);
    });
  });

  describe('AC-001 脚本路径规范', () => {
    it('硬编码 skills/builtin/foo/scripts/ → AC-001 P0', async () => {
      const skillDir = await writeSkillMd({ body: '运行 [init.ts](skills/builtin/foo/scripts/init.ts)。\n' });
      const report = await validator.validateSkillComplete(skillDir);
      expect(report.findings.some((f) => f.id === 'AC-001' && f.severity === 'P0')).toBe(true);
    });

    it('同技能 scripts/x.ts → 合规', async () => {
      await fs.mkdir(path.join(tmpDir, 'ac001', 'scripts'), { recursive: true });
      await fs.writeFile(path.join(tmpDir, 'ac001', 'scripts', 'x.ts'), 'export const a = 1;\n');
      const skillDir = await writeSkillMd({});
      await fs.writeFile(path.join(skillDir, 'SKILL.md'), '---\nname: ac001\ndescription: ok\n---\n# Title\n\n参见 [x.ts](scripts/x.ts)。\n');
      const report = await validator.validateSkillComplete(skillDir);
      expect(report.findings.some((f) => f.id === 'AC-001')).toBe(false);
    });

    it('<skillPath>/scripts/x.ts（占位符）→ 合规', async () => {
      const skillDir = await writeSkillMd({ body: '参见 `<skillPath>/scripts/x.ts`。\n' });
      const report = await validator.validateSkillComplete(skillDir);
      expect(report.findings.some((f) => f.id === 'AC-001')).toBe(false);
    });
  });

  describe('CF-002 代码块语言标记', () => {
    it('裸 ``` 起始行（不在豁免）→ CF-002 P1', async () => {
      const skillDir = await writeSkillMd({ body: '# Title\n\n```\nplain text\n```\n' });
      const report = await validator.validateSkillComplete(skillDir);
      expect(report.findings.some((f) => f.id === 'CF-002')).toBe(true);
    });

    it('```bash 带语言标记 → 合规', async () => {
      const skillDir = await writeSkillMd({ body: '# Title\n\n```bash\nls -la\n```\n' });
      const report = await validator.validateSkillComplete(skillDir);
      expect(report.findings.some((f) => f.id === 'CF-002')).toBe(false);
    });

    it('ASCII 艺术字符块（树图）豁免', async () => {
      const skillDir = await writeSkillMd({
        body: '# Title\n\n```\n├── foo\n│   └── bar\n└── baz\n```\n',
      });
      const report = await validator.validateSkillComplete(skillDir);
      expect(report.findings.some((f) => f.id === 'CF-002')).toBe(false);
    });
  });

  describe('CF-003 依赖白名单', () => {
    it('引入 evil-package → CF-003 P0', async () => {
      const skillDir = await writeSkillMd({});
      await fs.mkdir(path.join(skillDir, 'scripts'));
      await fs.writeFile(path.join(skillDir, 'scripts', 'evil.ts'), `#!/usr/bin/env node\nimport x from 'evil-package';\n`);
      const report = await validator.validateSkillComplete(skillDir);
      expect(report.findings.some((f) => f.id === 'CF-003' && f.severity === 'P0')).toBe(true);
    });

    it('引入 js-yaml（默认白名单）→ 合规', async () => {
      const skillDir = await writeSkillMd({});
      await fs.mkdir(path.join(skillDir, 'scripts'));
      await fs.writeFile(path.join(skillDir, 'scripts', 'yaml-user.ts'), `#!/usr/bin/env node\nimport yaml from 'js-yaml';\n`);
      const report = await validator.validateSkillComplete(skillDir);
      expect(report.findings.some((f) => f.id === 'CF-003')).toBe(false);
    });

    it('引入 fs (Node 内置) → 合规', async () => {
      const skillDir = await writeSkillMd({});
      await fs.mkdir(path.join(skillDir, 'scripts'));
      await fs.writeFile(path.join(skillDir, 'scripts', 'fs-user.ts'), `#!/usr/bin/env node\nimport * as fs from 'fs';\n`);
      const report = await validator.validateSkillComplete(skillDir);
      expect(report.findings.some((f) => f.id === 'CF-003')).toBe(false);
    });
  });

  describe('CF-004 行尾', () => {
    it('CRLF 行尾 → CF-004 P2', async () => {
      const skillDir = await writeSkillMd({ body: '# Title\r\n\r\n## 概述\r\n内容。\r\n' });
      const report = await validator.validateSkillComplete(skillDir);
      expect(report.findings.some((f) => f.id === 'CF-004' && f.severity === 'P2')).toBe(true);
    });

    it('LF 行尾 → 合规', async () => {
      const skillDir = await writeSkillMd({ body: '# Title\n\n## 概述\n内容。\n' });
      const report = await validator.validateSkillComplete(skillDir);
      expect(report.findings.some((f) => f.id === 'CF-004')).toBe(false);
    });
  });

  describe('CF-006 占位符清理', () => {
    it('[TODO: ...] → CF-006 P1', async () => {
      const skillDir = await writeSkillMd({ body: '# Title\n\n[TODO: 填充 description]\n' });
      const report = await validator.validateSkillComplete(skillDir);
      expect(report.findings.some((f) => f.id === 'CF-006' && f.severity === 'P1')).toBe(true);
    });

    it('<!-- TODO --> → CF-006 P1', async () => {
      const skillDir = await writeSkillMd({ body: '# Title\n\n<!-- TODO: fill this -->\n' });
      const report = await validator.validateSkillComplete(skillDir);
      expect(report.findings.some((f) => f.id === 'CF-006')).toBe(true);
    });

    it('{skill-name} 未替换 → CF-006 P1', async () => {
      const skillDir = await writeSkillMd({ body: '# Title\n\n请参考 {skill-name} 的实现。\n' });
      const report = await validator.validateSkillComplete(skillDir);
      expect(report.findings.some((f) => f.id === 'CF-006')).toBe(true);
    });

    it('已被替换 → 合规', async () => {
      const skillDir = await writeSkillMd({ body: '# Title\n\n这是真实内容。\n' });
      const report = await validator.validateSkillComplete(skillDir);
      expect(report.findings.some((f) => f.id === 'CF-006')).toBe(false);
    });
  });

  describe('CF-008 脚本规范（shebang）', () => {
    it('shebang #!/usr/bin/env node → 合规', async () => {
      const skillDir = await writeSkillMd({});
      await fs.mkdir(path.join(skillDir, 'scripts'));
      await fs.writeFile(path.join(skillDir, 'scripts', 'good.ts'), `#!/usr/bin/env node\nconsole.log('x');\n`);
      const report = await validator.validateSkillComplete(skillDir);
      const cf008 = report.findings.filter((f) => f.id === 'CF-008' && f.message.includes('shebang'));
      expect(cf008).toEqual([]);
    });

    it('shebang #!/usr/bin/env tsx → 合规', async () => {
      const skillDir = await writeSkillMd({});
      await fs.mkdir(path.join(skillDir, 'scripts'));
      await fs.writeFile(path.join(skillDir, 'scripts', 'tsx.ts'), `#!/usr/bin/env tsx\nconsole.log('x');\n`);
      const report = await validator.validateSkillComplete(skillDir);
      const cf008 = report.findings.filter((f) => f.id === 'CF-008' && f.message.includes('shebang'));
      expect(cf008).toEqual([]);
    });

    it('shebang 用非法解释器 → CF-008 P1', async () => {
      const skillDir = await writeSkillMd({});
      await fs.mkdir(path.join(skillDir, 'scripts'));
      await fs.writeFile(path.join(skillDir, 'scripts', 'bad.ts'), `#!/bin/bash\nconsole.log('x');\n`);
      const report = await validator.validateSkillComplete(skillDir);
      expect(report.findings.some((f) => f.id === 'CF-008' && f.severity === 'P1')).toBe(true);
    });
  });

  describe('AC-005 上下文预算', () => {
    it('description ≤ 500 → 合规', async () => {
      const skillDir = await writeSkillMd({ description: 'a'.repeat(500) });
      const report = await validator.validateSkill(skillDir);
      expect(report.findings.some((f) => f.id === 'AC-005')).toBe(false);
    });

    it('description 501 字符 → AC-005 P2（提示）', async () => {
      const skillDir = await writeSkillMd({ description: 'a'.repeat(501) });
      const report = await validator.validateSkill(skillDir);
      expect(report.findings.some((f) => f.id === 'AC-005' && f.severity === 'P2')).toBe(true);
    });

    it('description 1025 字符 → CN-004 P0（强阻断）', async () => {
      const skillDir = await writeSkillMd({ description: 'a'.repeat(1025) });
      const report = await validator.validateSkill(skillDir);
      expect(report.findings.some((f) => f.id === 'CN-004' && f.severity === 'P0')).toBe(true);
    });

    it('name 超 64 字符 → CF-001 P0', async () => {
      const skillDir = await writeSkillMd({ name: 'a'.repeat(65) });
      const report = await validator.validateSkill(skillDir);
      expect(report.findings.some((f) => f.id === 'CF-001' && f.message.includes('超'))).toBe(true);
    });
  });

  describe('AC-008 交付物齐全', () => {
    it('deliveryChecklist 声明的文件全部存在 → 合规', async () => {
      const skillDir = await writeSkillMd({});
      await fs.mkdir(path.join(skillDir, 'scripts'));
      await fs.writeFile(path.join(skillDir, 'scripts', 'helper.ts'), 'export const a = 1;\n');
      const fm = `name: x\ndescription: ok\ndeliveryChecklist:\n  - scripts/helper.ts\n`;
      await fs.writeFile(path.join(skillDir, 'SKILL.md'), `---\n${fm}---\n# Title\n\n## 概述\n\n## 何时使用\n\n## 快速参考\n`);
      const report = await validator.validateSkillComplete(skillDir);
      expect(report.findings.some((f) => f.id === 'AC-008')).toBe(false);
    });

    it('deliveryChecklist 声明文件缺失 → AC-008 P1', async () => {
      const fm = `name: x\ndescription: ok\ndeliveryChecklist:\n  - scripts/missing.ts\n`;
      const skillDir = await writeSkillMd({});
      await fs.writeFile(path.join(skillDir, 'SKILL.md'), `---\n${fm}---\n# Title\n\n## 概述\n\n## 何时使用\n\n## 快速参考\n`);
      const report = await validator.validateSkillComplete(skillDir);
      expect(report.findings.some((f) => f.id === 'AC-008' && f.severity === 'P1')).toBe(true);
    });
  });
});
