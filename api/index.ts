import type { IncomingMessage, ServerResponse } from 'node:http';
import { createApp } from '../server';

type RequestHandler = (req: IncomingMessage, res: ServerResponse) => unknown;

let cachedAppPromise: Promise<RequestHandler> | null = null;

function getApp(): Promise<RequestHandler> {
  if (!cachedAppPromise) {
    cachedAppPromise = createApp({ serveStatic: false }).then(
      (app) => app as unknown as RequestHandler,
    );
  }
  return cachedAppPromise;
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  const app = await getApp();
  return app(req, res);
}
