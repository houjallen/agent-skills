#!/usr/bin/env tsx
/**
 * 评审结果统一类型 (Review Finding Type)
 *
 * 每个扫描器产出 `Finding[]`，由 review.ts 聚合 CLI 汇总、报告生成器消费。
 * 与 references/review-spec.md §7 判据 ID 对齐；新增判据时 MUST 在此补充。
 */

export type Severity = 'P0' | 'P1' | 'P2' | 'P3';

export type Dimension = 'ST' | 'CN' | 'SE' | 'CF' | 'AC';

export type CheckMethod = 'auto' | 'manual' | 'glob' | 'grep';

/**
 * 单条扫描发现项
 * - `id` 对应 review-spec §7 判据 ID（如 ST-011 / CF-003）
 * - `message` 是人类可读的一句话结论
 * - `evidence` 是命令输出或文件:行号（与 §6 机械预检输出一致）
 * - `fix` 是规范内 §10.2 正范例的指针
 */
export interface Finding {
  id: string;
  dimension: Dimension;
  severity: Severity;
  checkMethod: CheckMethod;
  message: string;
  evidence?: string;
  fix?: string;
}

/**
 * 扫描器接口：每个扫描器可独立调用，也可由聚合 CLI 串行调用
 */
export interface Scanner {
  name: string;
  /** 简要说明，输出报告时展示 */
  description: string;
  /** 执行扫描；返回 Finding[]；抛错视为整扫描器失败 */
  scan(skillDir: string): Promise<Finding[]>;
}

/**
 * 聚合结果：包含所有扫描器产出与统计
 */
export interface ReviewResult {
  skillDir: string;
  scannedAt: string;
  findings: Finding[];
  bySeverity: Record<Severity, number>;
  byDimension: Record<Dimension, number>;
}

/**
 * 严重度计数初始化
 */
export function emptySeverityCount(): Record<Severity, number> {
  return { P0: 0, P1: 0, P2: 0, P3: 0 };
}

export function emptyDimensionCount(): Record<Dimension, number> {
  return { ST: 0, CN: 0, SE: 0, CF: 0, AC: 0 };
}

/**
 * 汇总工具：把 Finding[] 折叠为分维分级的计数
 */
export function summarize(findings: Finding[]): {
  bySeverity: Record<Severity, number>;
  byDimension: Record<Dimension, number>;
} {
  const bySeverity = emptySeverityCount();
  const byDimension = emptyDimensionCount();
  for (const f of findings) {
    bySeverity[f.severity] += 1;
    byDimension[f.dimension] += 1;
  }
  return { bySeverity, byDimension };
}

/**
 * 结论判定（与 review-spec §8.2 对齐）
 */
export function verdict(bySeverity: Record<Severity, number>, exemptP1Count = 0): string {
  if (bySeverity.P0 > 0) return '不通过';
  if (bySeverity.P1 > 0 && bySeverity.P1 === exemptP1Count) return '有条件通过';
  if (bySeverity.P1 > 0) return '不通过';
  return '通过';
}
