import React from 'react';
import { Crosshair, Pentagon, Ruler, Trash2, X } from 'lucide-react';
import { useExplorerStore } from '@/src/stores/useExplorerStore';
import {
  calculateGeodesicAreaKm2,
  calculateGeodesicPathKm,
  formatArea,
  formatDistance,
} from '@/src/utils/coordinates';

export const MeasurementToolbar: React.FC = () => {
  const measurementMode = useExplorerStore((s) => s.measurementMode);
  const measurementPoints = useExplorerStore((s) => s.measurementPoints);
  const unitSystem = useExplorerStore((s) => s.preferences.unitSystem);

  const setMeasurementMode = useExplorerStore((s) => s.setMeasurementMode);
  const clearMeasurement = useExplorerStore((s) => s.clearMeasurement);

  const totalDistanceKm = calculateGeodesicPathKm(measurementPoints);
  const totalAreaKm2 = calculateGeodesicAreaKm2(measurementPoints);

  return (
    <div className="pointer-events-auto flex flex-col gap-2">
      <div className="flex items-center gap-1 rounded-xl border border-slate-800 bg-[#0B0E17]/92 p-1 shadow-xl">
        <button
          type="button"
          onClick={() => setMeasurementMode(measurementMode === 'inspect' ? 'off' : 'inspect')}
          title="Click anywhere on Earth to inspect coordinates & weather"
          className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
            measurementMode === 'inspect'
              ? 'bg-cyan-500 text-slate-950'
              : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          <Crosshair className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Inspect</span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (measurementMode === 'distance') {
              setMeasurementMode('off');
            } else {
              clearMeasurement();
              setMeasurementMode('distance');
            }
          }}
          title="Measure geodesic distance & multi-point paths"
          className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
            measurementMode === 'distance'
              ? 'bg-cyan-500 text-slate-950'
              : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          <Ruler className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Distance</span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (measurementMode === 'area') {
              setMeasurementMode('off');
            } else {
              clearMeasurement();
              setMeasurementMode('area');
            }
          }}
          title="Measure geodesic polygon area"
          className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
            measurementMode === 'area'
              ? 'bg-cyan-500 text-slate-950'
              : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          <Pentagon className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Area</span>
        </button>
      </div>

      {measurementMode !== 'off' && (
        <div className="rounded-xl border border-slate-800 bg-[#0B0E17]/92 px-3 py-2 text-xs text-slate-200 shadow-xl">
          <div className="flex items-center justify-between gap-3">
            <span className="font-medium text-cyan-300">
              {measurementMode === 'inspect'
                ? 'Click globe to inspect point'
                : measurementMode === 'distance'
                ? 'Click points to measure path'
                : 'Click 3+ vertices to measure area'}
            </span>
            <div className="flex items-center gap-1">
              {measurementPoints.length > 0 && (
                <button
                  type="button"
                  onClick={clearMeasurement}
                  aria-label="Reset measurement"
                  className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  clearMeasurement();
                  setMeasurementMode('off');
                }}
                aria-label="Close measurement tool"
                className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {(measurementMode === 'distance' || measurementMode === 'area') && (
            <div className="mt-1.5 flex items-center gap-4 font-mono text-[11px] tabular-nums">
              <span>Points: {measurementPoints.length}</span>
              {measurementMode === 'distance' && (
                <span className="text-slate-100">
                  Path: {formatDistance(totalDistanceKm, unitSystem)}
                </span>
              )}
              {measurementMode === 'area' && (
                <span className="text-slate-100">
                  Area: {formatArea(totalAreaKm2, unitSystem)}
                </span>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
