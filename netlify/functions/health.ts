export const handler = async () => {
  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
    body: JSON.stringify({
      status: 'ok',
      service: 'meridian-earth-netlify-api',
      geonamesConfigured: Boolean(process.env.GEONAMES_USERNAME),
      timestamp: new Date().toISOString(),
    }),
  };
};
