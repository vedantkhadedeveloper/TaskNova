/**
 * Vercel serverless function: `GET /api/ai` reports whether AI is enabled,
 * `POST /api/ai` runs an AI action. The Gemini key stays on the server.
 */
import { handleHttp } from '../server/ai/http.js';

async function handle(request: Request): Promise<Response> {
  try {
    const result = await handleHttp({
      method: request.method,
      body: request.method === 'POST' ? await request.text() : '',
      clientId: request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'anonymous',
      env: { GEMINI_API_KEY: process.env.GEMINI_API_KEY, GEMINI_MODEL: process.env.GEMINI_MODEL },
    });
    return Response.json(result.body, {
      status: result.status,
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (error) {
    console.error('[api/ai]', error);
    return Response.json(
      { error: { code: 'internal', message: 'Internal error' } },
      { status: 500 },
    );
  }
}

export const GET = handle;
export const POST = handle;
