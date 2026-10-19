/**
 * report.ts 单元测试 (Report Generator)
 *
 * 参考规范：temp/easbot/packages/utils/src/bus/__tests__/bus-event.test.ts
 *
 * 覆盖维度：
 * - `generatePrefillReport`：产出 11 章节齐全的 Markdown；frontmatter 7 键；
 *   §4 / §5 / §6 / §9 由机器填充；§1/2/3/7/8 为占位模板
 * - `generateFindingsChecklist`：纯问题分类清单，按 P0/P1/P2/P3 分组；
 *   表格含 ID / 维度 / 检查方法 / 现象 / 文件:行 / 修正建议 / 状态
 */

import { describe, it, expect } from 'vitest';
import { generateFindingsChecklist, generatePrefillReport } from '../../skills/builtin/eas-skill-creator/scripts/src/report.js';
import type { ReviewResult } from '../../skills/builtin/eas-skill-creator/scripts/src/types.js';

function makeResult(findings: ReviewResult['findings']): ReviewResult {
  return {
    skillDir: '/tmp/test-skill',
    scannedAt: '2026-10-19T10:00:00.000Z',
    findings,
    bySeverity: { P0: 0, P1: 0, P2: 0, P3: 0 },
    byDimension: { ST: 0, CN: 0, SE: 0, CF: 0, AC: 0 },
  };
}

describe('report', () => {
  describe('generatePrefillReport', () => {
    it('frontmatter 含 7 个键：title / type / date / reviewer / scope / status / related', () => {
      const md = generatePrefillReport(makeResult([]));
      expect(md).toContain('title:');
      expect(md).toContain('type: review');
      expect(md).toContain('date: "2026-10-19"');
      expect(md).toContain('reviewer:');
      expect(md).toContain('scope: /tmp/test-skill');
      expect(md).toContain('status:');
      expect(md).toContain('related:');
    });

    it('frontmatter 不含 name / description / category / author 等技能字段', () => {
      const md = generatePrefillReport(makeResult([]));
      // 不能有顶层 name: 或 description:
      expect(md).not.toMatch(/^name:/m);
      expect(md).not.toMatch(/^description:/m);
      expect(md).not.toMatch(/^category:/m);
      expect(md).not.toMatch(/^author:/m);
    });

    it('含 11 个章节标题', () => {
      const md = generatePrefillReport(makeResult([]));
      const sections = [
        '## 1. 评审对象',
        '## 2. 入口加载证据',
        '## 3. 评审输入检查',
        '## 4. 机械预检结果',
        '## 5. 五维度评分',
        '## 6. 发现项明细',
        '## 7. 豁免项',
        '## 8. 修正与复验',
        '## 9. 结论',
        '## 10. 回溯链接',
        '## 11. 修订记录',
      ];
      for (const s of sections) {
        expect(md).toContain(s);
      }
    });

    it('P0 命中时 §9 结论写「不通过」', () => {
      const r = makeResult([
        {
          id: 'ST-001',
          dimension: 'ST',
          severity: 'P0',
          checkMethod: 'auto',
          message: 'fail',
        },
      ]);
      const md = generatePrefillReport(r);
      expect(md).toContain('**结论**：不通过');
    });

    it('§6 发现项按维度分组', () => {
      const r = makeResult([
        {
          id: 'ST-001',
          dimension: 'ST',
          severity: 'P1',
          checkMethod: 'auto',
          message: 'a',
        },
        {
          id: 'CN-001',
          dimension: 'CN',
          severity: 'P1',
          checkMethod: 'manual',
          message: 'b',
        },
      ]);
      const md = generatePrefillReport(r);
      expect(md).toMatch(/6\.1 维度：结构 \(ST\)/);
      expect(md).toMatch(/6\.2 维度：内容 \(CN\)/);
    });
  });

  describe('generateFindingsChecklist', () => {
    it('标题为「评审发现项清单」', () => {
      const md = generateFindingsChecklist(makeResult([]));
      expect(md).toContain('# 评审发现项清单');
    });

    it('总览部分含 P0/P1/P2/P3 计数 + 五维度', () => {
      const md = generateFindingsChecklist(makeResult([]));
      expect(md).toContain('**严重度**：P0 = 0 / P1 = 0 / P2 = 0 / P3 = 0');
      expect(md).toContain('**维度**：结构 ST 0 / 内容 CN 0 / 语义 SE 0 / 规范 CF 0 / 落地 AC 0');
    });

    it('无发现项时只显示总览，不显示分组', () => {
      const md = generateFindingsChecklist(makeResult([]));
      expect(md).not.toMatch(/## P0 级别/);
      expect(md).not.toMatch(/## P1 级别/);
    });

    it('按严重度分组（P0 独立段）', () => {
      const r = makeResult([
        {
          id: 'ST-001',
          dimension: 'ST',
          severity: 'P0',
          checkMethod: 'auto',
          message: 'p0 msg',
          evidence: 'x.md:10',
        },
        {
          id: 'CF-001',
          dimension: 'CF',
          severity: 'P1',
          checkMethod: 'auto',
          message: 'p1 msg',
        },
        {
          id: 'AC-001',
          dimension: 'AC',
          severity: 'P2',
          checkMethod: 'auto',
          message: 'p2 msg',
        },
      ]);
      const md = generateFindingsChecklist(r);
      expect(md).toMatch(/## P0 级别（1 条）/);
      expect(md).toMatch(/## P1 级别（1 条）/);
      expect(md).toMatch(/## P2 级别（1 条）/);
      expect(md).toContain('| ST-001 | ST | auto | p0 msg | `x.md:10` |');
      expect(md).toContain('| CF-001 | CF | auto | p1 msg |');
      expect(md).toContain('| AC-001 | AC | auto | p2 msg |');
    });

    it('自动结论（P0>0 → 不通过）', () => {
      const r = makeResult([
        {
          id: 'X',
          dimension: 'ST',
          severity: 'P0',
          checkMethod: 'auto',
          message: 'p0',
        },
      ]);
      const md = generateFindingsChecklist(r);
      expect(md).toContain('**结论**（自动预判）：不通过');
    });

    it('自动结论（全 0 → 通过）', () => {
      const md = generateFindingsChecklist(makeResult([]));
      expect(md).toContain('**结论**（自动预判）：通过');
    });

    it('表格列含：ID / 维度 / 检查方法 / 现象 / `文件:行` / 修正建议 / 状态', () => {
      // 表格头在 P0/P1/P2/P3 段内（无 findings 时不输出）
      const md = generateFindingsChecklist(
        makeResult([
          {
            id: 'X-001',
            dimension: 'ST',
            severity: 'P1',
            checkMethod: 'auto',
            message: 'sample',
            evidence: 'x.md:1',
          },
        ]),
      );
      expect(md).toContain('| ID | 维度 | 检查方法 | 现象 | `文件:行` | 修正建议 | 状态 |');
    });

    it('「Agent 判读说明」段存在', () => {
      const md = generateFindingsChecklist(makeResult([]));
      expect(md).toContain('## Agent 判读说明');
      expect(md).toContain('每项 MUST 经 Agent 判读');
    });

    it('提醒 manual 判据需 Agent 独立核查', () => {
      const md = generateFindingsChecklist(makeResult([]));
      // 实际为：` `manual` 判据（34 项；详见 review-spec §7）MUST 由 Agent 独立核查`
      expect(md).toMatch(/`?manual`?\s*判据/);
      expect(md).toMatch(/MUST 由 Agent 独立核查/);
      expect(md).toMatch(/34\s*项/);
    });

    it('evidence 与 fix 缺失时用 `—` 占位', () => {
      const r = makeResult([
        {
          id: 'X',
          dimension: 'ST',
          severity: 'P0',
          checkMethod: 'auto',
          message: 'no evidence/fix',
        },
      ]);
      const md = generateFindingsChecklist(r);
      expect(md).toContain('| — |');
    });

    it('所有项的「状态」列都是「待 Agent 判读」', () => {
      const r = makeResult([
        {
          id: 'A',
          dimension: 'ST',
          severity: 'P0',
          checkMethod: 'auto',
          message: 'a',
        },
        {
          id: 'B',
          dimension: 'CN',
          severity: 'P1',
          checkMethod: 'manual',
          message: 'b',
        },
      ]);
      const md = generateFindingsChecklist(r);
      const agentJudgments = md.match(/待 Agent 判读/g) ?? [];
      expect(agentJudgments).toHaveLength(2);
    });
  });
});
