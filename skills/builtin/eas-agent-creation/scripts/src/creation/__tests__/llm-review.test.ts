/**
 * src/creation/__tests__/llm-review.test.ts
 * Llm.reviewSkill 单元测试（P1-5：评审路径必须可单测验证）
 *
 * 范围：
 * - LLM 初始化 / reset 状态隔离 / ModelManager 声明
 * - ensureInitialized：从顶层 easbot.json 的 `model` 读标识（失败 fail-silent）
 * - 未声明 language 模型时抛 "language model is not configured"
 * - 模型解析失败（resolveLanguageModel 返回 undefined）时抛明确错误
 * - mock generateText 返回合法 JSON → 解析为 SkillReview
 * - mock 返回非 JSON → 降级为 rawOutput + score=0 + passed=false
 * - variant 拼接到 system message
 * - temperature / topP / topK / maxOutputTokens 透传
 * - providerOptions 自动推导被调用（不需调用方手动传）
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

const generateTextMock = vi.fn();

vi.mock('ai', () => ({
  generateText: (args: Record<string, unknown>) => generateTextMock(args),
}));

// Provider.getModel / ProviderTransform.providerOptions 必须能被 reviewSkill 调用
const providerGetModelMock = vi.fn(async (_provider: string, modelId: string) => ({ id: modelId, provider: 'anthropic' }));
const providerOptionsMock = vi.fn((_model: unknown, _opts: unknown) => ({}));

// `@easbot/llm` 模型层：应用层只声明标识，归一 / 兜底 / 实例化在本层闭环
const modelManagerDeclareMock = vi.fn();
const modelManagerResetMock = vi.fn();
const configGetMock = vi.fn(async () => ({ model: 'anthropic/claude-3-5-sonnet-20240620' }) as Record<string, unknown>);
const resolveLanguageModelMock = vi.fn(async (_input?: unknown) => makeMockModel() as unknown);

vi.mock('@easbot/llm', () => ({
  Provider: {
    getModel: (provider: string, modelId: string) => providerGetModelMock(provider, modelId),
  },
  ProviderTransform: {
    providerOptions: (model: unknown, opts: unknown) => providerOptionsMock(model, opts),
  },
  ModelManager: {
    declare: (models: unknown) => modelManagerDeclareMock(models),
    reset: () => modelManagerResetMock(),
  },
  Config: {
    get: () => configGetMock(),
  },
  resolveLanguageModel: (input: unknown) => resolveLanguageModelMock(input),
}));

import { Llm, formatModelRef } from '../../llm';
import type { LanguageModel } from 'ai';

const MOCK_MD = `---
name: sample
description: demo skill for unit testing
mode: generator
composition: single
---

# Sample

Brief description.

## When to Use

When testing.
`;

/**
 * 构造最小可用的 LanguageModel 假对象
 * （`@easbot/llm` 的 resolveLanguageModel 返回 LanguageModelV3 实例，含 .provider / .modelId）
 */
function makeMockModel(provider = 'anthropic', modelId = 'claude-3-5-sonnet-20240620'): LanguageModel {
  return { provider, modelId } as unknown as LanguageModel;
}

/** 已声明 language 模型标识的状态（最常见的 init 形态） */
function initWithModel(ref: unknown = 'anthropic/claude-3-5-sonnet-20240620'): void {
  Llm.init({ models: { language: ref as never } });
}

describe('Llm.reviewSkill', () => {
  beforeEach(() => {
    Llm.reset();
    generateTextMock.mockReset();
    providerGetModelMock.mockClear();
    providerOptionsMock.mockClear();
    modelManagerDeclareMock.mockClear();
    modelManagerResetMock.mockClear();
    configGetMock.mockReset();
    configGetMock.mockResolvedValue({ model: 'anthropic/claude-3-5-sonnet-20240620' });
    resolveLanguageModelMock.mockReset();
    resolveLanguageModelMock.mockResolvedValue(makeMockModel());
  });

  afterEach(() => {
    Llm.reset();
  });

  // ── 1. 初始化 + 状态隔离 ──────────────────────────────────

  it('init is idempotent', () => {
    initWithModel();
    const firstState = (Llm as unknown as { state?: { models: { language: unknown } } }).state;
    initWithModel();
    const secondState = (Llm as unknown as { state?: { models: { language: unknown } } }).state;
    expect(secondState).toBe(firstState);
  });

  it('isInitialized reflects state', () => {
    expect(Llm.isInitialized()).toBe(false);
    initWithModel();
    expect(Llm.isInitialized()).toBe(true);
  });

  it('reset clears state (and resets ModelManager)', () => {
    initWithModel();
    Llm.reset();
    expect(Llm.isInitialized()).toBe(false);
    expect(Llm.getLanguage()).toBeUndefined();
    expect(modelManagerResetMock).toHaveBeenCalledTimes(1);
  });

  // ── 2. 模型声明（新契约：只声明标识，不持有实例） ──────────

  it('declares the language model ref to ModelManager on init', () => {
    initWithModel('openai/gpt-4o');
    expect(modelManagerDeclareMock).toHaveBeenCalledWith({ language: 'openai/gpt-4o' });
    expect(Llm.getLanguage()).toBe('openai/gpt-4o');
  });

  it('capabilities reflects declared language ref', () => {
    expect(Llm.capabilities()).toEqual({ language: false });
    Llm.init({ models: {} });
    expect(Llm.capabilities()).toEqual({ language: false });
    Llm.reset();
    initWithModel();
    expect(Llm.capabilities()).toEqual({ language: true });
  });

  // ── 3. ensureInitialized（包级保证：读顶层 easbot.json） ────

  it('ensureInitialized reads `model` from top-level config', async () => {
    await Llm.ensureInitialized();
    expect(configGetMock).toHaveBeenCalledTimes(1);
    expect(Llm.isInitialized()).toBe(true);
    expect(Llm.getLanguage()).toBe('anthropic/claude-3-5-sonnet-20240620');
  });

  it('ensureInitialized is idempotent (config read once)', async () => {
    await Llm.ensureInitialized();
    await Llm.ensureInitialized();
    expect(configGetMock).toHaveBeenCalledTimes(1);
  });

  it('ensureInitialized stays fail-silent when config is unavailable', async () => {
    configGetMock.mockRejectedValueOnce(new Error('config unavailable'));
    await expect(Llm.ensureInitialized()).resolves.toBeUndefined();
    expect(Llm.isInitialized()).toBe(false);
  });

  it('ensureInitialized leaves language undefined when config has no model', async () => {
    configGetMock.mockResolvedValueOnce({});
    await Llm.ensureInitialized();
    expect(Llm.isInitialized()).toBe(true);
    expect(Llm.getLanguage()).toBeUndefined();
  });

  // ── 4. 未配置 / 解析失败场景 ──────────────────────────────

  it('throws when reviewSkill called without init', async () => {
    await expect(Llm.reviewSkill('foo', MOCK_MD)).rejects.toThrow(/Llm is not initialized/);
  });

  it('throws when language not configured but state initialized', async () => {
    // init 接受 models，但 models.language 缺省也允许；
    // 之后 reviewSkill 必须明确报 "language model is not configured"
    Llm.init({ models: {} });
    await expect(Llm.reviewSkill('foo', MOCK_MD)).rejects.toThrow(/language model is not configured/);
    expect(resolveLanguageModelMock).not.toHaveBeenCalled();
  });

  it('throws when the declared ref cannot be resolved', async () => {
    initWithModel('missing/provider-model');
    resolveLanguageModelMock.mockResolvedValueOnce(undefined);
    await expect(Llm.reviewSkill('foo', MOCK_MD)).rejects.toThrow(/failed to resolve language model: missing\/provider-model/);
  });

  it('passes the declared ref to @easbot/llm resolveLanguageModel', async () => {
    initWithModel('openai/gpt-4o');
    generateTextMock.mockResolvedValueOnce({ text: '{"score":7,"criteria":[],"suggestions":[]}' });

    await Llm.reviewSkill('sample', MOCK_MD);
    expect(resolveLanguageModelMock).toHaveBeenCalledWith('openai/gpt-4o');
  });

  // ── 5. 正常路径（合法 JSON） ───────────────────────────────

  it('parses model JSON into SkillReview', async () => {
    initWithModel();
    generateTextMock.mockResolvedValueOnce({
      text: JSON.stringify({
        score: 8,
        criteria: [
          { name: 'description-clarity', score: 8, comment: 'clear triggers' },
          { name: 'output-schema', score: 7, comment: 'ok' },
          { name: 'validation-rules', score: 9, comment: 'thorough' },
          { name: 'examples', score: 8, comment: 'good coverage' },
          { name: 'portability', score: 8, comment: 'platform-neutral' },
        ],
        suggestions: ['Add a bad example under `examples`', 'Surface P1 in frontmatter description'],
      }),
    });

    const review = await Llm.reviewSkill('sample', MOCK_MD, { temperature: 0.3, topP: 0.9, topK: 40, maxOutputTokens: 1024 });
    expect(review.skillName).toBe('sample');
    expect(review.score).toBe(8);
    expect(review.passed).toBe(true);
    expect(review.criteria).toHaveLength(5);
    expect(review.criteria[0]?.name).toBe('description-clarity');
    expect(review.suggestions).toHaveLength(2);
    expect(review.rawOutput).toContain('"score":8');
  });

  it('passes through temperature/topP/topK/maxOutputTokens', async () => {
    initWithModel();
    generateTextMock.mockResolvedValueOnce({ text: '{"score":7,"criteria":[],"suggestions":[]}' });

    await Llm.reviewSkill('s', MOCK_MD, { temperature: 0.1, topP: 0.5, topK: 10, maxOutputTokens: 512 });
    expect(generateTextMock).toHaveBeenCalledWith(
      expect.objectContaining({
        temperature: 0.1,
        topP: 0.5,
        topK: 10,
        maxOutputTokens: 512,
      }),
    );
  });

  // ── 6. JSON 降级路径 ───────────────────────────────────────

  it('falls back to rawOutput when model returns non-JSON', async () => {
    initWithModel();
    generateTextMock.mockResolvedValueOnce({
      text: 'I cannot comply with that output format. Here is my prose review...',
    });

    const review = await Llm.reviewSkill('sample', MOCK_MD);
    expect(review.score).toBe(0);
    expect(review.passed).toBe(false);
    expect(review.criteria).toEqual([]);
    expect(review.suggestions[0]).toMatch(/raw output/i);
    expect(review.rawOutput).toContain('I cannot comply');
  });

  it('falls back when JSON.parse throws on partial JSON', async () => {
    initWithModel();
    generateTextMock.mockResolvedValueOnce({
      text: '{"score": 5, "criteria": [',
    });

    const review = await Llm.reviewSkill('sample', MOCK_MD);
    expect(review.score).toBe(0);
    expect(review.passed).toBe(false);
    expect(review.rawOutput).toBe('{"score": 5, "criteria": [');
  });

  // ── 7. variant 注入 ───────────────────────────────────────

  it('appends variant hint to system message when provided', async () => {
    initWithModel();
    generateTextMock.mockResolvedValueOnce({ text: '{"score":7,"criteria":[],"suggestions":[]}' });

    await Llm.reviewSkill('sample', MOCK_MD, { variant: 'reviewer-strict' });
    expect(generateTextMock).toHaveBeenCalledWith(
      expect.objectContaining({
        system: expect.stringContaining('reviewer-strict'),
      }),
    );
  });

  it('omits variant hint when not provided', async () => {
    initWithModel();
    generateTextMock.mockResolvedValueOnce({ text: '{"score":7,"criteria":[],"suggestions":[]}' });

    await Llm.reviewSkill('sample', MOCK_MD);
    const system = generateTextMock.mock.calls[0]?.[0]?.system as string;
    expect(system).not.toContain('## Reviewer Variant');
  });

  // ── 8. providerOptions 自动推导 ───────────────────────────

  it('calls Provider.getModel + ProviderTransform.providerOptions', async () => {
    initWithModel();
    resolveLanguageModelMock.mockResolvedValueOnce(makeMockModel('anthropic', 'claude-3-5-sonnet-20240620'));
    generateTextMock.mockResolvedValueOnce({ text: '{"score":7,"criteria":[],"suggestions":[]}' });

    await Llm.reviewSkill('sample', MOCK_MD);
    expect(providerGetModelMock).toHaveBeenCalledWith('anthropic', 'claude-3-5-sonnet-20240620');
    expect(providerOptionsMock).toHaveBeenCalledTimes(1);
    expect(generateTextMock).toHaveBeenCalledWith(
      expect.objectContaining({
        providerOptions: expect.anything(),
      }),
    );
  });

  // ── 9. 默认参数 ───────────────────────────────────────────

  it('uses default temperature=0.2 / maxOutputTokens=32000 when not provided', async () => {
    initWithModel();
    generateTextMock.mockResolvedValueOnce({ text: '{"score":7,"criteria":[],"suggestions":[]}' });

    await Llm.reviewSkill('sample', MOCK_MD);
    expect(generateTextMock).toHaveBeenCalledWith(
      expect.objectContaining({
        temperature: 0.2,
        maxOutputTokens: 32_000,
      }),
    );
  });

  // ── 10. generateText 抛错时透传 ────────────────────────────

  it('rethrows generateText errors so callers can map to ReviewFailed', async () => {
    initWithModel();
    generateTextMock.mockRejectedValueOnce(new Error('rate limit'));

    await expect(Llm.reviewSkill('sample', MOCK_MD)).rejects.toThrow(/rate limit/);
  });
});

describe('formatModelRef', () => {
  it('renders undefined / string / identifier object / SDK instance', () => {
    expect(formatModelRef(undefined)).toBe('(not configured)');
    expect(formatModelRef('openai/gpt-4o')).toBe('openai/gpt-4o');
    expect(formatModelRef({ providerId: 'openai', modelId: 'gpt-4o' })).toBe('openai/gpt-4o');
    expect(formatModelRef(makeMockModel('anthropic', 'claude-3-5-sonnet-20240620') as never)).toBe('anthropic/claude-3-5-sonnet-20240620');
  });
});
