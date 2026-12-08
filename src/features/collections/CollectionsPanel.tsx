import React, { useState } from 'react';
import {
  Bookmark,
  Cloud,
  CloudUpload,
  FolderPlus,
  HardDrive,
  History,
  MapPin,
  Trash2,
} from 'lucide-react';
import { formatDateTime } from '@/src/app/config/i18n';
import { isFirebaseConfigured } from '@/src/services/firebase/firebaseClient';
import { savedPlacesRepository } from '@/src/services/storage/SavedPlacesRepository';
import { useExplorerStore } from '@/src/stores/useExplorerStore';
import type { CollectionAccent, SavedPlace } from '@/src/types/geospatial';
import { createSafeId, formatCoordinatePair } from '@/src/utils/coordinates';

export const CollectionsPanel: React.FC = () => {
  const [view, setView] = useState<'places' | 'history'>('places');
  const [selectedCollectionId, setSelectedCollectionId] = useState<string>('all');
  const [creatingCol, setCreatingCol] = useState(false);
  const [colName, setColName] = useState('');
  const [colDesc, setColDesc] = useState('');
  const [colAccent, setColAccent] = useState<CollectionAccent>('cyan');
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);

  const user = useExplorerStore((s) => s.user);
  const collections = useExplorerStore((s) => s.collections);
  const savedPlaces = useExplorerStore((s) => s.savedPlaces);
  const history = useExplorerStore((s) => s.history);
  const coordinateFormat = useExplorerStore((s) => s.preferences.coordinateFormat);

  const setCollections = useExplorerStore((s) => s.setCollections);
  const setSavedPlaces = useExplorerStore((s) => s.setSavedPlaces);
  const setSelectedLocation = useExplorerStore((s) => s.setSelectedLocation);
  const requestFlyTo = useExplorerStore((s) => s.requestFlyTo);

  const cloudActive = Boolean(user && isFirebaseConfigured);

  const filteredPlaces =
    selectedCollectionId === 'all'
      ? savedPlaces
      : savedPlaces.filter((p) => p.collectionId === selectedCollectionId);

  const handleCreateCollection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!colName.trim()) return;
    const created = await savedPlacesRepository.saveCollection(user?.uid ?? null, {
      id: createSafeId('col'),
      name: colName.trim().slice(0, 100),
      description: colDesc.trim().slice(0, 500),
      accentColor: colAccent,
    });
    setCollections([created, ...collections]);
    setColName('');
    setColDesc('');
    setCreatingCol(false);
  };

  const handleDeleteCollection = async (id: string) => {
    await savedPlacesRepository.deleteCollection(user?.uid ?? null, id);
    setCollections(collections.filter((c) => c.id !== id));
    if (selectedCollectionId === id) setSelectedCollectionId('all');
  };

  const handleDeletePlace = async (id: string) => {
    await savedPlacesRepository.deletePlace(user?.uid ?? null, id);
    setSavedPlaces(savedPlaces.filter((p) => p.id !== id));
  };

  const handleFlyToPlace = (pl: SavedPlace) => {
    requestFlyTo({
      latitude: pl.latitude,
      longitude: pl.longitude,
      heightMeters: 28_000,
      pitchDeg: -55,
    });
    setSelectedLocation({
      id: pl.id,
      name: pl.name,
      subtitle: pl.subtitle,
      category: pl.category,
      latitude: pl.latitude,
      longitude: pl.longitude,
      elevationMeters: pl.elevationMeters,
      country: pl.country,
      description: pl.notes || undefined,
      source: pl.source,
      attribution: pl.source,
      retrievedAt: pl.updatedAt,
    });
  };

  const handleSyncLocalToCloud = async () => {
    if (!user) return;
    setSyncing(true);
    setSyncMessage(null);
    try {
      const res = await savedPlacesRepository.syncLocalToCloud(user.uid);
      const [cloudCols, cloudPlaces] = await Promise.all([
        savedPlacesRepository.listCollections(user.uid),
        savedPlacesRepository.listPlaces(user.uid),
      ]);
      setCollections(cloudCols);
      setSavedPlaces(cloudPlaces);
      setSyncMessage(
        `Synced ${res.syncedCollections} collections and ${res.syncedPlaces} saved locations to cloud.`
      );
    } catch (err) {
      setSyncMessage(
        err instanceof Error ? err.message : 'Unable to sync local records to cloud.'
      );
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-slate-800 p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-100">Personal Collections</h2>
          <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
            {cloudActive ? (
              <>
                <Cloud className="h-3.5 w-3.5 text-emerald-400" />
                <span>Cloud Synced</span>
              </>
            ) : (
              <>
                <HardDrive className="h-3.5 w-3.5 text-cyan-400" />
                <span>Local Device</span>
              </>
            )}
          </span>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-1 rounded-lg border border-slate-800 bg-[#07090E] p-1">
          <button
            type="button"
            onClick={() => setView('places')}
            className={`flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium whitespace-nowrap ${
              view === 'places'
                ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" />
            <span>Saved ({savedPlaces.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setView('history')}
            className={`flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium whitespace-nowrap ${
              view === 'history'
                ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <History className="h-3.5 w-3.5" />
            <span>History ({history.length})</span>
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4 meridian-scroll">
        {cloudActive && (
          <div className="rounded-xl border border-slate-800 bg-[#111827]/70 p-3 text-xs space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-300">Merge local device bookmarks into cloud</span>
              <button
                type="button"
                disabled={syncing}
                onClick={() => void handleSyncLocalToCloud()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-1 text-[11px] font-medium text-cyan-300 hover:bg-cyan-500/25 whitespace-nowrap"
              >
                <CloudUpload className="h-3.5 w-3.5" />
                <span>{syncing ? 'Syncing...' : 'Sync Now'}</span>
              </button>
            </div>
            {syncMessage && <p className="text-[11px] text-emerald-300">{syncMessage}</p>}
          </div>
        )}

        {view === 'places' && (
          <>
            <div className="flex items-center justify-between gap-2">
              <select
                value={selectedCollectionId}
                onChange={(e) => setSelectedCollectionId(e.target.value)}
                aria-label="Filter by collection"
                className="h-8 flex-1 rounded-lg border border-slate-800 bg-[#07090E] px-2.5 text-xs text-slate-200"
              >
                <option value="all">All Saved Locations</option>
                {collections.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
                <option value="">Unassigned</option>
              </select>

              <button
                type="button"
                onClick={() => setCreatingCol(!creatingCol)}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-700 bg-[#111827] px-2.5 text-xs font-medium text-slate-200 hover:bg-slate-800 whitespace-nowrap"
              >
                <FolderPlus className="h-3.5 w-3.5 text-cyan-400" />
                <span>New</span>
              </button>
            </div>

            {creatingCol && (
              <form
                onSubmit={(e) => void handleCreateCollection(e)}
                className="rounded-xl border border-slate-800 bg-[#111827] p-3 space-y-2.5"
              >
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={colName}
                  onChange={(e) => setColName(e.target.value)}
                  placeholder="Collection name (e.g. East African Peaks)"
                  className="h-9 w-full rounded-lg border border-slate-700 bg-[#07090E] px-2.5 text-xs text-slate-100 placeholder:text-slate-500"
                />
                <textarea
                  rows={2}
                  maxLength={500}
                  value={colDesc}
                  onChange={(e) => setColDesc(e.target.value)}
                  placeholder="Description (optional)"
                  className="w-full rounded-lg border border-slate-700 bg-[#07090E] p-2 text-xs text-slate-100 placeholder:text-slate-500"
                />
                <div className="flex items-center justify-between gap-2">
                  <select
                    value={colAccent}
                    onChange={(e) => setColAccent(e.target.value as CollectionAccent)}
                    aria-label="Collection color accent"
                    className="h-8 rounded-lg border border-slate-700 bg-[#07090E] px-2 text-xs text-slate-200"
                  >
                    <option value="cyan">Cyan</option>
                    <option value="emerald">Emerald</option>
                    <option value="amber">Amber</option>
                    <option value="cobalt">Cobalt</option>
                    <option value="slate">Slate</option>
                  </select>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setCreatingCol(false)}
                      className="px-2 py-1 text-xs text-slate-400 hover:text-slate-200"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="rounded-lg bg-cyan-500 px-3 py-1 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
                    >
                      Create
                    </button>
                  </div>
                </div>
              </form>
            )}

            {collections.length > 0 && (
              <div className="space-y-1.5">
                {collections.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-[#111827]/50 px-3 py-2 text-xs"
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedCollectionId(c.id)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className="truncate font-medium text-slate-100">{c.name}</div>
                      {c.description && (
                        <div className="truncate text-[11px] text-slate-400">{c.description}</div>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteCollection(c.id)}
                      aria-label={`Delete collection ${c.name}`}
                      className="rounded p-1 text-slate-500 hover:bg-slate-800 hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2 border-t border-slate-800 pt-3">
              {filteredPlaces.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-400">
                  No saved places in this collection yet. Search or click any location on the globe to bookmark it.
                </p>
              ) : (
                filteredPlaces.map((pl) => (
                  <div
                    key={pl.id}
                    className="flex items-start justify-between gap-2 rounded-xl border border-slate-800 bg-[#111827]/70 p-3"
                  >
                    <button
                      type="button"
                      onClick={() => handleFlyToPlace(pl)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className="flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                        <span className="truncate text-xs font-semibold text-slate-100">
                          {pl.name}
                        </span>
                      </div>
                      {pl.notes && (
                        <p className="mt-1 line-clamp-2 text-[11px] text-slate-300">{pl.notes}</p>
                      )}
                      <div className="mt-1.5 font-mono text-[11px] text-slate-500 tabular-nums">
                        {formatCoordinatePair(pl.latitude, pl.longitude, coordinateFormat)}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeletePlace(pl.id)}
                      aria-label={`Remove ${pl.name}`}
                      className="rounded p-1 text-slate-500 hover:bg-slate-800 hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </>
        )}

        {view === 'history' && (
          <div className="space-y-2">
            {history.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">
                Your recent location navigation history will appear here.
              </p>
            ) : (
              history.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    requestFlyTo({
                      latitude: item.latitude,
                      longitude: item.longitude,
                      heightMeters: 30_000,
                      pitchDeg: -55,
                    });
                    setSelectedLocation({
                      id: item.id,
                      name: item.name,
                      category: item.category,
                      latitude: item.latitude,
                      longitude: item.longitude,
                      country: item.country,
                      source: 'Exploration History',
                      attribution: 'Local / Account History',
                      retrievedAt: item.visitedAt,
                    });
                  }}
                  className="w-full rounded-xl border border-slate-800 bg-[#111827]/70 p-3 text-left hover:border-cyan-500/40"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-semibold text-slate-100">
                      {item.name}
                    </span>
                    <span className="text-[10px] text-slate-400 capitalize">
                      {item.category.replace('_', ' ')}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between font-mono text-[11px] text-slate-500 tabular-nums">
                    <span>{formatCoordinatePair(item.latitude, item.longitude, coordinateFormat)}</span>
                    <span>{formatDateTime(item.visitedAt)}</span>
                  </div>
                </button>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};
