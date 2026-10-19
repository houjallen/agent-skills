#!/usr/bin/env tsx
/**
 * 评审报告生成器 (Report Generator)
 *
 * 把 ReviewResult 折叠为 references/templates/00NN-review.md 的预填内容——
 * Agent 复制后只需补 7 个 manual 项（`manual` 字段的人工核查结论）与「不在本次范围」。
 *
 * 模板字段对齐 review-spec §9.2（11 章节）。
 */

import type { Finding, ReviewResult } from './types.js';
import { summarize, verdict } from './types.js';

const FRONTMATTER_KEYS = ['title', 'type', 'date', 'reviewer', 'scope', 'status', 'related'];

function buildFrontmatter(skillDir: string, date: string): string {
  return [
    '---',
    `title: ${skillDir} 评审（${date}）`,
    'type: review',
    `date: "${date}"`,
    'reviewer: <Agent 或姓名>',
    `scope: ${skillDir}`,
    'status: <草拟 / 有条件通过 / 通过 / 不通过>',
    'related:',
    '  - <eas-skill-creator>/references/review-spec.md',
    '---',
  ].join('\n');
}

function section4(results: ReviewResult): string {
  const lines: string[] = [];
  lines.push('## 4. 机械预检结果 (Automated Preflight)');
  lines.push('');
  lines.push('### 4.0 变量替换 (Variables)');
  lines.push('');
  lines.push('| 占位符 | 替换为 |');
  lines.push('| --- | --- |');
  lines.push('| `<skillPath>` | <本技能实际安装路径> |');
  lines.push('| `<skill-dir>` | ' + results.skillDir + ' |');
  lines.push('');
  lines.push('### 4.1 结构校验');
  lines.push('');
  lines.push('```bash');
  lines.push('npx tsx <skillPath>/scripts/quick-validate.ts <skill-dir>');
  lines.push('npx tsx <skillPath>/scripts/quick-validate.ts <skill-dir> --complete');
  lines.push('```');
  lines.push('');
  lines.push('- **退出码**：<0 / 1>；**输出**：<关键输出>');
  lines.push('- **结论**：✅ / ❌（❌ → 按规范 §6.1 表记对应检查项）');
  lines.push('');
  lines.push('### 4.2 其余预检项');
  lines.push('');
  lines.push('| 项 | 命令 | 覆盖检查项 | 结论 | 判级 |');
  lines.push('| --- | --- | --- | --- | --- |');
  for (const f of results.findings) {
    lines.push(`| ${f.id} | <review.ts 自动> | ${f.id} | ❌ | ${f.severity} |`);
  }
  lines.push('');
  lines.push('> **豁免**：① 已加 HTML 注释声明为「教学展示」的块内字面量；② 命中 `<eas-skill-creator>/references/trusted-sources.md` 豁免清单的引用——命中 MUST NOT 记为违规。');
  return lines.join('\n');
}

function section5(results: ReviewResult): string {
  const { bySeverity, byDimension } = summarize(results.findings);
  const lines: string[] = [];
  lines.push('## 5. 五维度评分 (Five-Dimension Score)');
  lines.push('');
  lines.push('| 维度 | P0 | P1 | P2 | P3 | 备注 |');
  lines.push('| --- | --- | --- | --- | --- | --- |');
  for (const dim of ['ST', 'CN', 'SE', 'CF', 'AC'] as const) {
    const dimFindings = results.findings.filter((f) => f.dimension === dim);
    const cnt = (s: 'P0' | 'P1' | 'P2' | 'P3') => dimFindings.filter((f) => f.severity === s).length;
    lines.push(
      `| ${dim === 'ST' ? '结构 ST' : dim === 'CN' ? '内容 CN' : dim === 'SE' ? '语义 SE' : dim === 'CF' ? '规范 CF' : '落地 AC'} | ${cnt('P0')} | ${cnt('P1')} | ${cnt('P2')} | ${cnt('P3')} |  |`,
    );
  }
  lines.push(`| **合计** | **${bySeverity.P0}** | **${bySeverity.P1}** | **${bySeverity.P2}** | **${bySeverity.P3}** | — |`);
  return lines.join('\n');
}

function section6(results: ReviewResult): string {
  const lines: string[] = [];
  lines.push('## 6. 发现项明细 (Findings)');
  lines.push('');
  const byDim: Record<string, Finding[]> = { ST: [], CN: [], SE: [], CF: [], AC: [] };
  for (const f of results.findings) byDim[f.dimension]!.push(f);
  const dimName: Record<string, string> = {
    ST: '结构',
    CN: '内容',
    SE: '语义',
    CF: '规范',
    AC: '落地',
  };
  for (const dim of ['ST', 'CN', 'SE', 'CF', 'AC'] as const) {
    lines.push(`### 6.${['ST', 'CN', 'SE', 'CF', 'AC'].indexOf(dim) + 1} 维度：${dimName[dim]} (${dim})`);
    lines.push('');
    if (byDim[dim]!.length === 0) {
      lines.push('| ID | 检查项 | 严重度 | 证据 | 修正建议 | 状态 |');
      lines.push('| --- | --- | --- | --- | --- | --- |');
      lines.push('| — | （无） | — | — | — | — |');
      lines.push('');
      continue;
    }
    lines.push('| ID | 检查项 | 严重度 | 证据（现状） | 修正建议 | 状态 |');
    lines.push('| --- | --- | --- | --- | --- | --- |');
    for (const f of byDim[dim]!) {
      lines.push(`| ${f.id} | ${f.message} | ${f.severity} | ${f.evidence ?? '—'} | ${f.fix ?? '—'} | 待修 |`);
    }
    lines.push('');
  }
  return lines.join('\n');
}

function section9(results: ReviewResult): string {
  const { bySeverity } = summarize(results.findings);
  const v = verdict(bySeverity);
  return [
    '## 9. 结论 (Conclusion)',
    '',
    '- [ ] 通过（P0 = 0，P1 = 0）',
    '- [ ] 有条件通过（P0 = 0，P1 > 0 且全部附豁免理由）',
    '- [ ] 不通过（P0 > 0，必须修复）',
    '',
    `- **结论**：${v}`,
    `- **P0 数量**：${bySeverity.P0}（MUST = 0 才可合入 / 发布）`,
    `- **P1 数量**：${bySeverity.P1}（= 0 或全部豁免）`,
    `- **P2 / P3 数量**：${bySeverity.P2} / ${bySeverity.P3}（不阻塞）`,
    '- **重评判断**：<是否触发重评（review-spec.md §11.3 五条），及原因>',
  ].join('\n');
}

const SECTION10 = [
  '## 10. 回溯链接 (Backlinks)',
  '',
  '- **判据来源**：<宿主评审规范路径 + 章节>',
  '- **本技能评审规范**：`<eas-skill-creator>/references/review-spec.md`',
  '- **报告模板**：`<eas-skill-creator>/references/templates/00NN-review.md`',
  '- **上游决策 / 上一轮评审**：<编号 + 路径；无则写「无」>',
  `- **被评审对象**：${'<skill 目录路径>'}`,
].join('\n');

const SECTION11 = ['## 11. 修订记录 (Revision History)', '', '| 版本 | 日期 | 修订内容 | 修订人 |', '| --- | --- | --- | --- |', '| 1.0.0 | <YYYY-MM-DD> | 初版（review.ts 预填） | <name> |'].join(
  '\n',
);

const SECTION_HEADERS = [
  '# <skill-name> - 00NN: 评审结论（中文）',
  '',
  '<!-- 本报告由 `<eas-skill-creator>/scripts/review.ts` 预填；Agent 需补 7 处 manual 结论 + 章节 1/2/3/7/8。 -->',
  '',
  '> **评审日期**：<YYYY-MM-DD>',
  '> **评审者**：<name>（自主推进，待 Review）',
  '> **状态**：📋 草拟 / 🟡 有条件通过 / ✅ 通过 / ❌ 不通过',
  '> **类型**：技能文件评审',
  '> **判据来源**：<宿主评审规范章节，如 <cwd>/AGENTS.md §14>；无宿主规范时写「本技能 review-spec.md 缺省基线」',
  '> **豁免清单**：已加载 `<eas-skill-creator>/references/trusted-sources.md`（是 / 否）',
  '> **影响范围**：技能 <skill-name>（+ 项目级同步文件，若有）',
  '> **关联决策**：<若有上游决策 / 上一轮评审，列编号>',
  '',
  '---',
  '',
  '## 1. 评审对象 (Review Target)',
  '',
  '- **类型**：<builtin 技能 / tools 技能 / dev 技能 / 提示词 / 项目级变更>',
  '- **范围**：全量文件清单（行数为评审时刻快照）',
  '',
  '| 文件 | 行数 | 角色 | 本次是否评审 |',
  '| --- | --- | --- | --- |',
  '| `SKILL.md` | <N> | 入口 | 是 |',
  '| `references/<x>.md` | <N> | 按需参考 | 是 / 否 |',
  '| `scripts/<x>.ts` | <N> | 可执行脚本 | 是 / 否 |',
  '',
  '- **评审者**：<name>',
  '- **触发请求**：<用户原始诉求>',
  '- **不在本次范围**：<明确不评的内容，避免歧义>',
  '',
  '---',
  '',
  '## 2. 入口加载证据 (Entry Loading Evidence)',
  '',
  '| 步骤 | 加载对象 | 加载方式 | 判据已回填 |',
  '| --- | --- | --- | --- |',
  '| 1 | 生态导航技能 <name> | Skill 工具（按 name） | ✅ |',
  '| 2 | 结构规范技能 `eas-skill-creator` | Skill 工具（按 name） | ✅ |',
  '| 3 | 宿主评审规范 <path> | Read | ✅ |',
  '| 4 | <条件加载：提示词 / 规划规范> | Skill 工具（按 name） | — |',
  '',
  '---',
  '',
  '## 3. 评审输入检查 (Review Input Check)',
  '',
  '| # | 输入项 | 结论 | 说明 / 缺失处理 |',
  '| --- | --- | --- | --- |',
  '| I-1 | 判据来源 | ✅ / ❌ | <宿主规范章节 或 缺省基线声明> |',
  '| I-2 | 生态定位 | ✅ / ❌ | <未废弃 / 未被替代 / 职责边界> |',
  '| I-3 | 文件清单 | ✅ / ❌ | <含 / 缺；范围说明> |',
  '| I-4 | 范围声明 | ✅ / ❌ | <评什么 / 不评什么> |',
  '| I-5 | frontmatter | ✅ / ❌ | <name / description / 顶层键集合> |',
  '| I-6 | 体量快照 | ✅ / ❌ | <SKILL.md 与 references 行数> |',
  '| I-7 | 依赖清单 | ✅ / ❌ | <scripts 第三方 import 枚举> |',
  '| I-8 | 宿主同步面 | ✅ / ❌ | <需同步的项目级文件清单> |',
  '',
  '---',
  '',
  '## 7. 豁免项 (Waivers)',
  '',
  '<!-- 无豁免时 MUST 显式写「无」。P1 豁免 MUST 给理由，否则结论为不通过。 -->',
  '',
  '| # | 发现项 / 检查项 | 严重度 | 豁免理由 |',
  '| --- | --- | --- | --- |',
  '| — | （无） | — | — |',
  '',
  '---',
  '',
  '## 8. 修正与复验 (Fix and Re-verification)',
  '',
  '### 8.1 修正明细',
  '',
  '| # | 来源发现项 | 修改内容 | 文件 / 位置 | commit-prefix |',
  '| --- | --- | --- | --- | --- |',
  '| F-1 | <ID> | <改了什么> | `<path>#L<行>` | `[skill: x]` |',
  '',
  '### 8.2 复验结果',
  '',
  '| 复验项 | 命令 | 结果 |',
  '| --- | --- | --- |',
  '| 结构校验 | `npx tsx <skillPath>/scripts/quick-validate.ts <skill-dir>` | ✅ / ❌（退出码 <0/1>） |',
  "| 引用格式 | `rg -n '@[a-zA-Z0-9_-]+/' <skill-dir>` |  |",
  "| markdown 格式 | `npx prettier --check '<skill-dir>/**/*.md'` |  |",
  '',
  '### 8.3 剩余项与后续计划',
  '',
  '| # | 剩余发现项 | 严重度 | 后续处理方式 |',
  '| --- | --- | --- | --- |',
  '| R-1 | <ID> | P1 | <下轮 PR / 豁免> |',
  '',
  '---',
  '',
].join('\n');

/**
 * 生成「问题分类清单」——纯列表，按严重度+维度分组；
 * 区别于完整报告：不含「入口加载证据」「I-1~I-8」「修正复验」等管理字段。
 * Agent 拿到本清单后 MUST 自行判读每项语义 + 决定豁免 / 修正。
 *
 * 用途：嵌入主评审报告 `## 6. 发现项明细`；或独立成 `00NN-findings.md` 供脚本/CI 消费。
 */
export function generateFindingsChecklist(result: ReviewResult): string {
  const lines: string[] = [];
  lines.push('# 评审发现项清单 (Findings Checklist)');
  lines.push('');
  lines.push(`> **扫描目标**：${result.skillDir}`);
  lines.push(`> **扫描时间**：${result.scannedAt}`);
  lines.push('> **作用**：review.ts 机械预检产物；语义判读 MUST 由 Agent 逐条确认');
  lines.push('');
  lines.push(`## 总览 (${result.findings.length} 条)`);
  lines.push('');
  const { bySeverity, byDimension } = summarize(result.findings);
  lines.push(`**严重度**：P0 = ${bySeverity.P0} / P1 = ${bySeverity.P1} / P2 = ${bySeverity.P2} / P3 = ${bySeverity.P3}`);
  lines.push(`**维度**：结构 ST ${byDimension.ST} / 内容 CN ${byDimension.CN} / 语义 SE ${byDimension.SE} / 规范 CF ${byDimension.CF} / 落地 AC ${byDimension.AC}`);
  lines.push(`**结论**（自动预判）：${verdict(bySeverity)}`);
  lines.push('');
  lines.push('---');
  lines.push('');
  const groups: Record<string, Finding[]> = { P0: [], P1: [], P2: [], P3: [] };
  for (const f of result.findings) groups[f.severity]!.push(f);
  for (const sev of ['P0', 'P1', 'P2', 'P3'] as const) {
    if (groups[sev]!.length === 0) continue;
    lines.push(`## ${sev} 级别（${groups[sev]!.length} 条）`);
    lines.push('');
    lines.push('| ID | 维度 | 检查方法 | 现象 | `文件:行` | 修正建议 | 状态 |');
    lines.push('| --- | --- | --- | --- | --- | --- | --- |');
    for (const f of groups[sev]!) {
      lines.push(`| ${f.id} | ${f.dimension} | ${f.checkMethod} | ${f.message.replace(/\|/g, '\\|')} | \`${f.evidence ?? '—'}\` | ${(f.fix ?? '—').replace(/\|/g, '\\|')} | 待 Agent 判读 |`);
    }
    lines.push('');
  }
  lines.push('---');
  lines.push('');
  lines.push('## Agent 判读说明');
  lines.push('');
  lines.push('本清单由 `review.ts` 自动生成；**每项 MUST 经 Agent 判读**后再决定：');
  lines.push('');
  lines.push('- **保留修正**：按「修正建议」列落到 `8. 修正与复验` 表');
  lines.push('- **豁免**：在 `7. 豁免项` 表写理由');
  lines.push('- **误报**：从本表移除并在评审报告「不在本次范围」声明');
  lines.push('');
  lines.push('> `manual` 判据（34 项；详见 review-spec §7）MUST 由 Agent 独立核查，本脚本不覆盖。');
  return lines.join('\n');
}

/**
 * 生成完整预填报告（11 章节齐全；§4 / §5 / §6 / §9 由机器填充；§1/2/3/7/8 由 Agent 补）
 */
export function generatePrefillReport(result: ReviewResult): string {
  const date = result.scannedAt.split('T')[0] ?? result.scannedAt;
  const fm = buildFrontmatter(result.skillDir, date);
  return [
    fm,
    '',
    SECTION_HEADERS,
    section4(result),
    '',
    '---',
    '',
    section5(result),
    '',
    '---',
    '',
    section6(result),
    '',
    '---',
    '',
    section9(result),
    '',
    '---',
    '',
    SECTION10,
    '',
    '---',
    '',
    SECTION11,
    '',
    `**最后更新**：${date}`,
    '',
    `<!-- 由 review.ts 自动预填，frontmatter 仅含 ${FRONTMATTER_KEYS.length} 个键：${FRONTMATTER_KEYS.join(' / ')} -->`,
  ].join('\n');
}
