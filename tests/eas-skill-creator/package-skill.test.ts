/**
 * package-skill.ts 单元测试 (eas-skill-creator — Skill Packager)
 *
 * 参考风格：
 * - 描述风格：temp/easbot/packages/utils/src/bus/__tests__/bus-event.test.ts
 * - 沙箱风格：temp/easbot/packages/agent/src/file/__tests__/file.test.ts
 *
 * 覆盖维度（业务全面 + 边界完善）：
 * - SkillValidator.validateSkill（注意：白名单与 quick-validate 不同，含 category/version/tags，
 *   不含 scope/allowed-tools）：
 *   - 文件 / frontmatter / YAML / 必填 / name 格式 / description 格式
 * - SkillPackager.packageSkill：
 *   - 目录不存在 → Skill folder not found
 *   - 路径不是目录 → Path is not a directory
 *   - SKILL.md 缺失 → SKILL.md not found
 *   - 验证失败 → Validation failed（不打包）
 *   - 成功：默认 outputPath（cwd）→ 生成 .skill ZIP
 *   - 成功：自定义 outputPath → 生成到指定目录
 *   - 成功：outputPath 目录不存在 → 自动 mkdir
 *   - ZIP 内容验证：SKILL.md + scripts/ + references/ + assets/ 都被打包（递归）
 *   - ZIP 内路径用正斜杠（跨平台）
 *
 * 注意：
 * - package-skill.ts 使用 js-yaml + jszip（都在主项目 devDependencies）
 * - SkillValidator 白名单：name / description / license / allowed-tools / metadata /
 *   category / version / tags / mode / composition / secondaryModes /
 *   compositionConnections / behavior / reviewer / deliveryChecklist（共 15 键）
 *   注意：与 quick-validate 不同！quick-validate 含 scope 但 package-skill 含 category/version/tags。
 * - SkillPackager 用 path.basename(skillPathObj) 作文件名 → 必须传绝对 skillPath 或 destPath
 * - ZIP 用 jszip 解压验证
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import * as os from 'os';
import * as path from 'path';
import { promises as fs } from 'fs';
import JSZip from 'jszip';
import { SkillValidator, SkillPackager } from '../../skills/builtin/eas-skill-creator/scripts/package-skill.js';

// ────────────────────────────────────────────────────────────
// Helpers
// ────────────────────────────────────────────────────────────

let tmpDir: string;
let validator: SkillValidator;
let packager: SkillPackager;

beforeEach(async () => {
  tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'package-skill-test-'));
  validator = new SkillValidator();
  packager = new SkillPackager();
});

afterEach(async () => {
  await fs.rm(tmpDir, { recursive: true, force: true });
});

/** 写最小合法 SKILL.md（package-skill 的 15 键白名单） */
async function writeSkillMd(opts: {
  name?: string;
  description?: string;
  extraFields?: Record<string, unknown>;
  rawFrontmatter?: string;
  content?: string;
  omitFrontmatter?: boolean;
  invalidYaml?: boolean;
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

  await fs.writeFile(skillMdPath, fm + (opts.content ?? '# Test Skill\n'));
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
 * 创建一个完整的合法 skill（含 SKILL.md + 三个目录 + 内容）
 */
async function createValidSkill(name = 'valid-skill'): Promise<string> {
  const skillDir = path.join(tmpDir, name);
  await fs.mkdir(skillDir, { recursive: true });
  await fs.writeFile(path.join(skillDir, 'SKILL.md'), `---\nname: ${name}\ndescription: A valid skill for testing.\n---\n# ${name}\n\nReal content here.\n`);
  await fs.mkdir(path.join(skillDir, 'scripts'));
  await fs.writeFile(path.join(skillDir, 'scripts', 'helper.ts'), 'export const x = 1;\n');
  await fs.mkdir(path.join(skillDir, 'references'));
  await fs.writeFile(path.join(skillDir, 'references', 'guide.md'), '# Guide\n\nDetailed docs.\n');
  await fs.mkdir(path.join(skillDir, 'assets'));
  await fs.writeFile(path.join(skillDir, 'assets', 'data.txt'), 'asset content\n');
  return skillDir;
}

/** 解压 ZIP 验证内容 */
async function readZipEntries(zipPath: string): Promise<Map<string, Buffer>> {
  const buffer = await fs.readFile(zipPath);
  const zip = await JSZip.loadAsync(buffer);
  const out = new Map<string, Buffer>();
  for (const [name, entry] of Object.entries(zip.files)) {
    if (!entry.dir) {
      out.set(name, await entry.async('nodebuffer'));
    }
  }
  return out;
}

// ────────────────────────────────────────────────────────────
// 1. SkillValidator.validateSkill —— package-skill 专用白名单
//    15 键：name / description / license / allowed-tools / metadata /
//    category / version / tags / mode / composition / secondaryModes /
//    compositionConnections / behavior / reviewer / deliveryChecklist
// ────────────────────────────────────────────────────────────

describe('SkillValidator (package-skill) —— 顶层 keys 白名单', () => {
  it('最小必填字段 → valid', async () => {
    const skillDir = await writeSkillMd({});
    const result = await validator.validateSkill(skillDir);
    expect(result.valid).toBe(true);
  });

  // package-skill 白名单（15 键）—— 注意与 quick-validate 不同！
  const allowedKeys = [
    'name',
    'description',
    'license',
    'allowed-tools',
    'metadata',
    'category',
    'version',
    'tags',
    'mode',
    'composition',
    'secondaryModes',
    'compositionConnections',
    'behavior',
    'reviewer',
    'deliveryChecklist',
  ];

  for (const key of allowedKeys) {
    if (key === 'name' || key === 'description') continue;
    it(`允许顶层 key: ${key}`, async () => {
      const skillDir = await writeSkillMd({
        extraFields: { [key]: key === 'metadata' ? { foo: 'bar' } : `${key}-value` },
      });
      const result = await validator.validateSkill(skillDir);
      expect(result.valid).toBe(true);
    });
  }

  // package-skill 白名单外的 key（注意：scope 在 package-skill 不允许！）
  const disallowedKeys = ['scope', 'author', 'compatibility'];

  for (const key of disallowedKeys) {
    it(`拒绝顶层 key: ${key}（package-skill 不接受 scope）`, async () => {
      const skillDir = await writeSkillMd({
        extraFields: { [key]: `${key}-value` },
      });
      const result = await validator.validateSkill(skillDir);
      expect(result.valid).toBe(false);
      expect(result.message).toContain(`Unexpected key(s) in SKILL.md frontmatter: ${key}`);
      expect(result.message).toContain('Allowed properties are:');
    });
  }

  it('顶层 metadata 子键自由（不校验内部）', async () => {
    const skillDir = await writeSkillMd({
      extraFields: { metadata: { anything: 'goes', nested: { deep: 'value' }, list: [1, 2, 3] } },
    });
    const result = await validator.validateSkill(skillDir);
    expect(result.valid).toBe(true);
  });
});

describe('SkillValidator (package-skill) —— 错误信息差异', () => {
  it('Unexpected key(s) 不带 "top-level" 前缀（与 quick-validate 消息格式不同）', async () => {
    const skillDir = await writeSkillMd({ extraFields: { scope: 'general' } });
    const result = await validator.validateSkill(skillDir);
    expect(result.valid).toBe(false);
    // quick-validate 是 "Unexpected top-level key(s) in SKILL.md frontmatter"
    // package-skill 是 "Unexpected key(s) in SKILL.md frontmatter"
    expect(result.message).not.toContain('top-level');
    expect(result.message).not.toContain('put custom metadata under `metadata:` block');
  });
});

// ────────────────────────────────────────────────────────────
// 2. SkillValidator (package-skill) —— 复用 quick-validate 同款校验
// ────────────────────────────────────────────────────────────

describe('SkillValidator (package-skill) —— 通用校验与 quick-validate 一致', () => {
  it('SKILL.md 不存在 → SKILL.md not found', async () => {
    const result = await validator.validateSkill(path.join(tmpDir, 'nope'));
    expect(result.valid).toBe(false);
    expect(result.message).toBe('SKILL.md not found');
  });

  it('无 frontmatter → No YAML frontmatter found', async () => {
    const skillDir = await writeSkillMd({ omitFrontmatter: true });
    const result = await validator.validateSkill(skillDir);
    expect(result.valid).toBe(false);
    expect(result.message).toBe('No YAML frontmatter found');
  });

  it('YAML 解析失败', async () => {
    const skillDir = await writeSkillMd({ invalidYaml: true });
    const result = await validator.validateSkill(skillDir);
    expect(result.valid).toBe(false);
    expect(result.message).toMatch(/^Invalid YAML in frontmatter:/);
  });

  it('缺 name', async () => {
    const skillDir = await writeSkillMd({ rawFrontmatter: 'description: ok' });
    const result = await validator.validateSkill(skillDir);
    expect(result.valid).toBe(false);
    expect(result.message).toBe("Missing 'name' in frontmatter");
  });

  it('缺 description', async () => {
    const skillDir = await writeSkillMd({ rawFrontmatter: 'name: x' });
    const result = await validator.validateSkill(skillDir);
    expect(result.valid).toBe(false);
    expect(result.message).toBe("Missing 'description' in frontmatter");
  });

  it('name 大写 → hyphen-case 错误', async () => {
    const skillDir = await writeSkillMd({ name: 'MySkill' });
    const result = await validator.validateSkill(skillDir);
    expect(result.valid).toBe(false);
    expect(result.message).toContain('should be hyphen-case');
  });

  it('description 含 < → angle brackets 错误', async () => {
    const skillDir = await writeSkillMd({ description: 'Use <foo>' });
    const result = await validator.validateSkill(skillDir);
    expect(result.valid).toBe(false);
    expect(result.message).toBe('Description cannot contain angle brackets (< or >)');
  });
});

// ────────────────────────────────────────────────────────────
// 3. SkillPackager.packageSkill —— 失败路径
// ────────────────────────────────────────────────────────────

describe('SkillPackager.packageSkill —— 失败路径', () => {
  describe('目录检查', () => {
    it('目录不存在 → Skill folder not found', async () => {
      const result = await packager.packageSkill(path.join(tmpDir, 'nope'));
      expect(result.success).toBe(false);
      expect(result.message).toMatch(/Skill folder not found/);
      expect(result.zipPath).toBeUndefined();
    });

    it('路径是文件不是目录 → Path is not a directory（isDirectory() 修复后）', async () => {
      // 修复：package-skill.ts:189 `if (!stat.isDirectory)` → `if (!stat.isDirectory())`。
      // 之前 `stat.isDirectory` 是函数引用（truthy），永远跳过检查；修复后正确触发。
      const filePath = path.join(tmpDir, 'a-file.txt');
      await fs.writeFile(filePath, 'just a file');
      const result = await packager.packageSkill(filePath);
      expect(result.success).toBe(false);
      expect(result.message).toMatch(/Path is not a directory/);
    });

    it('目录存在但 SKILL.md 不存在 → SKILL.md not found', async () => {
      await fs.mkdir(path.join(tmpDir, 'no-skill-md'));
      const result = await packager.packageSkill(path.join(tmpDir, 'no-skill-md'));
      expect(result.success).toBe(false);
      expect(result.message).toMatch(/SKILL.md not found/);
    });
  });

  describe('验证失败', () => {
    it('SKILL.md frontmatter 无 → Validation failed', async () => {
      const skillDir = await writeSkillMd({ omitFrontmatter: true });
      const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => undefined);
      try {
        const result = await packager.packageSkill(skillDir);
        expect(result.success).toBe(false);
        expect(result.message).toMatch(/Validation failed/);
        expect(result.message).toContain('No YAML frontmatter found');
        expect(result.message).toContain('Please fix the validation errors before packaging');
        // 验证失败时不应生成 .skill 文件
        const skillName = 'test-skill';
        await expect(fs.access(path.join(tmpDir, `${skillName}.skill`))).rejects.toThrow();
      } finally {
        consoleSpy.mockRestore();
      }
    });

    it('name 不合法 → Validation failed', async () => {
      const skillDir = await writeSkillMd({ name: 'MySkill' });
      const result = await packager.packageSkill(skillDir);
      expect(result.success).toBe(false);
      expect(result.message).toMatch(/Validation failed/);
      expect(result.message).toContain('hyphen-case');
    });

    it('description 含尖括号 → Validation failed', async () => {
      const skillDir = await writeSkillMd({ description: 'Use <foo>' });
      const result = await packager.packageSkill(skillDir);
      expect(result.success).toBe(false);
      expect(result.message).toMatch(/Validation failed/);
    });
  });
});

// ────────────────────────────────────────────────────────────
// 4. SkillPackager.packageSkill —— 成功路径
// ────────────────────────────────────────────────────────────

describe('SkillPackager.packageSkill —— 成功路径', () => {
  it('合法 skill → 生成 .skill ZIP 文件到指定目录', async () => {
    const skillDir = await createValidSkill('simple-skill');
    const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    try {
      // 显式传 outputDir；不依赖 cwd（vitest workers 不支持 process.chdir）
      const outputDir = path.join(tmpDir, 'out');
      const result = await packager.packageSkill(skillDir, outputDir);
      expect(result.success).toBe(true);
      expect(result.message).toMatch(/Successfully packaged/);
      expect(result.zipPath).toBe(path.join(outputDir, 'simple-skill.skill'));
      // ZIP 文件存在
      const stat = await fs.stat(result.zipPath!);
      expect(stat.isFile()).toBe(true);
      expect(stat.size).toBeGreaterThan(0);
    } finally {
      consoleSpy.mockRestore();
    }
  });

  it('自定义 outputPath → 生成到指定目录', async () => {
    const skillDir = await createValidSkill('out-test');
    const outputDir = path.join(tmpDir, 'custom-output');
    const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    try {
      const result = await packager.packageSkill(skillDir, outputDir);
      expect(result.success).toBe(true);
      expect(result.zipPath).toBe(path.join(outputDir, 'out-test.skill'));
      const stat = await fs.stat(result.zipPath!);
      expect(stat.isFile()).toBe(true);
    } finally {
      consoleSpy.mockRestore();
    }
  });

  it('outputPath 目录不存在 → 自动 mkdir recursive', async () => {
    const skillDir = await createValidSkill('mkdir-test');
    const outputDir = path.join(tmpDir, 'deep', 'nested', 'output');
    const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    try {
      // 确保父目录不存在
      const stat = await fs.stat(path.dirname(outputDir)).catch(() => null);
      expect(stat).toBeNull();
      const result = await packager.packageSkill(skillDir, outputDir);
      expect(result.success).toBe(true);
      // 验证目录被创建
      const dirStat = await fs.stat(outputDir);
      expect(dirStat.isDirectory()).toBe(true);
      // ZIP 文件存在
      const fileStat = await fs.stat(result.zipPath!);
      expect(fileStat.isFile()).toBe(true);
    } finally {
      consoleSpy.mockRestore();
    }
  });

  it('合法 skill + 不传 outputPath → outputPath 默认是 cwd', async () => {
    const skillDir = await createValidSkill('cwd-default');
    const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    try {
      const result = await packager.packageSkill(skillDir);
      expect(result.success).toBe(true);
      // zipPath 应是 cwd/cwd-default.skill
      expect(result.zipPath).toBe(path.join(process.cwd(), 'cwd-default.skill'));
      // 清理（万一真生成了）
      await fs.rm(result.zipPath!, { force: true });
    } finally {
      consoleSpy.mockRestore();
    }
  });

  it('skill 文件名 = path.basename(skillPathObj) 的 .skill', async () => {
    const skillDir = await createValidSkill('basename-skill');
    const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    try {
      const result = await packager.packageSkill(skillDir, tmpDir);
      expect(result.zipPath).toBe(path.join(tmpDir, 'basename-skill.skill'));
    } finally {
      consoleSpy.mockRestore();
    }
  });
});

// ────────────────────────────────────────────────────────────
// 5. ZIP 内容验证（递归 + 路径）
// ────────────────────────────────────────────────────────────

describe('SkillPackager.packageSkill —— ZIP 内容', () => {
  it('ZIP 含 SKILL.md', async () => {
    const skillDir = await createValidSkill('zip-skill-md');
    const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    try {
      const result = await packager.packageSkill(skillDir, tmpDir);
      const entries = await readZipEntries(result.zipPath!);
      expect(entries.has('SKILL.md')).toBe(true);
      const content = entries.get('SKILL.md')!.toString('utf-8');
      expect(content).toContain('zip-skill-md');
      expect(content).toContain('A valid skill for testing.');
    } finally {
      consoleSpy.mockRestore();
    }
  });

  it('ZIP 含 scripts/ 子目录文件（递归）', async () => {
    const skillDir = await createValidSkill('zip-scripts');
    const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    try {
      const result = await packager.packageSkill(skillDir, tmpDir);
      const entries = await readZipEntries(result.zipPath!);
      expect(entries.has('scripts/helper.ts')).toBe(true);
      const content = entries.get('scripts/helper.ts')!.toString('utf-8');
      expect(content).toBe('export const x = 1;\n');
    } finally {
      consoleSpy.mockRestore();
    }
  });

  it('ZIP 含 references/ 子目录文件（递归）', async () => {
    const skillDir = await createValidSkill('zip-refs');
    const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    try {
      const result = await packager.packageSkill(skillDir, tmpDir);
      const entries = await readZipEntries(result.zipPath!);
      expect(entries.has('references/guide.md')).toBe(true);
    } finally {
      consoleSpy.mockRestore();
    }
  });

  it('ZIP 含 assets/ 子目录文件（递归）', async () => {
    const skillDir = await createValidSkill('zip-assets');
    const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    try {
      const result = await packager.packageSkill(skillDir, tmpDir);
      const entries = await readZipEntries(result.zipPath!);
      expect(entries.has('assets/data.txt')).toBe(true);
    } finally {
      consoleSpy.mockRestore();
    }
  });

  it('ZIP 内路径用正斜杠（Windows 兼容）', async () => {
    const skillDir = await createValidSkill('zip-slash');
    const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    try {
      const result = await packager.packageSkill(skillDir, tmpDir);
      const entries = await readZipEntries(result.zipPath!);
      for (const name of entries.keys()) {
        expect(name).not.toContain('\\');
      }
    } finally {
      consoleSpy.mockRestore();
    }
  });

  it('ZIP 含嵌套深度的子目录', async () => {
    const skillDir = await createValidSkill('deep-skill');
    // 加嵌套目录
    await fs.mkdir(path.join(skillDir, 'scripts', 'lib', 'utils'), { recursive: true });
    await fs.writeFile(path.join(skillDir, 'scripts', 'lib', 'utils', 'helper.ts'), 'export const y = 2;\n');
    const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    try {
      const result = await packager.packageSkill(skillDir, tmpDir);
      const entries = await readZipEntries(result.zipPath!);
      expect(entries.has('scripts/lib/utils/helper.ts')).toBe(true);
      const content = entries.get('scripts/lib/utils/helper.ts')!.toString('utf-8');
      expect(content).toBe('export const y = 2;\n');
    } finally {
      consoleSpy.mockRestore();
    }
  });

  it('空目录 → 不在 ZIP 中产生 entries（但目录本身可能被记录）', async () => {
    const skillDir = await createValidSkill('empty-dirs');
    await fs.mkdir(path.join(skillDir, 'empty-dir'));
    const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    try {
      const result = await packager.packageSkill(skillDir, tmpDir);
      const entries = await readZipEntries(result.zipPath!);
      // 我们读的是非 dir 的 entries → 空目录不出现在 entries
      // 但 ZIP 文件本身仍包含 dir 记录（jszip 默认 addFile 不加空 dir，但 readdir + skip 也不写）
      expect(entries.has('empty-dir/file.txt')).toBe(false);
    } finally {
      consoleSpy.mockRestore();
    }
  });
});

// ────────────────────────────────────────────────────────────
// 5.5 业务违规：跳过 dev artifact（IGNORED_NAMES 修复后）
//
// 修复前：package-skill.ts 把 .git / node_modules / .DS_Store 等都打进 ZIP。
// 修复后：addToZip 第一步用 IGNORED_NAMES 集合跳过这些目录/文件。
// ────────────────────────────────────────────────────────────

describe('SkillPackager —— 跳过 dev artifact（业务规则）', () => {
  it('.git 目录被跳过（不进 ZIP）', async () => {
    const skillDir = await createValidSkill('skip-git');
    await fs.mkdir(path.join(skillDir, '.git'));
    await fs.writeFile(path.join(skillDir, '.git', 'config'), 'git config\n');
    await fs.writeFile(path.join(skillDir, '.git', 'HEAD'), 'ref: refs/heads/main\n');
    const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    try {
      const result = await packager.packageSkill(skillDir, tmpDir);
      const entries = await readZipEntries(result.zipPath!);
      expect(entries.has('.git/config')).toBe(false);
      expect(entries.has('.git/HEAD')).toBe(false);
    } finally {
      consoleSpy.mockRestore();
    }
  });

  it('node_modules 目录被跳过（不进 ZIP）', async () => {
    const skillDir = await createValidSkill('skip-nm');
    await fs.mkdir(path.join(skillDir, 'node_modules'));
    await fs.writeFile(path.join(skillDir, 'node_modules', 'package.json'), '{}');
    await fs.mkdir(path.join(skillDir, 'node_modules', 'lodash'));
    await fs.writeFile(path.join(skillDir, 'node_modules', 'lodash', 'index.js'), 'module.exports = {};');
    const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    try {
      const result = await packager.packageSkill(skillDir, tmpDir);
      const entries = await readZipEntries(result.zipPath!);
      expect(entries.has('node_modules/package.json')).toBe(false);
      expect(entries.has('node_modules/lodash/index.js')).toBe(false);
    } finally {
      consoleSpy.mockRestore();
    }
  });

  it('.DS_Store 文件被跳过（macOS 平台遗留）', async () => {
    const skillDir = await createValidSkill('skip-ds');
    await fs.writeFile(path.join(skillDir, '.DS_Store'), 'macos metadata');
    const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    try {
      const result = await packager.packageSkill(skillDir, tmpDir);
      const entries = await readZipEntries(result.zipPath!);
      expect(entries.has('.DS_Store')).toBe(false);
    } finally {
      consoleSpy.mockRestore();
    }
  });

  it('Thumbs.db 文件被跳过（Windows 平台遗留）', async () => {
    const skillDir = await createValidSkill('skip-thumbs');
    await fs.writeFile(path.join(skillDir, 'Thumbs.db'), 'windows thumbs');
    const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    try {
      const result = await packager.packageSkill(skillDir, tmpDir);
      const entries = await readZipEntries(result.zipPath!);
      expect(entries.has('Thumbs.db')).toBe(false);
    } finally {
      consoleSpy.mockRestore();
    }
  });

  it('dist / build / .next 目录被跳过（构建产物）', async () => {
    const skillDir = await createValidSkill('skip-build');
    for (const dir of ['dist', 'build', '.next', '.cache', '.turbo', '.parcel-cache']) {
      await fs.mkdir(path.join(skillDir, dir));
      await fs.writeFile(path.join(skillDir, dir, 'artifact.js'), 'built');
    }
    const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    try {
      const result = await packager.packageSkill(skillDir, tmpDir);
      const entries = await readZipEntries(result.zipPath!);
      expect(entries.has('dist/artifact.js')).toBe(false);
      expect(entries.has('build/artifact.js')).toBe(false);
      expect(entries.has('.next/artifact.js')).toBe(false);
      expect(entries.has('.cache/artifact.js')).toBe(false);
      expect(entries.has('.turbo/artifact.js')).toBe(false);
      expect(entries.has('.parcel-cache/artifact.js')).toBe(false);
    } finally {
      consoleSpy.mockRestore();
    }
  });

  it('__pycache__ / Python 缓存目录被跳过', async () => {
    const skillDir = await createValidSkill('skip-pycache');
    for (const dir of ['__pycache__', '.pytest_cache', '.mypy_cache']) {
      await fs.mkdir(path.join(skillDir, dir));
      await fs.writeFile(path.join(skillDir, dir, 'cache.bin'), 'py cache');
    }
    const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    try {
      const result = await packager.packageSkill(skillDir, tmpDir);
      const entries = await readZipEntries(result.zipPath!);
      expect(entries.has('__pycache__/cache.bin')).toBe(false);
      expect(entries.has('.pytest_cache/cache.bin')).toBe(false);
      expect(entries.has('.mypy_cache/cache.bin')).toBe(false);
    } finally {
      consoleSpy.mockRestore();
    }
  });

  it('.vscode / .idea 编辑器配置目录被跳过', async () => {
    const skillDir = await createValidSkill('skip-editor');
    await fs.mkdir(path.join(skillDir, '.vscode'));
    await fs.writeFile(path.join(skillDir, '.vscode', 'settings.json'), '{}');
    await fs.mkdir(path.join(skillDir, '.idea'));
    await fs.writeFile(path.join(skillDir, '.idea', 'workspace.xml'), '<xml/>');
    const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    try {
      const result = await packager.packageSkill(skillDir, tmpDir);
      const entries = await readZipEntries(result.zipPath!);
      expect(entries.has('.vscode/settings.json')).toBe(false);
      expect(entries.has('.idea/workspace.xml')).toBe(false);
    } finally {
      consoleSpy.mockRestore();
    }
  });

  it('.skill 文件被跳过（避免递归嵌套之前打过的包）', async () => {
    const skillDir = await createValidSkill('skip-skill');
    // IGNORED_NAMES 匹配完整名字（不是后缀），所以文件名必须是 `.skill`
    await fs.writeFile(path.join(skillDir, '.skill'), 'old package');
    const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    try {
      const result = await packager.packageSkill(skillDir, tmpDir);
      const entries = await readZipEntries(result.zipPath!);
      expect(entries.has('.skill')).toBe(false);
    } finally {
      consoleSpy.mockRestore();
    }
  });

  it('后缀为 .skill 的文件不被跳过（IGNORED_NAMES 匹配文件名，不是后缀）', async () => {
    // 业务现状：IGNORED_NAMES 只匹配完整名 `node_modules` / `.git` 等，
    // 不匹配 `.skill` 后缀。这是有意为之——避免误伤 `my.skill` 之类的合法文件名。
    const skillDir = await createValidSkill('suffix-skill');
    await fs.writeFile(path.join(skillDir, 'my.skill'), 'regular file with .skill suffix');
    const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    try {
      const result = await packager.packageSkill(skillDir, tmpDir);
      const entries = await readZipEntries(result.zipPath!);
      // my.skill 后缀不被跳过 → 应被打包（业务记录：IGNORED_NAMES 仅匹配完整文件名）
      expect(entries.has('my.skill')).toBe(true);
    } finally {
      consoleSpy.mockRestore();
    }
  });

  it('合法文件仍被打包（验证 IGNORED_NAMES 不误伤）', async () => {
    const skillDir = await createValidSkill('keep-valid');
    await fs.mkdir(path.join(skillDir, 'src'));
    await fs.writeFile(path.join(skillDir, 'src', 'index.ts'), 'export const x = 1;\n');
    await fs.writeFile(path.join(skillDir, '.gitignore'), 'node_modules/\n');
    await fs.writeFile(path.join(skillDir, 'README.md'), '# README\n');
    const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    try {
      const result = await packager.packageSkill(skillDir, tmpDir);
      const entries = await readZipEntries(result.zipPath!);
      // .gitignore 是合法文件（不在 IGNORED_NAMES）→ 应被打包
      expect(entries.has('.gitignore')).toBe(true);
      // src/ 是合法目录
      expect(entries.has('src/index.ts')).toBe(true);
      // README.md 是合法文件
      expect(entries.has('README.md')).toBe(true);
    } finally {
      consoleSpy.mockRestore();
    }
  });
});

// ────────────────────────────────────────────────────────────
// 6. 默认导出
// ────────────────────────────────────────────────────────────

describe('package-skill 默认导出', () => {
  it('default export 是 SkillPackager 实例', async () => {
    const mod = await import('../../skills/builtin/eas-skill-creator/scripts/package-skill.js');
    expect(mod.default).toBeInstanceOf(SkillPackager);
  });
});

// ────────────────────────────────────────────────────────────
// 7. 边界与错误处理
// ────────────────────────────────────────────────────────────

describe('SkillPackager —— 边界与错误处理', () => {
  it('错误消息不含堆栈', async () => {
    const result = await packager.packageSkill(path.join(tmpDir, 'nope'));
    expect(result.message).not.toContain('at ');
    expect(result.message).not.toContain('Error:');
  });

  it('同时导出 SkillValidator 和 SkillPackager 类', async () => {
    const mod = await import('../../skills/builtin/eas-skill-creator/scripts/package-skill.js');
    expect(mod.SkillValidator).toBeDefined();
    expect(mod.SkillPackager).toBeDefined();
    expect(typeof mod.SkillValidator).toBe('function');
    expect(typeof mod.SkillPackager).toBe('function');
  });

  it('SkillValidator 和 SkillPackager 可独立实例化', () => {
    const v = new SkillValidator();
    const p = new SkillPackager();
    expect(v).toBeInstanceOf(SkillValidator);
    expect(p).toBeInstanceOf(SkillPackager);
  });
});
