import type { IncomingMessage, ServerResponse } from 'node:http';

export default function handler(_req: IncomingMessage, res: ServerResponse): void {
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(
    JSON.stringify({
      status: 'ok',
      service: 'meridian-earth-vercel-api',
      geonamesConfigured: Boolean(process.env.GEONAMES_USERNAME),
      timestamp: new Date().toISOString(),
    })
  );
}
