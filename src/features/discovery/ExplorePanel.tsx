import React, { useState } from 'react';
import { Compass, Layers, Mountain, Navigation, Satellite } from 'lucide-react';
import { useExplorerStore } from '@/src/stores/useExplorerStore';
import { parseCoordinateInput } from '@/src/utils/coordinates';

const FEATURED_DESTINATIONS = [
  {
    name: 'Mount Kenya',
    region: 'Central Highlands, Kenya',
    lat: -0.1521,
    lng: 37.3084,
    height: 32_000,
    category: 'mountain' as const,
  },
  {
    name: 'Grand Canyon',
    region: 'Arizona, United States',
    lat: 36.1069,
    lng: -112.1129,
    height: 38_000,
    category: 'national_park' as const,
  },
  {
    name: 'Mount Everest',
    region: 'Mahalangur Himal, Nepal / China',
    lat: 27.9881,
    lng: 86.925,
    height: 28_000,
    category: 'mountain' as const,
  },
  {
    name: 'Victoria Falls',
    region: 'Zambezi River, Zambia / Zimbabwe',
    lat: -17.9243,
    lng: 25.8572,
    height: 18_000,
    category: 'waterfall' as const,
  },
  {
    name: 'Thingvellir Rift',
    region: 'Mid-Atlantic Plate Boundary, Iceland',
    lat: 64.2559,
    lng: -21.1295,
    height: 24_000,
    category: 'national_park' as const,
  },
];

export const ExplorePanel: React.FC = () => {
  const [coordInput, setCoordInput] = useState('');
  const [coordError, setCoordError] = useState<string | null>(null);

  const requestFlyTo = useExplorerStore((s) => s.requestFlyTo);
  const setSelectedLocation = useExplorerStore((s) => s.setSelectedLocation);
  const setActiveTab = useExplorerStore((s) => s.setActiveTab);

  const handleJumpCoordinates = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseCoordinateInput(coordInput);
    if (!parsed) {
      setCoordError('Enter valid coordinates such as "-1.2921, 36.8219" or "1°17\'31\\"S 36°49\'19\\"E".');
      return;
    }
    setCoordError(null);
    requestFlyTo({
      latitude: parsed.latitude,
      longitude: parsed.longitude,
      heightMeters: 28_000,
      pitchDeg: -55,
    });
    setSelectedLocation({
      id: `jump_${parsed.latitude}_${parsed.longitude}`,
      name: `${parsed.latitude.toFixed(4)}°, ${parsed.longitude.toFixed(4)}°`,
      subtitle: 'Direct Coordinate Navigation',
      category: 'coordinates',
      latitude: parsed.latitude,
      longitude: parsed.longitude,
      source: 'Direct Coordinate Input',
      attribution: 'WGS84 Coordinate System',
      retrievedAt: new Date().toISOString(),
    });
  };

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-slate-800 p-4">
        <h1 className="text-sm font-semibold text-slate-100">Planetary Exploration Console</h1>
        <p className="mt-1 text-xs text-slate-400 leading-relaxed">
          Navigate 3D terrain, satellite imagery, live weather, seismic telemetry, and global gazetteer records.
        </p>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-5 meridian-scroll">
        {/* Coordinate Jump */}
        <form onSubmit={handleJumpCoordinates} className="space-y-2">
          <label htmlFor="coord-jump-input" className="block text-xs font-semibold text-slate-200">
            Navigate by Coordinates
          </label>
          <div className="flex gap-2">
            <input
              id="coord-jump-input"
              type="text"
              value={coordInput}
              onChange={(e) => {
                setCoordInput(e.target.value);
                setCoordError(null);
              }}
              placeholder="-1.2921, 36.8219"
              className="h-9 flex-1 rounded-lg border border-slate-800 bg-[#07090E] px-3 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-cyan-500 px-3 text-xs font-semibold text-slate-950 hover:bg-cyan-400 whitespace-nowrap"
            >
              <Navigation className="h-3.5 w-3.5" />
              <span>Go</span>
            </button>
          </div>
          {coordError && <p className="text-[11px] text-rose-300">{coordError}</p>}
        </form>

        {/* Featured 3D Terrain Destinations */}
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-200">
              Featured Terrain & Landmarks
            </span>
            <button
              type="button"
              onClick={() => setActiveTab('discover')}
              className="text-[11px] text-cyan-400 hover:underline"
            >
              Browse All
            </button>
          </div>
          <div className="space-y-2">
            {FEATURED_DESTINATIONS.map((dest) => (
              <button
                key={dest.name}
                type="button"
                onClick={() => {
                  requestFlyTo({
                    latitude: dest.lat,
                    longitude: dest.lng,
                    heightMeters: dest.height,
                    pitchDeg: -50,
                  });
                  setSelectedLocation({
                    id: `feat_${dest.name.toLowerCase().replace(/\s+/g, '_')}`,
                    name: dest.name,
                    subtitle: dest.region,
                    category: dest.category,
                    latitude: dest.lat,
                    longitude: dest.lng,
                    source: 'Curated World Reference Gazetteer',
                    attribution: 'Curated World Reference Gazetteer',
                    retrievedAt: new Date().toISOString(),
                  });
                }}
                className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#111827]/70 p-3 text-left transition-colors hover:border-cyan-500/40"
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-semibold text-slate-100">{dest.name}</div>
                  <div className="mt-0.5 truncate text-[11px] text-slate-400">{dest.region}</div>
                </div>
                <Compass className="h-4 w-4 shrink-0 text-cyan-400" />
              </button>
            ))}
          </div>
        </section>

        {/* Quick Workspace Shortcuts */}
        <section className="space-y-2 border-t border-slate-800 pt-4">
          <div className="text-xs font-semibold text-slate-200">Exploration Modes</div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('layers')}
              className="flex flex-col items-start rounded-xl border border-slate-800 bg-[#111827]/60 p-3 text-left hover:border-cyan-500/40"
            >
              <Layers className="h-4 w-4 text-cyan-400" />
              <span className="mt-2 text-xs font-semibold text-slate-100">Satellite & 3D</span>
              <span className="mt-0.5 text-[11px] text-slate-400">Imagery & terrain</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('environment')}
              className="flex flex-col items-start rounded-xl border border-slate-800 bg-[#111827]/60 p-3 text-left hover:border-emerald-500/40"
            >
              <Satellite className="h-4 w-4 text-emerald-400" />
              <span className="mt-2 text-xs font-semibold text-slate-100">Earth Science</span>
              <span className="mt-0.5 text-[11px] text-slate-400">NASA GIBS & USGS</span>
            </button>
          </div>
        </section>

        <div className="rounded-xl border border-slate-800/80 bg-[#07090E] p-3 text-[11px] text-slate-400 leading-relaxed">
          <div className="flex items-center gap-1.5 font-medium text-slate-200">
            <Mountain className="h-3.5 w-3.5 text-cyan-400" />
            <span>Navigation Controls</span>
          </div>
          <p className="mt-1">
            Drag to rotate · Scroll to zoom · Right-drag or Ctrl-drag to tilt into 3D terrain · Press <kbd className="rounded border border-slate-700 px-1 font-mono text-[10px]">/</kbd> to search.
          </p>
        </div>
      </div>
    </div>
  );
};
