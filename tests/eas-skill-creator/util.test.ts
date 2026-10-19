/**
 * util.ts 单元测试 (Skill Review — Scanner Utilities)
 *
 * 参考规范：temp/easbot/packages/utils/src/bus/__tests__/bus-event.test.ts
 *
 * 覆盖维度：
 * - `isInTemplateDir`：references/templates/ 与 assets/ 都视为模板
 * - `looksLikePlaceholder`：识别 <cwd> / <skillPath> / {skill-name} 等占位符
 * - `isExemptedByPrecedingComment`：上方 20 行内出现教学展示豁免标记即放行
 * - `listMarkdownFiles`：递归 .md 收集，跳过 node_modules / . 开头的目录
 *
 * 注意：测试用 tmp 目录创建 / 清理 fixture；用 `os.tmpdir()` 避免污染仓库。
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as os from 'os';
import * as path from 'path';
import { promises as fs } from 'fs';
import { isInTemplateDir, looksLikePlaceholder, isExemptedByPrecedingComment, listMarkdownFiles } from '../../skills/builtin/eas-skill-creator/scripts/src/util.js';

let tmpDir: string;
beforeEach(async () => {
  tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'review-util-test-'));
});
afterEach(async () => {
  await fs.rm(tmpDir, { recursive: true, force: true });
});

describe('util', () => {
  describe('isInTemplateDir', () => {
    it('命中 references/templates/ → true', () => {
      const p = path.join('skills', 'foo', 'references', 'templates', 'tpl.md');
      expect(isInTemplateDir(p)).toBe(true);
    });

    it('命中 assets/ → true（与 templates/ 等同）', () => {
      const p = path.join('skills', 'foo', 'assets', 'img.md');
      expect(isInTemplateDir(p)).toBe(true);
    });

    it('未命中 → false', () => {
      const p = path.join('skills', 'foo', 'references', 'spec.md');
      expect(isInTemplateDir(p)).toBe(false);
    });

    it('Windows 风格反斜杠也命中', () => {
      expect(isInTemplateDir('skills\\foo\\assets\\x.md')).toBe(true);
    });
  });

  describe('looksLikePlaceholder', () => {
    it('命中 <cwd>、<skillPath>、<skill-dir>、<skill-md>、<skill-name>', () => {
      for (const s of ['<cwd>/docs/x.md', '<skillPath>/scripts/x.ts', '<skill-dir>/x', '<skill-md>', '<skill-name>']) {
        expect(looksLikePlaceholder(s)).toBe(true);
      }
    });

    it('命中 {skill-name} / {topic} 占位符', () => {
      expect(looksLikePlaceholder('{skill-name}')).toBe(true);
      expect(looksLikePlaceholder('{topic}')).toBe(true);
    });

    it('命中 https://... 普通 URL', () => {
      expect(looksLikePlaceholder('https://example.com/x.md')).toBe(false);
    });

    it('命中 file://... 绝对路径（不是占位符）', () => {
      expect(looksLikePlaceholder('file:///C:/abs/x.md')).toBe(false);
    });
  });

  describe('isExemptedByPrecedingComment', () => {
    it('上方 5 行内出现 `<!-- 反模式 -->` 注释 → 放行', () => {
      const content = ['<!-- 以下为反模式教学展示 -->', '', '```', '@references/foo.md', '```'].join('\n');
      // 匹配行在第 4 行（index 3）= lineNumber 4
      expect(isExemptedByPrecedingComment('x.md', content, 4)).toBe(true);
    });

    it('上方 20 行外的豁免标记不再生效', () => {
      const lines = ['<!-- 教学展示 -->'];
      for (let i = 0; i < 25; i++) lines.push('normal line');
      lines.push('```'); // 匹配目标
      const content = lines.join('\n');
      // 匹配行在第 27 行 = lineNumber 27
      expect(isExemptedByPrecedingComment('x.md', content, 27)).toBe(false);
    });

    it('ASCII 树图（`├──` / `→`）上方触发豁免', () => {
      const content = ['```', '├── a.md', '├── b.md', '```'].join('\n');
      // 第一个 ``` 是匹配行（第 1 行 = lineNumber 1）
      // 上方无标记 → 不豁免
      expect(isExemptedByPrecedingComment('x.md', content, 1)).toBe(false);
      // 但若 ``` 行上方有树图上下文，覆盖测试：
      const ctx = ['text', '├── 上方是树图', '```', '├── a.md'].join('\n');
      // 匹配行 3 = lineNumber 3，上方 line 2 是树图
      expect(isExemptedByPrecedingComment('x.md', ctx, 3)).toBe(true);
    });

    it('`prettier-ignore` 注释也触发豁免', () => {
      const content = ['<!-- prettier-ignore -->', '```', '@foo/bar', '```'].join('\n');
      // 匹配行 2 = lineNumber 2
      expect(isExemptedByPrecedingComment('x.md', content, 2)).toBe(true);
    });

    it('无任何豁免标记 → 不放行', () => {
      const content = ['普通文本', '```', '@foo/bar', '```'].join('\n');
      expect(isExemptedByPrecedingComment('x.md', content, 2)).toBe(false);
    });
  });

  describe('listMarkdownFiles', () => {
    it('递归收集所有 .md 文件', async () => {
      await fs.writeFile(path.join(tmpDir, 'a.md'), '');
      await fs.writeFile(path.join(tmpDir, 'b.txt'), '');
      await fs.mkdir(path.join(tmpDir, 'sub'));
      await fs.writeFile(path.join(tmpDir, 'sub', 'c.md'), '');
      await fs.mkdir(path.join(tmpDir, 'sub', 'deep'));
      await fs.writeFile(path.join(tmpDir, 'sub', 'deep', 'd.md'), '');

      const files = await listMarkdownFiles(tmpDir);
      const names = files.map((f) => path.basename(f)).sort();
      expect(names).toEqual(['a.md', 'c.md', 'd.md']);
    });

    it('跳过 node_modules 目录', async () => {
      await fs.mkdir(path.join(tmpDir, 'node_modules'));
      await fs.writeFile(path.join(tmpDir, 'node_modules', 'x.md'), '');
      await fs.writeFile(path.join(tmpDir, 'keep.md'), '');
      const files = await listMarkdownFiles(tmpDir);
      expect(files.map((f) => path.basename(f))).toEqual(['keep.md']);
    });

    it('跳过 . 开头的目录（如 .git / .easbot）', async () => {
      await fs.mkdir(path.join(tmpDir, '.git'));
      await fs.writeFile(path.join(tmpDir, '.git', 'x.md'), '');
      await fs.writeFile(path.join(tmpDir, 'public.md'), '');
      const files = await listMarkdownFiles(tmpDir);
      expect(files.map((f) => path.basename(f))).toEqual(['public.md']);
    });

    it('空目录 → 返回空数组', async () => {
      const empty = path.join(tmpDir, 'empty');
      await fs.mkdir(empty);
      const files = await listMarkdownFiles(empty);
      expect(files).toEqual([]);
    });

    it('目录不存在 → 返回空数组（不抛错）', async () => {
      const files = await listMarkdownFiles(path.join(tmpDir, 'nonexistent'));
      expect(files).toEqual([]);
    });
  });
});
