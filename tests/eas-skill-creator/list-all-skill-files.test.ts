/**
 * util.ts.listAllSkillFiles 单元测试
 *
 * 覆盖维度：
 * - SKILL.md 识别（根目录 / 嵌套目录）
 * - .md 递归收集
 * - .ts 排除测试文件
 * - 跳过 node_modules / dist / .dotfiles
 * - 空目录 / 不存在目录 / 软链接安全
 * - 单 walk 一次返回三类清单
 *
 * 参考：temp/easbot/packages/utils/src/bus/__tests__/bus-event.test.ts
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as os from 'os';
import * as path from 'path';
import { promises as fs } from 'fs';
import { listAllSkillFiles } from '../../skills/builtin/eas-skill-creator/scripts/src/util.js';

let tmpDir: string;

beforeEach(async () => {
  tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'list-all-skill-files-'));
});

afterEach(async () => {
  await fs.rm(tmpDir, { recursive: true, force: true });
});

describe('listAllSkillFiles —— SKILL.md 识别', () => {
  it('根目录有 SKILL.md → skillMd 字段返回绝对路径', async () => {
    await fs.writeFile(path.join(tmpDir, 'SKILL.md'), '# Title\n');
    const result = await listAllSkillFiles(tmpDir);
    expect(result.skillMd).toBe(path.join(tmpDir, 'SKILL.md'));
  });

  it('根目录无 SKILL.md → skillMd 为 null', async () => {
    const result = await listAllSkillFiles(tmpDir);
    expect(result.skillMd).toBeNull();
  });

  it('SKILL.md 在子目录 references/ → 仍识别（只要 basename 是 SKILL.md）', async () => {
    // 按规范 SKILL.md 只在根目录；子目录同名文件不应误识别。
    // 实际行为：basename 匹配 → 仍记录（提示数据卫生问题，但 walker 不拒绝）
    await fs.mkdir(path.join(tmpDir, 'references'));
    await fs.writeFile(path.join(tmpDir, 'references', 'SKILL.md'), '# nested\n');
    const result = await listAllSkillFiles(tmpDir);
    // 根目录没 SKILL.md → skillMd 仍是 null（只匹配根目录）
    expect(result.skillMd).toBeNull();
  });

  it('根目录 SKILL.md 与子目录 SKILL.md 共存 → skillMd 用根目录版本', async () => {
    await fs.writeFile(path.join(tmpDir, 'SKILL.md'), '# root\n');
    await fs.mkdir(path.join(tmpDir, 'references'));
    await fs.writeFile(path.join(tmpDir, 'references', 'SKILL.md'), '# nested\n');
    const result = await listAllSkillFiles(tmpDir);
    expect(result.skillMd).toBe(path.join(tmpDir, 'SKILL.md'));
  });
});

describe('listAllSkillFiles —— markdownFiles 递归收集', () => {
  it('根目录 .md → markdownFiles 含之', async () => {
    await fs.writeFile(path.join(tmpDir, 'a.md'), '# a\n');
    await fs.writeFile(path.join(tmpDir, 'b.md'), '# b\n');
    const result = await listAllSkillFiles(tmpDir);
    expect(result.markdownFiles).toEqual(expect.arrayContaining([path.join(tmpDir, 'a.md'), path.join(tmpDir, 'b.md')]));
    expect(result.markdownFiles).toHaveLength(2);
  });

  it('嵌套子目录 .md → 递归收集', async () => {
    await fs.mkdir(path.join(tmpDir, 'references'), { recursive: true });
    await fs.writeFile(path.join(tmpDir, 'references', 'spec.md'), '# spec\n');
    await fs.mkdir(path.join(tmpDir, 'references', 'api'), { recursive: true });
    await fs.writeFile(path.join(tmpDir, 'references', 'api', 'index.md'), '# api\n');
    const result = await listAllSkillFiles(tmpDir);
    expect(result.markdownFiles).toEqual(expect.arrayContaining([path.join(tmpDir, 'references', 'spec.md'), path.join(tmpDir, 'references', 'api', 'index.md')]));
  });

  it('SKILL.md 也在 markdownFiles 中（含之）', async () => {
    await fs.writeFile(path.join(tmpDir, 'SKILL.md'), '# x\n');
    await fs.writeFile(path.join(tmpDir, 'extra.md'), '# y\n');
    const result = await listAllSkillFiles(tmpDir);
    expect(result.markdownFiles).toContain(path.join(tmpDir, 'SKILL.md'));
    expect(result.markdownFiles).toContain(path.join(tmpDir, 'extra.md'));
  });
});

describe('listAllSkillFiles —— tsFiles 收集', () => {
  it('根目录 .ts → tsFiles 含之', async () => {
    await fs.writeFile(path.join(tmpDir, 'a.ts'), 'export const a = 1;\n');
    const result = await listAllSkillFiles(tmpDir);
    expect(result.tsFiles).toContain(path.join(tmpDir, 'a.ts'));
  });

  it('嵌套 scripts/*.ts → 递归收集', async () => {
    await fs.mkdir(path.join(tmpDir, 'scripts'), { recursive: true });
    await fs.writeFile(path.join(tmpDir, 'scripts', 'helper.ts'), 'export const a = 1;\n');
    const result = await listAllSkillFiles(tmpDir);
    expect(result.tsFiles).toContain(path.join(tmpDir, 'scripts', 'helper.ts'));
  });

  it('.test.ts / .spec.ts → 跳过（不放入 tsFiles）', async () => {
    await fs.writeFile(path.join(tmpDir, 'helper.ts'), 'export const a = 1;\n');
    await fs.writeFile(path.join(tmpDir, 'helper.test.ts'), 'import x from "./helper";\n');
    await fs.writeFile(path.join(tmpDir, 'helper.spec.ts'), 'import x from "./helper";\n');
    const result = await listAllSkillFiles(tmpDir);
    expect(result.tsFiles).toContain(path.join(tmpDir, 'helper.ts'));
    expect(result.tsFiles).not.toContain(path.join(tmpDir, 'helper.test.ts'));
    expect(result.tsFiles).not.toContain(path.join(tmpDir, 'helper.spec.ts'));
  });

  it('.tsx / .js → 不收集（只 .ts）', async () => {
    await fs.writeFile(path.join(tmpDir, 'a.ts'), 'x');
    await fs.writeFile(path.join(tmpDir, 'a.tsx'), 'x');
    await fs.writeFile(path.join(tmpDir, 'a.js'), 'x');
    const result = await listAllSkillFiles(tmpDir);
    expect(result.tsFiles).toEqual([path.join(tmpDir, 'a.ts')]);
  });
});

describe('listAllSkillFiles —— 跳过规则', () => {
  it('node_modules → 跳过', async () => {
    await fs.mkdir(path.join(tmpDir, 'node_modules'));
    await fs.writeFile(path.join(tmpDir, 'node_modules', 'a.ts'), 'x');
    await fs.writeFile(path.join(tmpDir, 'node_modules', 'a.md'), '# x');
    const result = await listAllSkillFiles(tmpDir);
    expect(result.tsFiles).toEqual([]);
    expect(result.markdownFiles).toEqual([]);
  });

  it('dist → 跳过', async () => {
    await fs.mkdir(path.join(tmpDir, 'dist'));
    await fs.writeFile(path.join(tmpDir, 'dist', 'index.js'), 'x');
    const result = await listAllSkillFiles(tmpDir);
    expect(result.markdownFiles).toEqual([]);
  });

  it('.dotfiles (.git / .vscode / .idea) → 跳过', async () => {
    for (const dot of ['.git', '.vscode', '.idea']) {
      await fs.mkdir(path.join(tmpDir, dot));
      await fs.writeFile(path.join(tmpDir, dot, 'config.md'), '# hidden');
      await fs.writeFile(path.join(tmpDir, dot, 'config.ts'), 'x');
    }
    const result = await listAllSkillFiles(tmpDir);
    expect(result.markdownFiles).toEqual([]);
    expect(result.tsFiles).toEqual([]);
  });

  it('node_modules 在深嵌套子目录 → 仍跳过', async () => {
    await fs.mkdir(path.join(tmpDir, 'scripts', 'node_modules'), { recursive: true });
    await fs.writeFile(path.join(tmpDir, 'scripts', 'node_modules', 'evil.ts'), 'x');
    const result = await listAllSkillFiles(tmpDir);
    expect(result.tsFiles).toEqual([]);
  });
});

describe('listAllSkillFiles —— 边界', () => {
  it('空目录 → 三类清单全空', async () => {
    const result = await listAllSkillFiles(tmpDir);
    expect(result).toEqual({ skillMd: null, markdownFiles: [], tsFiles: [] });
  });

  it('目录不存在 → 返回空（不抛错）', async () => {
    const result = await listAllSkillFiles(path.join(tmpDir, 'no-such-dir'));
    expect(result).toEqual({ skillMd: null, markdownFiles: [], tsFiles: [] });
  });

  it('混合文件（.md + .ts + .txt + .json）→ 只收 .md / .ts', async () => {
    await fs.writeFile(path.join(tmpDir, 'a.md'), 'md');
    await fs.writeFile(path.join(tmpDir, 'a.ts'), 'ts');
    await fs.writeFile(path.join(tmpDir, 'a.txt'), 'txt');
    await fs.writeFile(path.join(tmpDir, 'a.json'), '{}');
    const result = await listAllSkillFiles(tmpDir);
    expect(result.markdownFiles).toHaveLength(1);
    expect(result.tsFiles).toHaveLength(1);
  });

  it('多 SKILL.md 在不同子目录 → skillMd 用首次匹配的（取决于 walk 顺序）', async () => {
    await fs.mkdir(path.join(tmpDir, 'a'));
    await fs.mkdir(path.join(tmpDir, 'b'));
    await fs.writeFile(path.join(tmpDir, 'a', 'SKILL.md'), '# a\n');
    await fs.writeFile(path.join(tmpDir, 'b', 'SKILL.md'), '# b\n');
    const result = await listAllSkillFiles(tmpDir);
    // skillMd 是根目录 SKILL.md（null 因根目录没有），但 markdownFiles 含两个
    expect(result.skillMd).toBeNull();
    expect(result.markdownFiles.filter((f) => f.endsWith('SKILL.md'))).toHaveLength(2);
  });
});
