import { defineConfig, loadEnv, type Plugin, type ViteDevServer } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath, URL } from 'node:url';
import type { IncomingMessage } from 'node:http';
import type { handleHttp as HandleHttp } from './server/ai/http.js';

/**
 * Serves the same AI handler that runs on Vercel (`api/ai.ts`) during local
 * development, so `npm run dev` gives a fully working app with no extra
 * processes. The API key is read server-side and never shipped to the browser.
 */
function devAiApi(env: Record<string, string>): Plugin {
  return {
    name: 'tasknova:dev-ai-api',
    configureServer(server: ViteDevServer) {
      server.middlewares.use('/api/ai', async (req, res) => {
        try {
          const mod = (await server.ssrLoadModule('/server/ai/http.ts')) as {
            handleHttp: typeof HandleHttp;
          };
          const body = req.method === 'POST' ? await readBody(req) : '';
          const result = await mod.handleHttp({
            method: req.method ?? 'GET',
            body,
            clientId: req.socket.remoteAddress ?? 'local',
            env: {
              GEMINI_API_KEY: env.GEMINI_API_KEY ?? process.env.GEMINI_API_KEY,
              GEMINI_MODEL: env.GEMINI_MODEL ?? process.env.GEMINI_MODEL,
            },
          });
          res.statusCode = result.status;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(result.body));
        } catch (error) {
          server.config.logger.error(`[ai] ${String(error)}`);
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: { code: 'internal', message: 'Internal error' } }));
        }
      });
    },
  };
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let data = '';
    req.setEncoding('utf8');
    req.on('data', (chunk: string) => (data += chunk));
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react(), tailwindcss(), devAiApi(env)],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
        '@shared': fileURLToPath(new URL('./shared', import.meta.url)),
      },
    },
    build: {
      target: 'es2022',
      sourcemap: true,
      rolldownOptions: {
        output: {
          // Long-lived vendor chunks: app deploys don't invalidate the framework download.
          codeSplitting: {
            groups: [
              {
                name: 'react',
                test: /node_modules[\\/](react|react-dom|scheduler|react-router)[\\/]/,
              },
              {
                name: 'vendor',
                test: /node_modules[\\/](zod|date-fns|zustand|clsx|lucide-react)[\\/]/,
              },
            ],
          },
        },
      },
    },
    test: {
      globals: true,
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      css: false,
    },
  };
});
