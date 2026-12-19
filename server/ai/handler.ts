import { z } from 'zod';
import {
  AiRequestSchema,
  AiResultSchemas,
  type AiErrorBody,
  type AiErrorCode,
  type AiRequest,
} from '../../shared/ai-contract.js';
import { UpstreamError, type GenerateJson } from './gemini.js';
import {
  breakdownPrompt,
  chatPrompt,
  parsePrompt,
  planPrompt,
  triagePrompt,
  type Prompt,
} from './prompts.js';

export interface HandlerResult {
  status: number;
  body: unknown;
}

export function errorResult(status: number, code: AiErrorCode, message: string): HandlerResult {
  const body: AiErrorBody = { error: { code, message } };
  return { status, body };
}

function promptFor(req: AiRequest): Prompt {
  switch (req.action) {
    case 'parse':
      return parsePrompt(req);
    case 'breakdown':
      return breakdownPrompt(req);
    case 'plan':
      return planPrompt(req);
    case 'triage':
      return triagePrompt(req);
    case 'chat':
      return chatPrompt(req);
  }
}

/** JSON Schemas handed to the model, derived once from the zod output schemas. */
const outputJsonSchemas = Object.fromEntries(
  Object.entries(AiResultSchemas).map(([action, schema]) => [
    action,
    z.toJSONSchema(schema, { io: 'input', target: 'draft-7' }),
  ]),
) as Record<AiRequest['action'], unknown>;

/**
 * Validates the request, calls the model and validates its output.
 * Transport-agnostic: `http.ts` adapts it to Vercel and the Vite dev server.
 */
export async function handleAiRequest(
  rawBody: unknown,
  generate: GenerateJson,
): Promise<HandlerResult> {
  const parsed = AiRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return errorResult(400, 'bad_request', z.prettifyError(parsed.error));
  }
  const request = parsed.data;
  const prompt = promptFor(request);

  let output: unknown;
  try {
    output = await generate({
      system: prompt.system,
      user: prompt.user,
      schema: outputJsonSchemas[request.action],
      temperature: prompt.temperature,
    });
  } catch (error) {
    if (error instanceof UpstreamError) {
      return errorResult(502, 'upstream', 'The AI service is unavailable right now. Try again.');
    }
    throw error;
  }

  const result = AiResultSchemas[request.action].safeParse(output);
  if (!result.success) {
    return errorResult(502, 'upstream', 'The AI returned an unexpected answer. Try again.');
  }

  if (request.action === 'plan' && 'orderedTaskIds' in result.data) {
    // Never let the model reference tasks it was not given.
    const known = new Set(request.tasks.map((t) => t.id));
    const ids = result.data.orderedTaskIds.filter((id) => known.has(id));
    return { status: 200, body: { ...result.data, orderedTaskIds: [...new Set(ids)] } };
  }

  if (request.action === 'triage' && 'suggestions' in result.data) {
    // Drop suggestions for unknown tasks, unknown projects and past dates; one per task.
    const taskIds = new Set(request.tasks.map((t) => t.id));
    const projectIds = new Set(request.projects.map((p) => p.id));
    const seen = new Set<string>();
    const suggestions = result.data.suggestions.flatMap((s) => {
      if (!taskIds.has(s.id) || seen.has(s.id)) return [];
      seen.add(s.id);
      return [
        {
          ...s,
          projectId: s.projectId && projectIds.has(s.projectId) ? s.projectId : null,
          dueDate: s.dueDate && s.dueDate >= request.today ? s.dueDate : null,
        },
      ];
    });
    return { status: 200, body: { suggestions } };
  }

  return { status: 200, body: result.data };
}
