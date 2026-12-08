import { APP_URLS } from '@/src/app/config/env';
import type {
  AirQualityReport,
  EarthquakeEvent,
  EnvironmentalLayerSpec,
  NaturalEvent,
} from '@/src/types/geospatial';
import { fetchJsonWithCache } from '@/src/utils/network';
import {
  NasaEonetFeedSchema,
  OpenMeteoAirQualitySchema,
  UsgsEarthquakeFeedSchema,
} from '@/src/validation/schemas';

export type EarthquakeTimeframe = 'hour' | 'day' | 'week' | 'month';
export type EarthquakeMinMag = 'all' | '2.5' | '4.5' | 'significant';

export const ENVIRONMENTAL_LAYERS_CATALOG: EnvironmentalLayerSpec[] = [
  {
    id: 'none',
    name: 'No Environmental Overlay',
    category: 'temperature',
    source: 'None',
    attribution: '',
    updateFrequency: 'N/A',
    coverage: 'Global',
    units: 'N/A',
    dataStatus: 'live',
    lagDays: 0,
    description: 'View clean base satellite imagery or map layers without scientific overlays.',
    legend: {
      minLabel: '',
      midLabel: '',
      maxLabel: '',
      gradientCss: '',
    },
  },
  {
    id: 'nasa_lst_day',
    name: 'Land Surface Temperature (Day)',
    category: 'temperature',
    gibsLayerId: 'MODIS_Terra_Land_Surface_Temp_Day',
    tileMatrixSet: 'GoogleMapsCompatible_Level7',
    format: 'image/png',
    maxLevel: 7,
    source: 'NASA EOSDIS GIBS / MODIS Terra',
    attribution: 'NASA Global Imagery Browse Services (GIBS) / MODIS Land Science Team',
    updateFrequency: 'Daily composite (1–2 day processing lag)',
    coverage: 'Global land surfaces (cloud-free pixels)',
    units: '°C (Surface skin temperature)',
    dataStatus: 'delayed',
    lagDays: 3,
    description:
      'Daytime land surface skin temperature derived from NASA Terra MODIS thermal infrared bands.',
    legend: {
      minLabel: '-35 °C',
      midLabel: '+15 °C',
      maxLabel: '+55 °C',
      gradientCss: 'linear-gradient(90deg, #1d4ed8 0%, #06b6d4 25%, #22c55e 50%, #f59e0b 75%, #ef4444 100%)',
    },
  },
  {
    id: 'nasa_precipitation',
    name: 'Precipitation Rate (IMERG)',
    category: 'precipitation',
    gibsLayerId: 'IMERG_Precipitation_Rate',
    tileMatrixSet: 'GoogleMapsCompatible_Level6',
    format: 'image/png',
    maxLevel: 6,
    source: 'NASA GPM / GIBS IMERG',
    attribution: 'NASA Global Precipitation Measurement (GPM) / GIBS',
    updateFrequency: 'Near-real-time delayed (~6–24h lag)',
    coverage: '60°N – 60°S Global',
    units: 'mm / hr',
    dataStatus: 'delayed',
    lagDays: 2,
    description:
      'Multi-satellite precipitation rate estimates combining microwave and infrared observations.',
    legend: {
      minLabel: '0.1 mm/h',
      midLabel: '5 mm/h',
      maxLabel: '30+ mm/h',
      gradientCss: 'linear-gradient(90deg, #38bdf8 0%, #3b82f6 40%, #eab308 70%, #ef4444 100%)',
    },
  },
  {
    id: 'nasa_ndvi',
    name: 'Vegetation Index (NDVI)',
    category: 'vegetation',
    gibsLayerId: 'MODIS_Terra_NDVI_8Day',
    tileMatrixSet: 'GoogleMapsCompatible_Level7',
    format: 'image/png',
    maxLevel: 7,
    source: 'NASA EOSDIS GIBS / MODIS Terra 8-Day',
    attribution: 'NASA GIBS / MODIS Vegetation Index Product',
    updateFrequency: '8-day rolling composite',
    coverage: 'Global vegetated land',
    units: 'NDVI (-0.2 to +0.9)',
    dataStatus: 'delayed',
    lagDays: 10,
    description:
      'Normalized Difference Vegetation Index indicating chlorophyll density and canopy health.',
    legend: {
      minLabel: 'Barren (0.0)',
      midLabel: 'Grassland (0.4)',
      maxLabel: 'Dense Forest (0.85)',
      gradientCss: 'linear-gradient(90deg, #a8a29e 0%, #d9f99d 40%, #4ade80 70%, #15803d 100%)',
    },
  },
  {
    id: 'nasa_aerosol',
    name: 'Aerosol Optical Depth',
    category: 'atmosphere',
    gibsLayerId: 'MODIS_Terra_Aerosol',
    tileMatrixSet: 'GoogleMapsCompatible_Level6',
    format: 'image/png',
    maxLevel: 6,
    source: 'NASA EOSDIS GIBS / MODIS Terra',
    attribution: 'NASA GIBS / MODIS Atmosphere Team',
    updateFrequency: 'Daily composite (1–2 day lag)',
    coverage: 'Global atmosphere',
    units: 'Optical Depth (τ)',
    dataStatus: 'delayed',
    lagDays: 2,
    description:
      'Atmospheric aerosol concentration including desert dust, wildfire smoke, and urban haze.',
    legend: {
      minLabel: '0.0 Clear',
      midLabel: '0.5 Moderate',
      maxLabel: '1.5+ Dense Plume',
      gradientCss: 'linear-gradient(90deg, #0ea5e9 0%, #fde047 50%, #f97316 80%, #991b1b 100%)',
    },
  },
  {
    id: 'nasa_sea_ice',
    name: 'Sea Ice Concentration',
    category: 'cryosphere',
    gibsLayerId: 'AMSRU2_Sea_Ice_Concentration_12km',
    tileMatrixSet: 'GoogleMapsCompatible_Level6',
    format: 'image/png',
    maxLevel: 6,
    source: 'NASA GIBS / JAXA AMSR2',
    attribution: 'NASA GIBS / JAXA GCOM-W1 AMSR2',
    updateFrequency: 'Daily polar microwave pass',
    coverage: 'Polar oceans (12 km grid)',
    units: '% Ice cover',
    dataStatus: 'delayed',
    lagDays: 2,
    description:
      'Passive microwave estimate of ocean surface fraction covered by sea ice.',
    legend: {
      minLabel: '15%',
      midLabel: '60%',
      maxLabel: '100% Pack Ice',
      gradientCss: 'linear-gradient(90deg, #0284c7 0%, #7dd3fc 50%, #f8fafc 100%)',
    },
  },
];

export function formatGibsDate(lagDays: number): string {
  const date = new Date(Date.now() - lagDays * 86_400_000);
  return date.toISOString().slice(0, 10);
}

export interface EnvironmentalDataService {
  getAirQuality(latitude: number, longitude: number, signal?: AbortSignal): Promise<AirQualityReport>;
  getEarthquakes(
    timeframe: EarthquakeTimeframe,
    minMag: EarthquakeMinMag,
    signal?: AbortSignal
  ): Promise<EarthquakeEvent[]>;
  getNaturalEvents(signal?: AbortSignal): Promise<NaturalEvent[]>;
}

export class PublicEnvironmentalAdapter implements EnvironmentalDataService {
  async getAirQuality(
    latitude: number,
    longitude: number,
    signal?: AbortSignal
  ): Promise<AirQualityReport> {
    const url = `${APP_URLS.openMeteoAirQuality}?latitude=${latitude.toFixed(
      4
    )}&longitude=${longitude.toFixed(
      4
    )}&current=european_aqi,us_aqi,pm10,pm2_5,ozone,nitrogen_dioxide`;

    const raw = await fetchJsonWithCache<unknown>(url, {
      ttlMs: 10 * 60_000,
      timeoutMs: 9_000,
      signal,
    });

    const parsed = OpenMeteoAirQualitySchema.safeParse(raw);
    if (!parsed.success) {
      throw new Error('Malformed air quality response from Open-Meteo.');
    }

    const c = parsed.data.current;
    return {
      latitude: parsed.data.latitude,
      longitude: parsed.data.longitude,
      observedAt: c.time,
      europeanAqi: c.european_aqi ?? undefined,
      usAqi: c.us_aqi ?? undefined,
      pm25: c.pm2_5 ?? undefined,
      pm10: c.pm10 ?? undefined,
      ozone: c.ozone ?? undefined,
      nitrogenDioxide: c.nitrogen_dioxide ?? undefined,
      source: 'Open-Meteo CAMS Atmospheric Composition Model',
      attribution: 'Copernicus Atmosphere Monitoring Service (CAMS) via Open-Meteo',
      dataStatus: 'modeled',
    };
  }

  async getEarthquakes(
    timeframe: EarthquakeTimeframe,
    minMag: EarthquakeMinMag,
    signal?: AbortSignal
  ): Promise<EarthquakeEvent[]> {
    const feedKey = `${minMag}_${timeframe}`;
    const url = `https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/${feedKey}.geojson`;

    const raw = await fetchJsonWithCache<unknown>(url, {
      ttlMs: 2 * 60_000,
      timeoutMs: 10_000,
      signal,
    });

    const parsed = UsgsEarthquakeFeedSchema.safeParse(raw);
    if (!parsed.success) {
      throw new Error('Malformed earthquake feed from USGS.');
    }

    return parsed.data.features
      .slice(0, 250)
      .map((f) => ({
        id: f.id,
        title: f.properties.title,
        place: f.properties.place ?? 'Unspecified region',
        magnitude: f.properties.mag ?? 0,
        depthKm: f.geometry.coordinates[2] ?? 0,
        longitude: f.geometry.coordinates[0],
        latitude: f.geometry.coordinates[1],
        timeIso: new Date(f.properties.time).toISOString(),
        tsunami: Boolean(f.properties.tsunami),
        alertLevel: f.properties.alert ?? null,
        url: f.properties.url,
        source: 'USGS Earthquake Hazards Program',
      }));
  }

  async getNaturalEvents(signal?: AbortSignal): Promise<NaturalEvent[]> {
    const url = `${APP_URLS.nasaEonetEvents}?status=open&limit=60`;
    const raw = await fetchJsonWithCache<unknown>(url, {
      ttlMs: 10 * 60_000,
      timeoutMs: 10_000,
      signal,
    });

    const parsed = NasaEonetFeedSchema.safeParse(raw);
    if (!parsed.success) {
      throw new Error('Malformed natural event feed from NASA EONET.');
    }

    const events: NaturalEvent[] = [];
    for (const evt of parsed.data.events) {
      const latestGeo = evt.geometry[evt.geometry.length - 1];
      if (!latestGeo) continue;
      let coords: [number, number] | null = null;
      if (
        latestGeo.type === 'Point' &&
        Array.isArray(latestGeo.coordinates) &&
        typeof latestGeo.coordinates[0] === 'number' &&
        typeof latestGeo.coordinates[1] === 'number'
      ) {
        coords = [latestGeo.coordinates[0], latestGeo.coordinates[1]];
      }
      if (!coords) continue;

      events.push({
        id: evt.id,
        title: evt.title,
        categoryId: evt.categories[0]?.id ?? 'event',
        categoryTitle: evt.categories[0]?.title ?? 'Natural Event',
        longitude: coords[0],
        latitude: coords[1],
        dateIso: latestGeo.date,
        sourceUrl: evt.sources?.[0]?.url,
        sourceName: 'NASA EONET v3',
      });
    }

    return events;
  }
}

export const environmentalService: EnvironmentalDataService = new PublicEnvironmentalAdapter();
