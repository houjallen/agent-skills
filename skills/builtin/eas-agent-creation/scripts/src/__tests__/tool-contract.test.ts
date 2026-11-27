/**
 * src/__tests__/tool-contract.test.ts
 *
 * Tool / 契约层单测 —— 补齐此前只靠 CLI e2e 间接覆盖的空白：
 * - operationSchema：6 个 operation 的合法/非法参数边界（直接单测，不 spawn 子进程）
 * - toolDefinition.args：Zod shape map 契约（字段齐全 + description）
 * - toolArgsSchema：buildToolArgs 产出的可执行 schema 能 parse / coerce
 * - HookEvent：上游 0.3.46 合法事件集（creation.* 存在、evolution.* 已移除）
 * - getSkillStorageRoot：host 注入 directory 覆盖 Instance.directory
 * - CreationStore.getStats：knowledgeCount 不再误用 patternCount
 * - CreationEvents.SkillCreated：门面层事件定义含完整载荷
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { HookEvent } from '@easbot/plugin';
import { operationSchema, toolDefinition, toolArgsSchema } from '../tool';
import { Creation } from '../creation';
import { DefaultCreationStore } from '../creation/store';
import { CreationEvents } from '../creation/events';
import type { Pattern, Knowledge } from '../creation/types';

const makePattern = (id: string): Pattern => ({
  id,
  type: 'successful',
  description: 'pattern one',
  conditions: [],
  actions: [],
  outcomes: [],
  confidence: 0.9,
  support: 1,
  derivedFromExperienceIds: [],
  updatedAt: new Date().toISOString(),
});

const makeKnowledge = (id: string, content: string): Knowledge => ({
  id,
  kind: 'procedural',
  content,
  source: { patternIds: [], experienceIds: [] },
  applicability: [],
  reliability: 0.9,
  updatedAt: new Date().toISOString(),
});

// ── 1. operationSchema：6 分支合法 / 非法边界 ─────────────────────

describe('operationSchema — 6 operations', () => {
  const validCases = [
    { operation: 'create', requirement: 'a'.repeat(10) },
    { operation: 'evolve', dryRun: true },
    { operation: 'assess', windowDays: 7 },
    { operation: 'list', limit: 20, offset: 0 },
    { operation: 'apply-plan', planId: 'plan-1', approvedBy: 'alice' },
    { operation: 'review', skillName: 'my-skill', temperature: 0.2 },
  ] as const;

  it('accepts a minimal valid payload for each of the 6 operations', () => {
    for (const payload of validCases) {
      expect(() => operationSchema.parse(payload)).not.toThrow();
    }
  });

  it('rejects unknown operation', () => {
    expect(() => operationSchema.parse({ operation: 'destroy-everything' })).toThrow();
  });

  it('create requires requirement with min length 10', () => {
    expect(() => operationSchema.parse({ operation: 'create', requirement: 'short' })).toThrow();
    expect(() => operationSchema.parse({ operation: 'create' })).toThrow();
  });

  it('assess windowDays is clamped to 1..90', () => {
    expect(() => operationSchema.parse({ operation: 'assess', windowDays: 0 })).toThrow();
    expect(() => operationSchema.parse({ operation: 'assess', windowDays: 91 })).toThrow();
    expect(operationSchema.parse({ operation: 'assess', windowDays: '7' }).operation).toBe('assess');
  });

  it('apply-plan requires non-empty planId and approvedBy', () => {
    expect(() => operationSchema.parse({ operation: 'apply-plan', planId: '', approvedBy: 'alice' })).toThrow();
    expect(() => operationSchema.parse({ operation: 'apply-plan', planId: 'p', approvedBy: '' })).toThrow();
  });

  it('review temperature clamped to 0..2 and topP to 0..1', () => {
    expect(() => operationSchema.parse({ operation: 'review', skillName: 's', temperature: 3 })).toThrow();
    expect(() => operationSchema.parse({ operation: 'review', skillName: 's', topP: 1.5 })).toThrow();
  });

  it('list coerce.number converts string limit/offset', () => {
    const parsed = operationSchema.parse({ operation: 'list', limit: '5', offset: '2' });
    if (parsed.operation !== 'list') throw new Error('expected list branch');
    expect(parsed.limit).toBe(5);
    expect(parsed.offset).toBe(2);
  });
});

// ── 2. toolDefinition.args：Zod shape map 契约 ────────────────────

describe('toolDefinition.args', () => {
  it('is a non-empty record of zod schemas with descriptions', () => {
    expect(typeof toolDefinition.args).toBe('object');
    const entries = Object.entries(toolDefinition.args as Record<string, { description?: string }>);
    expect(entries.length).toBeGreaterThanOrEqual(10);
    for (const [, schema] of entries) {
      expect(schema).toBeDefined();
      expect(typeof schema.description).toBe('string');
      expect(schema.description!.length).toBeGreaterThan(0);
    }
  });

  it('exposes all 6 operation flag fields plus review tuning knobs', () => {
    const keys = Object.keys(toolDefinition.args as Record<string, unknown>);
    for (const key of [
      'operation',
      'requirement',
      'hints',
      'scope',
      'dryRun',
      'windowDays',
      'mode',
      'limit',
      'offset',
      'planId',
      'approvedBy',
      'skillName',
      'temperature',
      'topP',
      'topK',
      'maxOutputTokens',
      'variant',
    ]) {
      expect(keys).toContain(key);
    }
  });

  it('toolArgsSchema parses and coerces CLI-style string values', () => {
    const parsed = toolArgsSchema.parse({ operation: 'review', skillName: 's', temperature: '0.3', maxOutputTokens: '1024' });
    expect(parsed.operation).toBe('review');
    expect((parsed as { temperature?: number }).temperature).toBe(0.3);
    expect((parsed as { maxOutputTokens?: number }).maxOutputTokens).toBe(1024);
  });

  it('toolArgsSchema rejects values out of range', () => {
    expect(() => toolArgsSchema.parse({ operation: 'review', skillName: 's', temperature: '9' })).toThrow();
  });
});

// ── 3. HookEvent：上游合法事件集 ──────────────────────────────────

describe('HookEvent contract (@easbot/plugin 0.3.46)', () => {
  it('includes creation.request / creation.complete', () => {
    expect(HookEvent.CreationRequest).toBe('creation.request');
    expect(HookEvent.CreationComplete).toBe('creation.complete');
  });

  it('does NOT expose evolution.request / evolution.complete', () => {
    const events = HookEvent as unknown as Record<string, string>;
    expect(events.EvolutionRequest).toBeUndefined();
    expect(events.EvolutionComplete).toBeUndefined();
  });
});

// ── 4. getSkillStorageRoot：host directory 覆盖 ───────────────────

describe('Creation.getSkillStorageRoot — directory override', () => {
  it('project scope honors an explicitly injected directory', () => {
    const injected = path.join(tmpdir(), `eas-creation-override-${process.pid}`);
    expect(Creation.getSkillStorageRoot('project', injected)).toBe(path.join(injected, '.easbot'));
  });

  it('global scope ignores directory (XDG config is stable)', () => {
    const injected = path.join(tmpdir(), `eas-creation-override-${process.pid}`);
    expect(Creation.getSkillStorageRoot('global', injected)).toBe(Creation.getSkillStorageRoot('global'));
  });
});

// ── 5. CreationStore.getStats：knowledgeCount 回归 ────────────────

describe('CreationStore.getStats — knowledgeCount', () => {
  let dir: string;
  let store: DefaultCreationStore;

  beforeEach(() => {
    dir = mkdtempSync(path.join(tmpdir(), `eas-creation-stats-${process.pid}-`));
    store = new DefaultCreationStore({ storageDir: dir });
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  it('counts knowledge independently from patterns', async () => {
    await store.upsertPattern(makePattern('pat-1'));
    await store.upsertKnowledge(makeKnowledge('know-1', 'knowledge one'));
    await store.upsertKnowledge(makeKnowledge('know-2', 'knowledge two'));

    const stats = await store.getStats();
    expect(stats.patternCount).toBe(1);
    expect(stats.knowledgeCount).toBe(2);
    expect(stats.knowledgeCount).not.toBe(stats.patternCount);
  });

  it('returns zero knowledgeCount on empty store', async () => {
    const stats = await store.getStats();
    expect(stats.knowledgeCount).toBe(0);
  });
});

// ── 6. CreationEvents.SkillCreated：完整载荷契约 ──────────────────

describe('CreationEvents.SkillCreated', () => {
  it('declares creation.skill.created with full payload fields', () => {
    expect(CreationEvents.SkillCreated.type).toBe('creation.skill.created');
    const parsed = CreationEvents.SkillCreated.properties.parse({
      specId: 's',
      name: 's',
      mode: 'generator',
      composition: 'single',
      path: '/tmp/s',
      trustLevel: 'sandbox',
      origin: { kind: 'created' },
    });
    expect(parsed).toMatchObject({ mode: 'generator', composition: 'single' });
  });
});
