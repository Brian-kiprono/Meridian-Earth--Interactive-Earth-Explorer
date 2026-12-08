import React from 'react';
import { Info, Layers, Mountain, Sun } from 'lucide-react';
import { getProviderCapabilities } from '@/src/app/config/env';
import { isFirebaseConfigured } from '@/src/services/firebase/firebaseClient';
import { BASE_IMAGERY_CATALOG } from '@/src/services/imagery/ImageryService';
import { TERRAIN_PROVIDERS_CATALOG } from '@/src/services/terrain/TerrainService';
import { useExplorerStore } from '@/src/stores/useExplorerStore';
import type { OverlayLayerId } from '@/src/types/geospatial';

const OVERLAY_ITEMS: Array<{
  id: OverlayLayerId;
  label: string;
  source: string;
  description: string;
}> = [
  {
    id: 'landmarks',
    label: 'World Landmarks (Clustered)',
    source: 'Curated World Reference Gazetteer',
    description: 'Clustered natural wonders, peaks, rivers, and heritage monuments.',
  },
  {
    id: 'major_cities',
    label: 'Major Global Cities',
    source: 'Reference Urban Gazetteer',
    description: 'Key metropolitan reference anchors visible as you zoom in.',
  },
  {
    id: 'country_boundaries',
    label: 'Country Boundaries (110m)',
    source: 'Natural Earth Vector Dataset',
    description: 'Sovereign nation outlines draped over terrain.',
  },
  {
    id: 'rivers',
    label: 'Major Rivers & Centerlines',
    source: 'Natural Earth Vector Dataset',
    description: 'Global major river basins and hydrographic courses.',
  },
  {
    id: 'lakes',
    label: 'Major Lakes & Inland Seas',
    source: 'Natural Earth Vector Dataset',
    description: 'Large natural freshwater and saline lake polygons.',
  },
];

export const LayersPanel: React.FC = () => {
  const baseImagery = useExplorerStore((s) => s.baseImagery);
  const terrainMode = useExplorerStore((s) => s.terrainMode);
  const solarLighting = useExplorerStore((s) => s.solarLighting);
  const overlays = useExplorerStore((s) => s.overlays);
  const preferences = useExplorerStore((s) => s.preferences);

  const setBaseImagery = useExplorerStore((s) => s.setBaseImagery);
  const setTerrainMode = useExplorerStore((s) => s.setTerrainMode);
  const setSolarLighting = useExplorerStore((s) => s.setSolarLighting);
  const toggleOverlay = useExplorerStore((s) => s.toggleOverlay);
  const setPreferences = useExplorerStore((s) => s.setPreferences);

  const capabilities = getProviderCapabilities(isFirebaseConfigured);

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-slate-800 p-4">
        <h2 className="text-sm font-semibold text-slate-100">Imagery, Terrain & Layers</h2>
        <p className="mt-1 text-xs text-slate-400">
          Switch verified satellite providers, 3D elevation meshes, and vector overlays.
        </p>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6 meridian-scroll">
        {/* Base Imagery */}
        <section className="space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
            <Layers className="h-3.5 w-3.5 text-cyan-400" />
            <span>Base Satellite & Map Imagery</span>
          </div>

          <div className="space-y-2">
            {BASE_IMAGERY_CATALOG.map((layer) => {
              const tokenMissing =
                (layer.requiresToken === 'cesium_ion' && !capabilities.cesiumIonConfigured) ||
                (layer.requiresToken === 'maptiler' && !capabilities.mapTilerConfigured);
              const selected = baseImagery === layer.id;

              return (
                <button
                  key={layer.id}
                  type="button"
                  disabled={tokenMissing}
                  onClick={() => setBaseImagery(layer.id)}
                  className={`w-full rounded-xl border p-3 text-left transition-colors ${
                    selected
                      ? 'border-cyan-500/60 bg-cyan-500/10'
                      : tokenMissing
                      ? 'border-slate-800/60 bg-[#0B0E17]/60 opacity-55 cursor-not-allowed'
                      : 'border-slate-800 bg-[#111827]/70 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-100">{layer.name}</span>
                    <span className="text-[11px] text-slate-400 capitalize">{layer.category}</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                    {layer.description}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-500">
                    <span>{layer.provider}</span>
                    <span aria-hidden="true">·</span>
                    <span>{layer.resolutionNote}</span>
                    <span aria-hidden="true">·</span>
                    <span>{layer.updateFrequency}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 3D Terrain */}
        <section className="space-y-2.5 border-t border-slate-800 pt-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
            <Mountain className="h-3.5 w-3.5 text-cyan-400" />
            <span>3D Terrain Elevation</span>
          </div>

          <div className="space-y-2">
            {TERRAIN_PROVIDERS_CATALOG.map((tp) => {
              const tokenMissing =
                (tp.requiresToken === 'cesium_ion' && !capabilities.cesiumIonConfigured) ||
                (tp.requiresToken === 'maptiler' && !capabilities.mapTilerConfigured);
              const selected = terrainMode === tp.id;

              return (
                <button
                  key={tp.id}
                  type="button"
                  disabled={tokenMissing}
                  onClick={() => setTerrainMode(tp.id)}
                  className={`w-full rounded-xl border p-3 text-left transition-colors ${
                    selected
                      ? 'border-cyan-500/60 bg-cyan-500/10'
                      : tokenMissing
                      ? 'border-slate-800/60 bg-[#0B0E17]/60 opacity-55 cursor-not-allowed'
                      : 'border-slate-800 bg-[#111827]/70 hover:border-slate-700'
                  }`}
                >
                  <div className="text-xs font-semibold text-slate-100">{tp.name}</div>
                  <div className="mt-1 text-[11px] text-slate-400">{tp.resolutionNote}</div>
                  <div className="mt-1 text-[11px] text-slate-500">{tp.attribution}</div>
                </button>
              );
            })}
          </div>

          {terrainMode !== 'ellipsoid' && (
            <div className="rounded-xl border border-slate-800 bg-[#111827]/60 p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-300">Vertical Exaggeration</span>
                <span className="font-mono text-cyan-300 tabular-nums">
                  {preferences.terrainExaggeration.toFixed(1)}×
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={3.5}
                step={0.2}
                value={preferences.terrainExaggeration}
                onChange={(e) =>
                  setPreferences({
                    ...preferences,
                    terrainExaggeration: Number(e.target.value),
                  })
                }
                aria-label="Terrain vertical exaggeration"
                className="mt-2 w-full accent-cyan-500"
              />
            </div>
          )}
        </section>

        {/* Atmosphere & Solar Lighting */}
        <section className="space-y-2.5 border-t border-slate-800 pt-5">
          <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#111827]/60 p-3">
            <div className="flex items-center gap-2.5">
              <Sun className="h-4 w-4 text-amber-400" />
              <div>
                <div className="text-xs font-semibold text-slate-100">
                  Real-Time Solar Day / Night Lighting
                </div>
                <div className="text-[11px] text-slate-400">
                  Shades the globe by current solar position
                </div>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={solarLighting}
              onClick={() => setSolarLighting(!solarLighting)}
              className={`h-6 w-11 rounded-full transition-colors p-0.5 ${
                solarLighting ? 'bg-cyan-500' : 'bg-slate-700'
              }`}
            >
              <span
                className={`block h-5 w-5 rounded-full bg-white transition-transform ${
                  solarLighting ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </section>

        {/* Vector & Reference Overlays */}
        <section className="space-y-2.5 border-t border-slate-800 pt-5">
          <div className="text-xs font-semibold text-slate-200">
            Geographical Overlays
          </div>

          <div className="space-y-2">
            {OVERLAY_ITEMS.map((item) => {
              const active = overlays[item.id];
              return (
                <label
                  key={item.id}
                  className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-slate-800 bg-[#111827]/60 p-3 hover:border-slate-700"
                >
                  <div>
                    <div className="text-xs font-medium text-slate-100">{item.label}</div>
                    <div className="mt-0.5 text-[11px] text-slate-400">{item.description}</div>
                    <div className="mt-1 text-[10px] text-slate-500">Source: {item.source}</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={() => toggleOverlay(item.id)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-600 accent-cyan-500"
                  />
                </label>
              );
            })}
          </div>
        </section>

        <div className="rounded-xl border border-slate-800/80 bg-[#07090E] p-3 text-[11px] text-slate-400 leading-relaxed">
          <div className="flex items-center gap-1.5 font-medium text-slate-300">
            <Info className="h-3.5 w-3.5 text-cyan-400" />
            <span>Data Transparency Notice</span>
          </div>
          <p className="mt-1">
            Default satellite tiles (Esri World Imagery) are periodic high-resolution composites rather than live video feeds. NASA MODIS True Color updates daily with a 1–2 day processing lag.
          </p>
        </div>
      </div>
    </div>
  );
};
