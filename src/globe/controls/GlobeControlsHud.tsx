import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  Globe,
  LocateFixed,
  Maximize,
  Minimize,
  Minus,
  Plus,
} from 'lucide-react';
import { UI_COPY } from '@/src/app/config/i18n';
import type { GlobeViewerHandle } from '@/src/globe/GlobeViewer';
import { geocodingService } from '@/src/services/geocoding/GeocodingService';
import { useExplorerStore } from '@/src/stores/useExplorerStore';
import { formatCoordinatePair, formatElevation } from '@/src/utils/coordinates';

interface GlobeControlsHudProps {
  globeRef: React.RefObject<GlobeViewerHandle | null>;
}

export const GlobeControlsHud: React.FC<GlobeControlsHudProps> = ({ globeRef }) => {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [geoPromptOpen, setGeoPromptOpen] = useState(false);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [manualQuery, setManualQuery] = useState('');
  const [manualLoading, setManualLoading] = useState(false);

  const cursorCoords = useExplorerStore((s) => s.cursorCoords);
  const cameraHeightMeters = useExplorerStore((s) => s.cameraHeightMeters);
  const preferences = useExplorerStore((s) => s.preferences);
  const requestFlyTo = useExplorerStore((s) => s.requestFlyTo);
  const setSelectedLocation = useExplorerStore((s) => s.setSelectedLocation);

  useEffect(() => {
    if (!geoPromptOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !geoLoading) {
        setGeoPromptOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [geoPromptOpen, geoLoading]);

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // Fullscreen restricted in iframe
    }
  };

  const handleConfirmGeolocation = () => {
    setGeoError(null);
    if (!navigator.geolocation) {
      setGeoError('Browser geolocation is unavailable in this browser.');
      return;
    }

    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoLoading(false);
        setGeoPromptOpen(false);
        const { latitude, longitude } = pos.coords;
        requestFlyTo({
          latitude,
          longitude,
          heightMeters: 18_000,
          pitchDeg: -60,
        });
        setSelectedLocation({
          id: 'my_location',
          name: 'Current Device Location',
          subtitle: 'Browser Geolocation API (Session Only)',
          category: 'coordinates',
          latitude,
          longitude,
          source: 'Browser Geolocation (User-Authorized)',
          attribution: 'Local Device Sensor',
          retrievedAt: new Date().toISOString(),
        });
      },
      (err) => {
        setGeoLoading(false);
        const rawMsg = err.message || '';
        if (rawMsg.toLowerCase().includes('permissions policy')) {
          setGeoError(
            'This embedded preview frame blocks automatic browser GPS via Permissions-Policy. You can open the deployed app directly or enter your city / coordinates below to center the globe.'
          );
        } else {
          setGeoError(
            rawMsg ||
              'Location permission was declined or blocked. Enter your city or coordinates below instead.'
          );
        }
      },
      { enableHighAccuracy: false, timeout: 10000 }
    );
  };

  const handleManualCenter = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = manualQuery.trim();
    if (!q) return;
    setManualLoading(true);
    setGeoError(null);
    try {
      const hits = await geocodingService.search(q);
      const top = hits[0];
      if (!top) {
        setGeoError('No matching city or coordinates found. Try e.g. "Nairobi" or "-1.29, 36.82".');
        return;
      }
      requestFlyTo({
        latitude: top.latitude,
        longitude: top.longitude,
        heightMeters: 22_000,
        pitchDeg: -58,
      });
      setSelectedLocation({
        id: top.id,
        name: top.name,
        subtitle: top.displayName,
        category: top.category,
        latitude: top.latitude,
        longitude: top.longitude,
        country: top.country,
        countryCode: top.countryCode,
        region: top.region,
        source: top.source,
        attribution: top.source,
        retrievedAt: new Date().toISOString(),
      });
      setManualQuery('');
      setGeoPromptOpen(false);
    } catch {
      setGeoError('Unable to resolve that place right now. Try decimal coordinates like "-1.29, 36.82".');
    } finally {
      setManualLoading(false);
    }
  };

  return (
    <>
      {/* Bottom-Right Globe Controls */}
      <div className="pointer-events-auto flex flex-col items-end gap-2">
        <div className="flex flex-col rounded-xl border border-slate-800 bg-[#0B0E17]/92 p-1 shadow-xl">
          <button
            type="button"
            onClick={() => globeRef.current?.zoomIn()}
            aria-label={UI_COPY.globe.zoomIn}
            title={UI_COPY.globe.zoomIn}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-200 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-cyan-400"
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => globeRef.current?.zoomOut()}
            aria-label={UI_COPY.globe.zoomOut}
            title={UI_COPY.globe.zoomOut}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-200 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-cyan-400"
          >
            <Minus className="h-4 w-4" />
          </button>
          <div className="my-1 h-px bg-slate-800" />
          <button
            type="button"
            onClick={() => globeRef.current?.previousView()}
            aria-label={UI_COPY.globe.previousView}
            title={UI_COPY.globe.previousView}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-200 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-cyan-400"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => globeRef.current?.resetView()}
            aria-label={UI_COPY.globe.resetView}
            title={UI_COPY.globe.resetView}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-200 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-cyan-400"
          >
            <Globe className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setGeoError(null);
              setGeoPromptOpen(true);
            }}
            aria-label={UI_COPY.globe.locateMe}
            title={UI_COPY.globe.locateMe}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-200 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-cyan-400"
          >
            <LocateFixed className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => void handleToggleFullscreen()}
            aria-label={UI_COPY.globe.fullscreen}
            title={UI_COPY.globe.fullscreen}
            className="hidden md:flex h-9 w-9 items-center justify-center rounded-lg text-slate-200 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-cyan-400"
          >
            {isFullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
          </button>
        </div>

        {/* Live Coordinate & Camera Altitude Readout */}
        <div className="hidden sm:flex items-center gap-3 rounded-lg border border-slate-800 bg-[#0B0E17]/90 px-3 py-1.5 font-mono text-[11px] text-slate-300 tabular-nums">
          <span>
            {cursorCoords
              ? formatCoordinatePair(
                  cursorCoords.latitude,
                  cursorCoords.longitude,
                  preferences.coordinateFormat
                )
              : 'Move pointer over Earth'}
          </span>
          <span aria-hidden="true" className="text-slate-600">
            ·
          </span>
          <span>
            Alt{' '}
            {cameraHeightMeters >= 10_000
              ? `${(cameraHeightMeters / 1000).toFixed(0)} km`
              : formatElevation(cameraHeightMeters, preferences.unitSystem)}
          </span>
        </div>
      </div>

      {/* Explicit Privacy-First Geolocation Consent Dialog (Portaled to document.body to escape pointer-events-none & z-10) */}
      {geoPromptOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="geo-consent-title"
            onClick={(e) => {
              if (e.target === e.currentTarget && !geoLoading) {
                setGeoPromptOpen(false);
              }
            }}
            className="pointer-events-auto fixed inset-0 z-[100] flex items-center justify-center bg-black/65 p-4"
          >
            <div className="pointer-events-auto w-full max-w-md rounded-xl border border-slate-800 bg-[#0B0E17] p-5 text-slate-100 shadow-2xl">
              <h3 id="geo-consent-title" className="text-sm font-semibold">
                {UI_COPY.privacy.geolocationTitle}
              </h3>
              <p className="mt-2 text-xs text-slate-300 leading-relaxed">
                {UI_COPY.privacy.geolocationReason}
              </p>
              {geoError && (
                <div className="mt-3 space-y-2.5">
                  <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200 leading-relaxed">
                    {geoError}
                  </p>
                  <form onSubmit={(e) => void handleManualCenter(e)} className="flex gap-2">
                    <input
                      type="text"
                      value={manualQuery}
                      onChange={(e) => setManualQuery(e.target.value)}
                      placeholder="City or coords (e.g. Nairobi or -1.29, 36.82)"
                      aria-label="Enter city or coordinates"
                      className="h-8 flex-1 rounded-lg border border-slate-700 bg-[#07090E] px-2.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={manualLoading || !manualQuery.trim()}
                      className="cursor-pointer rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-3 py-1 text-xs font-medium text-cyan-300 hover:bg-cyan-500/25 disabled:opacity-50 whitespace-nowrap"
                    >
                      {manualLoading ? 'Finding...' : 'Center Here'}
                    </button>
                  </form>
                </div>
              )}
              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  disabled={geoLoading || manualLoading}
                  onClick={() => setGeoPromptOpen(false)}
                  className="cursor-pointer rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800 disabled:opacity-50"
                >
                  Decline
                </button>
                <button
                  type="button"
                  disabled={geoLoading || manualLoading}
                  onClick={handleConfirmGeolocation}
                  className="cursor-pointer rounded-lg bg-cyan-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
                >
                  {geoLoading ? 'Locating...' : 'Allow Once'}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};
