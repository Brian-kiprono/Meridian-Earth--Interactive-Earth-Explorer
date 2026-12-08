import React from 'react';
import { Globe2, MapPin, AlertTriangle } from 'lucide-react';
import { UI_COPY } from '@/src/app/config/i18n';
import { useExplorerStore } from '@/src/stores/useExplorerStore';
import { formatCoordinatePair } from '@/src/utils/coordinates';

interface WebGLFallbackAtlasProps {
  reason?: string;
}

export const WebGLFallbackAtlas: React.FC<WebGLFallbackAtlasProps> = ({ reason }) => {
  const landmarks = useExplorerStore((s) => s.landmarks);
  const countries = useExplorerStore((s) => s.countries);
  const preferences = useExplorerStore((s) => s.preferences);
  const setSelectedLocation = useExplorerStore((s) => s.setSelectedLocation);

  return (
    <div className="flex h-full w-full flex-col overflow-y-auto bg-[#07090E] p-6 md:p-10 meridian-scroll">
      <div className="mx-auto w-full max-w-4xl space-y-6">
        <div className="rounded-xl border border-amber-500/30 bg-[#0B0E17] p-5">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
            <div>
              <h2 className="text-base font-semibold text-slate-100">
                {UI_COPY.globe.webglUnavailableTitle}
              </h2>
              <p className="mt-1 text-sm text-slate-300 leading-relaxed">
                {reason || UI_COPY.globe.webglUnavailableBody}
              </p>
            </div>
          </div>
        </div>

        <section className="rounded-xl border border-slate-800 bg-[#0B0E17] p-5">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Globe2 className="h-4 w-4 text-cyan-400" />
              <h3 className="text-sm font-semibold text-slate-100">
                2D Accessible World Gazetteer ({landmarks.length} Featured Landmarks)
              </h3>
            </div>
            <span className="text-xs font-mono text-slate-400">
              {countries.length} countries indexed
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {landmarks.slice(0, 18).map((lm) => (
              <button
                key={lm.id}
                type="button"
                onClick={() =>
                  setSelectedLocation({
                    id: lm.id,
                    name: lm.name,
                    subtitle: `${lm.country} · ${lm.continent}`,
                    category: lm.category,
                    latitude: lm.latitude,
                    longitude: lm.longitude,
                    elevationMeters: lm.elevationMeters,
                    country: lm.country,
                    description: lm.summary,
                    source: lm.source,
                    attribution: lm.source,
                    retrievedAt: new Date().toISOString(),
                  })
                }
                className="flex flex-col items-start rounded-lg border border-slate-800 bg-[#111827] p-3 text-left transition-colors hover:border-cyan-500/50 focus-visible:outline-2 focus-visible:outline-cyan-400"
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="truncate text-sm font-medium text-slate-100">{lm.name}</span>
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
                </div>
                <span className="mt-1 text-xs text-slate-400">{lm.country}</span>
                <span className="mt-2 font-mono text-[11px] text-slate-400 tabular-nums">
                  {formatCoordinatePair(lm.latitude, lm.longitude, preferences.coordinateFormat)}
                </span>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
