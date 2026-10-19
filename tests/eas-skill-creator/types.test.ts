/**
 * types.ts 单元测试 (Skill Review — Type Definitions)
 *
 * 参考规范：temp/easbot/packages/utils/src/bus/__tests__/bus-event.test.ts
 *   - describe 嵌套分组
 *   - 每个 it 一个明确断言
 *   - 测试函数顶部 JSDoc 描述「覆盖维度」+「Mock 策略」+「注意」
 *
 * 覆盖维度：
 * - `Severity` / `Dimension` / `CheckMethod` 类型值的合法集合
 * - `emptySeverityCount` / `emptyDimensionCount` 初始为 0
 * - `summarize`：按 severity / dimension 折叠 Finding[]
 * - `verdict`：三档结论（通过 / 有条件通过 / 不通过）
 * - `Finding` 接口的最小字段（id / dimension / severity / checkMethod / message）
 */

import { describe, it, expect } from 'vitest';
import {
  emptyDimensionCount,
  emptySeverityCount,
  summarize,
  verdict,
  type Finding,
  type Severity,
  type Dimension,
  type CheckMethod,
} from '../../skills/builtin/eas-skill-creator/scripts/src/types.js';

describe('types', () => {
  describe('emptySeverityCount', () => {
    it('初始值 P0/P1/P2/P3 全部为 0', () => {
      const c = emptySeverityCount();
      expect(c.P0).toBe(0);
      expect(c.P1).toBe(0);
      expect(c.P2).toBe(0);
      expect(c.P3).toBe(0);
    });

    it('返回新对象（不同次调用不共享引用）', () => {
      const a = emptySeverityCount();
      const b = emptySeverityCount();
      expect(a).not.toBe(b);
    });
  });

  describe('emptyDimensionCount', () => {
    it('初始值 ST/CN/SE/CF/AC 全部为 0', () => {
      const c = emptyDimensionCount();
      expect(c.ST).toBe(0);
      expect(c.CN).toBe(0);
      expect(c.SE).toBe(0);
      expect(c.CF).toBe(0);
      expect(c.AC).toBe(0);
    });
  });

  describe('summarize', () => {
    const makeFinding = (dimension: Dimension, severity: Severity, id = 'TEST-001'): Finding => ({
      id,
      dimension,
      severity,
      checkMethod: 'manual',
      message: `test ${id}`,
    });

    it('空数组：严重度与维度全 0', () => {
      const r = summarize([]);
      expect(r.bySeverity).toEqual({ P0: 0, P1: 0, P2: 0, P3: 0 });
      expect(r.byDimension).toEqual({ ST: 0, CN: 0, SE: 0, CF: 0, AC: 0 });
    });

    it('单条 P0 ST 命中', () => {
      const r = summarize([makeFinding('ST', 'P0')]);
      expect(r.bySeverity.P0).toBe(1);
      expect(r.byDimension.ST).toBe(1);
      expect(r.bySeverity.P1).toBe(0);
    });

    it('多条不同维度 + 严重度按分类累加', () => {
      const findings = [makeFinding('ST', 'P0', 'A'), makeFinding('ST', 'P1', 'B'), makeFinding('CF', 'P0', 'C'), makeFinding('AC', 'P2', 'D')];
      const r = summarize(findings);
      expect(r.bySeverity).toEqual({ P0: 2, P1: 1, P2: 1, P3: 0 });
      expect(r.byDimension).toEqual({ ST: 2, CN: 0, SE: 0, CF: 1, AC: 1 });
    });
  });

  describe('verdict', () => {
    it('P0 = 0 且 P1 = 0 → 通过', () => {
      expect(verdict({ P0: 0, P1: 0, P2: 5, P3: 0 })).toBe('通过');
    });

    it('P0 > 0 → 不通过（即使 P1/P2 全豁免）', () => {
      expect(verdict({ P0: 1, P1: 0, P2: 0, P3: 0 })).toBe('不通过');
    });

    it('P0 = 0 且 P1 > 0 但豁免数 == P1 → 有条件通过', () => {
      expect(verdict({ P0: 0, P1: 3, P2: 0, P3: 0 }, 3)).toBe('有条件通过');
    });

    it('P0 = 0 且 P1 > 0 但豁免数 < P1 → 不通过', () => {
      expect(verdict({ P0: 0, P1: 3, P2: 0, P3: 0 }, 1)).toBe('不通过');
    });

    it('P0 = 0 且 P1 = 0 即便 P2 / P3 大量 → 通过', () => {
      expect(verdict({ P0: 0, P1: 0, P2: 100, P3: 100 })).toBe('通过');
    });
  });

  describe('Finding 接口形状', () => {
    it('最小字段（id/dimension/severity/checkMethod/message）合法', () => {
      const f: Finding = {
        id: 'ST-001',
        dimension: 'ST',
        severity: 'P0',
        checkMethod: 'auto',
        message: 'hello',
      };
      expect(f.id).toBe('ST-001');
      expect(f.dimension).toBe('ST');
      expect(f.severity).toBe('P0');
      expect(f.checkMethod).toBe('auto');
    });

    it('可选字段（evidence / fix）可省略', () => {
      const f: Finding = {
        id: 'CF-002',
        dimension: 'CF',
        severity: 'P1',
        checkMethod: 'auto',
        message: 'no evidence',
      };
      expect(f.evidence).toBeUndefined();
      expect(f.fix).toBeUndefined();
    });

    it('四种 CheckMethod 取值都能通过类型', () => {
      const methods: CheckMethod[] = ['auto', 'manual', 'glob', 'grep'];
      for (const m of methods) {
        const f: Finding = {
          id: 'X',
          dimension: 'ST',
          severity: 'P0',
          checkMethod: m,
          message: m,
        };
        expect(f.checkMethod).toBe(m);
      }
    });
  });
});
