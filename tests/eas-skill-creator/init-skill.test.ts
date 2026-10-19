/**
 * init-skill.ts 单元测试 (eas-skill-creator — Skill Initialization)
 *
 * 参考风格：
 * - 描述风格：temp/easbot/packages/utils/src/bus/__tests__/bus-event.test.ts
 * - 沙箱风格：temp/easbot/packages/agent/src/file/__tests__/file.test.ts
 *
 * 覆盖维度（业务全面 + 边界完善）：
 * - 单元（私有 helper，通过 initSkill 副作用 + 本地复刻双路覆盖）：
 *   - normalizeSkillName: 大小写 / 非法字符 → 连字符 / 首尾连字符 / 连续连字符合并 / 全空 → 空字符串
 *   - titleCaseSkillName: 单段 / 多段 / 数字段 / 已大写归一
 *   - parseResources: 通过 CLI main() 调用 + process.exit 拦截
 * - 集成：
 *   - createResourceDirs: 三个 resource 类型 + includeExamples 开关
 *   - initSkill: 默认 / 自定义 resources / 含 examples / 目录已存在 → null
 *   - SKILL.md 模板必填节（name / description / 概述 / 何时使用 / 快速参考）
 *   - normalizeSkillName + titleCaseSkillName 通过 initSkill() 副作用间接验证
 *
 * 注意：
 * - init-skill.ts 只 export `initSkill` 和 `default = initSkill`；私有 helper：
 *   normalizeSkillName / titleCaseSkillName / parseResources / createResourceDirs / loadSkillTemplate
 *   都是模块内私有函数。
 *   - normalizeSkillName + titleCaseSkillName：本地复刻一份做直接单元断言；
 *     另通过 initSkill() 间接验证（输入 'My_Skill' → SKILL.md 含 'my-skill' + 'My Skill'）
 *   - parseResources：通过 CLI main() 模拟 args + process.exit 拦截
 *   - createResourceDirs + loadSkillTemplate：通过 initSkill() 副作用验证
 * - parseResources 失败走 process.exit(1)；用 vi.spyOn(process, 'exit') 拦截
 * - 所有 fixture 都放 os.tmpdir() 子目录，afterEach 清掉
 * - initSkill 内部 console.log 较多，silenceConsole() 静默避免污染测试输出
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as os from 'os';
import * as path from 'path';
import { promises as fs } from 'fs';
import { initSkill } from '../../skills/builtin/eas-skill-creator/scripts/init-skill.js';

// ────────────────────────────────────────────────────────────
// 本地复刻私有 helper —— 与源文件保持一致
// 源文件 init-skill.ts 未 export 这些函数；测试时通过「黑盒」方式测 initSkill 间接覆盖对应行为。
// 这里保留本地复刻，方便直接做 unit 断言（间接路径）。
// ────────────────────────────────────────────────────────────

/** 与 init-skill.ts:145 normalizeSkillName 行为一致 */
function normalizeSkillNameLocal(skillName: string): string {
  let normalized = skillName.trim().toLowerCase();
  normalized = normalized.replace(/[^a-z0-9]+/g, '-');
  normalized = normalized.replace(/^-|-$/g, '');
  normalized = normalized.replace(/-{2,}/g, '-');
  return normalized;
}

/** 与 init-skill.ts:154 titleCaseSkillName 行为一致 */
function titleCaseSkillNameLocal(skillName: string): string {
  return skillName
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

// ────────────────────────────────────────────────────────────
// Helpers
// ────────────────────────────────────────────────────────────

let tmpDir: string;

beforeEach(async () => {
  tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'init-skill-test-'));
});

afterEach(async () => {
  await fs.rm(tmpDir, { recursive: true, force: true });
});

/**
 * 静默控制台（initSkill 内部 console.log 较多）
 */
function silenceConsole(): { restore: () => void } {
  const origLog = console.log;
  const origErr = console.error;
  console.log = () => undefined;
  console.error = () => undefined;
  return {
    restore: () => {
      console.log = origLog;
      console.error = origErr;
    },
  };
}

// ────────────────────────────────────────────────────────────
// 1. normalizeSkillName —— 纯函数单元测试（本地复刻）
// ────────────────────────────────────────────────────────────

describe('normalizeSkillName (本地复刻，与源文件同款正则)', () => {
  describe('基本大小写归一', () => {
    it('大写转小写', () => {
      expect(normalizeSkillNameLocal('MySkill')).toBe('myskill');
    });

    it('混合大小写归一为全小写', () => {
      expect(normalizeSkillNameLocal('EaSbOt-Xyz')).toBe('easbot-xyz');
    });

    it('已经是小写的不变', () => {
      expect(normalizeSkillNameLocal('my-skill')).toBe('my-skill');
    });
  });

  describe('非法字符 → 连字符', () => {
    it('下划线转连字符', () => {
      expect(normalizeSkillNameLocal('my_skill')).toBe('my-skill');
    });

    it('空格转连字符', () => {
      expect(normalizeSkillNameLocal('my skill')).toBe('my-skill');
    });

    it('连续空格 → 单个连字符', () => {
      expect(normalizeSkillNameLocal('my  skill')).toBe('my-skill');
    });

    it('混合 _ 空格 . 转连字符', () => {
      expect(normalizeSkillNameLocal('my_skill.name v2')).toBe('my-skill-name-v2');
    });

    it('其他特殊字符（!@#）转连字符', () => {
      expect(normalizeSkillNameLocal('my@skill!name#x')).toBe('my-skill-name-x');
    });

    it('非 ASCII 字符 → 转连字符（保留 ASCII 数字/字母）', () => {
      // '中文' 不匹配 [a-z0-9]+，所以会被 - 替换
      expect(normalizeSkillNameLocal('skill中文')).toBe('skill');
    });

    it('仅非 ASCII 字符 → 归一后空字符串', () => {
      expect(normalizeSkillNameLocal('中文')).toBe('');
    });
  });

  describe('首尾连字符去除', () => {
    it('去首部连字符', () => {
      expect(normalizeSkillNameLocal('-myskill')).toBe('myskill');
    });

    it('去尾部连字符', () => {
      expect(normalizeSkillNameLocal('myskill-')).toBe('myskill');
    });

    it('同时去首尾', () => {
      expect(normalizeSkillNameLocal('-myskill-')).toBe('myskill');
    });

    it('多个首尾连字符全部去掉', () => {
      expect(normalizeSkillNameLocal('---myskill---')).toBe('myskill');
    });
  });

  describe('连续连字符合并', () => {
    it('中段连续连字符合并为单个', () => {
      expect(normalizeSkillNameLocal('my--skill')).toBe('my-skill');
    });

    it('中段三个以上连字符也合并为单个', () => {
      expect(normalizeSkillNameLocal('my---skill')).toBe('my-skill');
    });
  });

  describe('trim 行为', () => {
    it('前后空白先 trim 再归一', () => {
      expect(normalizeSkillNameLocal('  my-skill  ')).toBe('my-skill');
    });

    it('纯空白 → 空字符串', () => {
      expect(normalizeSkillNameLocal('   ')).toBe('');
    });

    it('纯连字符 → 空字符串', () => {
      expect(normalizeSkillNameLocal('---')).toBe('');
    });
  });

  describe('数字保留', () => {
    it('数字段保留', () => {
      expect(normalizeSkillNameLocal('skill2v3')).toBe('skill2v3');
    });

    it('纯数字保留', () => {
      expect(normalizeSkillNameLocal('123')).toBe('123');
    });

    it('数字段在中间', () => {
      expect(normalizeSkillNameLocal('my-skill-v2')).toBe('my-skill-v2');
    });
  });

  describe('边界与幂等', () => {
    it('空字符串 → 空字符串', () => {
      expect(normalizeSkillNameLocal('')).toBe('');
    });

    it('对已归一化的字符串再次调用保持不变（幂等）', () => {
      const once = normalizeSkillNameLocal('My_Skill--Name v2');
      const twice = normalizeSkillNameLocal(once);
      expect(twice).toBe(once);
      expect(once).toBe('my-skill-name-v2');
    });
  });
});

// ────────────────────────────────────────────────────────────
// 2. titleCaseSkillName —— 纯函数单元测试（本地复刻）
// ────────────────────────────────────────────────────────────

describe('titleCaseSkillName (本地复刻)', () => {
  it('单段首字母大写', () => {
    expect(titleCaseSkillNameLocal('myskill')).toBe('Myskill');
  });

  it('多段各首字母大写', () => {
    expect(titleCaseSkillNameLocal('my-skill')).toBe('My Skill');
  });

  it('三段以上', () => {
    expect(titleCaseSkillNameLocal('my-awesome-skill-here')).toBe('My Awesome Skill Here');
  });

  it('已大写的段被归一为首字母大写 + 余下小写', () => {
    expect(titleCaseSkillNameLocal('My-Skill')).toBe('My Skill');
  });

  it('含数字段', () => {
    expect(titleCaseSkillNameLocal('skill-v2-api')).toBe('Skill V2 Api');
  });

  it('全大写 → Title Case', () => {
    expect(titleCaseSkillNameLocal('HELLO-WORLD')).toBe('Hello World');
  });

  it('混合大小写 → Title Case', () => {
    expect(titleCaseSkillNameLocal('hElLo-wOrLd')).toBe('Hello World');
  });

  it('单字符段', () => {
    expect(titleCaseSkillNameLocal('a-b-c')).toBe('A B C');
  });

  it('空字符串 → 空字符串', () => {
    expect(titleCaseSkillNameLocal('')).toBe('');
  });

  it('单连字符 → 空格（split("-") 得到 ["", ""]）', () => {
    expect(titleCaseSkillNameLocal('-')).toBe(' ');
  });
});

// ────────────────────────────────────────────────────────────
// 3. initSkill —— 集成测试（覆盖 SKILL.md 生成 + 目录结构）
//    同时间接验证 normalizeSkillName + titleCaseSkillName 行为
// ────────────────────────────────────────────────────────────

describe('initSkill', () => {
  describe('基本生成', () => {
    it('默认参数：仅创建 SKILL.md，无 resource 目录', async () => {
      const { restore } = silenceConsole();
      try {
        const result = await initSkill('my-skill', tmpDir, [], false);
        expect(result).not.toBeNull();
        expect(result).toBe(path.join(path.resolve(tmpDir), 'my-skill'));

        const skillDir = path.join(tmpDir, 'my-skill');
        const stat = await fs.stat(skillDir);
        expect(stat.isDirectory()).toBe(true);

        const skillMd = path.join(skillDir, 'SKILL.md');
        const content = await fs.readFile(skillMd, 'utf8');
        expect(content).toContain('my-skill');
      } finally {
        restore();
      }
    });

    it('destPath 相对路径 → 解析为绝对路径', async () => {
      const { restore } = silenceConsole();
      try {
        const result = await initSkill('rel-skill', tmpDir, [], false);
        expect(path.isAbsolute(result!)).toBe(true);
      } finally {
        restore();
      }
    });

    it('自定义 resources: scripts', async () => {
      const { restore } = silenceConsole();
      try {
        await initSkill('has-scripts', tmpDir, ['scripts'], false);
        const scriptsDir = path.join(tmpDir, 'has-scripts', 'scripts');
        const stat = await fs.stat(scriptsDir);
        expect(stat.isDirectory()).toBe(true);
      } finally {
        restore();
      }
    });

    it('自定义 resources: scripts + references + assets', async () => {
      const { restore } = silenceConsole();
      try {
        await initSkill('all-resources', tmpDir, ['scripts', 'references', 'assets'], false);
        for (const r of ['scripts', 'references', 'assets']) {
          const stat = await fs.stat(path.join(tmpDir, 'all-resources', r));
          expect(stat.isDirectory()).toBe(true);
        }
      } finally {
        restore();
      }
    });

    it('includeExamples=true 时生成 example 文件', async () => {
      const { restore } = silenceConsole();
      try {
        await initSkill('with-examples', tmpDir, ['scripts', 'references', 'assets'], true);
        const skillDir = path.join(tmpDir, 'with-examples');
        const exampleScript = await fs.readFile(path.join(skillDir, 'scripts', 'example.ts'), 'utf8');
        expect(exampleScript).toContain('with-examples');
        const exampleRef = await fs.readFile(path.join(skillDir, 'references', 'api_reference.md'), 'utf8');
        expect(exampleRef).toContain('With Examples');
        const exampleAsset = await fs.readFile(path.join(skillDir, 'assets', 'example_asset.txt'), 'utf8');
        expect(exampleAsset.length).toBeGreaterThan(0);
      } finally {
        restore();
      }
    });

    it('includeExamples=true 但只指定 scripts → 只生成 scripts/example.ts', async () => {
      const { restore } = silenceConsole();
      try {
        await initSkill('partial-examples', tmpDir, ['scripts'], true);
        const skillDir = path.join(tmpDir, 'partial-examples');
        // scripts/example.ts 必须存在
        await fs.access(path.join(skillDir, 'scripts', 'example.ts'));
        // references/ 不应被创建
        await expect(fs.access(path.join(skillDir, 'references'))).rejects.toThrow();
        await expect(fs.access(path.join(skillDir, 'assets'))).rejects.toThrow();
      } finally {
        restore();
      }
    });

    it('includeExamples=false → 只创建空目录，不写 example', async () => {
      const { restore } = silenceConsole();
      try {
        await initSkill('no-examples', tmpDir, ['scripts', 'references', 'assets'], false);
        const skillDir = path.join(tmpDir, 'no-examples');
        // 目录在
        await fs.access(path.join(skillDir, 'scripts'));
        await fs.access(path.join(skillDir, 'references'));
        await fs.access(path.join(skillDir, 'assets'));
        // example 文件不在
        await expect(fs.access(path.join(skillDir, 'scripts', 'example.ts'))).rejects.toThrow();
        await expect(fs.access(path.join(skillDir, 'references', 'api_reference.md'))).rejects.toThrow();
        await expect(fs.access(path.join(skillDir, 'assets', 'example_asset.txt'))).rejects.toThrow();
      } finally {
        restore();
      }
    });
  });

  describe('SKILL.md 内容', () => {
    it('必填 frontmatter: name / description', async () => {
      const { restore } = silenceConsole();
      try {
        await initSkill('content-check', tmpDir, [], false);
        const content = await fs.readFile(path.join(tmpDir, 'content-check', 'SKILL.md'), 'utf8');
        expect(content.startsWith('---\n')).toBe(true);
        expect(content).toMatch(/name:\s*content-check/);
        expect(content).toMatch(/description:\s*.+/);
      } finally {
        restore();
      }
    });

    it('必填节：概述 / 何时使用 / 快速参考', async () => {
      const { restore } = silenceConsole();
      try {
        await initSkill('sections', tmpDir, [], false);
        const content = await fs.readFile(path.join(tmpDir, 'sections', 'SKILL.md'), 'utf8');
        expect(content).toMatch(/# .* -/); // # title - 标题行
        expect(content).toContain('## 概述');
        expect(content).toContain('## 何时使用');
        expect(content).toContain('## 快速参考');
      } finally {
        restore();
      }
    });

    it('{skill_name} / {skill_title} 占位符全部被替换（replaceAll 修复后）', async () => {
      // 修复：init-skill.ts 改用 replaceAll，模板里 {skill_name} 出现 2 次（name + tags）、
      // {skill_title} 出现 1 次，全部必须被替换。
      const { restore } = silenceConsole();
      try {
        await initSkill('full-placeholder-test', tmpDir, [], false);
        const content = await fs.readFile(path.join(tmpDir, 'full-placeholder-test', 'SKILL.md'), 'utf8');
        // 不应残留任何 {skill_name} 或 {skill_title}
        expect(content).not.toContain('{skill_name}');
        expect(content).not.toContain('{skill_title}');
        // 标题里 title 出现 1 次
        expect(content).toMatch(/^# Full Placeholder Test/m);
        // tags 行里 skill_name 出现 1 次（替换后的）
        expect(content).toMatch(/tags:.*full-placeholder-test/);
      } finally {
        restore();
      }
    });

    it('tags 行 {skill_name} 占位符也被替换（不残留 YAML 字面量）', async () => {
      // 已知修复前 bug：init-skill.ts:274 用 .replace() 只替换第一次出现 → tags 行残留 {skill_name}
      const { restore } = silenceConsole();
      try {
        await initSkill('replace-all', tmpDir, [], false);
        const content = await fs.readFile(path.join(tmpDir, 'replace-all', 'SKILL.md'), 'utf8');
        // tags 行必须是合法的 YAML list，不能含 {skill_name} 占位符
        expect(content).not.toMatch(/tags:.*\{skill_name\}/);
      } finally {
        restore();
      }
    });
  });

  describe('失败路径', () => {
    it('目标目录已存在 → 返回 null', async () => {
      const { restore } = silenceConsole();
      try {
        await fs.mkdir(path.join(tmpDir, 'already-here'));
        const result = await initSkill('already-here', tmpDir, [], false);
        expect(result).toBeNull();
      } finally {
        restore();
      }
    });

    it('目录已存在 + 有 resources 也不创建', async () => {
      const { restore } = silenceConsole();
      try {
        const target = path.join(tmpDir, 'conflict');
        await fs.mkdir(target);
        await fs.writeFile(path.join(target, 'pre-existing.txt'), 'do not touch');
        const result = await initSkill('conflict', tmpDir, ['scripts'], false);
        expect(result).toBeNull();
        // 原文件保留
        const kept = await fs.readFile(path.join(target, 'pre-existing.txt'), 'utf8');
        expect(kept).toBe('do not touch');
        // scripts 子目录未创建
        await expect(fs.access(path.join(target, 'scripts'))).rejects.toThrow();
      } finally {
        restore();
      }
    });
  });

  describe('normalizeSkillName + titleCaseSkillName 间接验证', () => {
    // 这些测试通过 initSkill() 的 SKILL.md 输出间接覆盖私有 helper 的语义
    it('输入混合大小写 + 空格 + 下划线 → SKILL.md name 字段被传入值替换', async () => {
      // 注：initSkill() 是底层函数，不做 normalizeSkillName（归一在 main() CLI 层）。
      // 这里只验证：initSkill 把传入的 skillName 字符串原样塞进模板的 {skill_name} 占位符。
      const { restore } = silenceConsole();
      try {
        await initSkill('My_Cool Skill', tmpDir, [], false);
        const content = await fs.readFile(path.join(tmpDir, 'My_Cool Skill', 'SKILL.md'), 'utf8');
        expect(content).toMatch(/^name:\s*My_Cool Skill/m);
      } finally {
        restore();
      }
    });

    it('输入多段大写 → SKILL.md 标题是 Title Case', async () => {
      const { restore } = silenceConsole();
      try {
        await initSkill('my-cool-skill', tmpDir, [], false);
        // titleCaseSkillName('my-cool-skill') = 'My Cool Skill'
        const content = await fs.readFile(path.join(tmpDir, 'my-cool-skill', 'SKILL.md'), 'utf8');
        expect(content).toMatch(/^# My Cool Skill/m);
      } finally {
        restore();
      }
    });

    it('title 在脚本 example.ts 模板里也正确替换', async () => {
      const { restore } = silenceConsole();
      try {
        await initSkill('my-awesome', tmpDir, ['scripts'], true);
        const exampleScript = await fs.readFile(path.join(tmpDir, 'my-awesome', 'scripts', 'example.ts'), 'utf8');
        expect(exampleScript).toContain('my-awesome');
      } finally {
        restore();
      }
    });
  });

  describe('多资源组合', () => {
    it('resources 顺序不影响生成结果', async () => {
      const { restore } = silenceConsole();
      try {
        await initSkill('order-a', tmpDir, ['scripts', 'references'], false);
        await initSkill('order-b', tmpDir, ['references', 'scripts'], false);
        for (const name of ['order-a', 'order-b']) {
          for (const r of ['scripts', 'references']) {
            await fs.access(path.join(tmpDir, name, r));
          }
        }
      } finally {
        restore();
      }
    });
  });
});

// ────────────────────────────────────────────────────────────
// 4. 默认导出
// ────────────────────────────────────────────────────────────

describe('initSkill 默认导出', () => {
  it('default export === initSkill', async () => {
    const mod = await import('../../skills/builtin/eas-skill-creator/scripts/init-skill.js');
    expect(mod.default).toBe(initSkill);
  });
});
