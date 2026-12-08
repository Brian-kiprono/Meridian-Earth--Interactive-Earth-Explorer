import {
  CesiumTerrainProvider,
  EllipsoidTerrainProvider,
  Ion,
  type TerrainProvider,
} from 'cesium';
import { APP_ENV } from '@/src/app/config/env';
import { TerrariumTerrainProvider } from '@/src/services/terrain/TerrariumTerrainProvider';
import type { TerrainModeId, TerrainProviderSpec } from '@/src/types/geospatial';

export const TERRAIN_PROVIDERS_CATALOG: TerrainProviderSpec[] = [
  {
    id: 'aws_terrarium',
    name: 'Open Global 3D Elevation (Terrarium)',
    provider: 'AWS Open Data / Mapzen Terrarium',
    attribution: 'SRTM, GMTED2010, NED via AWS Public Dataset',
    resolutionNote: 'Progressive global heightmap elevation (Zoom 0–13, no key required)',
  },
  {
    id: 'ellipsoid',
    name: 'Smooth WGS84 Ellipsoid (Flat)',
    provider: 'Cesium WGS84 Reference Ellipsoid',
    attribution: 'WGS84 Mathematical Geoid Reference',
    resolutionNote: 'Zero network overhead; ideal for low-bandwidth or pure thematic views',
  },
  {
    id: 'cesium_world_terrain',
    name: 'Cesium World Terrain (High-Res Mesh)',
    provider: 'Cesium ion',
    attribution: '© Cesium ion World Terrain',
    resolutionNote: 'High-resolution quantized mesh; requires VITE_CESIUM_ION_TOKEN',
    requiresToken: 'cesium_ion',
  },
  {
    id: 'maptiler_terrain',
    name: 'MapTiler Quantized-Mesh Terrain',
    provider: 'MapTiler',
    attribution: '© MapTiler Terrain RGB / Quantized Mesh',
    resolutionNote: 'High-resolution quantized mesh; requires VITE_MAPTILER_KEY',
    requiresToken: 'maptiler',
  },
];

export async function createTerrainProvider(mode: TerrainModeId): Promise<TerrainProvider> {
  if (mode === 'cesium_world_terrain' && APP_ENV.VITE_CESIUM_ION_TOKEN.trim()) {
    Ion.defaultAccessToken = APP_ENV.VITE_CESIUM_ION_TOKEN.trim();
    return CesiumTerrainProvider.fromIonAssetId(1, {
      requestVertexNormals: true,
    });
  }

  if (mode === 'maptiler_terrain' && APP_ENV.VITE_MAPTILER_KEY.trim()) {
    return CesiumTerrainProvider.fromUrl(
      `https://api.maptiler.com/tiles/terrain-quantized-mesh-v2/tiles.json?key=${encodeURIComponent(
        APP_ENV.VITE_MAPTILER_KEY.trim()
      )}`,
      { requestVertexNormals: true }
    );
  }

  if (mode === 'aws_terrarium') {
    return new TerrariumTerrainProvider() as unknown as TerrainProvider;
  }

  return new EllipsoidTerrainProvider();
}
