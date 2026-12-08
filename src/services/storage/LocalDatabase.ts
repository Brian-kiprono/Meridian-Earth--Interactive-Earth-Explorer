import Dexie, { type Table } from 'dexie';
import type {
  CountryInfo,
  HistoryEntry,
  PlaceCollection,
  SavedPlace,
  SearchResult,
  UserPreferences,
} from '@/src/types/geospatial';

export interface RecentSearchRecord {
  id: string;
  query: string;
  result: SearchResult;
  searchedAt: string;
}

export interface PreferencesRecord {
  key: string;
  value: UserPreferences;
  updatedAt: string;
}

export class MeridianEarthDB extends Dexie {
  places!: Table<SavedPlace, string>;
  collections!: Table<PlaceCollection, string>;
  history!: Table<HistoryEntry, string>;
  recentSearches!: Table<RecentSearchRecord, string>;
  cachedCountries!: Table<CountryInfo, string>;
  preferences!: Table<PreferencesRecord, string>;

  constructor() {
    super('MeridianEarthDB');
    this.version(1).stores({
      places: 'id, collectionId, category, createdAt',
      collections: 'id, name, createdAt',
      history: 'id, visitedAt',
      recentSearches: 'id, searchedAt',
      cachedCountries: 'cca3, continent, name',
      preferences: 'key',
    });
  }
}

export const localDb = new MeridianEarthDB();

export const DEFAULT_PREFERENCES: UserPreferences = {
  unitSystem: 'metric',
  temperatureUnit: 'celsius',
  speedUnit: 'kmh',
  coordinateFormat: 'decimal',
  qualityPreset: 'balanced',
  reducedMotion: false,
  theme: 'dark',
  terrainExaggeration: 1.4,
};

const SEED_FLAG_KEY = 'meridian_local_seeded_v1';

export async function ensureStarterCollections(): Promise<void> {
  if (typeof window === 'undefined') return;
  if (window.localStorage.getItem(SEED_FLAG_KEY)) return;

  try {
    const existingCount = await localDb.collections.count();
    if (existingCount === 0) {
      const now = new Date().toISOString();
      const starterCollections: PlaceCollection[] = [
        {
          id: 'col_example_wonders',
          ownerId: 'local',
          name: 'Example: Geological Landmarks',
          description: 'Sample local collection highlighting iconic peaks, rifts, and canyons.',
          accentColor: 'cyan',
          isExample: true,
          createdAt: now,
          updatedAt: now,
        },
        {
          id: 'col_example_parks',
          ownerId: 'local',
          name: 'Example: Protected Ecosystems',
          description: 'Sample local collection of major national parks and biosphere reserves.',
          accentColor: 'emerald',
          isExample: true,
          createdAt: now,
          updatedAt: now,
        },
      ];

      const starterPlaces: SavedPlace[] = [
        {
          id: 'pl_example_mt_kenya',
          ownerId: 'local',
          name: 'Mount Kenya',
          subtitle: 'Central Highlands, Kenya',
          category: 'mountain',
          latitude: -0.1521,
          longitude: 37.3084,
          elevationMeters: 5199,
          country: 'Kenya',
          collectionId: 'col_example_wonders',
          notes: 'Equatorial glaciated stratovolcano (Batian Peak, 5,199 m).',
          source: 'Local Starter Example',
          createdAt: now,
          updatedAt: now,
        },
        {
          id: 'pl_example_grand_canyon',
          ownerId: 'local',
          name: 'Grand Canyon',
          subtitle: 'Arizona, United States',
          category: 'national_park',
          latitude: 36.1069,
          longitude: -112.1129,
          elevationMeters: 2100,
          country: 'United States',
          collectionId: 'col_example_parks',
          notes: 'Colorado River gorge exposing Paleozoic and Proterozoic strata.',
          source: 'Local Starter Example',
          createdAt: now,
          updatedAt: now,
        },
      ];

      await localDb.collections.bulkPut(starterCollections);
      await localDb.places.bulkPut(starterPlaces);
    }
    window.localStorage.setItem(SEED_FLAG_KEY, '1');
  } catch {
    // IndexedDB unavailable (e.g. strict private mode); ignore silently
  }
}
