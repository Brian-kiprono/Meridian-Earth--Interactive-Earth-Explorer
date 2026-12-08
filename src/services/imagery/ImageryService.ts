import {
  Credit,
  IonImageryProvider,
  UrlTemplateImageryProvider,
  WebMapTileServiceImageryProvider,
  type ImageryProvider,
} from 'cesium';
import { APP_ENV, APP_URLS } from '@/src/app/config/env';
import {
  ENVIRONMENTAL_LAYERS_CATALOG,
  formatGibsDate,
} from '@/src/services/environmental/EnvironmentalService';
import type {
  BaseImageryId,
  EnvironmentalLayerId,
  ImageryLayerSpec,
} from '@/src/types/geospatial';

export const BASE_IMAGERY_CATALOG: ImageryLayerSpec[] = [
  {
    id: 'esri_world_imagery',
    name: 'Esri World Satellite Mosaic',
    shortLabel: 'Satellite',
    category: 'satellite',
    description:
      'High-resolution commercial & earth-observation composite mosaic (periodic updates, not live).',
    provider: 'Esri / Maxar / Earthstar Geographics',
    attribution: 'Tiles © Esri — Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community',
    updateFrequency: 'Periodic multi-year composite mosaic',
    resolutionNote: 'Up to ~0.3m–1m in major metro areas; 15m globally',
    maxZoom: 18,
    isLive: false,
  },
  {
    id: 'nasa_gibs_modis',
    name: 'NASA MODIS Terra True Color',
    shortLabel: 'NASA Daily',
    category: 'satellite',
    description:
      'Daily global true-color satellite reflectance showing cloud systems, dust plumes, and snow cover.',
    provider: 'NASA EOSDIS GIBS / MODIS Terra',
    attribution: 'Imagery provided by NASA Global Imagery Browse Services (GIBS)',
    updateFrequency: 'Daily global pass (displayed from 2 days prior)',
    resolutionNote: '250m spatial resolution (Zoom levels 0–9)',
    maxZoom: 9,
    isLive: false,
  },
  {
    id: 'osm_standard',
    name: 'OpenStreetMap Standard',
    shortLabel: 'Street Map',
    category: 'map',
    description: 'Community-maintained global vector-derived street, city, and boundary basemap.',
    provider: 'OpenStreetMap Foundation',
    attribution: '© OpenStreetMap contributors (ODbL)',
    updateFrequency: 'Continuously updated community map',
    resolutionNote: 'Street-level detail (Zoom levels 0–19)',
    maxZoom: 19,
    isLive: false,
  },
  {
    id: 'opentopomap',
    name: 'OpenTopoMap Contour Relief',
    shortLabel: 'Topographic',
    category: 'topography',
    description: 'Topographical contour lines, elevation shading, trails, and hydrography.',
    provider: 'OpenTopoMap / SRTM / OSM',
    attribution: 'Map data: © OpenStreetMap contributors, SRTM | Map style: © OpenTopoMap (CC-BY-SA)',
    updateFrequency: 'Periodic tile regeneration',
    resolutionNote: 'Regional topo detail up to Zoom level 17',
    maxZoom: 17,
    isLive: false,
  },
  {
    id: 'carto_dark',
    name: 'CARTO Dark Basemap',
    shortLabel: 'Dark Atlas',
    category: 'map',
    description: 'Minimal low-glare dark cartography designed to highlight earthquakes and data overlays.',
    provider: 'CARTO / OpenStreetMap',
    attribution: '© OpenStreetMap contributors © CARTO',
    updateFrequency: 'Periodic vector tile sync',
    resolutionNote: 'Global street & label clarity up to Zoom level 18',
    maxZoom: 18,
    isLive: false,
  },
  {
    id: 'nasa_viirs_night',
    name: 'NASA Nighttime City Lights',
    shortLabel: 'Night Lights',
    category: 'night',
    description: 'Global nocturnal artificial illumination composite revealing human settlement corridors.',
    provider: 'NASA Earth Observatory / NOAA VIIRS',
    attribution: 'NASA Earth Observatory / NOAA NGDC (VIIRS City Lights 2012)',
    updateFrequency: 'Historical 2012 global composite',
    resolutionNote: '500m global resolution (Zoom levels 0–8)',
    maxZoom: 8,
    isLive: false,
  },
  {
    id: 'cesium_ion_aerial',
    name: 'Cesium ion Sentinel-2 / Bing Aerial',
    shortLabel: 'Cesium ion',
    category: 'satellite',
    description: 'Licensed high-resolution imagery streamed via Cesium ion when token is configured.',
    provider: 'Cesium ion',
    attribution: '© Cesium ion / Sentinel-2 / Bing Maps',
    updateFrequency: 'Provider managed',
    resolutionNote: 'Requires VITE_CESIUM_ION_TOKEN',
    maxZoom: 19,
    requiresToken: 'cesium_ion',
    isLive: false,
  },
  {
    id: 'maptiler_satellite',
    name: 'MapTiler Satellite Mosaic',
    shortLabel: 'MapTiler Sat',
    category: 'satellite',
    description: 'Global cloudless satellite mosaic via MapTiler when API key is configured.',
    provider: 'MapTiler',
    attribution: '© MapTiler © OpenStreetMap contributors',
    updateFrequency: 'Provider managed',
    resolutionNote: 'Requires VITE_MAPTILER_KEY',
    maxZoom: 19,
    requiresToken: 'maptiler',
    isLive: false,
  },
];

export async function createBaseImageryProvider(id: BaseImageryId): Promise<ImageryProvider> {
  switch (id) {
    case 'nasa_gibs_modis': {
      const dateStr = formatGibsDate(2);
      return new WebMapTileServiceImageryProvider({
        url: `${APP_URLS.nasaGibsWmts3857}/MODIS_Terra_CorrectedReflectance_TrueColor/default/${dateStr}/GoogleMapsCompatible_Level9/{TileMatrix}/{TileRow}/{TileCol}.jpg`,
        layer: 'MODIS_Terra_CorrectedReflectance_TrueColor',
        style: 'default',
        format: 'image/jpeg',
        tileMatrixSetID: 'GoogleMapsCompatible_Level9',
        maximumLevel: 9,
        credit: new Credit('NASA EOSDIS GIBS'),
      });
    }

    case 'osm_standard':
      return new UrlTemplateImageryProvider({
        url: APP_URLS.osmTiles,
        maximumLevel: 19,
        credit: new Credit('© OpenStreetMap contributors'),
      });

    case 'opentopomap':
      return new UrlTemplateImageryProvider({
        url: APP_URLS.openTopoMapTiles,
        maximumLevel: 17,
        credit: new Credit('© OpenTopoMap (CC-BY-SA)'),
      });

    case 'carto_dark':
      return new UrlTemplateImageryProvider({
        url: APP_URLS.cartoDarkTiles,
        maximumLevel: 18,
        credit: new Credit('© OpenStreetMap contributors © CARTO'),
      });

    case 'nasa_viirs_night':
      return new WebMapTileServiceImageryProvider({
        url: `${APP_URLS.nasaGibsWmts3857}/VIIRS_CityLights_2012/default/GoogleMapsCompatible_Level8/{TileMatrix}/{TileRow}/{TileCol}.jpg`,
        layer: 'VIIRS_CityLights_2012',
        style: 'default',
        format: 'image/jpeg',
        tileMatrixSetID: 'GoogleMapsCompatible_Level8',
        maximumLevel: 8,
        credit: new Credit('NASA Earth Observatory / NOAA VIIRS'),
      });

    case 'cesium_ion_aerial':
      if (APP_ENV.VITE_CESIUM_ION_TOKEN.trim()) {
        return IonImageryProvider.fromAssetId(2);
      }
      return createBaseImageryProvider('esri_world_imagery');

    case 'maptiler_satellite':
      if (APP_ENV.VITE_MAPTILER_KEY.trim()) {
        return new UrlTemplateImageryProvider({
          url: `https://api.maptiler.com/tiles/satellite-v2/{z}/{x}/{y}.jpg?key=${encodeURIComponent(
            APP_ENV.VITE_MAPTILER_KEY.trim()
          )}`,
          maximumLevel: 19,
          credit: new Credit('© MapTiler'),
        });
      }
      return createBaseImageryProvider('esri_world_imagery');

    case 'esri_world_imagery':
    default:
      return new UrlTemplateImageryProvider({
        url: APP_URLS.esriWorldImagery,
        maximumLevel: 18,
        credit: new Credit('Esri, Maxar, Earthstar Geographics'),
      });
  }
}

export function createEnvironmentalImageryProvider(
  id: EnvironmentalLayerId,
  overrideDate?: string
): ImageryProvider | null {
  if (id === 'none') return null;
  const spec = ENVIRONMENTAL_LAYERS_CATALOG.find((item) => item.id === id);
  if (!spec || !spec.gibsLayerId || !spec.tileMatrixSet) return null;

  const dateStr = overrideDate || formatGibsDate(spec.lagDays);
  const ext = spec.format === 'image/jpeg' ? 'jpg' : 'png';

  return new WebMapTileServiceImageryProvider({
    url: `${APP_URLS.nasaGibsWmts3857}/${spec.gibsLayerId}/default/${dateStr}/${spec.tileMatrixSet}/{TileMatrix}/{TileRow}/{TileCol}.${ext}`,
    layer: spec.gibsLayerId,
    style: 'default',
    format: spec.format ?? 'image/png',
    tileMatrixSetID: spec.tileMatrixSet,
    maximumLevel: spec.maxLevel ?? 7,
    credit: new Credit(spec.attribution),
  });
}
