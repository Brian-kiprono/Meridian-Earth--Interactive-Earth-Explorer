export type ContinentName =
  | 'Africa'
  | 'Asia'
  | 'Europe'
  | 'North America'
  | 'South America'
  | 'Oceania'
  | 'Antarctica';

export interface Coordinates {
  latitude: number;
  longitude: number;
  elevationMeters?: number;
}

export interface CameraPose {
  latitude: number;
  longitude: number;
  heightMeters: number;
  headingDeg?: number;
  pitchDeg?: number;
  rollDeg?: number;
}

export type LocationCategory =
  | 'country'
  | 'city'
  | 'town'
  | 'landmark'
  | 'mountain'
  | 'river'
  | 'lake'
  | 'waterfall'
  | 'national_park'
  | 'airport'
  | 'island'
  | 'beach'
  | 'monument'
  | 'museum'
  | 'earthquake'
  | 'natural_event'
  | 'coordinates'
  | 'place';

export interface SearchResult {
  id: string;
  name: string;
  displayName: string;
  category: LocationCategory;
  latitude: number;
  longitude: number;
  country?: string;
  countryCode?: string;
  region?: string;
  boundingBox?: [number, number, number, number]; // [south, north, west, east]
  source: string;
  importance?: number;
}

export interface LocationDetails {
  id: string;
  name: string;
  subtitle?: string;
  category: LocationCategory;
  latitude: number;
  longitude: number;
  elevationMeters?: number;
  country?: string;
  countryCode?: string;
  region?: string;
  population?: number;
  timezone?: string;
  description?: string;
  thumbnailUrl?: string;
  wikipediaUrl?: string;
  source: string;
  attribution: string;
  retrievedAt: string;
}

export type BaseImageryId =
  | 'esri_world_imagery'
  | 'nasa_gibs_modis'
  | 'osm_standard'
  | 'opentopomap'
  | 'carto_dark'
  | 'nasa_viirs_night'
  | 'cesium_ion_aerial'
  | 'maptiler_satellite';

export interface ImageryLayerSpec {
  id: BaseImageryId;
  name: string;
  shortLabel: string;
  category: 'satellite' | 'map' | 'topography' | 'night';
  description: string;
  provider: string;
  attribution: string;
  updateFrequency: string;
  resolutionNote: string;
  maxZoom: number;
  requiresToken?: 'cesium_ion' | 'maptiler';
  isLive: boolean;
}

export type TerrainModeId = 'ellipsoid' | 'aws_terrarium' | 'cesium_world_terrain' | 'maptiler_terrain';

export interface TerrainProviderSpec {
  id: TerrainModeId;
  name: string;
  provider: string;
  attribution: string;
  resolutionNote: string;
  requiresToken?: 'cesium_ion' | 'maptiler';
}

export type OverlayLayerId =
  | 'country_boundaries'
  | 'rivers'
  | 'lakes'
  | 'landmarks'
  | 'major_cities'
  | 'earthquakes'
  | 'natural_events';

export type EnvironmentalLayerId =
  | 'none'
  | 'nasa_lst_day'
  | 'nasa_precipitation'
  | 'nasa_ndvi'
  | 'nasa_aerosol'
  | 'nasa_sea_ice';

export interface EnvironmentalLayerSpec {
  id: EnvironmentalLayerId;
  name: string;
  category: 'temperature' | 'precipitation' | 'vegetation' | 'atmosphere' | 'cryosphere';
  gibsLayerId?: string;
  tileMatrixSet?: string;
  format?: 'image/png' | 'image/jpeg';
  maxLevel?: number;
  source: string;
  attribution: string;
  updateFrequency: string;
  coverage: string;
  units: string;
  dataStatus: 'delayed' | 'modeled' | 'historical' | 'live';
  lagDays: number;
  description: string;
  legend: {
    minLabel: string;
    midLabel: string;
    maxLabel: string;
    gradientCss: string;
  };
}

export interface WeatherForecastDay {
  date: string;
  weatherCode: number;
  tempMaxC: number;
  tempMinC: number;
  precipitationMm: number;
  windMaxKmh: number;
}

export interface WeatherReport {
  latitude: number;
  longitude: number;
  elevationMeters?: number;
  observedAt: string;
  timezone: string;
  temperatureC: number;
  feelsLikeC: number;
  humidityPercent: number;
  windSpeedKmh: number;
  windDirectionDeg: number;
  precipitationMm: number;
  cloudCoverPercent: number;
  weatherCode: number;
  conditionLabel: string;
  daily: WeatherForecastDay[];
  source: string;
  attribution: string;
  dataStatus: 'modeled' | 'live';
}

export interface AirQualityReport {
  latitude: number;
  longitude: number;
  observedAt: string;
  europeanAqi?: number;
  usAqi?: number;
  pm25?: number;
  pm10?: number;
  ozone?: number;
  nitrogenDioxide?: number;
  source: string;
  attribution: string;
  dataStatus: 'modeled' | 'delayed';
}

export interface EarthquakeEvent {
  id: string;
  title: string;
  place: string;
  magnitude: number;
  depthKm: number;
  latitude: number;
  longitude: number;
  timeIso: string;
  tsunami: boolean;
  alertLevel?: string | null;
  url: string;
  source: string;
}

export interface NaturalEvent {
  id: string;
  title: string;
  categoryId: string;
  categoryTitle: string;
  latitude: number;
  longitude: number;
  dateIso: string;
  sourceUrl?: string;
  sourceName: string;
}

export interface CountryInfo {
  cca2: string;
  cca3: string;
  name: string;
  officialName: string;
  capital: string;
  region: string;
  subregion: string;
  continent: ContinentName;
  areaKm2: number;
  population: number;
  languages: string[];
  currencies: string[];
  timezones: string[];
  latitude: number;
  longitude: number;
  borders: string[];
  flagSvg?: string;
  flagEmoji?: string;
  source: string;
}

export interface LandmarkItem {
  id: string;
  name: string;
  category: LocationCategory;
  continent: ContinentName;
  country: string;
  latitude: number;
  longitude: number;
  elevationMeters?: number;
  summary: string;
  wikipediaTitle?: string;
  thumbnailUrl?: string;
  source: string;
}

export type CollectionAccent = 'cyan' | 'emerald' | 'amber' | 'cobalt' | 'slate';

export interface PlaceCollection {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  accentColor: CollectionAccent;
  isExample?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SavedPlace {
  id: string;
  ownerId: string;
  name: string;
  subtitle?: string;
  category: LocationCategory;
  latitude: number;
  longitude: number;
  elevationMeters?: number;
  country?: string;
  collectionId: string;
  notes: string;
  source: string;
  createdAt: string;
  updatedAt: string;
}

export interface HistoryEntry {
  id: string;
  ownerId: string;
  name: string;
  category: LocationCategory;
  latitude: number;
  longitude: number;
  country?: string;
  visitedAt: string;
}

export type UnitSystem = 'metric' | 'imperial';
export type TemperatureUnit = 'celsius' | 'fahrenheit';
export type SpeedUnit = 'kmh' | 'ms' | 'mph';
export type CoordinateFormat = 'decimal' | 'dms';
export type QualityPreset = 'high' | 'balanced' | 'low';
export type ThemeMode = 'dark' | 'light';

export interface UserPreferences {
  unitSystem: UnitSystem;
  temperatureUnit: TemperatureUnit;
  speedUnit: SpeedUnit;
  coordinateFormat: CoordinateFormat;
  qualityPreset: QualityPreset;
  reducedMotion: boolean;
  theme: ThemeMode;
  terrainExaggeration: number;
}

export type MeasurementMode = 'off' | 'distance' | 'area' | 'inspect';

export interface MeasurementPoint {
  id: string;
  latitude: number;
  longitude: number;
  elevationMeters?: number;
}

export interface AuthUserSummary {
  uid: string;
  displayName: string;
  email: string | null;
  emailVerified: boolean;
  photoURL: string | null;
}

export interface ProviderCapabilities {
  cesiumIonConfigured: boolean;
  mapTilerConfigured: boolean;
  firebaseConfigured: boolean;
  geonamesProxyAvailable: boolean;
}
