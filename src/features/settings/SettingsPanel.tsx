import React, { useState } from 'react';
import { Check, Cpu, Globe, Shield, Trash2 } from 'lucide-react';
import { getProviderCapabilities } from '@/src/app/config/env';
import { isFirebaseConfigured } from '@/src/services/firebase/firebaseClient';
import { localDb } from '@/src/services/storage/LocalDatabase';
import { savedPlacesRepository } from '@/src/services/storage/SavedPlacesRepository';
import { useExplorerStore } from '@/src/stores/useExplorerStore';
import type {
  CoordinateFormat,
  QualityPreset,
  SpeedUnit,
  TemperatureUnit,
  UnitSystem,
} from '@/src/types/geospatial';
import { clearNetworkCache } from '@/src/utils/network';

export const SettingsPanel: React.FC = () => {
  const preferences = useExplorerStore((s) => s.preferences);
  const user = useExplorerStore((s) => s.user);
  const setPreferences = useExplorerStore((s) => s.setPreferences);
  const setHistory = useExplorerStore((s) => s.setHistory);

  const [savedNotice, setSavedNotice] = useState(false);
  const [cacheCleared, setCacheCleared] = useState(false);
  const capabilities = getProviderCapabilities(isFirebaseConfigured);

  const updatePref = async <K extends keyof typeof preferences>(
    key: K,
    value: (typeof preferences)[K]
  ) => {
    const next = { ...preferences, [key]: value };
    setPreferences(next);
    await savedPlacesRepository.savePreferences(user?.uid ?? null, next);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1200);
  };

  const handleClearLocalHistory = async () => {
    await localDb.history.clear();
    await localDb.recentSearches.clear();
    setHistory([]);
    clearNetworkCache();
    setCacheCleared(true);
    setTimeout(() => setCacheCleared(false), 1800);
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-slate-800 p-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-100">Settings & Diagnostics</h2>
          <p className="mt-1 text-xs text-slate-400">
            Configure units, rendering quality, accessibility, and data providers.
          </p>
        </div>
        {savedNotice && (
          <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400">
            <Check className="h-3.5 w-3.5" />
            Saved
          </span>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-5 meridian-scroll">
        {/* Units & Coordinates */}
        <section className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
            <Globe className="h-3.5 w-3.5 text-cyan-400" />
            <span>Units & Coordinate Display</span>
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div>
              <label className="block text-[11px] text-slate-400">Distance & Elevation</label>
              <select
                value={preferences.unitSystem}
                onChange={(e) => void updatePref('unitSystem', e.target.value as UnitSystem)}
                className="mt-1 h-9 w-full rounded-lg border border-slate-800 bg-[#07090E] px-2.5 text-slate-100"
              >
                <option value="metric">Metric (km, m)</option>
                <option value="imperial">Imperial (mi, ft)</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] text-slate-400">Temperature</label>
              <select
                value={preferences.temperatureUnit}
                onChange={(e) =>
                  void updatePref('temperatureUnit', e.target.value as TemperatureUnit)
                }
                className="mt-1 h-9 w-full rounded-lg border border-slate-800 bg-[#07090E] px-2.5 text-slate-100"
              >
                <option value="celsius">Celsius (°C)</option>
                <option value="fahrenheit">Fahrenheit (°F)</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] text-slate-400">Wind Speed</label>
              <select
                value={preferences.speedUnit}
                onChange={(e) => void updatePref('speedUnit', e.target.value as SpeedUnit)}
                className="mt-1 h-9 w-full rounded-lg border border-slate-800 bg-[#07090E] px-2.5 text-slate-100"
              >
                <option value="kmh">km/h</option>
                <option value="ms">m/s</option>
                <option value="mph">mph</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] text-slate-400">Coordinate Format</label>
              <select
                value={preferences.coordinateFormat}
                onChange={(e) =>
                  void updatePref('coordinateFormat', e.target.value as CoordinateFormat)
                }
                className="mt-1 h-9 w-full rounded-lg border border-slate-800 bg-[#07090E] px-2.5 text-slate-100"
              >
                <option value="decimal">Decimal Degrees</option>
                <option value="dms">Degrees Minutes Seconds</option>
              </select>
            </div>
          </div>
        </section>

        {/* Adaptive Rendering & Accessibility */}
        <section className="space-y-3 border-t border-slate-800 pt-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
            <Cpu className="h-3.5 w-3.5 text-cyan-400" />
            <span>Rendering Quality & Accessibility</span>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {(['low', 'balanced', 'high'] as QualityPreset[]).map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => void updatePref('qualityPreset', q)}
                className={`rounded-lg border px-2.5 py-2 text-xs font-medium capitalize transition-colors ${
                  preferences.qualityPreset === q
                    ? 'border-cyan-500/60 bg-cyan-500/15 text-cyan-300'
                    : 'border-slate-800 bg-[#111827] text-slate-300 hover:border-slate-700'
                }`}
              >
                {q}
              </button>
            ))}
          </div>

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-800 bg-[#111827]/70 p-3">
            <div>
              <div className="text-xs font-medium text-slate-100">Reduced Motion Camera</div>
              <div className="text-[11px] text-slate-400">
                Disables sweeping camera fly-to animations
              </div>
            </div>
            <input
              type="checkbox"
              checked={preferences.reducedMotion}
              onChange={(e) => void updatePref('reducedMotion', e.target.checked)}
              className="h-4 w-4 accent-cyan-500"
            />
          </label>
        </section>

        {/* Provider Status Report */}
        <section className="space-y-2.5 border-t border-slate-800 pt-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
            <Shield className="h-3.5 w-3.5 text-emerald-400" />
            <span>Configured Geospatial Providers</span>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#111827]/70 p-3 space-y-2 text-[11px]">
            <div className="flex justify-between">
              <span className="text-slate-400">Satellite Base Mosaic</span>
              <span className="text-emerald-300">Active (Esri / NASA GIBS / OSM)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">3D Elevation Mesh</span>
              <span className="text-emerald-300">Active (AWS Terrarium Open Data)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Weather & Air Quality</span>
              <span className="text-emerald-300">Active (Open-Meteo / CAMS)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Seismic & Natural Events</span>
              <span className="text-emerald-300">Active (USGS / NASA EONET)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Firebase Cloud Sync</span>
              <span className={capabilities.firebaseConfigured ? 'text-emerald-300' : 'text-amber-300'}>
                {capabilities.firebaseConfigured ? 'Configured & Ready' : 'Local Only'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Cesium ion Token</span>
              <span className={capabilities.cesiumIonConfigured ? 'text-emerald-300' : 'text-slate-400'}>
                {capabilities.cesiumIonConfigured ? 'Configured' : 'Optional (Not Set)'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">MapTiler API Key</span>
              <span className={capabilities.mapTilerConfigured ? 'text-emerald-300' : 'text-slate-400'}>
                {capabilities.mapTilerConfigured ? 'Configured' : 'Optional (Not Set)'}
              </span>
            </div>
          </div>
        </section>

        {/* Privacy Controls */}
        <section className="space-y-2.5 border-t border-slate-800 pt-4">
          <div className="text-xs font-semibold text-slate-200">Privacy & Cache Controls</div>
          <button
            type="button"
            onClick={() => void handleClearLocalHistory()}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-700 bg-[#111827] px-3 py-2 text-xs font-medium text-slate-200 hover:border-rose-500/50 hover:text-rose-200"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>{cacheCleared ? 'Local History & Cache Cleared' : 'Clear Local History & API Cache'}</span>
          </button>
        </section>
      </div>
    </div>
  );
};
