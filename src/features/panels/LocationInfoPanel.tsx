import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  Check,
  CloudSun,
  Copy,
  ExternalLink,
  Maximize2,
  Minimize2,
  Share2,
  Wind,
  X,
} from 'lucide-react';
import { formatDateTime, formatNumber } from '@/src/app/config/i18n';
import { environmentalService } from '@/src/services/environmental/EnvironmentalService';
import {
  landmarkService,
  type WikiPlaceSummary,
} from '@/src/services/landmarks/LandmarkService';
import { savedPlacesRepository } from '@/src/services/storage/SavedPlacesRepository';
import { weatherService } from '@/src/services/weather/WeatherService';
import { useExplorerStore } from '@/src/stores/useExplorerStore';
import type { AirQualityReport, LandmarkItem, WeatherReport } from '@/src/types/geospatial';
import {
  createSafeId,
  formatCoordinatePair,
  formatElevation,
  isSafeExternalUrl,
} from '@/src/utils/coordinates';

function formatTemp(tempC: number, unit: 'celsius' | 'fahrenheit'): string {
  if (unit === 'fahrenheit') {
    return `${Math.round((tempC * 9) / 5 + 32)} °F`;
  }
  return `${tempC.toFixed(1)} °C`;
}

function formatWind(kmh: number, unit: 'kmh' | 'ms' | 'mph'): string {
  if (unit === 'ms') return `${(kmh / 3.6).toFixed(1)} m/s`;
  if (unit === 'mph') return `${(kmh * 0.621371).toFixed(1)} mph`;
  return `${kmh.toFixed(1)} km/h`;
}

export const LocationInfoPanel: React.FC = () => {
  const infoPanelOpen = useExplorerStore((s) => s.infoPanelOpen);
  const infoPanelExpanded = useExplorerStore((s) => s.infoPanelExpanded);
  const selectedLocation = useExplorerStore((s) => s.selectedLocation);
  const selectedEarthquake = useExplorerStore((s) => s.selectedEarthquake);
  const selectedNaturalEvent = useExplorerStore((s) => s.selectedNaturalEvent);
  const preferences = useExplorerStore((s) => s.preferences);
  const collections = useExplorerStore((s) => s.collections);
  const savedPlaces = useExplorerStore((s) => s.savedPlaces);
  const user = useExplorerStore((s) => s.user);

  const setInfoPanelOpen = useExplorerStore((s) => s.setInfoPanelOpen);
  const setInfoPanelExpanded = useExplorerStore((s) => s.setInfoPanelExpanded);
  const setSavedPlaces = useExplorerStore((s) => s.setSavedPlaces);
  const setSelectedLocation = useExplorerStore((s) => s.setSelectedLocation);
  const requestFlyTo = useExplorerStore((s) => s.requestFlyTo);

  const [weather, setWeather] = useState<WeatherReport | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);

  const [airQuality, setAirQuality] = useState<AirQualityReport | null>(null);
  const [wikiSummary, setWikiSummary] = useState<WikiPlaceSummary | null>(null);
  const [nearbyPlaces, setNearbyPlaces] = useState<LandmarkItem[]>([]);

  const [copied, setCopied] = useState(false);
  const [shared, setShared] = useState(false);
  const [savingOpen, setSavingOpen] = useState(false);
  const [saveNotes, setSaveNotes] = useState('');
  const [saveCollectionId, setSaveCollectionId] = useState('');
  const [saveSuccess, setSaveSuccess] = useState(false);

  const activeCoords = selectedEarthquake
    ? { latitude: selectedEarthquake.latitude, longitude: selectedEarthquake.longitude }
    : selectedNaturalEvent
    ? { latitude: selectedNaturalEvent.latitude, longitude: selectedNaturalEvent.longitude }
    : selectedLocation
    ? { latitude: selectedLocation.latitude, longitude: selectedLocation.longitude }
    : null;

  useEffect(() => {
    if (!activeCoords) return;
    const controller = new AbortController();

    setWeatherLoading(true);
    setWeatherError(null);
    setAirQuality(null);
    setWikiSummary(null);
    setNearbyPlaces([]);
    setSaveSuccess(false);
    setSavingOpen(false);

    void weatherService
      .getWeather(activeCoords.latitude, activeCoords.longitude, controller.signal)
      .then((w) => {
        if (!controller.signal.aborted) {
          setWeather(w);
          setWeatherLoading(false);
        }
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        if (!controller.signal.aborted) {
          setWeatherError('Weather service unavailable for this coordinate.');
          setWeatherLoading(false);
        }
      });

    void environmentalService
      .getAirQuality(activeCoords.latitude, activeCoords.longitude, controller.signal)
      .then((aq) => {
        if (!controller.signal.aborted) setAirQuality(aq);
      })
      .catch(() => undefined);

    if (selectedLocation?.name) {
      const wikiSlug = selectedLocation.wikipediaUrl?.split('/wiki/')[1] || selectedLocation.name;
      void landmarkService
        .getWikipediaSummary(wikiSlug, controller.signal)
        .then((sum) => {
          if (!controller.signal.aborted && sum) setWikiSummary(sum);
        })
        .catch(() => undefined);
    }

    void landmarkService
      .findNearbyWikipediaLandmarks(
        activeCoords.latitude,
        activeCoords.longitude,
        10_000,
        controller.signal
      )
      .then((items) => {
        if (!controller.signal.aborted) setNearbyPlaces(items.slice(0, 5));
      })
      .catch(() => undefined);

    return () => controller.abort();
  }, [
    activeCoords?.latitude,
    activeCoords?.longitude,
    selectedLocation?.name,
    selectedLocation?.wikipediaUrl,
  ]);

  if (!infoPanelOpen || (!selectedLocation && !selectedEarthquake && !selectedNaturalEvent)) {
    return null;
  }

  const title =
    selectedEarthquake?.title ||
    selectedNaturalEvent?.title ||
    selectedLocation?.name ||
    'Selected Location';

  const subtitle =
    selectedEarthquake
      ? `${selectedEarthquake.place} · Depth ${selectedEarthquake.depthKm.toFixed(1)} km`
      : selectedNaturalEvent
      ? `${selectedNaturalEvent.categoryTitle} · ${selectedNaturalEvent.sourceName}`
      : selectedLocation?.subtitle || selectedLocation?.country || '';

  const isAlreadySaved = Boolean(
    selectedLocation &&
      savedPlaces.some(
        (p) =>
          Math.abs(p.latitude - selectedLocation.latitude) < 0.002 &&
          Math.abs(p.longitude - selectedLocation.longitude) < 0.002
      )
  );

  async function copyTextWithFallback(text: string): Promise<boolean> {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // Fallback below
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }

  const handleCopyCoordinates = async () => {
    if (!activeCoords) return;
    const text = `${activeCoords.latitude.toFixed(5)}, ${activeCoords.longitude.toFixed(5)}`;
    if (await copyTextWithFallback(text)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleShareLocation = async () => {
    if (!activeCoords) return;
    const url = new URL(window.location.href);
    url.searchParams.set('lat', activeCoords.latitude.toFixed(5));
    url.searchParams.set('lng', activeCoords.longitude.toFixed(5));
    url.searchParams.set('name', title);
    if (await copyTextWithFallback(url.toString())) {
      setShared(true);
      setTimeout(() => setShared(false), 1800);
    }
  };

  const handleSavePlace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCoords) return;

    const saved = await savedPlacesRepository.savePlace(user?.uid ?? null, {
      id: createSafeId('place'),
      name: title.slice(0, 160),
      subtitle: subtitle.slice(0, 240) || undefined,
      category: selectedEarthquake
        ? 'earthquake'
        : selectedNaturalEvent
        ? 'natural_event'
        : selectedLocation?.category ?? 'place',
      latitude: activeCoords.latitude,
      longitude: activeCoords.longitude,
      elevationMeters: weather?.elevationMeters ?? selectedLocation?.elevationMeters,
      country: selectedLocation?.country,
      collectionId: saveCollectionId,
      notes: saveNotes.trim().slice(0, 1000),
      source: selectedLocation?.source || 'Meridian Earth Explorer',
    });

    setSavedPlaces([saved, ...savedPlaces.filter((p) => p.id !== saved.id)]);
    setSavingOpen(false);
    setSaveNotes('');
    setSaveSuccess(true);
  };

  const heroImage =
    wikiSummary?.thumbnailUrl || selectedLocation?.thumbnailUrl || undefined;
  const externalLink =
    selectedEarthquake?.url ||
    selectedNaturalEvent?.sourceUrl ||
    wikiSummary?.pageUrl ||
    selectedLocation?.wikipediaUrl;

  return (
    <aside
      aria-label="Location Information"
      className={`pointer-events-auto flex flex-col border border-slate-800 bg-[#0B0E17]/95 text-slate-100 shadow-2xl transition-all duration-200 ${
        infoPanelExpanded
          ? 'w-full md:w-[460px] h-full rounded-xl'
          : 'w-full md:w-[372px] max-h-[82vh] md:max-h-[calc(100vh-88px)] rounded-xl'
      }`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-slate-800 p-4">
        <div className="min-w-0 flex-1">
          <div className="text-[11px] font-medium text-cyan-400 capitalize">
            {selectedEarthquake
              ? `Earthquake · M${selectedEarthquake.magnitude.toFixed(1)}`
              : selectedNaturalEvent
              ? selectedNaturalEvent.categoryTitle
              : selectedLocation?.category.replace('_', ' ')}
          </div>
          <h2 className="mt-0.5 text-base font-semibold text-slate-100 leading-snug">
            {title}
          </h2>
          {subtitle && (
            <p className="mt-0.5 text-xs text-slate-400 line-clamp-2">{subtitle}</p>
          )}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setInfoPanelExpanded(!infoPanelExpanded)}
            aria-label={infoPanelExpanded ? 'Minimize panel' : 'Expand panel'}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-slate-100"
          >
            {infoPanelExpanded ? (
              <Minimize2 className="h-4 w-4" />
            ) : (
              <Maximize2 className="h-4 w-4" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setInfoPanelOpen(false)}
            aria-label="Close location panel"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 meridian-scroll">
        {heroImage && isSafeExternalUrl(heroImage) && (
          <div className="overflow-hidden rounded-lg border border-slate-800 bg-[#07090E]">
            <img
              src={heroImage}
              alt={title}
              referrerPolicy="no-referrer"
              className="h-40 w-full object-cover"
            />
          </div>
        )}

        {/* Quick Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSavingOpen(!savingOpen)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
              isAlreadySaved || saveSuccess
                ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                : 'bg-cyan-500 text-slate-950 hover:bg-cyan-400'
            }`}
          >
            {isAlreadySaved || saveSuccess ? (
              <Check className="h-3.5 w-3.5" />
            ) : (
              <Bookmark className="h-3.5 w-3.5" />
            )}
            <span>{isAlreadySaved || saveSuccess ? 'Saved' : 'Save Location'}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleCopyCoordinates()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#111827] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 whitespace-nowrap"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? 'Copied' : 'Copy Coords'}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleShareLocation()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#111827] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 whitespace-nowrap"
          >
            <Share2 className="h-3.5 w-3.5" />
            <span>{shared ? 'Link Copied' : 'Share'}</span>
          </button>
        </div>

        {/* Save Form */}
        {savingOpen && (
          <form
            onSubmit={(e) => void handleSavePlace(e)}
            className="rounded-xl border border-slate-800 bg-[#111827] p-3 space-y-2.5"
          >
            <div className="text-xs font-semibold text-slate-200">Save to Collection</div>
            <select
              value={saveCollectionId}
              onChange={(e) => setSaveCollectionId(e.target.value)}
              aria-label="Select collection"
              className="h-9 w-full rounded-lg border border-slate-700 bg-[#07090E] px-2.5 text-xs text-slate-100"
            >
              <option value="">Unassigned Bookmarks</option>
              {collections.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <textarea
              value={saveNotes}
              onChange={(e) => setSaveNotes(e.target.value)}
              rows={2}
              maxLength={1000}
              placeholder="Add field notes (optional)..."
              className="w-full rounded-lg border border-slate-700 bg-[#07090E] p-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSavingOpen(false)}
                className="rounded-lg px-2.5 py-1 text-xs text-slate-400 hover:text-slate-200"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-cyan-500 px-3 py-1 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
              >
                Confirm Save
              </button>
            </div>
          </form>
        )}

        {/* Coordinates & Key Metrics */}
        {activeCoords && (
          <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-800 bg-[#111827]/70 p-3 text-xs">
            <div>
              <div className="text-[11px] text-slate-400">Coordinates</div>
              <div className="mt-0.5 font-mono text-slate-100 tabular-nums">
                {formatCoordinatePair(
                  activeCoords.latitude,
                  activeCoords.longitude,
                  preferences.coordinateFormat
                )}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">Elevation</div>
              <div className="mt-0.5 font-mono text-slate-100 tabular-nums">
                {formatElevation(
                  selectedLocation?.elevationMeters ?? weather?.elevationMeters,
                  preferences.unitSystem
                )}
              </div>
            </div>
            {selectedLocation?.population !== undefined && selectedLocation.population > 0 && (
              <div>
                <div className="text-[11px] text-slate-400">Population</div>
                <div className="mt-0.5 font-mono text-slate-100 tabular-nums">
                  {formatNumber(selectedLocation.population)}
                </div>
              </div>
            )}
            {(weather?.timezone || selectedLocation?.timezone) && (
              <div>
                <div className="text-[11px] text-slate-400">Time Zone</div>
                <div className="mt-0.5 font-mono text-slate-100 truncate">
                  {weather?.timezone || selectedLocation?.timezone}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Earthquake Specifics */}
        {selectedEarthquake && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs space-y-1">
            <div className="font-semibold text-amber-200">Seismic Event Telemetry</div>
            <div className="text-slate-200">
              Magnitude: <span className="font-mono font-semibold">{selectedEarthquake.magnitude.toFixed(1)}</span> ·
              Depth: <span className="font-mono">{selectedEarthquake.depthKm.toFixed(1)} km</span>
            </div>
            <div className="text-slate-300">
              Time: {formatDateTime(selectedEarthquake.timeIso)} · Tsunami flag:{' '}
              {selectedEarthquake.tsunami ? 'Issued' : 'None'}
            </div>
          </div>
        )}

        {/* Description / Wikipedia Summary */}
        {(wikiSummary?.extract || selectedLocation?.description) && (
          <div className="space-y-1.5 text-xs text-slate-300 leading-relaxed">
            <div className="font-semibold text-slate-200">Geographical Overview</div>
            <p>{wikiSummary?.extract || selectedLocation?.description}</p>
          </div>
        )}

        {/* Live Weather */}
        <section className="rounded-xl border border-slate-800 bg-[#111827]/70 p-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
              <CloudSun className="h-4 w-4 text-cyan-400" />
              <span>Local Weather</span>
            </div>
            {weather && (
              <span className="text-[10px] text-slate-400">
                Modeled · {weather.observedAt.replace('T', ' ')}
              </span>
            )}
          </div>

          {weatherLoading && (
            <div className="text-xs text-slate-400">Fetching Open-Meteo conditions...</div>
          )}

          {weatherError && <div className="text-xs text-rose-300">{weatherError}</div>}

          {weather && !weatherLoading && (
            <>
              <div className="flex items-baseline justify-between">
                <div>
                  <span className="font-mono text-2xl font-semibold text-slate-100 tabular-nums">
                    {formatTemp(weather.temperatureC, preferences.temperatureUnit)}
                  </span>
                  <span className="ml-2 text-xs text-slate-400">
                    Feels like {formatTemp(weather.feelsLikeC, preferences.temperatureUnit)}
                  </span>
                </div>
                <span className="text-xs font-medium text-cyan-300">
                  {weather.conditionLabel}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-1 text-[11px] text-slate-300">
                <div>
                  <span className="text-slate-500">Humidity</span>
                  <div className="font-mono tabular-nums">{weather.humidityPercent}%</div>
                </div>
                <div>
                  <span className="text-slate-500">Wind</span>
                  <div className="font-mono tabular-nums">
                    {formatWind(weather.windSpeedKmh, preferences.speedUnit)}
                  </div>
                </div>
                <div>
                  <span className="text-slate-500">Clouds / Rain</span>
                  <div className="font-mono tabular-nums">
                    {weather.cloudCoverPercent}% · {weather.precipitationMm} mm
                  </div>
                </div>
              </div>

              {weather.daily.length > 0 && (
                <div className="border-t border-slate-800 pt-2 space-y-1">
                  <div className="text-[11px] text-slate-400">5-Day Outlook</div>
                  <div className="grid grid-cols-5 gap-1 text-center text-[11px]">
                    {weather.daily.map((d) => (
                      <div
                        key={d.date}
                        className="rounded-md bg-[#07090E] px-1 py-1.5 font-mono tabular-nums"
                      >
                        <div className="text-[10px] text-slate-500">{d.date.slice(5)}</div>
                        <div className="mt-0.5 text-slate-200">
                          {preferences.temperatureUnit === 'fahrenheit'
                            ? `${Math.round((d.tempMaxC * 9) / 5 + 32)}°`
                            : `${Math.round(d.tempMaxC)}°`}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {preferences.temperatureUnit === 'fahrenheit'
                            ? `${Math.round((d.tempMinC * 9) / 5 + 32)}°`
                            : `${Math.round(d.tempMinC)}°`}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </section>

        {/* Air Quality */}
        {airQuality && (
          <section className="rounded-xl border border-slate-800 bg-[#111827]/70 p-3 space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-semibold text-slate-200">
                <Wind className="h-3.5 w-3.5 text-emerald-400" />
                <span>Air Quality (CAMS Model)</span>
              </div>
              <span className="text-[10px] text-slate-400">Modeled forecast</span>
            </div>
            <div className="grid grid-cols-3 gap-2 pt-1 font-mono text-[11px] tabular-nums">
              <div>
                <span className="text-slate-500">EU AQI</span>
                <div className="text-slate-100">{airQuality.europeanAqi ?? 'N/A'}</div>
              </div>
              <div>
                <span className="text-slate-500">PM2.5</span>
                <div className="text-slate-100">
                  {airQuality.pm25 !== undefined ? `${airQuality.pm25.toFixed(1)} µg/m³` : 'N/A'}
                </div>
              </div>
              <div>
                <span className="text-slate-500">PM10</span>
                <div className="text-slate-100">
                  {airQuality.pm10 !== undefined ? `${airQuality.pm10.toFixed(1)} µg/m³` : 'N/A'}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Nearby Wikipedia Features */}
        {nearbyPlaces.length > 0 && (
          <section className="space-y-1.5">
            <div className="text-xs font-semibold text-slate-200">
              Nearby Geographical & Cultural Features
            </div>
            <div className="space-y-1">
              {nearbyPlaces.map((np) => (
                <button
                  key={np.id}
                  type="button"
                  onClick={() => {
                    requestFlyTo({
                      latitude: np.latitude,
                      longitude: np.longitude,
                      heightMeters: 15_000,
                      pitchDeg: -55,
                    });
                    setSelectedLocation({
                      id: np.id,
                      name: np.name,
                      subtitle: np.summary,
                      category: 'landmark',
                      latitude: np.latitude,
                      longitude: np.longitude,
                      wikipediaUrl: np.wikipediaTitle
                        ? `https://en.wikipedia.org/wiki/${np.wikipediaTitle}`
                        : undefined,
                      source: np.source,
                      attribution: np.source,
                      retrievedAt: new Date().toISOString(),
                    });
                  }}
                  className="flex w-full items-center justify-between rounded-lg border border-slate-800/80 bg-[#111827]/60 px-2.5 py-2 text-left text-xs text-slate-200 hover:border-cyan-500/40"
                >
                  <span className="truncate">{np.name}</span>
                  <span className="ml-2 shrink-0 text-[11px] text-slate-500">Inspect</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Attribution Footer */}
        <div className="border-t border-slate-800 pt-3 text-[11px] text-slate-500 space-y-1">
          <div>
            Location source: {selectedEarthquake?.source || selectedNaturalEvent?.sourceName || selectedLocation?.source}
          </div>
          {weather && <div>Weather: {weather.attribution}</div>}
          {externalLink && isSafeExternalUrl(externalLink) && (
            <a
              href={externalLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-cyan-400 hover:underline pt-1"
            >
              <span>View external reference record</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      </div>
    </aside>
  );
};
