import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import 'cesium/Build/Cesium/Widgets/widgets.css';
import { UI_COPY } from '@/src/app/config/i18n';
import { GlobeManager, checkWebGLSupport } from '@/src/globe/GlobeManager';
import { WebGLFallbackAtlas } from '@/src/globe/WebGLFallbackAtlas';
import { geocodingService } from '@/src/services/geocoding/GeocodingService';
import { useExplorerStore } from '@/src/stores/useExplorerStore';
import { createSafeId } from '@/src/utils/coordinates';

export interface GlobeViewerHandle {
  zoomIn: () => void;
  zoomOut: () => void;
  resetView: () => void;
  previousView: () => boolean;
}

export const GlobeViewer = React.forwardRef<GlobeViewerHandle>((_, ref) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const managerRef = useRef<GlobeManager | null>(null);
  const [initError, setInitError] = useState<string | null>(null);

  const webglAvailable = useExplorerStore((s) => s.webglAvailable);
  const globeReady = useExplorerStore((s) => s.globeReady);
  const baseImagery = useExplorerStore((s) => s.baseImagery);
  const terrainMode = useExplorerStore((s) => s.terrainMode);
  const solarLighting = useExplorerStore((s) => s.solarLighting);
  const environmentalLayer = useExplorerStore((s) => s.environmentalLayer);
  const environmentalOpacity = useExplorerStore((s) => s.environmentalOpacity);
  const environmentalDate = useExplorerStore((s) => s.environmentalDate);
  const overlays = useExplorerStore((s) => s.overlays);
  const selectedCountry = useExplorerStore((s) => s.selectedCountry);
  const landmarks = useExplorerStore((s) => s.landmarks);
  const earthquakes = useExplorerStore((s) => s.earthquakes);
  const naturalEvents = useExplorerStore((s) => s.naturalEvents);
  const savedPlaces = useExplorerStore((s) => s.savedPlaces);
  const measurementMode = useExplorerStore((s) => s.measurementMode);
  const measurementPoints = useExplorerStore((s) => s.measurementPoints);
  const preferences = useExplorerStore((s) => s.preferences);
  const pendingFlyTo = useExplorerStore((s) => s.pendingFlyTo);

  useImperativeHandle(ref, () => ({
    zoomIn: () => managerRef.current?.zoomBy(0.45),
    zoomOut: () => managerRef.current?.zoomBy(2.1),
    resetView: () => managerRef.current?.resetGlobalView(),
    previousView: () => managerRef.current?.flyToPrevious() ?? false,
  }));

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    if (!checkWebGLSupport()) {
      useExplorerStore.getState().setWebglAvailable(false);
      return;
    }

    let manager: GlobeManager;
    try {
      manager = new GlobeManager(container, {
        onReady: () => {
          useExplorerStore.getState().setGlobeReady(true);
        },
        onWebglLost: () => {
          useExplorerStore.getState().setWebglAvailable(false);
        },
        onCursorMove: (coords) => {
          useExplorerStore.getState().setCursorCoords(coords);
        },
        onCameraHeightChange: (height) => {
          useExplorerStore.getState().setCameraHeightMeters(height);
        },
        onGlobeClick: (coords) => {
          const state = useExplorerStore.getState();
          if (state.measurementMode === 'distance' || state.measurementMode === 'area') {
            state.addMeasurementPoint({
              id: createSafeId('mp'),
              latitude: coords.latitude,
              longitude: coords.longitude,
              elevationMeters: coords.elevationMeters,
            });
            return;
          }

          if (state.measurementMode === 'inspect') {
            state.setSelectedLocation({
              id: `pt_${coords.latitude.toFixed(4)}_${coords.longitude.toFixed(4)}`,
              name: `${coords.latitude.toFixed(4)}°, ${coords.longitude.toFixed(4)}°`,
              subtitle: 'Inspected Globe Point',
              category: 'coordinates',
              latitude: coords.latitude,
              longitude: coords.longitude,
              elevationMeters: coords.elevationMeters,
              source: 'Globe Surface Pick',
              attribution: 'WGS84 / Active Terrain Provider',
              retrievedAt: new Date().toISOString(),
            });
            void geocodingService
              .reverse(coords.latitude, coords.longitude)
              .then((rev) => {
                if (!rev) return;
                const current = useExplorerStore.getState().selectedLocation;
                if (
                  current &&
                  Math.abs(current.latitude - coords.latitude) < 0.001 &&
                  Math.abs(current.longitude - coords.longitude) < 0.001
                ) {
                  useExplorerStore.getState().setSelectedLocation({
                    ...current,
                    name: rev.name,
                    subtitle: rev.displayName,
                    country: rev.country,
                    countryCode: rev.countryCode,
                    region: rev.region,
                    source: 'OpenStreetMap Nominatim Reverse Geocode',
                    attribution: '© OpenStreetMap contributors',
                  });
                }
              })
              .catch(() => undefined);
          }
        },
        onSelectLandmark: (lm) => {
          const state = useExplorerStore.getState();
          state.setSelectedLocation({
            id: lm.id,
            name: lm.name,
            subtitle: lm.country ? `${lm.country} · ${lm.continent}` : lm.continent,
            category: lm.category,
            latitude: lm.latitude,
            longitude: lm.longitude,
            elevationMeters: lm.elevationMeters,
            country: lm.country,
            description: lm.summary,
            wikipediaUrl: lm.wikipediaTitle
              ? `https://en.wikipedia.org/wiki/${lm.wikipediaTitle}`
              : undefined,
            source: lm.source,
            attribution: lm.source,
            retrievedAt: new Date().toISOString(),
          });
          manager.flyTo({
            latitude: lm.latitude,
            longitude: lm.longitude,
            heightMeters: 45_000,
            pitchDeg: -55,
          });
        },
        onSelectEarthquake: (eq) => {
          useExplorerStore.getState().setSelectedEarthquake(eq);
          manager.flyTo({
            latitude: eq.latitude,
            longitude: eq.longitude,
            heightMeters: 650_000,
          });
        },
        onSelectNaturalEvent: (evt) => {
          useExplorerStore.getState().setSelectedNaturalEvent(evt);
          manager.flyTo({
            latitude: evt.latitude,
            longitude: evt.longitude,
            heightMeters: 500_000,
          });
        },
        onSelectSavedPlace: (place) => {
          useExplorerStore.getState().setSelectedLocation({
            id: place.id,
            name: place.name,
            subtitle: place.subtitle,
            category: place.category,
            latitude: place.latitude,
            longitude: place.longitude,
            elevationMeters: place.elevationMeters,
            country: place.country,
            description: place.notes || undefined,
            source: place.source,
            attribution: place.source,
            retrievedAt: place.updatedAt,
          });
          manager.flyTo({
            latitude: place.latitude,
            longitude: place.longitude,
            heightMeters: 35_000,
            pitchDeg: -55,
          });
        },
      });
    } catch (err) {
      setInitError(
        err instanceof Error
          ? err.message
          : 'Failed to initialize 3D Cesium WebGL planetary engine.'
      );
      useExplorerStore.getState().setWebglAvailable(false);
      return;
    }

    managerRef.current = manager;

    return () => {
      manager.destroy();
      managerRef.current = null;
      useExplorerStore.getState().setGlobeReady(false);
    };
  }, []);

  useEffect(() => {
    managerRef.current?.setBaseImagery(baseImagery);
  }, [baseImagery]);

  useEffect(() => {
    managerRef.current?.setTerrainMode(terrainMode);
  }, [terrainMode]);

  useEffect(() => {
    managerRef.current?.setTerrainExaggeration(preferences.terrainExaggeration);
  }, [preferences.terrainExaggeration, terrainMode]);

  useEffect(() => {
    managerRef.current?.setSolarLighting(solarLighting);
  }, [solarLighting]);

  useEffect(() => {
    managerRef.current?.setEnvironmentalOverlay(
      environmentalLayer,
      environmentalOpacity,
      environmentalDate
    );
  }, [environmentalLayer, environmentalDate]);

  useEffect(() => {
    managerRef.current?.setEnvironmentalOpacity(environmentalOpacity);
  }, [environmentalOpacity]);

  useEffect(() => {
    managerRef.current?.applyQualityPreset(preferences.qualityPreset, preferences.reducedMotion);
  }, [preferences.qualityPreset, preferences.reducedMotion]);

  useEffect(() => {
    managerRef.current?.setLandmarks(landmarks, overlays.landmarks);
  }, [landmarks, overlays.landmarks]);

  useEffect(() => {
    managerRef.current?.setCitiesVisible(overlays.major_cities);
  }, [overlays.major_cities]);

  useEffect(() => {
    managerRef.current?.setEarthquakes(earthquakes, overlays.earthquakes);
  }, [earthquakes, overlays.earthquakes]);

  useEffect(() => {
    managerRef.current?.setNaturalEvents(naturalEvents, overlays.natural_events);
  }, [naturalEvents, overlays.natural_events]);

  useEffect(() => {
    managerRef.current?.setSavedPlaces(savedPlaces);
  }, [savedPlaces]);

  useEffect(() => {
    managerRef.current?.renderMeasurement(
      measurementMode,
      measurementPoints,
      preferences.unitSystem
    );
  }, [measurementMode, measurementPoints, preferences.unitSystem]);

  useEffect(() => {
    void managerRef.current?.setCountryBoundariesVisible(
      overlays.country_boundaries,
      selectedCountry?.cca3
    );
  }, [overlays.country_boundaries, selectedCountry]);

  useEffect(() => {
    void managerRef.current?.setRiversVisible(overlays.rivers);
  }, [overlays.rivers]);

  useEffect(() => {
    void managerRef.current?.setLakesVisible(overlays.lakes);
  }, [overlays.lakes]);

  useEffect(() => {
    if (pendingFlyTo) {
      managerRef.current?.flyTo(pendingFlyTo.pose);
    }
  }, [pendingFlyTo]);

  if (!webglAvailable || initError) {
    return <WebGLFallbackAtlas reason={initError ?? undefined} />;
  }

  return (
    <div
      className={`relative h-full w-full bg-[#07090E] ${
        measurementMode !== 'off' ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'
      }`}
    >
      <div
        ref={containerRef}
        className="h-full w-full"
        aria-label="Interactive 3D Earth Globe"
        role="region"
      />
      {!globeReady && (
        <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#07090E]/90">
          <div className="h-9 w-9 animate-spin rounded-full border-2 border-slate-700 border-t-cyan-400" />
          <p className="mt-3 text-sm font-medium text-slate-300">
            {UI_COPY.globe.initializing}
          </p>
        </div>
      )}
    </div>
  );
});

GlobeViewer.displayName = 'GlobeViewer';
