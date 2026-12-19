// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { handleAiRequest } from './handler.js';
import { UpstreamError, type GenerateJson } from './gemini.js';
import { handleHttp } from './http.js';
import { RateLimiter } from './rate-limit.js';

// No test may reach the network: the SDK answers with a canned chat reply.
vi.mock('@google/genai', () => ({
  GoogleGenAI: class {
    models = { generateContent: async () => ({ text: JSON.stringify({ reply: 'Hi!' }) }) };
  },
}));

const ok = (value: unknown): GenerateJson => vi.fn(async () => value);

describe('handleAiRequest', () => {
  it('rejects malformed requests before calling the model', async () => {
    const generate = ok({});
    const result = await handleAiRequest({ action: 'parse', text: '' }, generate);
    expect(result.status).toBe(400);
    expect(generate).not.toHaveBeenCalled();
  });

  it('parses text into validated drafts with defaults filled in', async () => {
    const generate = ok({ tasks: [{ title: 'Call Sam', dueDate: '2026-12-17' }] });
    const result = await handleAiRequest(
      { action: 'parse', text: 'call sam tomorrow', today: '2026-12-16' },
      generate,
    );
    expect(result).toEqual({
      status: 200,
      body: {
        tasks: [
          {
            title: 'Call Sam',
            notes: '',
            priority: 'none',
            dueDate: '2026-12-17',
            dueTime: null,
            tags: [],
            subtasks: [],
            estimateMinutes: null,
            recurrence: null,
          },
        ],
      },
    });
    const args = vi.mocked(generate).mock.calls[0]![0];
    expect(args.system).toContain('2026-12-16');
    expect(args.user).toBe(JSON.stringify({ text: 'call sam tomorrow' }));
    expect(args.schema).toMatchObject({ type: 'object' });
  });

  it('returns 502 when the model output breaks the contract', async () => {
    const result = await handleAiRequest(
      { action: 'breakdown', title: 'Launch site' },
      ok({ subtasks: 'not an array' }),
    );
    expect(result.status).toBe(502);
  });

  it('returns 502 when the model call fails', async () => {
    const failing: GenerateJson = async () => {
      throw new UpstreamError('boom');
    };
    const result = await handleAiRequest({ action: 'breakdown', title: 'x' }, failing);
    expect(result).toMatchObject({ status: 502, body: { error: { code: 'upstream' } } });
  });

  it('strips plan ids the model invented and removes duplicates', async () => {
    const task = {
      id: 'a',
      title: 'A',
      priority: 'high',
      status: 'todo',
      dueDate: null,
      tags: [],
      estimateMinutes: null,
    } as const;
    const result = await handleAiRequest(
      { action: 'plan', today: '2026-12-16', tasks: [task] },
      ok({ summary: 'Do A.', orderedTaskIds: ['a', 'ghost', 'a'], tips: [] }),
    );
    expect(result.body).toMatchObject({ orderedTaskIds: ['a'] });
  });
});

describe('triage', () => {
  const task = (id: string) =>
    ({
      id,
      title: id,
      priority: 'none',
      status: 'todo',
      dueDate: null,
      tags: [],
      estimateMinutes: null,
    }) as const;

  it('keeps only suggestions for known tasks and projects, never in the past', async () => {
    const result = await handleAiRequest(
      {
        action: 'triage',
        today: '2026-12-16',
        tasks: [task('a'), task('b')],
        projects: [{ id: 'p1', name: 'Work' }],
      },
      ok({
        suggestions: [
          {
            id: 'a',
            priority: 'high',
            dueDate: '2026-12-18',
            projectId: 'p1',
            reason: 'Client deadline',
          },
          { id: 'a', priority: 'low' },
          { id: 'b', dueDate: '2026-12-01', projectId: 'nope' },
          { id: 'ghost', priority: 'high' },
        ],
      }),
    );
    expect(result).toEqual({
      status: 200,
      body: {
        suggestions: [
          {
            id: 'a',
            priority: 'high',
            dueDate: '2026-12-18',
            projectId: 'p1',
            reason: 'Client deadline',
          },
          { id: 'b', priority: null, dueDate: null, projectId: null, reason: '' },
        ],
      },
    });
  });
});

describe('handleHttp', () => {
  const env = { GEMINI_API_KEY: '' };

  it('reports status on GET without exposing the key', async () => {
    expect(await handleHttp({ method: 'GET', body: '', clientId: 'x', env })).toEqual({
      status: 200,
      body: { enabled: false, model: null },
    });
    const enabled = await handleHttp({
      method: 'GET',
      body: '',
      clientId: 'x',
      env: { GEMINI_API_KEY: 'secret' },
    });
    expect(JSON.stringify(enabled.body)).not.toContain('secret');
  });

  it('answers 503 when no key is configured', async () => {
    const result = await handleHttp({ method: 'POST', body: '{}', clientId: 'x', env });
    expect(result).toMatchObject({ status: 503, body: { error: { code: 'not_configured' } } });
  });

  it('rejects other methods and bad JSON', async () => {
    expect((await handleHttp({ method: 'PUT', body: '', clientId: 'x', env })).status).toBe(405);
    const bad = await handleHttp({
      method: 'POST',
      body: '{nope',
      clientId: 'json-test',
      env: { GEMINI_API_KEY: 'k' },
    });
    expect(bad.status).toBe(400);
  });
});

describe('RateLimiter', () => {
  it('allows `limit` hits per window per key', () => {
    let t = 0;
    const limiter = new RateLimiter(2, 1000, () => t);
    expect([limiter.take('a'), limiter.take('a'), limiter.take('a')]).toEqual([true, true, false]);
    expect(limiter.take('b')).toBe(true);
    t = 1000;
    expect(limiter.take('a')).toBe(true);
  });
});

describe('request size', () => {
  it('accepts a maximal valid chat request', async () => {
    const task = {
      id: 'x'.repeat(36),
      title: 't'.repeat(300),
      priority: 'high',
      status: 'todo',
      dueDate: '2026-12-16',
      tags: ['tag'],
      estimateMinutes: 30,
    };
    const body = JSON.stringify({
      action: 'chat',
      today: '2026-12-16',
      messages: Array.from({ length: 30 }, (_, i) => ({
        role: i % 2 ? 'assistant' : 'user',
        content: 'm'.repeat(4000),
      })),
      tasks: Array.from({ length: 100 }, () => task),
    });
    const result = await handleHttp({
      method: 'POST',
      body,
      clientId: 'size-test',
      env: { GEMINI_API_KEY: 'k' },
    });
    expect(result).toEqual({ status: 200, body: { reply: 'Hi!' } });
  });
});
