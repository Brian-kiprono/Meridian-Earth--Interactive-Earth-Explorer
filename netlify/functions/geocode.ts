interface NetlifyEvent {
  httpMethod: string;
  queryStringParameters?: Record<string, string | undefined>;
}

export const handler = async (event: NetlifyEvent) => {
  if (event.httpMethod !== 'GET') {
    return {
      statusCode: 405,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Method not allowed' }),
    };
  }

  const query = (event.queryStringParameters?.q || '').trim();
  if (!query || query.length > 160) {
    return {
      statusCode: 400,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Provide a valid search query (1-160 chars).' }),
    };
  }

  const geonamesUser = (process.env.GEONAMES_USERNAME || '').trim();

  try {
    if (geonamesUser) {
      const gnUrl = `https://secure.geonames.org/searchJSON?q=${encodeURIComponent(
        query
      )}&maxRows=8&username=${encodeURIComponent(geonamesUser)}`;
      const upstream = await fetch(gnUrl, { headers: { Accept: 'application/json' } });
      if (!upstream.ok) {
        return {
          statusCode: 502,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ error: 'GeoNames upstream unavailable' }),
        };
      }
      const data = await upstream.json();
      return {
        statusCode: 200,
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'public, max-age=300',
        },
        body: JSON.stringify({ provider: 'geonames', data }),
      };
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
      return {
        statusCode: 502,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Geocoding upstream unavailable' }),
      };
    }
    const data = await upstream.json();
    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'public, max-age=300',
      },
      body: JSON.stringify({ provider: 'nominatim', data }),
    };
  } catch {
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Geocoding proxy request failed' }),
    };
  }
};
