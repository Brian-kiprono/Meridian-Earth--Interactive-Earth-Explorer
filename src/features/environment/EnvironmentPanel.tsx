import React, { useEffect } from 'react';
import { Activity, Flame, Loader2, RefreshCw, Satellite } from 'lucide-react';
import { formatDateTime } from '@/src/app/config/i18n';
import {
  ENVIRONMENTAL_LAYERS_CATALOG,
  environmentalService,
  formatGibsDate,
  type EarthquakeMinMag,
  type EarthquakeTimeframe,
} from '@/src/services/environmental/EnvironmentalService';
import { useExplorerStore } from '@/src/stores/useExplorerStore';

export const EnvironmentPanel: React.FC = () => {
  const environmentalLayer = useExplorerStore((s) => s.environmentalLayer);
  const environmentalOpacity = useExplorerStore((s) => s.environmentalOpacity);
  const environmentalDate = useExplorerStore((s) => s.environmentalDate);
  const overlays = useExplorerStore((s) => s.overlays);
  const earthquakes = useExplorerStore((s) => s.earthquakes);
  const earthquakesLoading = useExplorerStore((s) => s.earthquakesLoading);
  const earthquakeTimeframe = useExplorerStore((s) => s.earthquakeTimeframe);
  const earthquakeMinMag = useExplorerStore((s) => s.earthquakeMinMag);
  const naturalEvents = useExplorerStore((s) => s.naturalEvents);
  const naturalEventsLoading = useExplorerStore((s) => s.naturalEventsLoading);

  const setEnvironmentalLayer = useExplorerStore((s) => s.setEnvironmentalLayer);
  const setEnvironmentalOpacity = useExplorerStore((s) => s.setEnvironmentalOpacity);
  const setEnvironmentalDate = useExplorerStore((s) => s.setEnvironmentalDate);
  const toggleOverlay = useExplorerStore((s) => s.toggleOverlay);
  const setEarthquakes = useExplorerStore((s) => s.setEarthquakes);
  const setEarthquakeFilters = useExplorerStore((s) => s.setEarthquakeFilters);
  const setNaturalEvents = useExplorerStore((s) => s.setNaturalEvents);
  const setSelectedEarthquake = useExplorerStore((s) => s.setSelectedEarthquake);
  const setSelectedNaturalEvent = useExplorerStore((s) => s.setSelectedNaturalEvent);
  const requestFlyTo = useExplorerStore((s) => s.requestFlyTo);

  const loadEarthquakes = async (
    tf: EarthquakeTimeframe = earthquakeTimeframe,
    mag: EarthquakeMinMag = earthquakeMinMag
  ) => {
    setEarthquakes(earthquakes, true);
    try {
      const list = await environmentalService.getEarthquakes(tf, mag);
      setEarthquakes(list, false);
    } catch {
      setEarthquakes([], false);
    }
  };

  const loadNaturalEvents = async () => {
    setNaturalEvents(naturalEvents, true);
    try {
      const list = await environmentalService.getNaturalEvents();
      setNaturalEvents(list, false);
    } catch {
      setNaturalEvents([], false);
    }
  };

  useEffect(() => {
    if (overlays.earthquakes && earthquakes.length === 0 && !earthquakesLoading) {
      void loadEarthquakes();
    }
  }, [overlays.earthquakes]);

  useEffect(() => {
    if (overlays.natural_events && naturalEvents.length === 0 && !naturalEventsLoading) {
      void loadNaturalEvents();
    }
  }, [overlays.natural_events]);

  const activeEnvSpec = ENVIRONMENTAL_LAYERS_CATALOG.find((l) => l.id === environmentalLayer);

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-slate-800 p-4">
        <h2 className="text-sm font-semibold text-slate-100">Environmental Intelligence</h2>
        <p className="mt-1 text-xs text-slate-400">
          Earth observation overlays, USGS seismic feeds, and NASA EONET natural events.
        </p>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6 meridian-scroll">
        {/* NASA GIBS Satellite Science Overlays */}
        <section className="space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
            <Satellite className="h-3.5 w-3.5 text-emerald-400" />
            <span>Satellite Observation Layers (NASA GIBS)</span>
          </div>

          <div className="space-y-2">
            {ENVIRONMENTAL_LAYERS_CATALOG.map((layer) => {
              const selected = environmentalLayer === layer.id;
              return (
                <button
                  key={layer.id}
                  type="button"
                  onClick={() => {
                    setEnvironmentalLayer(layer.id);
                    if (layer.id !== 'none') {
                      setEnvironmentalDate(formatGibsDate(layer.lagDays));
                    }
                  }}
                  className={`w-full rounded-xl border p-3 text-left transition-colors ${
                    selected
                      ? 'border-emerald-500/60 bg-emerald-500/10'
                      : 'border-slate-800 bg-[#111827]/70 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-100">{layer.name}</span>
                    {layer.id !== 'none' && (
                      <span className="text-[10px] font-mono text-slate-400 capitalize">
                        {layer.dataStatus}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400 leading-relaxed">
                    {layer.description}
                  </p>
                </button>
              );
            })}
          </div>

          {activeEnvSpec && activeEnvSpec.id !== 'none' && (
            <div className="rounded-xl border border-slate-800 bg-[#111827] p-3 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-200">Layer Calibration & Legend</span>
                <span className="text-[11px] text-emerald-300">{activeEnvSpec.units}</span>
              </div>

              <div>
                <div
                  className="h-2.5 w-full rounded-full border border-slate-700"
                  style={{ background: activeEnvSpec.legend.gradientCss }}
                />
                <div className="mt-1 flex justify-between font-mono text-[10px] text-slate-400 tabular-nums">
                  <span>{activeEnvSpec.legend.minLabel}</span>
                  <span>{activeEnvSpec.legend.midLabel}</span>
                  <span>{activeEnvSpec.legend.maxLabel}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <div>
                  <label className="block text-[11px] text-slate-400">
                    Overlay Opacity ({Math.round(environmentalOpacity * 100)}%)
                  </label>
                  <input
                    type="range"
                    min={0.15}
                    max={1}
                    step={0.05}
                    value={environmentalOpacity}
                    onChange={(e) => setEnvironmentalOpacity(Number(e.target.value))}
                    className="mt-1 w-full accent-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400">Observation Date</label>
                  <input
                    type="date"
                    max={formatGibsDate(1)}
                    value={environmentalDate || formatGibsDate(activeEnvSpec.lagDays)}
                    onChange={(e) => setEnvironmentalDate(e.target.value)}
                    className="mt-1 h-7 w-full rounded border border-slate-700 bg-[#07090E] px-2 font-mono text-[11px] text-slate-100"
                  />
                </div>
              </div>

              <div className="border-t border-slate-800 pt-2 text-[11px] text-slate-400 space-y-0.5">
                <div>Source: {activeEnvSpec.source}</div>
                <div>Frequency: {activeEnvSpec.updateFrequency}</div>
                <div>Coverage: {activeEnvSpec.coverage}</div>
              </div>
            </div>
          )}
        </section>

        {/* USGS Earthquakes */}
        <section className="space-y-3 border-t border-slate-800 pt-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
              <Activity className="h-3.5 w-3.5 text-amber-400" />
              <span>USGS Seismic Feed</span>
            </div>
            <button
              type="button"
              onClick={() => toggleOverlay('earthquakes')}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-medium whitespace-nowrap ${
                overlays.earthquakes
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {overlays.earthquakes ? 'Layer Active' : 'Enable Layer'}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={earthquakeTimeframe}
              onChange={(e) => {
                const tf = e.target.value as EarthquakeTimeframe;
                setEarthquakeFilters(tf, earthquakeMinMag);
                if (overlays.earthquakes) void loadEarthquakes(tf, earthquakeMinMag);
              }}
              aria-label="Earthquake timeframe"
              className="h-8 flex-1 rounded-lg border border-slate-800 bg-[#07090E] px-2 text-xs text-slate-200"
            >
              <option value="hour">Past Hour</option>
              <option value="day">Past 24 Hours</option>
              <option value="week">Past 7 Days</option>
              <option value="month">Past 30 Days</option>
            </select>
            <select
              value={earthquakeMinMag}
              onChange={(e) => {
                const mag = e.target.value as EarthquakeMinMag;
                setEarthquakeFilters(earthquakeTimeframe, mag);
                if (overlays.earthquakes) void loadEarthquakes(earthquakeTimeframe, mag);
              }}
              aria-label="Minimum earthquake magnitude"
              className="h-8 flex-1 rounded-lg border border-slate-800 bg-[#07090E] px-2 text-xs text-slate-200"
            >
              <option value="all">All Magnitudes</option>
              <option value="2.5">M 2.5+</option>
              <option value="4.5">M 4.5+</option>
              <option value="significant">Significant</option>
            </select>
            <button
              type="button"
              onClick={() => void loadEarthquakes()}
              aria-label="Refresh earthquakes"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 bg-[#07090E] text-slate-300 hover:text-slate-100"
            >
              {earthquakesLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
            </button>
          </div>

          {overlays.earthquakes && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>Legend: Yellow &lt;4.5 · Amber 4.5–5.9 · Red ≥6.0</span>
                <span className="font-mono tabular-nums">{earthquakes.length} events</span>
              </div>
              <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1 meridian-scroll">
                {earthquakes.slice(0, 25).map((eq) => (
                  <button
                    key={eq.id}
                    type="button"
                    onClick={() => {
                      setSelectedEarthquake(eq);
                      requestFlyTo({
                        latitude: eq.latitude,
                        longitude: eq.longitude,
                        heightMeters: 550_000,
                      });
                    }}
                    className="flex w-full items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#111827]/70 p-2 text-left text-xs hover:border-amber-500/40"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium text-slate-100">{eq.place}</div>
                      <div className="mt-0.5 text-[10px] text-slate-400">
                        {formatDateTime(eq.timeIso)} · Depth {eq.depthKm.toFixed(1)} km
                      </div>
                    </div>
                    <span
                      className={`font-mono text-xs font-semibold tabular-nums ${
                        eq.magnitude >= 6
                          ? 'text-rose-400'
                          : eq.magnitude >= 4.5
                          ? 'text-amber-400'
                          : 'text-yellow-300'
                      }`}
                    >
                      M{eq.magnitude.toFixed(1)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* NASA EONET Natural Events */}
        <section className="space-y-3 border-t border-slate-800 pt-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
              <Flame className="h-3.5 w-3.5 text-orange-400" />
              <span>NASA EONET Open Events</span>
            </div>
            <button
              type="button"
              onClick={() => toggleOverlay('natural_events')}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-medium whitespace-nowrap ${
                overlays.natural_events
                  ? 'bg-orange-500/20 text-orange-300 border border-orange-500/40'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {overlays.natural_events ? 'Layer Active' : 'Enable Layer'}
            </button>
          </div>
          <p className="text-[11px] text-slate-400">
            Active wildfires, severe storms, volcanic activity, and sea/lake ice alerts from NASA Earth Observatory.
          </p>

          {overlays.natural_events && (
            <div className="max-h-52 overflow-y-auto space-y-1.5 pr-1 meridian-scroll">
              {naturalEventsLoading && (
                <div className="text-xs text-slate-400">Loading NASA EONET events...</div>
              )}
              {naturalEvents.slice(0, 20).map((evt) => (
                <button
                  key={evt.id}
                  type="button"
                  onClick={() => {
                    setSelectedNaturalEvent(evt);
                    requestFlyTo({
                      latitude: evt.latitude,
                      longitude: evt.longitude,
                      heightMeters: 450_000,
                    });
                  }}
                  className="w-full rounded-lg border border-slate-800 bg-[#111827]/70 p-2 text-left text-xs hover:border-orange-500/40"
                >
                  <div className="truncate font-medium text-slate-100">{evt.title}</div>
                  <div className="mt-0.5 text-[10px] text-slate-400">
                    {evt.categoryTitle} · {formatDateTime(evt.dateIso)}
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
