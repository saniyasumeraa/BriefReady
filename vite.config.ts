import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function readJsonBody(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;
    const MAX_BODY_BYTES = 128 * 1024;

    req.on('data', (chunk: Buffer) => {
      totalBytes += chunk.length;
      if (totalBytes > MAX_BODY_BYTES) {
        reject(new Error('Request payload too large.'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('Invalid JSON payload.'));
      }
    });

    req.on('error', reject);
  });
}

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

function briefReadyLocalApiPlugin(): Plugin {
  return {
    name: 'briefready-local-api',
    configureServer(server) {
      // Load server-side .env / .env.local variables without exposing them to client bundle
      const env = loadEnv(server.config.mode, process.cwd(), '');
      if (env.GEMINI_API_KEY && !process.env.GEMINI_API_KEY) {
        process.env.GEMINI_API_KEY = env.GEMINI_API_KEY;
      }
      if (env.GEMINI_MODEL && !process.env.GEMINI_MODEL) {
        process.env.GEMINI_MODEL = env.GEMINI_MODEL;
      }

      // Also support .env.local manually if needed
      const envLocalPath = path.resolve(process.cwd(), '.env.local');
      if (fs.existsSync(envLocalPath) && !process.env.GEMINI_API_KEY) {
        const content = fs.readFileSync(envLocalPath, 'utf8');
        for (const line of content.split(/\r?\n/)) {
          const match = line.match(/^GEMINI_API_KEY\s*=\s*(.+)$/);
          if (match) {
            process.env.GEMINI_API_KEY = match[1].trim().replace(/^["']|["']$/g, '');
          }
        }
      }

      server.middlewares.use(async (req, res, next) => {
        const url = req.url?.split('?')[0];
        if (url !== '/api/analyze' && url !== '/api/assess-support') {
          return next();
        }

        if (req.method !== 'POST') {
          sendJson(res, 405, {
            error: 'Method not allowed.',
            code: 'METHOD_NOT_ALLOWED',
          });
          return;
        }

        try {
          const body = await readJsonBody(req);
          if (url === '/api/analyze') {
            const mod = await server.ssrLoadModule('/api/analyze.ts');
            const result = await mod.runAnalyzeStage1(body);
            sendJson(res, result.status, result.payload);
            return;
          }

          if (url === '/api/assess-support') {
            const mod = await server.ssrLoadModule('/api/assess-support.ts');
            const result = await mod.runAssessSupportStage2(body);
            sendJson(res, result.status, result.payload);
            return;
          }
        } catch (err) {
          const message =
            err instanceof Error ? err.message : 'Local API error.';
          sendJson(res, 400, { error: message, code: 'BAD_REQUEST' });
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), briefReadyLocalApiPlugin()],
});
