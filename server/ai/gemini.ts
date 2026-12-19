import { GoogleGenAI } from '@google/genai';

export interface GenerateJsonArgs {
  system: string;
  user: string;
  /** JSON Schema the model's output must follow. */
  schema: unknown;
  temperature: number;
}

/** Asks a model for JSON matching a schema. Injected so tests need no network. */
export type GenerateJson = (args: GenerateJsonArgs) => Promise<unknown>;

export const DEFAULT_MODEL = 'gemini-2.5-flash';

export class UpstreamError extends Error {
  override name = 'UpstreamError';
}

export function createGeminiGenerator(apiKey: string, model: string): GenerateJson {
  const client = new GoogleGenAI({ apiKey });

  return async ({ system, user, schema, temperature }) => {
    let text: string | undefined;
    try {
      const response = await client.models.generateContent({
        model,
        contents: user,
        config: {
          systemInstruction: system,
          temperature,
          responseMimeType: 'application/json',
          responseJsonSchema: schema,
          abortSignal: AbortSignal.timeout(25_000),
        },
      });
      text = response.text;
    } catch (error) {
      throw new UpstreamError(`Model request failed: ${(error as Error).message}`);
    }
    if (!text) throw new UpstreamError('Model returned an empty response');
    try {
      return JSON.parse(text) as unknown;
    } catch {
      throw new UpstreamError('Model returned invalid JSON');
    }
  };
}
