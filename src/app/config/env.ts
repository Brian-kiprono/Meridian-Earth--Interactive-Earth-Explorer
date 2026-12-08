import { z } from 'zod';
import type { ProviderCapabilities } from '@/src/types/geospatial';

const EnvSchema = z.object({
  VITE_CESIUM_ION_TOKEN: z.string().optional().default(''),
  VITE_MAPTILER_KEY: z.string().optional().default(''),
  VITE_FIREBASE_API_KEY: z.string().optional().default(''),
  VITE_FIREBASE_AUTH_DOMAIN: z.string().optional().default(''),
  VITE_FIREBASE_PROJECT_ID: z.string().optional().default(''),
  VITE_FIREBASE_STORAGE_BUCKET: z.string().optional().default(''),
  VITE_FIREBASE_MESSAGING_SENDER_ID: z.string().optional().default(''),
  VITE_FIREBASE_APP_ID: z.string().optional().default(''),
  VITE_FIREBASE_DATABASE_ID: z.string().optional().default(''),
});

const rawEnv =
  typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {};

const parsedEnv = EnvSchema.safeParse(rawEnv);

export const APP_ENV = parsedEnv.success
  ? parsedEnv.data
  : {
      VITE_CESIUM_ION_TOKEN: '',
      VITE_MAPTILER_KEY: '',
      VITE_FIREBASE_API_KEY: '',
      VITE_FIREBASE_AUTH_DOMAIN: '',
      VITE_FIREBASE_PROJECT_ID: '',
      VITE_FIREBASE_STORAGE_BUCKET: '',
      VITE_FIREBASE_MESSAGING_SENDER_ID: '',
      VITE_FIREBASE_APP_ID: '',
      VITE_FIREBASE_DATABASE_ID: '',
    };

export const APP_URLS = {
  nominatimBase: 'https://nominatim.openstreetmap.org',
  openMeteoForecast: 'https://api.open-meteo.com/v1/forecast',
  openMeteoAirQuality: 'https://air-quality-api.open-meteo.com/v1/air-quality',
  usgsEarthquakes: 'https://earthquake.usgs.gov/fdsnws/event/1/query',
  nasaEonetEvents: 'https://eonet.gsfc.nasa.gov/api/v3/events',
  nasaGibsWmts3857: 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best',
  esriWorldImagery:
    'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
  osmTiles: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  openTopoMapTiles: 'https://tile.opentopomap.org/{z}/{x}/{y}.png',
  cartoDarkTiles: 'https://basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png',
  restCountriesAll:
    'https://restcountries.com/v3.1/all?fields=name,cca2,cca3,capital,region,subregion,area,population,languages,currencies,timezones,latlng,borders,flags,flag',
  naturalEarthCountries110m:
    'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_admin_0_countries.geojson',
  naturalEarthRivers110m:
    'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_rivers_lake_centerlines.geojson',
  naturalEarthLakes110m:
    'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_lakes.geojson',
  wikipediaApi: 'https://en.wikipedia.org/w/api.php',
  wikipediaRestSummary: 'https://en.wikipedia.org/api/rest_v1/page/summary',
} as const;

export function getProviderCapabilities(firebaseReady: boolean): ProviderCapabilities {
  return {
    cesiumIonConfigured: APP_ENV.VITE_CESIUM_ION_TOKEN.trim().length > 0,
    mapTilerConfigured: APP_ENV.VITE_MAPTILER_KEY.trim().length > 0,
    firebaseConfigured: firebaseReady,
    geonamesProxyAvailable: false,
  };
}
