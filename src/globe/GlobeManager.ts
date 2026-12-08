import {
  Cartesian2,
  Cartesian3,
  Color,
  CustomDataSource,
  defined,
  EllipsoidTerrainProvider,
  GeoJsonDataSource,
  HeightReference,
  HorizontalOrigin,
  Ion,
  LabelStyle,
  Math as CesiumMath,
  NearFarScalar,
  PolygonHierarchy,
  ScreenSpaceEventHandler,
  ScreenSpaceEventType,
  VerticalOrigin,
  Viewer,
  type Entity,
  type ImageryLayer,
} from 'cesium';
import { APP_ENV, APP_URLS } from '@/src/app/config/env';
import {
  createBaseImageryProvider,
  createEnvironmentalImageryProvider,
} from '@/src/services/imagery/ImageryService';
import { createTerrainProvider } from '@/src/services/terrain/TerrainService';
import type {
  BaseImageryId,
  CameraPose,
  Coordinates,
  EarthquakeEvent,
  EnvironmentalLayerId,
  LandmarkItem,
  MeasurementMode,
  MeasurementPoint,
  NaturalEvent,
  QualityPreset,
  SavedPlace,
  TerrainModeId,
} from '@/src/types/geospatial';
import { formatDistance, calculateGeodesicPathKm } from '@/src/utils/coordinates';

export interface GlobeEventCallbacks {
  onReady: () => void;
  onWebglLost: () => void;
  onCursorMove: (coords: Coordinates | null) => void;
  onCameraHeightChange: (heightMeters: number) => void;
  onGlobeClick: (coords: Coordinates) => void;
  onSelectLandmark: (landmark: LandmarkItem) => void;
  onSelectEarthquake: (eq: EarthquakeEvent) => void;
  onSelectNaturalEvent: (evt: NaturalEvent) => void;
  onSelectSavedPlace: (place: SavedPlace) => void;
}

const MAJOR_CITIES_REFERENCE = [
  { name: 'Nairobi', country: 'Kenya', lat: -1.2921, lng: 36.8219 },
  { name: 'Mombasa', country: 'Kenya', lat: -4.0435, lng: 39.6682 },
  { name: 'Cairo', country: 'Egypt', lat: 30.0444, lng: 31.2357 },
  { name: 'Johannesburg', country: 'South Africa', lat: -26.2041, lng: 28.0473 },
  { name: 'Lagos', country: 'Nigeria', lat: 6.5244, lng: 3.3792 },
  { name: 'London', country: 'United Kingdom', lat: 51.5072, lng: -0.1276 },
  { name: 'Paris', country: 'France', lat: 48.8566, lng: 2.3522 },
  { name: 'Berlin', country: 'Germany', lat: 52.52, lng: 13.405 },
  { name: 'New York', country: 'United States', lat: 40.7128, lng: -74.006 },
  { name: 'San Francisco', country: 'United States', lat: 37.7749, lng: -122.4194 },
  { name: 'São Paulo', country: 'Brazil', lat: -23.5505, lng: -46.6333 },
  { name: 'Buenos Aires', country: 'Argentina', lat: -34.6037, lng: -58.3816 },
  { name: 'Tokyo', country: 'Japan', lat: 35.6762, lng: 139.6503 },
  { name: 'Singapore', country: 'Singapore', lat: 1.3521, lng: 103.8198 },
  { name: 'New Delhi', country: 'India', lat: 28.6139, lng: 77.209 },
  { name: 'Dubai', country: 'UAE', lat: 25.2048, lng: 55.2708 },
  { name: 'Sydney', country: 'Australia', lat: -33.8688, lng: 151.2093 },
  { name: 'Reykjavik', country: 'Iceland', lat: 64.1466, lng: -21.9426 },
];

export function checkWebGLSupport(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2') ||
      canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl');
    return Boolean(gl);
  } catch {
    return false;
  }
}

export class GlobeManager {
  readonly viewer: Viewer;
  private readonly callbacks: GlobeEventCallbacks;
  private readonly handler: ScreenSpaceEventHandler;
  private readonly cameraHistory: CameraPose[] = [];
  private baseImageryLayer: ImageryLayer | null = null;
  private envImageryLayer: ImageryLayer | null = null;

  private readonly landmarksDs = new CustomDataSource('landmarks');
  private readonly citiesDs = new CustomDataSource('cities');
  private readonly earthquakesDs = new CustomDataSource('earthquakes');
  private readonly naturalEventsDs = new CustomDataSource('naturalEvents');
  private readonly savedPlacesDs = new CustomDataSource('savedPlaces');
  private readonly measurementDs = new CustomDataSource('measurement');

  private boundariesDs: GeoJsonDataSource | null = null;
  private riversDs: GeoJsonDataSource | null = null;
  private lakesDs: GeoJsonDataSource | null = null;

  private landmarkByEntityId = new Map<string, LandmarkItem>();
  private earthquakeByEntityId = new Map<string, EarthquakeEvent>();
  private naturalEventByEntityId = new Map<string, NaturalEvent>();
  private savedPlaceByEntityId = new Map<string, SavedPlace>();

  private isDestroyed = false;
  private reducedMotion = false;
  private activeTerrainMode: TerrainModeId = 'aws_terrarium';
  private lastCursorMoveTs = 0;

  constructor(container: HTMLElement, callbacks: GlobeEventCallbacks) {
    this.callbacks = callbacks;

    if (APP_ENV.VITE_CESIUM_ION_TOKEN.trim()) {
      Ion.defaultAccessToken = APP_ENV.VITE_CESIUM_ION_TOKEN.trim();
    }

    this.viewer = new Viewer(container, {
      animation: false,
      baseLayerPicker: false,
      fullscreenButton: false,
      geocoder: false,
      homeButton: false,
      infoBox: false,
      sceneModePicker: false,
      selectionIndicator: false,
      timeline: false,
      navigationHelpButton: false,
      baseLayer: false,
      terrainProvider: new EllipsoidTerrainProvider(),
      requestRenderMode: false,
      msaaSamples: 2,
    });

    // Atmospheric realism & sensible camera limits
    const { scene } = this.viewer;
    scene.globe.enableLighting = false;
    scene.globe.showGroundAtmosphere = true;
    if (scene.skyAtmosphere) {
      scene.skyAtmosphere.show = true;
    }
    scene.fog.enabled = true;
    scene.fog.density = 0.00018;
    scene.screenSpaceCameraController.minimumZoomDistance = 120;
    scene.screenSpaceCameraController.maximumZoomDistance = 28_000_000;
    scene.screenSpaceCameraController.enableCollisionDetection = true;

    // Configure landmark clustering for clean performance at global zoom
    this.landmarksDs.clustering.enabled = true;
    this.landmarksDs.clustering.pixelRange = 46;
    this.landmarksDs.clustering.minimumClusterSize = 3;
    this.landmarksDs.clustering.clusterEvent.addEventListener((clusteredEntities, cluster) => {
      cluster.label.show = true;
      cluster.label.text = `${clusteredEntities.length}`;
      cluster.label.font = '600 12px "IBM Plex Mono", monospace';
      cluster.label.fillColor = Color.fromCssColorString('#f8fafc');
      cluster.label.outlineColor = Color.fromCssColorString('#07090e');
      cluster.label.outlineWidth = 3;
      cluster.label.style = LabelStyle.FILL_AND_OUTLINE;
      cluster.label.verticalOrigin = VerticalOrigin.CENTER;
      cluster.label.horizontalOrigin = HorizontalOrigin.CENTER;
      cluster.point.show = true;
      cluster.point.pixelSize = 24;
      cluster.point.color = Color.fromCssColorString('#0891b2').withAlpha(0.9);
      cluster.point.outlineColor = Color.fromCssColorString('#67e8f9');
      cluster.point.outlineWidth = 1.5;
    });

    void this.viewer.dataSources.add(this.landmarksDs);
    void this.viewer.dataSources.add(this.citiesDs);
    void this.viewer.dataSources.add(this.earthquakesDs);
    void this.viewer.dataSources.add(this.naturalEventsDs);
    void this.viewer.dataSources.add(this.savedPlacesDs);
    void this.viewer.dataSources.add(this.measurementDs);

    this.populateMajorCities();

    // WebGL context loss safety
    const canvas = this.viewer.scene.canvas;
    canvas.addEventListener('webglcontextlost', this.handleWebglLost);

    // Camera height tracking
    this.viewer.camera.changed.addEventListener(this.handleCameraChanged);
    this.viewer.camera.percentageChanged = 0.05;

    // Pointer interaction handler
    this.handler = new ScreenSpaceEventHandler(canvas);
    this.handler.setInputAction(this.handleMouseMove, ScreenSpaceEventType.MOUSE_MOVE);
    this.handler.setInputAction(this.handleLeftClick, ScreenSpaceEventType.LEFT_CLICK);

    // Initial planetary view framing Africa, Europe & Atlantic nicely
    this.viewer.camera.setView({
      destination: Cartesian3.fromDegrees(24.0, 12.0, 17_500_000),
    });

    // Load default base imagery and progressive terrain
    void this.setBaseImagery('esri_world_imagery');
    void this.setTerrainMode('aws_terrarium');

    this.callbacks.onReady();
  }

  private handleWebglLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onWebglLost();
  };

  private handleCameraChanged = () => {
    if (this.isDestroyed) return;
    const carto = this.viewer.camera.positionCartographic;
    if (carto) {
      this.callbacks.onCameraHeightChange(Math.max(0, carto.height));
    }
  };

  private handleMouseMove = (movement: { endPosition: Cartesian2 }) => {
    if (this.isDestroyed) return;
    const now = performance.now();
    if (now - this.lastCursorMoveTs < 45) return;
    this.lastCursorMoveTs = now;

    const coords = this.pickGlobeCoordinates(movement.endPosition);
    this.callbacks.onCursorMove(coords);
  };

  private handleLeftClick = (click: { position: Cartesian2 }) => {
    if (this.isDestroyed) return;
    const picked = this.viewer.scene.pick(click.position);
    if (defined(picked) && picked.id) {
      if (Array.isArray(picked.id)) {
        const coords = this.pickGlobeCoordinates(click.position);
        if (coords) {
          const current = this.getCurrentPose();
          this.flyTo({
            latitude: coords.latitude,
            longitude: coords.longitude,
            heightMeters: Math.max(current.heightMeters * 0.35, 180_000),
            pitchDeg: -75,
          });
        }
        return;
      }

      const entity = picked.id as Entity;
      const landmark = this.landmarkByEntityId.get(entity.id);
      if (landmark) {
        this.callbacks.onSelectLandmark(landmark);
        return;
      }
      const eq = this.earthquakeByEntityId.get(entity.id);
      if (eq) {
        this.callbacks.onSelectEarthquake(eq);
        return;
      }
      const evt = this.naturalEventByEntityId.get(entity.id);
      if (evt) {
        this.callbacks.onSelectNaturalEvent(evt);
        return;
      }
      const place = this.savedPlaceByEntityId.get(entity.id);
      if (place) {
        this.callbacks.onSelectSavedPlace(place);
        return;
      }
    }

    const coords = this.pickGlobeCoordinates(click.position);
    if (coords) {
      this.callbacks.onGlobeClick(coords);
    }
  };

  private pickGlobeCoordinates(screenPos: Cartesian2): Coordinates | null {
    const ray = this.viewer.camera.getPickRay(screenPos);
    if (!ray) return null;
    const cartesian = this.viewer.scene.globe.pick(ray, this.viewer.scene);
    if (!cartesian) return null;
    const carto = this.viewer.scene.globe.ellipsoid.cartesianToCartographic(cartesian);
    if (!carto) return null;

    const elevation = this.viewer.scene.globe.getHeight(carto);
    return {
      latitude: CesiumMath.toDegrees(carto.latitude),
      longitude: CesiumMath.toDegrees(carto.longitude),
      elevationMeters:
        elevation !== undefined && Number.isFinite(elevation)
          ? Math.round(elevation)
          : undefined,
    };
  }

  private populateMajorCities() {
    this.citiesDs.entities.removeAll();
    for (const city of MAJOR_CITIES_REFERENCE) {
      this.citiesDs.entities.add({
        name: city.name,
        position: Cartesian3.fromDegrees(city.lng, city.lat, 50),
        point: {
          pixelSize: 5,
          color: Color.fromCssColorString('#f8fafc'),
          outlineColor: Color.fromCssColorString('#0f172a'),
          outlineWidth: 1.5,
          heightReference: HeightReference.CLAMP_TO_GROUND,
          scaleByDistance: new NearFarScalar(5e5, 1.3, 1.5e7, 0.7),
        },
        label: {
          text: city.name,
          font: '500 11px "Plus Jakarta Sans", sans-serif',
          fillColor: Color.fromCssColorString('#f1f5f9'),
          outlineColor: Color.fromCssColorString('#020617'),
          outlineWidth: 2.5,
          style: LabelStyle.FILL_AND_OUTLINE,
          pixelOffset: new Cartesian2(0, -12),
          distanceDisplayCondition: undefined,
          translucencyByDistance: new NearFarScalar(1.5e6, 1.0, 1.2e7, 0.0),
          heightReference: HeightReference.CLAMP_TO_GROUND,
        },
      });
    }
  }

  setCitiesVisible(visible: boolean): void {
    this.citiesDs.show = visible;
  }

  async setBaseImagery(id: BaseImageryId): Promise<void> {
    if (this.isDestroyed) return;
    try {
      const provider = await createBaseImageryProvider(id);
      if (this.isDestroyed) return;
      if (this.baseImageryLayer) {
        this.viewer.imageryLayers.remove(this.baseImageryLayer, true);
      }
      this.baseImageryLayer = this.viewer.imageryLayers.addImageryProvider(provider, 0);
    } catch (err) {
      console.error('Failed to switch base imagery provider:', err);
    }
  }

  async setTerrainMode(mode: TerrainModeId): Promise<void> {
    if (this.isDestroyed) return;
    this.activeTerrainMode = mode;
    try {
      const provider = await createTerrainProvider(mode);
      if (this.isDestroyed) return;
      this.viewer.terrainProvider = provider;
    } catch (err) {
      console.error('Terrain provider fallback to ellipsoid:', err);
      this.viewer.terrainProvider = new EllipsoidTerrainProvider();
    }
  }

  setTerrainExaggeration(factor: number): void {
    if (this.isDestroyed) return;
    const clamped = Math.min(Math.max(factor, 1.0), 4.0);
    this.viewer.scene.verticalExaggeration =
      this.activeTerrainMode === 'ellipsoid' ? 1.0 : clamped;
  }

  setSolarLighting(enabled: boolean): void {
    if (this.isDestroyed) return;
    this.viewer.scene.globe.enableLighting = enabled;
  }

  setEnvironmentalOverlay(
    id: EnvironmentalLayerId,
    opacity: number,
    dateOverride?: string
  ): void {
    if (this.isDestroyed) return;
    if (this.envImageryLayer) {
      this.viewer.imageryLayers.remove(this.envImageryLayer, true);
      this.envImageryLayer = null;
    }
    if (id === 'none') return;
    const provider = createEnvironmentalImageryProvider(id, dateOverride || undefined);
    if (!provider) return;
    this.envImageryLayer = this.viewer.imageryLayers.addImageryProvider(provider);
    this.envImageryLayer.alpha = Math.min(Math.max(opacity, 0.1), 1.0);
  }

  setEnvironmentalOpacity(opacity: number): void {
    if (this.envImageryLayer) {
      this.envImageryLayer.alpha = Math.min(Math.max(opacity, 0.1), 1.0);
    }
  }

  applyQualityPreset(preset: QualityPreset, reducedMotion: boolean): void {
    if (this.isDestroyed) return;
    this.reducedMotion = reducedMotion;
    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;

    if (preset === 'high') {
      this.viewer.resolutionScale = Math.min(dpr, 1.75);
      this.viewer.scene.globe.maximumScreenSpaceError = 1.5;
      this.viewer.scene.postProcessStages.fxaa.enabled = true;
      this.viewer.scene.fog.enabled = true;
    } else if (preset === 'balanced') {
      this.viewer.resolutionScale = Math.min(dpr, 1.15);
      this.viewer.scene.globe.maximumScreenSpaceError = 2.0;
      this.viewer.scene.postProcessStages.fxaa.enabled = true;
      this.viewer.scene.fog.enabled = true;
    } else {
      this.viewer.resolutionScale = 0.85;
      this.viewer.scene.globe.maximumScreenSpaceError = 3.2;
      this.viewer.scene.postProcessStages.fxaa.enabled = false;
      this.viewer.scene.fog.enabled = false;
    }
  }

  getCurrentPose(): CameraPose {
    const carto = this.viewer.camera.positionCartographic;
    return {
      latitude: CesiumMath.toDegrees(carto.latitude),
      longitude: CesiumMath.toDegrees(carto.longitude),
      heightMeters: carto.height,
      headingDeg: CesiumMath.toDegrees(this.viewer.camera.heading),
      pitchDeg: CesiumMath.toDegrees(this.viewer.camera.pitch),
    };
  }

  flyTo(pose: CameraPose, recordHistory = true): void {
    if (this.isDestroyed) return;
    if (recordHistory) {
      const current = this.getCurrentPose();
      this.cameraHistory.push(current);
      if (this.cameraHistory.length > 20) {
        this.cameraHistory.shift();
      }
    }

    this.viewer.camera.flyTo({
      destination: Cartesian3.fromDegrees(
        pose.longitude,
        pose.latitude,
        Math.max(pose.heightMeters, 450)
      ),
      orientation: {
        heading: CesiumMath.toRadians(pose.headingDeg ?? 0),
        pitch: CesiumMath.toRadians(pose.pitchDeg ?? -75),
        roll: 0,
      },
      duration: this.reducedMotion ? 0 : 1.35,
    });
  }

  flyToPrevious(): boolean {
    const prev = this.cameraHistory.pop();
    if (!prev) return false;
    this.flyTo(prev, false);
    return true;
  }

  resetGlobalView(): void {
    this.flyTo({
      latitude: 14.0,
      longitude: 22.0,
      heightMeters: 17_500_000,
      headingDeg: 0,
      pitchDeg: -90,
    });
  }

  zoomBy(factor: number): void {
    if (this.isDestroyed) return;
    const pose = this.getCurrentPose();
    const targetHeight = Math.min(
      Math.max(pose.heightMeters * factor, 350),
      26_000_000
    );
    this.viewer.camera.flyTo({
      destination: Cartesian3.fromDegrees(pose.longitude, pose.latitude, targetHeight),
      orientation: {
        heading: this.viewer.camera.heading,
        pitch: this.viewer.camera.pitch,
        roll: 0,
      },
      duration: this.reducedMotion ? 0 : 0.45,
    });
  }

  setLandmarks(landmarks: LandmarkItem[], visible: boolean): void {
    this.landmarksDs.entities.removeAll();
    this.landmarkByEntityId.clear();
    this.landmarksDs.show = visible;

    for (const lm of landmarks) {
      const entity = this.landmarksDs.entities.add({
        name: lm.name,
        position: Cartesian3.fromDegrees(lm.longitude, lm.latitude, 150),
        point: {
          pixelSize: 9,
          color: Color.fromCssColorString('#06b6d4'),
          outlineColor: Color.fromCssColorString('#082f49'),
          outlineWidth: 2,
          heightReference: HeightReference.CLAMP_TO_GROUND,
        },
        label: {
          text: lm.name,
          font: '500 11px "Plus Jakarta Sans", sans-serif',
          fillColor: Color.fromCssColorString('#e2e8f0'),
          outlineColor: Color.fromCssColorString('#020617'),
          outlineWidth: 2.5,
          style: LabelStyle.FILL_AND_OUTLINE,
          pixelOffset: new Cartesian2(0, -14),
          translucencyByDistance: new NearFarScalar(4e5, 1.0, 6e6, 0.0),
          heightReference: HeightReference.CLAMP_TO_GROUND,
        },
      });
      this.landmarkByEntityId.set(entity.id, lm);
    }
  }

  setLandmarksVisible(visible: boolean): void {
    this.landmarksDs.show = visible;
  }

  setEarthquakes(events: EarthquakeEvent[], visible: boolean): void {
    this.earthquakesDs.entities.removeAll();
    this.earthquakeByEntityId.clear();
    this.earthquakesDs.show = visible;
    if (!visible) return;

    for (const eq of events) {
      const colorHex =
        eq.magnitude >= 6.0
          ? '#ef4444'
          : eq.magnitude >= 4.5
          ? '#f59e0b'
          : '#fbbf24';
      const size = Math.min(Math.max(eq.magnitude * 3.2, 6), 24);
      const entity = this.earthquakesDs.entities.add({
        name: eq.title,
        position: Cartesian3.fromDegrees(eq.longitude, eq.latitude, 100),
        point: {
          pixelSize: size,
          color: Color.fromCssColorString(colorHex).withAlpha(0.85),
          outlineColor: Color.fromCssColorString('#0f172a'),
          outlineWidth: 1.5,
          heightReference: HeightReference.CLAMP_TO_GROUND,
        },
      });
      this.earthquakeByEntityId.set(entity.id, eq);
    }
  }

  setNaturalEvents(events: NaturalEvent[], visible: boolean): void {
    this.naturalEventsDs.entities.removeAll();
    this.naturalEventByEntityId.clear();
    this.naturalEventsDs.show = visible;
    if (!visible) return;

    for (const evt of events) {
      const colorHex =
        evt.categoryId === 'wildfires'
          ? '#f97316'
          : evt.categoryId === 'severeStorms'
          ? '#38bdf8'
          : evt.categoryId === 'volcanoes'
          ? '#e11d48'
          : '#10b981';

      const entity = this.naturalEventsDs.entities.add({
        name: evt.title,
        position: Cartesian3.fromDegrees(evt.longitude, evt.latitude, 100),
        point: {
          pixelSize: 10,
          color: Color.fromCssColorString(colorHex),
          outlineColor: Color.fromCssColorString('#090d16'),
          outlineWidth: 1.5,
          heightReference: HeightReference.CLAMP_TO_GROUND,
        },
      });
      this.naturalEventByEntityId.set(entity.id, evt);
    }
  }

  setSavedPlaces(places: SavedPlace[]): void {
    this.savedPlacesDs.entities.removeAll();
    this.savedPlaceByEntityId.clear();

    for (const pl of places) {
      const entity = this.savedPlacesDs.entities.add({
        name: pl.name,
        position: Cartesian3.fromDegrees(pl.longitude, pl.latitude, 150),
        point: {
          pixelSize: 10,
          color: Color.fromCssColorString('#10b981'),
          outlineColor: Color.fromCssColorString('#022c22'),
          outlineWidth: 2,
          heightReference: HeightReference.CLAMP_TO_GROUND,
        },
        label: {
          text: pl.name,
          font: '600 11px "Plus Jakarta Sans", sans-serif',
          fillColor: Color.fromCssColorString('#a7f3d0'),
          outlineColor: Color.fromCssColorString('#020617'),
          outlineWidth: 2.5,
          style: LabelStyle.FILL_AND_OUTLINE,
          pixelOffset: new Cartesian2(0, -14),
          translucencyByDistance: new NearFarScalar(5e5, 1.0, 9e6, 0.0),
          heightReference: HeightReference.CLAMP_TO_GROUND,
        },
      });
      this.savedPlaceByEntityId.set(entity.id, pl);
    }
  }

  renderMeasurement(
    mode: MeasurementMode,
    points: MeasurementPoint[],
    unitSystem: 'metric' | 'imperial'
  ): void {
    this.measurementDs.entities.removeAll();
    if (points.length === 0) return;

    const positions = points.map((p) => Cartesian3.fromDegrees(p.longitude, p.latitude, 40));

    for (let i = 0; i < points.length; i++) {
      this.measurementDs.entities.add({
        position: positions[i],
        point: {
          pixelSize: 9,
          color: Color.fromCssColorString('#22d3ee'),
          outlineColor: Color.fromCssColorString('#083344'),
          outlineWidth: 2,
          heightReference: HeightReference.CLAMP_TO_GROUND,
        },
        label: {
          text: `P${i + 1}`,
          font: '600 11px "IBM Plex Mono", monospace',
          fillColor: Color.fromCssColorString('#cffafe'),
          outlineColor: Color.fromCssColorString('#020617'),
          outlineWidth: 2.5,
          style: LabelStyle.FILL_AND_OUTLINE,
          pixelOffset: new Cartesian2(0, -14),
          heightReference: HeightReference.CLAMP_TO_GROUND,
        },
      });
    }

    if (points.length >= 2) {
      const pathPositions =
        mode === 'area' && points.length >= 3 ? [...positions, positions[0]] : positions;

      this.measurementDs.entities.add({
        polyline: {
          positions: pathPositions,
          width: 3,
          material: Color.fromCssColorString('#06b6d4'),
          clampToGround: true,
        },
      });

      if (mode === 'distance') {
        const totalKm = calculateGeodesicPathKm(points);
        const last = positions[positions.length - 1];
        this.measurementDs.entities.add({
          position: last,
          label: {
            text: formatDistance(totalKm, unitSystem),
            font: '600 12px "IBM Plex Mono", monospace',
            fillColor: Color.fromCssColorString('#f8fafc'),
            backgroundColor: Color.fromCssColorString('#0f172a').withAlpha(0.88),
            showBackground: true,
            pixelOffset: new Cartesian2(14, -18),
            heightReference: HeightReference.CLAMP_TO_GROUND,
          },
        });
      }
    }

    if (mode === 'area' && points.length >= 3) {
      this.measurementDs.entities.add({
        polygon: {
          hierarchy: new PolygonHierarchy(positions),
          material: Color.fromCssColorString('#06b6d4').withAlpha(0.24),
        },
      });
    }
  }

  async setCountryBoundariesVisible(
    visible: boolean,
    highlightIsoA3?: string
  ): Promise<void> {
    if (this.isDestroyed) return;
    if (!visible && !highlightIsoA3) {
      if (this.boundariesDs) this.boundariesDs.show = false;
      return;
    }

    if (!this.boundariesDs) {
      try {
        this.boundariesDs = await GeoJsonDataSource.load(
          APP_URLS.naturalEarthCountries110m,
          {
            stroke: Color.fromCssColorString('#38bdf8').withAlpha(0.55),
            fill: Color.fromCssColorString('#0ea5e9').withAlpha(0.05),
            strokeWidth: 1.5,
            clampToGround: true,
          }
        );
        if (this.isDestroyed) return;
        await this.viewer.dataSources.add(this.boundariesDs);
      } catch (err) {
        console.error('Could not load Natural Earth boundaries:', err);
        return;
      }
    }

    this.boundariesDs.show = true;
    const entities = this.boundariesDs.entities.values;
    for (const entity of entities) {
      if (!entity.polygon) continue;
      const isoA3 = entity.properties?.ISO_A3?.getValue?.() || entity.properties?.ADM0_A3?.getValue?.();
      const isHighlighted = Boolean(highlightIsoA3 && isoA3 === highlightIsoA3);
      entity.polygon.material = (
        isHighlighted
          ? Color.fromCssColorString('#06b6d4').withAlpha(0.28)
          : Color.fromCssColorString('#0ea5e9').withAlpha(0.04)
      ) as never;
      entity.polygon.outlineColor = (
        isHighlighted
          ? Color.fromCssColorString('#67e8f9')
          : Color.fromCssColorString('#38bdf8').withAlpha(0.5)
      ) as never;
    }
  }

  async setRiversVisible(visible: boolean): Promise<void> {
    if (this.isDestroyed) return;
    if (!visible) {
      if (this.riversDs) this.riversDs.show = false;
      return;
    }
    if (!this.riversDs) {
      try {
        this.riversDs = await GeoJsonDataSource.load(APP_URLS.naturalEarthRivers110m, {
          stroke: Color.fromCssColorString('#38bdf8').withAlpha(0.8),
          strokeWidth: 2,
          clampToGround: true,
        });
        if (this.isDestroyed) return;
        await this.viewer.dataSources.add(this.riversDs);
      } catch (err) {
        console.error('Could not load Natural Earth rivers:', err);
        return;
      }
    }
    this.riversDs.show = true;
  }

  async setLakesVisible(visible: boolean): Promise<void> {
    if (this.isDestroyed) return;
    if (!visible) {
      if (this.lakesDs) this.lakesDs.show = false;
      return;
    }
    if (!this.lakesDs) {
      try {
        this.lakesDs = await GeoJsonDataSource.load(APP_URLS.naturalEarthLakes110m, {
          stroke: Color.fromCssColorString('#0ea5e9').withAlpha(0.75),
          fill: Color.fromCssColorString('#0284c7').withAlpha(0.32),
          strokeWidth: 1.2,
          clampToGround: true,
        });
        if (this.isDestroyed) return;
        await this.viewer.dataSources.add(this.lakesDs);
      } catch (err) {
        console.error('Could not load Natural Earth lakes:', err);
        return;
      }
    }
    this.lakesDs.show = true;
  }

  destroy(): void {
    if (this.isDestroyed) return;
    this.isDestroyed = true;
    try {
      this.viewer.scene.canvas.removeEventListener('webglcontextlost', this.handleWebglLost);
      this.viewer.camera.changed.removeEventListener(this.handleCameraChanged);
      this.handler.destroy();
      this.viewer.destroy();
    } catch {
      // Ignore cleanup errors on unmount
    }
  }
}
