import type { IncomingMessage, ServerResponse } from 'node:http';
import { createApp } from '../server';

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
    return app(req, res);
  } catch (err) {
    console.error('Vercel API handler error:', err);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ error: 'Serverda kutilmagan xatolik yuz berdi.' }));
    }
  }
}
