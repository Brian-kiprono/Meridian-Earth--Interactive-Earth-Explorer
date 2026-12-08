import React, { useEffect, useRef, useState } from 'react';
import { Clock, Compass, Loader2, MapPin, Search, Trash2, X } from 'lucide-react';
import { UI_COPY } from '@/src/app/config/i18n';
import { geocodingService } from '@/src/services/geocoding/GeocodingService';
import type { RecentSearchRecord } from '@/src/services/storage/LocalDatabase';
import { savedPlacesRepository } from '@/src/services/storage/SavedPlacesRepository';
import { useExplorerStore } from '@/src/stores/useExplorerStore';
import type { SearchResult } from '@/src/types/geospatial';
import { formatCoordinatePair } from '@/src/utils/coordinates';

const QUICK_EXAMPLES = [
  'Nairobi, Kenya',
  'Mount Kenya',
  'Victoria Falls',
  'Grand Canyon',
  'Tokyo, Japan',
  '-1.2921, 36.8219',
];

export const SearchBar: React.FC = () => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [recent, setRecent] = useState<RecentSearchRecord[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const coordinateFormat = useExplorerStore((s) => s.preferences.coordinateFormat);
  const isOnline = useExplorerStore((s) => s.isOnline);
  const user = useExplorerStore((s) => s.user);
  const requestFlyTo = useExplorerStore((s) => s.requestFlyTo);
  const setSelectedLocation = useExplorerStore((s) => s.setSelectedLocation);
  const setHistory = useExplorerStore((s) => s.setHistory);

  useEffect(() => {
    void savedPlacesRepository.listRecentSearches().then(setRecent);
  }, []);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setErrorMsg(null);
      setLoading(false);
      return;
    }

    const timer = setTimeout(() => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      setErrorMsg(null);

      void geocodingService
        .search(trimmed, controller.signal)
        .then((hits) => {
          if (!controller.signal.aborted) {
            setResults(hits);
            setLoading(false);
          }
        })
        .catch((err) => {
          if (err instanceof DOMException && err.name === 'AbortError') return;
          if (!controller.signal.aborted) {
            setErrorMsg(
              err instanceof Error
                ? err.message
                : 'Unable to reach geocoding service. Check your connection.'
            );
            setLoading(false);
          }
        });
    }, 380);

    return () => {
      clearTimeout(timer);
      abortRef.current?.abort();
    };
  }, [query]);

  const handleSelectResult = async (item: SearchResult) => {
    setIsOpen(false);
    setQuery(item.name);

    const targetHeight =
      item.category === 'country'
        ? 2_200_000
        : item.category === 'city'
        ? 45_000
        : item.category === 'mountain' || item.category === 'national_park'
        ? 35_000
        : 22_000;

    requestFlyTo({
      latitude: item.latitude,
      longitude: item.longitude,
      heightMeters: targetHeight,
      pitchDeg: item.category === 'country' ? -85 : -55,
    });

    setSelectedLocation({
      id: item.id,
      name: item.name,
      subtitle: item.displayName,
      category: item.category,
      latitude: item.latitude,
      longitude: item.longitude,
      country: item.country,
      countryCode: item.countryCode,
      region: item.region,
      source: item.source,
      attribution: item.source,
      retrievedAt: new Date().toISOString(),
    });

    await savedPlacesRepository.addRecentSearch(query || item.name, item);
    setRecent(await savedPlacesRepository.listRecentSearches());

    await savedPlacesRepository.addHistoryEntry(user?.uid ?? null, {
      id: `hist_${item.id}_${Date.now()}`,
      name: item.name,
      category: item.category,
      latitude: item.latitude,
      longitude: item.longitude,
      country: item.country,
    });
    setHistory(await savedPlacesRepository.listHistory(user?.uid ?? null));
  };

  const handleClear = () => {
    setQuery('');
    setResults([]);
    setErrorMsg(null);
  };

  const handleClearRecent = async () => {
    await savedPlacesRepository.clearRecentSearches();
    setRecent([]);
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="relative flex items-center">
        <Search
          className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400"
          aria-hidden="true"
        />
        <input
          type="search"
          value={query}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setIsOpen(false);
            } else if (e.key === 'Enter' && results.length > 0) {
              void handleSelectResult(results[0]);
            }
          }}
          placeholder={UI_COPY.search.placeholder}
          aria-label="Search geographical locations or coordinates"
          aria-expanded={isOpen}
          className="h-10 w-full rounded-lg border border-slate-700/80 bg-[#0B0E17] pl-9 pr-9 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none dark:border-slate-700/80 dark:bg-[#0B0E17] dark:text-slate-100"
        />
        {loading ? (
          <Loader2
            className="absolute right-3 h-4 w-4 animate-spin text-cyan-400"
            aria-label={UI_COPY.search.searching}
          />
        ) : (
          query && (
            <button
              type="button"
              onClick={handleClear}
              aria-label={UI_COPY.search.clear}
              className="absolute right-2 flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-slate-800 hover:text-slate-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )
        )}
      </div>

      {isOpen && (
        <div
          role="listbox"
          aria-label="Search suggestions"
          className="absolute left-0 right-0 top-12 z-40 max-h-[62vh] overflow-y-auto rounded-xl border border-slate-800 bg-[#0B0E17] p-2 shadow-2xl meridian-scroll"
        >
          {!isOnline && (
            <p className="mb-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
              Offline: live place search requires internet, though direct coordinate entry (e.g. -1.2921, 36.8219) still works.
            </p>
          )}

          {errorMsg && (
            <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
              {errorMsg}
            </p>
          )}

          {query.trim().length > 0 ? (
            <>
              {loading && results.length === 0 && (
                <div className="px-3 py-4 text-xs text-slate-400">
                  {UI_COPY.search.searching}
                </div>
              )}

              {!loading && !errorMsg && results.length === 0 && (
                <div className="px-3 py-4 text-xs text-slate-400">
                  {UI_COPY.search.noResults}
                </div>
              )}

              {results.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  onClick={() => void handleSelectResult(item)}
                  className="flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-slate-800/80 focus-visible:bg-slate-800 focus-visible:outline-none"
                >
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-medium text-slate-100">
                        {item.name}
                      </span>
                      <span className="shrink-0 text-[11px] text-slate-400 capitalize">
                        {item.category.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-slate-400">{item.displayName}</p>
                    <p className="mt-1 font-mono text-[11px] text-slate-500 tabular-nums">
                      {formatCoordinatePair(item.latitude, item.longitude, coordinateFormat)} ·{' '}
                      {item.source}
                    </p>
                  </div>
                </button>
              ))}
            </>
          ) : (
            <div className="space-y-3 p-1">
              {recent.length > 0 && (
                <div>
                  <div className="flex items-center justify-between px-2 pb-1">
                    <span className="text-xs font-medium text-slate-400">
                      {UI_COPY.search.recentHeading}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleClearRecent()}
                      className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-slate-300"
                    >
                      <Trash2 className="h-3 w-3" />
                      Clear
                    </button>
                  </div>
                  {recent.map((rec) => (
                    <button
                      key={rec.id}
                      type="button"
                      onClick={() => void handleSelectResult(rec.result)}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs text-slate-200 hover:bg-slate-800/70"
                    >
                      <Clock className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                      <span className="truncate flex-1">{rec.result.name}</span>
                      <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                        {rec.result.latitude.toFixed(2)}, {rec.result.longitude.toFixed(2)}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              <div>
                <div className="px-2 pb-1.5 text-xs font-medium text-slate-400">
                  Try searching places or coordinates
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {QUICK_EXAMPLES.map((example) => (
                    <button
                      key={example}
                      type="button"
                      onClick={() => setQuery(example)}
                      className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#111827] px-2.5 py-1.5 text-left text-xs text-slate-300 transition-colors hover:border-cyan-500/50 hover:text-slate-100"
                    >
                      <Compass className="h-3 w-3 shrink-0 text-cyan-400" />
                      <span className="truncate">{example}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
