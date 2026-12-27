import type { IncomingMessage, ServerResponse } from 'node:http';
import { createApp } from '../server.ts';

type RequestHandler = (req: IncomingMessage, res: ServerResponse) => unknown;

let cachedAppPromise: Promise<RequestHandler> | null = null;

function getApp(): Promise<RequestHandler> {
  if (!cachedAppPromise) {
    cachedAppPromise = createApp({ serveStatic: false })
      .then((app) => app as unknown as RequestHandler)
      .catch((err) => {
        cachedAppPromise = null;
        throw err;
      });
  }
  return cachedAppPromise;
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  try {
    const app = await getApp();
    return await app(req, res);
  } catch (err) {
    const errorInfo = err as { code?: unknown; name?: unknown; message?: unknown; stack?: unknown };
    console.error('Vercel API handler error:', {
      method: req.method,
      url: req.url,
      code: errorInfo?.code,
      name: errorInfo?.name,
      message: errorInfo?.message,
      stack: errorInfo?.stack,
    });
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(
        JSON.stringify({
          error: 'Serverda kutilmagan xatolik yuz berdi.',
        }),
      );
    }
  }
}
