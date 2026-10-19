/**
 * quick-validate.validate() 多技能分组入口测试
 *
 * 业务定位：
 * - SkillValidator.validateSkill(skillPath) → 评审**单个**技能（review 模式）
 * - validate(baseDir) → 扫 baseDir 下所有技能，**按技能分组**输出（validate 模式）
 *
 * 本测试只覆盖 `validate()`（顶层入口），单技能评审测
 * tests/eas-skill-creator/quick-validate.test.ts。
 *
 * 参考：
 * - 描述风格：temp/easbot/packages/utils/src/bus/__tests__/bus-event.test.ts
 * - 沙箱风格：temp/easbot/packages/agent/src/file/__tests__/file.test.ts
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as os from 'os';
import * as path from 'path';
import { promises as fs } from 'fs';
import { validate } from '../../skills/builtin/eas-skill-creator/scripts/quick-validate.js';

let tmpDir: string;

beforeEach(async () => {
  tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'validate-group-test-'));
});

afterEach(async () => {
  await fs.rm(tmpDir, { recursive: true, force: true });
});

/** 写一个最小合法 skill（含 SKILL.md） */
async function writeSkill(dir: string, name: string, fm?: string): Promise<void> {
  await fs.mkdir(dir, { recursive: true });
  const content = fm ?? `---\nname: ${name}\ndescription: A test skill for unit tests.\n---\n# ${name}\n`;
  await fs.writeFile(path.join(dir, 'SKILL.md'), content);
}

// ────────────────────────────────────────────────────────────
// 1. validate() 基础
// ────────────────────────────────────────────────────────────

describe('validate() —— 基础', () => {
  it('baseDir 下无 SKILL.md → 返回空分组', async () => {
    const emptyDir = path.join(tmpDir, 'empty');
    await fs.mkdir(emptyDir);
    const group = await validate(emptyDir);
    expect(group.skills).toHaveLength(0);
    expect(group.summary.totalSkills).toBe(0);
  });

  it('baseDir 不存在 → 返回空分组（不抛错）', async () => {
    const group = await validate(path.join(tmpDir, 'no-such-dir'));
    expect(group.skills).toHaveLength(0);
  });

  it('baseDir 下 1 个 skill → groups 含 1 项', async () => {
    await writeSkill(path.join(tmpDir, 'a'), 'a');
    const group = await validate(tmpDir);
    expect(group.skills).toHaveLength(1);
    expect(group.summary.totalSkills).toBe(1);
  });
});

// ────────────────────────────────────────────────────────────
// 2. 多技能分组（核心）
// ────────────────────────────────────────────────────────────

describe('validate() —— 多技能分组', () => {
  it('多个 skill → 每个 skill 独立一条', async () => {
    await writeSkill(path.join(tmpDir, 'a'), 'a');
    await writeSkill(path.join(tmpDir, 'b'), 'b');
    await writeSkill(path.join(tmpDir, 'c'), 'c');
    const group = await validate(tmpDir);
    expect(group.skills).toHaveLength(3);
    expect(group.summary.totalSkills).toBe(3);
  });

  it('每个 skill 的 relativePath 相对 baseDir', async () => {
    await writeSkill(path.join(tmpDir, 'a'), 'a');
    await writeSkill(path.join(tmpDir, 'b'), 'b');
    const group = await validate(tmpDir);
    expect(group.skills.map((s) => s.relativePath).sort()).toEqual(['a', 'b']);
  });

  it('每个 skill 有自己的 report（独立 findings）', async () => {
    await writeSkill(path.join(tmpDir, 'a'), 'a');
    // b 不合规
    await writeSkill(path.join(tmpDir, 'b'), 'b', '---\nname: BadName\ndescription: ok\n---\n# b\n');
    const group = await validate(tmpDir);
    const aSkill = group.skills.find((s) => s.relativePath === 'a');
    const bSkill = group.skills.find((s) => s.relativePath === 'b');
    expect(aSkill?.report.valid).toBe(true);
    expect(bSkill?.report.valid).toBe(false);
    expect(bSkill?.report.findings.some((f) => f.message.includes('BadName'))).toBe(true);
  });

  it('嵌套子技能也被分组', async () => {
    await writeSkill(path.join(tmpDir, 'outer'), 'outer');
    await writeSkill(path.join(tmpDir, 'outer', 'sub'), 'sub');
    // 传入 baseDir = tmpDir/outer → 应找到 outer（含 SKILL.md）和 outer/sub（含 SKILL.md）共 2 个
    const group = await validate(path.join(tmpDir, 'outer'));
    expect(group.skills).toHaveLength(2);
    expect(group.skills.map((s) => s.relativePath).sort()).toEqual(['.', 'sub']);
  });

  it('聚合 summary —— passed / failed / totalFindings / bySeverity', async () => {
    await writeSkill(path.join(tmpDir, 'good1'), 'good1');
    await writeSkill(path.join(tmpDir, 'good2'), 'good2');
    await writeSkill(path.join(tmpDir, 'bad1'), 'bad1', '---\nname: BadName\ndescription: ok\n---\n# bad1\n');
    const group = await validate(tmpDir);
    expect(group.summary.passed).toBe(2);
    expect(group.summary.failed).toBe(1);
    expect(group.summary.totalFindings).toBeGreaterThanOrEqual(1);
    expect(group.summary.bySeverity.P0).toBeGreaterThanOrEqual(1);
  });
});

// ────────────────────────────────────────────────────────────
// 3. 跳过规则
// ────────────────────────────────────────────────────────────

describe('validate() —— 跳过规则', () => {
  it('node_modules / .git / dist 内的 SKILL.md 跳过', async () => {
    await writeSkill(path.join(tmpDir, 'a'), 'a');
    await writeSkill(path.join(tmpDir, 'node_modules', 'fake'), 'fake');
    await writeSkill(path.join(tmpDir, '.git', 'fake'), 'fake');
    await writeSkill(path.join(tmpDir, 'dist', 'fake'), 'fake');
    const group = await validate(tmpDir);
    // 只剩 a
    expect(group.skills).toHaveLength(1);
    expect(group.skills[0]?.relativePath).toBe('a');
  });

  it('非 SKILL.md 目录（含 README.md 等）不被当作 skill', async () => {
    await writeSkill(path.join(tmpDir, 'a'), 'a');
    await fs.mkdir(path.join(tmpDir, 'docs'));
    await fs.writeFile(path.join(tmpDir, 'docs', 'README.md'), '# docs\n');
    const group = await validate(tmpDir);
    expect(group.skills).toHaveLength(1);
  });
});

// ────────────────────────────────────────────────────────────
// 4. evidence 路径相对化
// ────────────────────────────────────────────────────────────

describe('validate() —— evidence 路径', () => {
  it('单技能场景下 evidence 是该 skill 内部相对路径', async () => {
    await writeSkill(path.join(tmpDir, 'a'), 'a', '---\nname: BadName\ndescription: ok\n---\n# a\n');
    const group = await validate(tmpDir);
    const f = group.skills[0]?.report.findings[0];
    // 单 skill 模式（skillDir == baseDir）→ relativePath 应该是 '.' → evidence 不需要替换
    // 但 evidence 仍然相对化（replace root 为 '.'）
    expect(f?.evidence).toBeDefined();
  });

  it('多技能场景下 evidence 用相对 skillDir 的路径（便于人工阅读）', async () => {
    await writeSkill(path.join(tmpDir, 'good'), 'good');
    await writeSkill(path.join(tmpDir, 'bad'), 'bad', '---\nname: BadName\ndescription: ok\n---\n# bad\n');
    const group = await validate(tmpDir);
    const badSkill = group.skills.find((s) => s.relativePath === 'bad');
    const f = badSkill?.report.findings[0];
    // evidence 应是相对的（不含完整路径）
    expect(f?.evidence).toBeDefined();
    expect(f?.evidence).not.toContain(tmpDir);
  });
});
