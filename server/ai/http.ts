import type { AiStatus } from '../../shared/ai-contract.js';
import { createGeminiGenerator, DEFAULT_MODEL, type GenerateJson } from './gemini.js';
import { errorResult, handleAiRequest, type HandlerResult } from './handler.js';
import { RateLimiter } from './rate-limit.js';

export interface HttpInput {
  method: string;
  body: string;
  /** Identifies the caller for rate limiting (usually the client IP). */
  clientId: string;
  env: { GEMINI_API_KEY?: string | undefined; GEMINI_MODEL?: string | undefined };
}

/**
 * Comfortably above the largest body the schema accepts (30 messages of 4,000
 * characters plus 100 tasks), so only abusive requests are cut off here.
 */
const MAX_BODY_BYTES = 256 * 1024;
const limiter = new RateLimiter(30, 60_000);

let cached: { key: string; model: string; generate: GenerateJson } | undefined;
function generatorFor(key: string, model: string): GenerateJson {
  if (!cached || cached.key !== key || cached.model !== model) {
    cached = { key, model, generate: createGeminiGenerator(key, model) };
  }
  return cached.generate;
}

export async function handleHttp(input: HttpInput): Promise<HandlerResult> {
  const apiKey = input.env.GEMINI_API_KEY?.trim();
  const model = input.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;

  if (input.method === 'GET') {
    const status: AiStatus = { enabled: Boolean(apiKey), model: apiKey ? model : null };
    return { status: 200, body: status };
  }
  if (input.method !== 'POST') {
    return errorResult(405, 'method_not_allowed', 'Use GET or POST.');
  }
  if (!apiKey) {
    return errorResult(
      503,
      'not_configured',
      'AI is not configured. Set GEMINI_API_KEY on the server to enable it.',
    );
  }
  if (Buffer.byteLength(input.body, 'utf8') > MAX_BODY_BYTES) {
    return errorResult(400, 'bad_request', 'Request is too large.');
  }
  if (!limiter.take(input.clientId)) {
    return errorResult(429, 'rate_limited', 'Too many AI requests. Wait a minute and try again.');
  }

  let json: unknown;
  try {
    json = JSON.parse(input.body);
  } catch {
    return errorResult(400, 'bad_request', 'Body must be JSON.');
  }

  return handleAiRequest(json, generatorFor(apiKey, model));
}
