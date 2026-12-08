import { create } from 'zustand';
import { DEFAULT_PREFERENCES } from '@/src/services/storage/LocalDatabase';
import type {
  AuthUserSummary,
  BaseImageryId,
  CameraPose,
  Coordinates,
  CountryInfo,
  EarthquakeEvent,
  EnvironmentalLayerId,
  HistoryEntry,
  LandmarkItem,
  LocationDetails,
  MeasurementMode,
  MeasurementPoint,
  NaturalEvent,
  OverlayLayerId,
  PlaceCollection,
  SavedPlace,
  TerrainModeId,
  UserPreferences,
} from '@/src/types/geospatial';
import type {
  EarthquakeMinMag,
  EarthquakeTimeframe,
} from '@/src/services/environmental/EnvironmentalService';

export type ActiveNavTab =
  | 'explore'
  | 'discover'
  | 'layers'
  | 'environment'
  | 'collections'
  | 'settings';

export interface ExplorerState {
  // Navigation & layout
  activeTab: ActiveNavTab;
  sidebarOpen: boolean;
  infoPanelOpen: boolean;
  infoPanelExpanded: boolean;

  // Connectivity & Auth
  isOnline: boolean;
  authReady: boolean;
  user: AuthUserSummary | null;

  // Globe state
  webglAvailable: boolean;
  globeReady: boolean;
  cursorCoords: Coordinates | null;
  cameraHeightMeters: number;
  baseImagery: BaseImageryId;
  terrainMode: TerrainModeId;
  solarLighting: boolean;
  environmentalLayer: EnvironmentalLayerId;
  environmentalOpacity: number;
  environmentalDate: string;
  overlays: Record<OverlayLayerId, boolean>;

  // Selected target & details
  selectedLocation: LocationDetails | null;
  selectedCountry: CountryInfo | null;
  selectedEarthquake: EarthquakeEvent | null;
  selectedNaturalEvent: NaturalEvent | null;

  // Datasets
  countries: CountryInfo[];
  countriesLoading: boolean;
  earthquakes: EarthquakeEvent[];
  earthquakesLoading: boolean;
  earthquakeTimeframe: EarthquakeTimeframe;
  earthquakeMinMag: EarthquakeMinMag;
  naturalEvents: NaturalEvent[];
  naturalEventsLoading: boolean;
  landmarks: LandmarkItem[];

  // Measurement
  measurementMode: MeasurementMode;
  measurementPoints: MeasurementPoint[];

  // Personalization & Persistence
  collections: PlaceCollection[];
  savedPlaces: SavedPlace[];
  history: HistoryEntry[];
  preferences: UserPreferences;

  // Camera navigation request
  pendingFlyTo: { pose: CameraPose; timestamp: number } | null;

  // Actions
  setActiveTab: (tab: ActiveNavTab) => void;
  setSidebarOpen: (open: boolean) => void;
  setInfoPanelOpen: (open: boolean) => void;
  setInfoPanelExpanded: (expanded: boolean) => void;
  setIsOnline: (online: boolean) => void;
  setAuthState: (user: AuthUserSummary | null, ready: boolean) => void;
  setWebglAvailable: (available: boolean) => void;
  setGlobeReady: (ready: boolean) => void;
  setCursorCoords: (coords: Coordinates | null) => void;
  setCameraHeightMeters: (height: number) => void;
  setBaseImagery: (id: BaseImageryId) => void;
  setTerrainMode: (id: TerrainModeId) => void;
  setSolarLighting: (enabled: boolean) => void;
  setEnvironmentalLayer: (id: EnvironmentalLayerId) => void;
  setEnvironmentalOpacity: (opacity: number) => void;
  setEnvironmentalDate: (date: string) => void;
  toggleOverlay: (id: OverlayLayerId, force?: boolean) => void;
  setSelectedLocation: (loc: LocationDetails | null) => void;
  setSelectedCountry: (country: CountryInfo | null) => void;
  setSelectedEarthquake: (eq: EarthquakeEvent | null) => void;
  setSelectedNaturalEvent: (evt: NaturalEvent | null) => void;
  setCountries: (countries: CountryInfo[], loading?: boolean) => void;
  setEarthquakes: (events: EarthquakeEvent[], loading?: boolean) => void;
  setEarthquakeFilters: (timeframe: EarthquakeTimeframe, minMag: EarthquakeMinMag) => void;
  setNaturalEvents: (events: NaturalEvent[], loading?: boolean) => void;
  setLandmarks: (landmarks: LandmarkItem[]) => void;
  setMeasurementMode: (mode: MeasurementMode) => void;
  addMeasurementPoint: (point: MeasurementPoint) => void;
  clearMeasurement: () => void;
  setCollections: (collections: PlaceCollection[]) => void;
  setSavedPlaces: (places: SavedPlace[]) => void;
  setHistory: (history: HistoryEntry[]) => void;
  setPreferences: (prefs: UserPreferences) => void;
  requestFlyTo: (pose: CameraPose) => void;
}

export const useExplorerStore = create<ExplorerState>((set) => ({
  activeTab: 'explore',
  sidebarOpen: true,
  infoPanelOpen: false,
  infoPanelExpanded: false,

  isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
  authReady: false,
  user: null,

  webglAvailable: true,
  globeReady: false,
  cursorCoords: null,
  cameraHeightMeters: 16_500_000,
  baseImagery: 'esri_world_imagery',
  terrainMode: 'aws_terrarium',
  solarLighting: false,
  environmentalLayer: 'none',
  environmentalOpacity: 0.72,
  environmentalDate: '',
  overlays: {
    country_boundaries: false,
    rivers: false,
    lakes: false,
    landmarks: true,
    major_cities: true,
    earthquakes: false,
    natural_events: false,
  },

  selectedLocation: null,
  selectedCountry: null,
  selectedEarthquake: null,
  selectedNaturalEvent: null,

  countries: [],
  countriesLoading: false,
  earthquakes: [],
  earthquakesLoading: false,
  earthquakeTimeframe: 'day',
  earthquakeMinMag: '2.5',
  naturalEvents: [],
  naturalEventsLoading: false,
  landmarks: [],

  measurementMode: 'off',
  measurementPoints: [],

  collections: [],
  savedPlaces: [],
  history: [],
  preferences: DEFAULT_PREFERENCES,

  pendingFlyTo: null,

  setActiveTab: (activeTab) => set({ activeTab, sidebarOpen: true }),
  setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
  setInfoPanelOpen: (infoPanelOpen) => set({ infoPanelOpen }),
  setInfoPanelExpanded: (infoPanelExpanded) => set({ infoPanelExpanded }),
  setIsOnline: (isOnline) => set({ isOnline }),
  setAuthState: (user, authReady) => set({ user, authReady }),
  setWebglAvailable: (webglAvailable) => set({ webglAvailable }),
  setGlobeReady: (globeReady) => set({ globeReady }),
  setCursorCoords: (cursorCoords) => set({ cursorCoords }),
  setCameraHeightMeters: (cameraHeightMeters) => set({ cameraHeightMeters }),
  setBaseImagery: (baseImagery) => set({ baseImagery }),
  setTerrainMode: (terrainMode) => set({ terrainMode }),
  setSolarLighting: (solarLighting) => set({ solarLighting }),
  setEnvironmentalLayer: (environmentalLayer) => set({ environmentalLayer }),
  setEnvironmentalOpacity: (environmentalOpacity) => set({ environmentalOpacity }),
  setEnvironmentalDate: (environmentalDate) => set({ environmentalDate }),
  toggleOverlay: (id, force) =>
    set((s) => ({
      overlays: {
        ...s.overlays,
        [id]: force !== undefined ? force : !s.overlays[id],
      },
    })),
  setSelectedLocation: (selectedLocation) =>
    set({
      selectedLocation,
      infoPanelOpen: selectedLocation !== null,
      selectedEarthquake: null,
      selectedNaturalEvent: null,
    }),
  setSelectedCountry: (selectedCountry) => set({ selectedCountry }),
  setSelectedEarthquake: (selectedEarthquake) =>
    set({
      selectedEarthquake,
      selectedLocation: null,
      selectedNaturalEvent: null,
      infoPanelOpen: selectedEarthquake !== null,
    }),
  setSelectedNaturalEvent: (selectedNaturalEvent) =>
    set({
      selectedNaturalEvent,
      selectedLocation: null,
      selectedEarthquake: null,
      infoPanelOpen: selectedNaturalEvent !== null,
    }),
  setCountries: (countries, countriesLoading = false) =>
    set({ countries, countriesLoading }),
  setEarthquakes: (earthquakes, earthquakesLoading = false) =>
    set({ earthquakes, earthquakesLoading }),
  setEarthquakeFilters: (earthquakeTimeframe, earthquakeMinMag) =>
    set({ earthquakeTimeframe, earthquakeMinMag }),
  setNaturalEvents: (naturalEvents, naturalEventsLoading = false) =>
    set({ naturalEvents, naturalEventsLoading }),
  setLandmarks: (landmarks) => set({ landmarks }),
  setMeasurementMode: (measurementMode) => set({ measurementMode }),
  addMeasurementPoint: (point) =>
    set((s) => ({ measurementPoints: [...s.measurementPoints, point] })),
  clearMeasurement: () => set({ measurementPoints: [] }),
  setCollections: (collections) => set({ collections }),
  setSavedPlaces: (savedPlaces) => set({ savedPlaces }),
  setHistory: (history) => set({ history }),
  setPreferences: (preferences) => set({ preferences }),
  requestFlyTo: (pose) => set({ pendingFlyTo: { pose, timestamp: Date.now() } }),
}));
