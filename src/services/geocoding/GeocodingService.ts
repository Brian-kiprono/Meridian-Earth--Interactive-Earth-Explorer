import { z } from 'zod';
import { APP_ENV, APP_URLS } from '@/src/app/config/env';
import type { LocationCategory, SearchResult } from '@/src/types/geospatial';
import { parseCoordinateInput } from '@/src/utils/coordinates';
import { fetchJsonWithCache } from '@/src/utils/network';
import { NominatimItemSchema } from '@/src/validation/schemas';

export interface GeocodingService {
  search(query: string, signal?: AbortSignal): Promise<SearchResult[]>;
  reverse(latitude: number, longitude: number, signal?: AbortSignal): Promise<SearchResult | null>;
  getProviderName(): string;
}

function mapNominatimCategory(cls?: string, type?: string): LocationCategory {
  if (type === 'country' || cls === 'boundary') return 'country';
  if (type === 'city' || type === 'administrative') return 'city';
  if (type === 'town' || type === 'village' || type === 'suburb') return 'town';
  if (type === 'peak' || type === 'volcano' || type === 'mountain_range') return 'mountain';
  if (type === 'river' || type === 'stream' || cls === 'waterway') return 'river';
  if (type === 'lake' || type === 'reservoir') return 'lake';
  if (type === 'waterfall') return 'waterfall';
  if (type === 'national_park' || type === 'protected_area') return 'national_park';
  if (type === 'aerodrome' || cls === 'aeroway') return 'airport';
  if (type === 'island' || type === 'archipelago') return 'island';
  if (type === 'beach') return 'beach';
  if (type === 'museum') return 'museum';
  if (type === 'monument' || type === 'memorial' || cls === 'historic') return 'monument';
  if (cls === 'tourism') return 'landmark';
  return 'place';
}

export class NominatimGeocodingAdapter implements GeocodingService {
  getProviderName(): string {
    return 'OpenStreetMap Nominatim';
  }

  async search(query: string, signal?: AbortSignal): Promise<SearchResult[]> {
    const trimmed = query.trim();
    if (!trimmed) return [];

    // Direct coordinate query resolution
    const parsedCoords = parseCoordinateInput(trimmed);
    if (parsedCoords) {
      const reverseHit = await this.reverse(parsedCoords.latitude, parsedCoords.longitude, signal).catch(
        () => null
      );
      return [
        {
          id: `coords_${parsedCoords.latitude.toFixed(4)}_${parsedCoords.longitude.toFixed(4)}`,
          name: `${parsedCoords.latitude.toFixed(4)}, ${parsedCoords.longitude.toFixed(4)}`,
          displayName: reverseHit
            ? `${reverseHit.displayName} (${parsedCoords.latitude.toFixed(4)}, ${parsedCoords.longitude.toFixed(4)})`
            : `Geographical Coordinates (${parsedCoords.latitude.toFixed(4)}, ${parsedCoords.longitude.toFixed(4)})`,
          category: 'coordinates',
          latitude: parsedCoords.latitude,
          longitude: parsedCoords.longitude,
          country: reverseHit?.country,
          countryCode: reverseHit?.countryCode,
          region: reverseHit?.region,
          source: 'Direct Coordinate Parser + OpenStreetMap Nominatim',
        },
      ];
    }

    const url = `${APP_URLS.nominatimBase}/search?format=jsonv2&addressdetails=1&limit=8&q=${encodeURIComponent(
      trimmed
    )}`;

    const raw = await fetchJsonWithCache<unknown>(url, {
      ttlMs: 5 * 60_000,
      timeoutMs: 9_000,
      signal,
    });

    const parsed = z.array(NominatimItemSchema).safeParse(raw);
    if (!parsed.success) {
      throw new Error('Unexpected response format from Nominatim geocoding service.');
    }

    return parsed.data.map((item) => {
      const lat = Number(item.lat);
      const lon = Number(item.lon);
      const bbox = item.boundingbox
        ? ([
            Number(item.boundingbox[0]),
            Number(item.boundingbox[1]),
            Number(item.boundingbox[2]),
            Number(item.boundingbox[3]),
          ] as [number, number, number, number])
        : undefined;

      const shortName = item.display_name.split(',')[0]?.trim() || item.display_name;
      return {
        id: `osm_${item.place_id}`,
        name: shortName,
        displayName: item.display_name,
        category: mapNominatimCategory(item.class, item.type),
        latitude: lat,
        longitude: lon,
        country: item.address?.country,
        countryCode: item.address?.country_code?.toUpperCase(),
        region: item.address?.state || item.address?.county,
        boundingBox: bbox,
        source: 'OpenStreetMap Nominatim',
        importance: item.importance,
      };
    });
  }

  async reverse(
    latitude: number,
    longitude: number,
    signal?: AbortSignal
  ): Promise<SearchResult | null> {
    const url = `${APP_URLS.nominatimBase}/reverse?format=jsonv2&addressdetails=1&zoom=10&lat=${latitude.toFixed(
      5
    )}&lon=${longitude.toFixed(5)}`;

    const raw = await fetchJsonWithCache<unknown>(url, {
      ttlMs: 10 * 60_000,
      timeoutMs: 8_000,
      signal,
      retries: 0,
    });

    const parsed = NominatimItemSchema.safeParse(raw);
    if (!parsed.success) return null;

    const item = parsed.data;
    const shortName = item.display_name.split(',')[0]?.trim() || item.display_name;
    return {
      id: `osm_${item.place_id}`,
      name: shortName,
      displayName: item.display_name,
      category: mapNominatimCategory(item.class, item.type),
      latitude,
      longitude,
      country: item.address?.country,
      countryCode: item.address?.country_code?.toUpperCase(),
      region: item.address?.state || item.address?.county,
      source: 'OpenStreetMap Nominatim',
    };
  }
}

export class MapTilerGeocodingAdapter implements GeocodingService {
  private readonly nominatimFallback = new NominatimGeocodingAdapter();

  getProviderName(): string {
    return APP_ENV.VITE_MAPTILER_KEY ? 'MapTiler Geocoding' : 'OpenStreetMap Nominatim';
  }

  async search(query: string, signal?: AbortSignal): Promise<SearchResult[]> {
    const key = APP_ENV.VITE_MAPTILER_KEY.trim();
    if (!key) return this.nominatimFallback.search(query, signal);

    const parsedCoords = parseCoordinateInput(query);
    if (parsedCoords) {
      return this.nominatimFallback.search(query, signal);
    }

    const url = `https://api.maptiler.com/geocoding/${encodeURIComponent(
      query.trim()
    )}.json?limit=8&key=${encodeURIComponent(key)}`;

    try {
      const raw = await fetchJsonWithCache<{
        features?: Array<{
          id: string;
          place_name: string;
          text: string;
          center: [number, number];
          place_type?: string[];
          bbox?: [number, number, number, number];
        }>;
      }>(url, { ttlMs: 5 * 60_000, signal });

      if (!Array.isArray(raw.features)) {
        return this.nominatimFallback.search(query, signal);
      }

      return raw.features.map((f) => ({
        id: `mt_${f.id}`,
        name: f.text || f.place_name,
        displayName: f.place_name,
        category: f.place_type?.includes('country') ? 'country' : 'place',
        longitude: f.center[0],
        latitude: f.center[1],
        boundingBox: f.bbox
          ? [f.bbox[1], f.bbox[3], f.bbox[0], f.bbox[2]]
          : undefined,
        source: 'MapTiler Geocoding',
      }));
    } catch {
      return this.nominatimFallback.search(query, signal);
    }
  }

  async reverse(latitude: number, longitude: number, signal?: AbortSignal) {
    return this.nominatimFallback.reverse(latitude, longitude, signal);
  }
}

export const geocodingService: GeocodingService = APP_ENV.VITE_MAPTILER_KEY
  ? new MapTilerGeocodingAdapter()
  : new NominatimGeocodingAdapter();
