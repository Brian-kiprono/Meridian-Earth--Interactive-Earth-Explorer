import type { IncomingMessage, ServerResponse } from 'node:http';

// Simple per-instance sliding window limiter (10 req / 10s per IP)
const rateMap = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const windowStart = now - 10_000;
  const stamps = (rateMap.get(ip) ?? []).filter((t) => t > windowStart);
  if (stamps.length >= 10) {
    rateMap.set(ip, stamps);
    return true;
  }
  stamps.push(now);
  rateMap.set(ip, stamps);
  return false;
}

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method !== 'GET') {
    res.statusCode = 405;
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  const forwarded = req.headers['x-forwarded-for'];
  const clientIp =
    (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(',')[0]?.trim() || 'unknown';

  if (isRateLimited(clientIp)) {
    res.statusCode = 429;
    res.end(JSON.stringify({ error: 'Too many requests. Please slow down.' }));
    return;
  }

  const parsedUrl = new URL(req.url || '/', 'http://localhost');
  const query = (parsedUrl.searchParams.get('q') || '').trim();
  if (!query || query.length > 160) {
    res.statusCode = 400;
    res.end(JSON.stringify({ error: 'Provide a valid search query (1-160 chars).' }));
    return;
  }

  const geonamesUser = (process.env.GEONAMES_USERNAME || '').trim();

  try {
    if (geonamesUser) {
      const gnUrl = `https://secure.geonames.org/searchJSON?q=${encodeURIComponent(
        query
      )}&maxRows=8&username=${encodeURIComponent(geonamesUser)}`;
      const upstream = await fetch(gnUrl, { headers: { Accept: 'application/json' } });
      if (!upstream.ok) {
        res.statusCode = 502;
        res.end(JSON.stringify({ error: 'GeoNames upstream unavailable' }));
        return;
      }
      const data = await upstream.json();
      res.statusCode = 200;
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.end(JSON.stringify({ provider: 'geonames', data }));
      return;
    }

    const nomUrl = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=8&q=${encodeURIComponent(
      query
    )}`;
    const upstream = await fetch(nomUrl, {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'MeridianEarthExplorer/1.0',
      },
    });
    if (!upstream.ok) {
      res.statusCode = 502;
      res.end(JSON.stringify({ error: 'Geocoding upstream unavailable' }));
      return;
    }
    const data = await upstream.json();
    res.statusCode = 200;
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.end(JSON.stringify({ provider: 'nominatim', data }));
  } catch {
    res.statusCode = 500;
    res.end(JSON.stringify({ error: 'Geocoding proxy request failed' }));
  }
}
