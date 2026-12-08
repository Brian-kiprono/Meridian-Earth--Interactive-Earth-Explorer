import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import {
  db,
  handleFirestoreError,
  isFirebaseConfigured,
  OperationType,
} from '@/src/services/firebase/firebaseClient';
import {
  DEFAULT_PREFERENCES,
  localDb,
  type RecentSearchRecord,
} from '@/src/services/storage/LocalDatabase';
import type {
  CountryInfo,
  HistoryEntry,
  PlaceCollection,
  SavedPlace,
  SearchResult,
  UserPreferences,
} from '@/src/types/geospatial';
import {
  FIREBASE_LIMITS,
  PlaceCollectionInputSchema,
  SavedPlaceInputSchema,
} from '@/src/validation/schemas';

function timestampToIso(val: unknown): string {
  if (val && typeof val === 'object' && 'toDate' in val && typeof (val as Timestamp).toDate === 'function') {
    return (val as Timestamp).toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

export class SavedPlacesRepository {
  // ---- Preferences ----
  async loadPreferences(userId: string | null): Promise<UserPreferences> {
    if (userId && isFirebaseConfigured && db) {
      const path = `users/${userId}/preferences/settings`;
      try {
        const snap = await getDoc(doc(db, 'users', userId, 'preferences', 'settings'));
        if (snap.exists()) {
          const data = snap.data();
          return {
            ...DEFAULT_PREFERENCES,
            unitSystem: data.unitSystem ?? DEFAULT_PREFERENCES.unitSystem,
            temperatureUnit: data.temperatureUnit ?? DEFAULT_PREFERENCES.temperatureUnit,
            speedUnit: data.speedUnit ?? DEFAULT_PREFERENCES.speedUnit,
            coordinateFormat: data.coordinateFormat ?? DEFAULT_PREFERENCES.coordinateFormat,
            qualityPreset: data.qualityPreset ?? DEFAULT_PREFERENCES.qualityPreset,
            reducedMotion: Boolean(data.reducedMotion),
            theme: data.theme ?? DEFAULT_PREFERENCES.theme,
          };
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, path);
      }
    }

    try {
      const localPref = await localDb.preferences.get('user_settings');
      return localPref ? { ...DEFAULT_PREFERENCES, ...localPref.value } : DEFAULT_PREFERENCES;
    } catch {
      return DEFAULT_PREFERENCES;
    }
  }

  async savePreferences(userId: string | null, prefs: UserPreferences): Promise<void> {
    try {
      await localDb.preferences.put({
        key: 'user_settings',
        value: prefs,
        updatedAt: new Date().toISOString(),
      });
    } catch {
      // Ignore IndexedDB quota/privacy error
    }

    if (userId && isFirebaseConfigured && db) {
      const path = `users/${userId}/preferences/settings`;
      try {
        await setDoc(doc(db, 'users', userId, 'preferences', 'settings'), {
          ownerId: userId,
          unitSystem: prefs.unitSystem,
          temperatureUnit: prefs.temperatureUnit,
          speedUnit: prefs.speedUnit,
          coordinateFormat: prefs.coordinateFormat,
          qualityPreset: prefs.qualityPreset,
          reducedMotion: prefs.reducedMotion,
          theme: prefs.theme,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    }
  }

  // ---- Collections ----
  async listCollections(userId: string | null): Promise<PlaceCollection[]> {
    if (userId && isFirebaseConfigured && db) {
      const path = `users/${userId}/collections`;
      try {
        const q = query(
          collection(db, 'users', userId, 'collections'),
          where('ownerId', '==', userId),
          orderBy('createdAt', 'desc'),
          limit(50)
        );
        const snap = await getDocs(q);
        return snap.docs.map((d) => {
          const data = d.data();
          return {
            id: data.id,
            ownerId: data.ownerId,
            name: data.name,
            description: data.description ?? '',
            accentColor: data.accentColor ?? 'cyan',
            createdAt: timestampToIso(data.createdAt),
            updatedAt: timestampToIso(data.updatedAt),
          };
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    }

    return localDb.collections.orderBy('createdAt').reverse().toArray();
  }

  async saveCollection(
    userId: string | null,
    input: Pick<PlaceCollection, 'id' | 'name' | 'description' | 'accentColor'>
  ): Promise<PlaceCollection> {
    const validated = PlaceCollectionInputSchema.parse(input);
    const nowIso = new Date().toISOString();

    const record: PlaceCollection = {
      id: validated.id,
      ownerId: userId ?? 'local',
      name: validated.name,
      description: validated.description,
      accentColor: validated.accentColor,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    if (userId && isFirebaseConfigured && db) {
      const path = `users/${userId}/collections/${validated.id}`;
      try {
        const ref = doc(db, 'users', userId, 'collections', validated.id);
        const existing = await getDoc(ref);
        if (existing.exists()) {
          await updateDoc(ref, {
            name: validated.name,
            description: validated.description,
            accentColor: validated.accentColor,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            id: validated.id,
            ownerId: userId,
            name: validated.name,
            description: validated.description,
            accentColor: validated.accentColor,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        return record;
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    }

    await localDb.collections.put(record);
    return record;
  }

  async deleteCollection(userId: string | null, collectionId: string): Promise<void> {
    if (userId && isFirebaseConfigured && db) {
      const path = `users/${userId}/collections/${collectionId}`;
      try {
        await deleteDoc(doc(db, 'users', userId, 'collections', collectionId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
      return;
    }

    await localDb.collections.delete(collectionId);
  }

  // ---- Saved Places ----
  async listPlaces(userId: string | null): Promise<SavedPlace[]> {
    if (userId && isFirebaseConfigured && db) {
      const path = `users/${userId}/places`;
      try {
        const q = query(
          collection(db, 'users', userId, 'places'),
          where('ownerId', '==', userId),
          orderBy('createdAt', 'desc'),
          limit(100)
        );
        const snap = await getDocs(q);
        return snap.docs.map((d) => {
          const data = d.data();
          return {
            id: data.id,
            ownerId: data.ownerId,
            name: data.name,
            subtitle: data.subtitle,
            category: data.category,
            latitude: data.latitude,
            longitude: data.longitude,
            elevationMeters: data.elevationMeters,
            country: data.country,
            collectionId: data.collectionId ?? '',
            notes: data.notes ?? '',
            source: data.source,
            createdAt: timestampToIso(data.createdAt),
            updatedAt: timestampToIso(data.updatedAt),
          };
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    }

    return localDb.places.orderBy('createdAt').reverse().toArray();
  }

  async savePlace(
    userId: string | null,
    input: Omit<SavedPlace, 'ownerId' | 'createdAt' | 'updatedAt'>
  ): Promise<SavedPlace> {
    const validated = SavedPlaceInputSchema.parse(input);
    const nowIso = new Date().toISOString();

    const record: SavedPlace = {
      ...validated,
      category: validated.category as SavedPlace['category'],
      ownerId: userId ?? 'local',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    if (userId && isFirebaseConfigured && db) {
      const path = `users/${userId}/places/${validated.id}`;
      try {
        const ref = doc(db, 'users', userId, 'places', validated.id);
        const existing = await getDoc(ref);
        if (existing.exists()) {
          await updateDoc(ref, {
            name: validated.name,
            ...(validated.subtitle !== undefined ? { subtitle: validated.subtitle } : {}),
            category: validated.category,
            collectionId: validated.collectionId,
            notes: validated.notes,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            id: validated.id,
            ownerId: userId,
            name: validated.name,
            ...(validated.subtitle ? { subtitle: validated.subtitle } : {}),
            category: validated.category,
            latitude: validated.latitude,
            longitude: validated.longitude,
            ...(validated.elevationMeters !== undefined
              ? { elevationMeters: validated.elevationMeters }
              : {}),
            ...(validated.country ? { country: validated.country } : {}),
            collectionId: validated.collectionId,
            notes: validated.notes,
            source: validated.source,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        return record;
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    }

    await localDb.places.put(record);
    return record;
  }

  async deletePlace(userId: string | null, placeId: string): Promise<void> {
    if (userId && isFirebaseConfigured && db) {
      const path = `users/${userId}/places/${placeId}`;
      try {
        await deleteDoc(doc(db, 'users', userId, 'places', placeId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
      return;
    }

    await localDb.places.delete(placeId);
  }

  // ---- Exploration History ----
  async listHistory(userId: string | null): Promise<HistoryEntry[]> {
    if (userId && isFirebaseConfigured && db) {
      const path = `users/${userId}/history`;
      try {
        const q = query(
          collection(db, 'users', userId, 'history'),
          where('ownerId', '==', userId),
          orderBy('visitedAt', 'desc'),
          limit(30)
        );
        const snap = await getDocs(q);
        return snap.docs.map((d) => {
          const data = d.data();
          return {
            id: data.id,
            ownerId: data.ownerId,
            name: data.name,
            category: data.category,
            latitude: data.latitude,
            longitude: data.longitude,
            country: data.country,
            visitedAt: timestampToIso(data.visitedAt),
          };
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    }

    return localDb.history.orderBy('visitedAt').reverse().limit(30).toArray();
  }

  async addHistoryEntry(
    userId: string | null,
    entry: Omit<HistoryEntry, 'ownerId' | 'visitedAt'>
  ): Promise<HistoryEntry> {
    const safeId = entry.id.slice(0, FIREBASE_LIMITS.MAX_ID_LENGTH).replace(/[^a-zA-Z0-9_-]/g, '_');
    const safeName = entry.name.slice(0, FIREBASE_LIMITS.MAX_PLACE_NAME_LENGTH);
    const record: HistoryEntry = {
      id: safeId,
      ownerId: userId ?? 'local',
      name: safeName,
      category: entry.category,
      latitude: entry.latitude,
      longitude: entry.longitude,
      country: entry.country?.slice(0, FIREBASE_LIMITS.MAX_COUNTRY_LENGTH),
      visitedAt: new Date().toISOString(),
    };

    try {
      await localDb.history.put(record);
    } catch {
      // Ignore local DB failure
    }

    if (userId && isFirebaseConfigured && db) {
      const path = `users/${userId}/history/${safeId}`;
      try {
        await setDoc(doc(db, 'users', userId, 'history', safeId), {
          id: safeId,
          ownerId: userId,
          name: safeName,
          category: entry.category.slice(0, FIREBASE_LIMITS.MAX_CATEGORY_LENGTH),
          latitude: entry.latitude,
          longitude: entry.longitude,
          ...(record.country ? { country: record.country } : {}),
          visitedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    }

    return record;
  }

  // ---- Local Recent Searches & Country Cache ----
  async listRecentSearches(): Promise<RecentSearchRecord[]> {
    try {
      return await localDb.recentSearches.orderBy('searchedAt').reverse().limit(10).toArray();
    } catch {
      return [];
    }
  }

  async addRecentSearch(queryText: string, result: SearchResult): Promise<void> {
    try {
      await localDb.recentSearches.put({
        id: result.id,
        query: queryText,
        result,
        searchedAt: new Date().toISOString(),
      });
    } catch {
      // Ignore local DB error
    }
  }

  async clearRecentSearches(): Promise<void> {
    try {
      await localDb.recentSearches.clear();
    } catch {
      // Ignore
    }
  }

  async getCachedCountries(): Promise<CountryInfo[]> {
    try {
      return await localDb.cachedCountries.toArray();
    } catch {
      return [];
    }
  }

  async setCachedCountries(countries: CountryInfo[]): Promise<void> {
    try {
      await localDb.cachedCountries.bulkPut(countries);
    } catch {
      // Ignore
    }
  }

  // ---- Merge Local Data into Cloud Account ----
  async syncLocalToCloud(userId: string): Promise<{ syncedCollections: number; syncedPlaces: number }> {
    if (!isFirebaseConfigured || !db) {
      throw new Error('Firebase cloud sync is not configured.');
    }

    const localCols = await localDb.collections.toArray();
    const localPlaces = await localDb.places.toArray();
    const batch = writeBatch(db);

    let syncedCollections = 0;
    for (const col of localCols) {
      const ref = doc(db, 'users', userId, 'collections', col.id);
      batch.set(ref, {
        id: col.id,
        ownerId: userId,
        name: col.name.slice(0, FIREBASE_LIMITS.MAX_COLLECTION_NAME_LENGTH),
        description: col.description.slice(0, FIREBASE_LIMITS.MAX_COLLECTION_DESC_LENGTH),
        accentColor: col.accentColor,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      syncedCollections++;
    }

    let syncedPlaces = 0;
    for (const pl of localPlaces) {
      const ref = doc(db, 'users', userId, 'places', pl.id);
      batch.set(ref, {
        id: pl.id,
        ownerId: userId,
        name: pl.name.slice(0, FIREBASE_LIMITS.MAX_PLACE_NAME_LENGTH),
        ...(pl.subtitle ? { subtitle: pl.subtitle.slice(0, FIREBASE_LIMITS.MAX_PLACE_SUBTITLE_LENGTH) } : {}),
        category: pl.category.slice(0, FIREBASE_LIMITS.MAX_CATEGORY_LENGTH),
        latitude: pl.latitude,
        longitude: pl.longitude,
        ...(pl.elevationMeters !== undefined ? { elevationMeters: pl.elevationMeters } : {}),
        ...(pl.country ? { country: pl.country.slice(0, FIREBASE_LIMITS.MAX_COUNTRY_LENGTH) } : {}),
        collectionId: pl.collectionId,
        notes: pl.notes.slice(0, FIREBASE_LIMITS.MAX_NOTES_LENGTH),
        source: pl.source.slice(0, FIREBASE_LIMITS.MAX_SOURCE_LENGTH),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      syncedPlaces++;
    }

    try {
      await batch.commit();
      return { syncedCollections, syncedPlaces };
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${userId}/sync`);
    }
  }
}

export const savedPlacesRepository = new SavedPlacesRepository();
