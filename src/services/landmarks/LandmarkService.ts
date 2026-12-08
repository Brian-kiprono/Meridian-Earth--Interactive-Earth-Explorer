import { APP_URLS } from '@/src/app/config/env';
import { CURATED_LANDMARKS } from '@/src/data/reference/landmarksCatalog';
import type { LandmarkItem } from '@/src/types/geospatial';
import { fetchJsonWithCache } from '@/src/utils/network';

export interface WikiPlaceSummary {
  title: string;
  extract?: string;
  thumbnailUrl?: string;
  pageUrl?: string;
}

export interface LandmarkService {
  getCuratedLandmarks(): LandmarkItem[];
  findNearbyWikipediaLandmarks(
    latitude: number,
    longitude: number,
    radiusMeters?: number,
    signal?: AbortSignal
  ): Promise<LandmarkItem[]>;
  getWikipediaSummary(title: string, signal?: AbortSignal): Promise<WikiPlaceSummary | null>;
}

export class WikipediaLandmarkAdapter implements LandmarkService {
  getCuratedLandmarks(): LandmarkItem[] {
    return CURATED_LANDMARKS;
  }

  async findNearbyWikipediaLandmarks(
    latitude: number,
    longitude: number,
    radiusMeters = 10_000,
    signal?: AbortSignal
  ): Promise<LandmarkItem[]> {
    const clampedRadius = Math.min(Math.max(radiusMeters, 500), 10_000);
    const url =
      `${APP_URLS.wikipediaApi}?action=query&list=geosearch&gscoord=${latitude.toFixed(
        4
      )}%7C${longitude.toFixed(4)}&gsradius=${clampedRadius}&gslimit=12&format=json&origin=*`;

    const raw = await fetchJsonWithCache<{
      query?: {
        geosearch?: Array<{
          pageid: number;
          title: string;
          lat: number;
          lon: number;
          dist: number;
        }>;
      };
    }>(url, { ttlMs: 10 * 60_000, timeoutMs: 8_000, signal, retries: 0 });

    const hits = raw.query?.geosearch ?? [];
    return hits.map((h) => ({
      id: `wiki_${h.pageid}`,
      name: h.title,
      category: 'landmark',
      continent: 'Africa',
      country: '',
      latitude: h.lat,
      longitude: h.lon,
      summary: `Located ~${(h.dist / 1000).toFixed(1)} km from selected coordinates.`,
      wikipediaTitle: h.title.replace(/\s+/g, '_'),
      source: 'Wikipedia GeoSearch API',
    }));
  }

  async getWikipediaSummary(
    title: string,
    signal?: AbortSignal
  ): Promise<WikiPlaceSummary | null> {
    if (!title) return null;
    const safeTitle = encodeURIComponent(title.replace(/\s+/g, '_'));
    const url = `${APP_URLS.wikipediaRestSummary}/${safeTitle}`;
    try {
      const raw = await fetchJsonWithCache<{
        title?: string;
        extract?: string;
        thumbnail?: { source?: string };
        content_urls?: { desktop?: { page?: string } };
      }>(url, { ttlMs: 60 * 60_000, timeoutMs: 7_000, signal, retries: 0 });

      return {
        title: raw.title ?? title,
        extract: raw.extract,
        thumbnailUrl: raw.thumbnail?.source,
        pageUrl: raw.content_urls?.desktop?.page,
      };
    } catch {
      return null;
    }
  }
}

export const landmarkService: LandmarkService = new WikipediaLandmarkAdapter();
