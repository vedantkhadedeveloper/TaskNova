/**
 * Typed client for `/api/ai`. Responses are validated against the shared
 * contract, so a server/client mismatch fails loudly instead of rendering junk.
 */
import {
  AiErrorBodySchema,
  AiResultSchemas,
  AiStatusSchema,
  type AiAction,
  type AiErrorCode,
  type AiRequest,
  type AiResult,
  type AiStatus,
} from '@shared/ai-contract';

const ENDPOINT = '/api/ai';

export class AiError extends Error {
  override name = 'AiError';
  constructor(
    readonly code: AiErrorCode | 'network',
    message: string,
  ) {
    super(message);
  }
}

export async function fetchAiStatus(signal?: AbortSignal): Promise<AiStatus> {
  try {
    const res = await fetch(ENDPOINT, { signal });
    if (!res.ok) return { enabled: false, model: null };
    const parsed = AiStatusSchema.safeParse(await res.json());
    return parsed.success ? parsed.data : { enabled: false, model: null };
  } catch {
    return { enabled: false, model: null };
  }
}

export async function callAi<A extends AiAction>(
  request: Extract<AiRequest, { action: A }>,
  signal?: AbortSignal,
): Promise<AiResult<A>> {
  let res: Response;
  try {
    res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
      signal,
    });
  } catch (error) {
    if ((error as Error).name === 'AbortError') throw error;
    throw new AiError('network', 'Could not reach the server. Check your connection.');
  }

  const body: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const err = AiErrorBodySchema.safeParse(body);
    throw err.success
      ? new AiError(err.data.error.code, err.data.error.message)
      : new AiError('internal', `Request failed (${res.status}).`);
  }

  const schema = AiResultSchemas[request.action as A];
  const parsed = schema.safeParse(body);
  if (!parsed.success) throw new AiError('upstream', 'Unexpected response from the AI service.');
  return parsed.data as AiResult<A>;
}
