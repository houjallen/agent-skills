#!/usr/bin/env tsx
/**
 * frontmatter 扫描器 (Frontmatter Scanner) — 零外部依赖版
 *
 * 覆盖 review-spec §7 / §6.1 / §6.5 判据中 frontmatter 相关的可固化项。
 *
 * **零外部依赖约束**（与 script-specification.md §1 一致）：
 * 本扫描器 MUST NOT 引入 `js-yaml` / `jszip` / 任何 npm 包。
 * YAML 解析由**宿主自带的 `quick-validate`** 负责（其用 js-yaml 是宿主项目自有依赖）。
 *
 * 本扫描器只做 **正则可判定** 的提示性检查（不报 P0 阻断）：
 *   - ST-003 顶层 13 键白名单（**提示 P2**，权威 P0 由 quick-validate 给出）
 *   - ST-004 metadata-only 字段在顶层（**提示 P2**）
 *   - CF-001 命名规范（**提示 P2**）
 *   - CN-004 description 长度 + 尖括号（**提示 P2**）
 *   - CF-006 占位符残留（**P1**，无需解析 frontmatter）
 *
 * **权威 P0 判定**：请宿主同时跑 `quick-validate`（[SKILL.md §核心脚本](../../SKILL.md)），
 * 本扫描器输出的 P0/P1 仅作辅助。Agent MUST 用两者交叉确认。
 */

import * as path from 'path';
import { promises as fs } from 'fs';
import type { Finding, Scanner } from '../types.js';
import { isExemptedByPrecedingComment } from '../util.js';

const ALLOWED_TOP_LEVEL = new Set([
  'name',
  'description',
  'license',
  'allowed-tools',
  'metadata',
  'mode',
  'composition',
  'secondaryModes',
  'compositionConnections',
  'behavior',
  'reviewer',
  'deliveryChecklist',
  'scope',
]);

const METADATA_ONLY = new Set(['category', 'version', 'author', 'compatibility', 'tags']);

const MAX_NAME_LEN = 64;
const MAX_DESC_LEN = 1024;
const DESC_SHOULD_LEN = 500;

const NAME_REGEX = /^[a-z0-9-]+$/;
const NAME_BOUNDARY = /(^-+)|(-{2,})|(-+$)/;

/**
 * 提取 frontmatter 原文 + 解析顶层键。
 *
 * **零外部依赖**实现：仅按行扫描 `^(\w[\w-]*):` 模式，不解析嵌套 / 多行 / 复杂引号。
 * 对应限制：
 * - 不解析 `metadata:` 块内嵌套键（因为不解析多行 + 缩进）
 * - 不解析多行 YAML 值（`>` / `|` 折叠）
 * - 不解析复杂字符串引号（`""` / `''` 内含 `:`）
 *
 * **YAML 解析的权威判定** → 走宿主的 `quick-validate.ts`（其用 js-yaml 完整解析）。
 */
function extractTopLevelKeys(yamlText: string): { topKeys: string[]; values: Map<string, string> } {
  const topKeys: string[] = [];
  const values = new Map<string, string>();
  const lines = yamlText.split(/\r?\n/);
  for (const line of lines) {
    // 顶层键：`name: foo`（顶格起头，无前导空格）
    const m = line.match(/^([a-zA-Z][\w-]*):\s*(.*)$/);
    if (!m || !m[1]) continue;
    const key = m[1];
    if (!topKeys.includes(key)) topKeys.push(key);
    if (m[2] !== undefined) {
      let v = m[2].trim();
      // 去掉简单引号
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
        v = v.slice(1, -1);
      }
      values.set(key, v);
    }
  }
  return { topKeys, values };
}

function extractFrontmatter(content: string): { yaml: string; body: string } | null {
  const m = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m || m[1] === undefined) return null;
  return { yaml: m[1], body: content.slice(m[0].length) };
}

export const frontmatterScanner: Scanner = {
  name: 'frontmatter',
  description: '轻量 frontmatter 提示性检查（零外部依赖；P0 由 quick-validate 兜底）',
  async scan(skillDir: string): Promise<Finding[]> {
    const findings: Finding[] = [];
    const skillMd = path.join(skillDir, 'SKILL.md');
    let content: string;
    try {
      content = await fs.readFile(skillMd, 'utf8');
    } catch {
      findings.push({
        id: 'ST-003',
        dimension: 'ST',
        severity: 'P0',
        checkMethod: 'auto',
        message: 'SKILL.md 不存在',
        evidence: skillMd,
        fix: '在技能根目录创建 SKILL.md',
      });
      return findings;
    }

    const fm = extractFrontmatter(content);
    if (!fm) {
      findings.push({
        id: 'ST-003',
        dimension: 'ST',
        severity: 'P0',
        checkMethod: 'auto',
        message: 'YAML frontmatter 格式非法（缺 `---` 闭合）',
        evidence: skillMd,
        fix: '补齐 frontmatter 闭合标记 `---`',
      });
      return findings;
    }

    const { topKeys, values } = extractTopLevelKeys(fm.yaml);

    // ST-003 / ST-004：仅作 P2 提示（权威 P0 由 quick-validate 兜底）
    if (!topKeys.includes('name')) {
      findings.push({
        id: 'ST-003',
        dimension: 'ST',
        severity: 'P2',
        checkMethod: 'auto',
        message: 'frontmatter 缺 `name` 字段（提示性；quick-validate 会判 P0）',
        evidence: 'frontmatter 顶层键：' + (topKeys.join(', ') || '（无）'),
        fix: '添加 `name:` 字段（hyphen-case）',
      });
    }
    if (!topKeys.includes('description')) {
      findings.push({
        id: 'ST-003',
        dimension: 'ST',
        severity: 'P2',
        checkMethod: 'auto',
        message: 'frontmatter 缺 `description` 字段（提示性；quick-validate 会判 P0）',
        fix: '添加 `description:` 字段（详见 skill-spec.md §9.3）',
      });
    }

    const unexpected = topKeys.filter((k) => !ALLOWED_TOP_LEVEL.has(k));
    if (unexpected.length > 0) {
      findings.push({
        id: 'ST-003',
        dimension: 'ST',
        severity: 'P2',
        checkMethod: 'auto',
        message: `frontmatter 顶层含白名单外键：${unexpected.sort().join(', ')}（提示性；quick-validate 会判 P0）`,
        fix: '把非白名单字段收进 `metadata:` 子键',
      });
    }

    for (const k of topKeys) {
      if (METADATA_ONLY.has(k)) {
        findings.push({
          id: 'ST-004',
          dimension: 'ST',
          severity: 'P2',
          checkMethod: 'auto',
          message: `\`${k}\` 不得出现在顶层（与 skill-spec.md §9.4 一致；提示性）`,
          evidence: `frontmatter 顶层键: ${k}`,
          fix: `把 \`${k}\` 收进 \`metadata:\` 子键`,
        });
      }
    }

    // CF-001：命名规范（仅检查 name 字段文本）
    const nameVal = values.get('name');
    if (nameVal && typeof nameVal === 'string') {
      const n = nameVal.trim();
      if (!NAME_REGEX.test(n)) {
        findings.push({
          id: 'CF-001',
          dimension: 'CF',
          severity: 'P2',
          checkMethod: 'auto',
          message: `Name '${n}' 应为 hyphen-case（提示性；quick-validate 会判 P0）`,
          fix: '改为小写字母 + 数字 + 连字符',
        });
      } else if (NAME_BOUNDARY.test(n)) {
        findings.push({
          id: 'CF-001',
          dimension: 'CF',
          severity: 'P2',
          checkMethod: 'auto',
          message: `Name '${n}' 不能以连字符开头 / 结尾 / 含连续连字符`,
          fix: '把首尾连字符去掉，合并连续连字符',
        });
      } else if (n.length > MAX_NAME_LEN) {
        findings.push({
          id: 'CF-001',
          dimension: 'CF',
          severity: 'P2',
          checkMethod: 'auto',
          message: `Name 超 64 字符（${n.length}）`,
          fix: '精简 name 长度',
        });
      }
    }

    // CN-004：description 长度 + 尖括号（auto 部分）
    const descVal = values.get('description');
    if (descVal && typeof descVal === 'string') {
      const d = descVal;
      if (d.includes('<') || d.includes('>')) {
        findings.push({
          id: 'CN-004',
          dimension: 'CN',
          severity: 'P0',
          checkMethod: 'auto',
          message: 'Description 含尖括号 `<` / `>`（快速正则可判，置信度高）',
          evidence: 'frontmatter `description` 字段',
          fix: '移除尖括号；如需占位用「〔…〕」或换行表达',
        });
      }
      if (d.length > MAX_DESC_LEN) {
        findings.push({
          id: 'CN-004',
          dimension: 'CN',
          severity: 'P2',
          checkMethod: 'auto',
          message: `Description 超 1024 字符（${d.length}；提示性，字符串多行截断可能导致误报，请以 quick-validate 为准）`,
          fix: '精简 description 至 ≤ 1024 字符',
        });
      } else if (d.length > DESC_SHOULD_LEN) {
        findings.push({
          id: 'AC-005',
          dimension: 'AC',
          severity: 'P2',
          checkMethod: 'auto',
          message: `Description 超过 500 字符 SHOULD 阈值（当前 ${d.length}；提示性）`,
          fix: '精简到 ≤ 500 字符，便于 Agent 上下文预算',
        });
      }
    }

    // CF-006：占位符残留（P1，无需解析 frontmatter）
    if (/\[TODO:|<TODO:|<!--\s*TODO\b/.test(content)) {
      findings.push({
        id: 'CF-006',
        dimension: 'CF',
        severity: 'P1',
        checkMethod: 'auto',
        message: '正文残留 `[TODO:...]` / `<TODO:...>` / `<!-- TODO -->` 占位符',
        evidence: skillMd,
        fix: '替换为真实内容',
      });
    }
    const PLACEHOLDER_RE = /\{skill-name\}|\{topic\}|<YYYY-MM-DD>|<name>/;
    if (PLACEHOLDER_RE.test(content)) {
      const lines = content.split(/\r?\n/);
      for (let i = 0; i < lines.length; i++) {
        if (!PLACEHOLDER_RE.test(lines[i] ?? '')) continue;
        if (isExemptedByPrecedingComment(skillMd, content, i + 1)) continue;
        findings.push({
          id: 'CF-006',
          dimension: 'CF',
          severity: 'P1',
          checkMethod: 'auto',
          message: '正文残留未替换的 `{placeholder}` / `<YYYY-MM-DD>` 等占位符',
          evidence: `${path.basename(skillMd)}:${i + 1}`,
          fix: '替换为真实内容；如属模板则加 HTML 注释声明为「教学展示」',
        });
        break;
      }
    }

    return findings;
  },
};

export default frontmatterScanner;
