import {
  Credit,
  Event,
  HeightmapTerrainData,
  TerrainProvider,
  WebMercatorTilingScheme,
  type TerrainData,
  type TilingScheme,
} from 'cesium';

const GRID_SIZE = 33; // 33x33 sampled vertices per terrain tile for smooth, fast rendering
const MAX_TERRARIUM_LEVEL = 13;
const TILE_CACHE_LIMIT = 180;

/**
 * Progressive 3D TerrainProvider backed by AWS Open Data / Mapzen Terrarium RGB elevation tiles.
 * Decodes elevation via: heightMeters = (R * 256 + G + B / 256) - 32768.
 * Provides real 3D mountains, valleys, and coastlines without requiring a paid token.
 */
export class TerrariumTerrainProvider {
  readonly tilingScheme: TilingScheme = new WebMercatorTilingScheme();
  readonly errorEvent = new Event();
  readonly credit = new Credit('Elevation: Mapzen / AWS Open Data Terrarium (SRTM, GMTED, NED)');
  readonly hasWaterMask = false;
  readonly hasVertexNormals = false;
  readonly availability = undefined;

  private readonly tileCache = new Map<string, HeightmapTerrainData>();
  private readonly emptyTile: HeightmapTerrainData;

  constructor() {
    this.emptyTile = new HeightmapTerrainData({
      buffer: new Float32Array(GRID_SIZE * GRID_SIZE),
      width: GRID_SIZE,
      height: GRID_SIZE,
    });
  }

  getLevelMaximumGeometricError(level: number): number {
    return TerrainProvider.getEstimatedLevelZeroGeometricErrorForAHeightmap(
      this.tilingScheme.ellipsoid,
      GRID_SIZE,
      this.tilingScheme.getNumberOfXTilesAtLevel(0)
    ) / (1 << level);
  }

  getTileDataAvailable(_x: number, _y: number, level: number): boolean {
    return level <= MAX_TERRARIUM_LEVEL;
  }

  loadTileDataAvailability(): Promise<void> | undefined {
    return undefined;
  }

  async requestTileGeometry(
    x: number,
    y: number,
    level: number
  ): Promise<TerrainData | undefined> {
    if (level > MAX_TERRARIUM_LEVEL) {
      return undefined;
    }

    const key = `${level}/${x}/${y}`;
    const cached = this.tileCache.get(key);
    if (cached) {
      return cached;
    }

    const url = `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${level}/${x}/${y}.png`;

    try {
      const response = await fetch(url, { mode: 'cors' });
      if (!response.ok) {
        return this.emptyTile;
      }

      const blob = await response.blob();
      const bitmap = await createImageBitmap(blob);

      const canvas = document.createElement('canvas');
      canvas.width = GRID_SIZE;
      canvas.height = GRID_SIZE;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) {
        bitmap.close();
        return this.emptyTile;
      }

      ctx.drawImage(bitmap, 0, 0, GRID_SIZE, GRID_SIZE);
      bitmap.close();

      const pixels = ctx.getImageData(0, 0, GRID_SIZE, GRID_SIZE).data;
      const heights = new Float32Array(GRID_SIZE * GRID_SIZE);

      for (let i = 0; i < heights.length; i++) {
        const idx = i * 4;
        const r = pixels[idx];
        const g = pixels[idx + 1];
        const b = pixels[idx + 2];
        const elevation = r * 256 + g + b / 256 - 32768;
        // Clamp extreme ocean bathymetry noise smoothly
        heights[i] = Number.isFinite(elevation) && elevation > -500 ? elevation : 0;
      }

      const terrainData = new HeightmapTerrainData({
        buffer: heights,
        width: GRID_SIZE,
        height: GRID_SIZE,
        childTileMask: level < MAX_TERRARIUM_LEVEL ? 15 : 0,
      });

      if (this.tileCache.size >= TILE_CACHE_LIMIT) {
        const oldestKey = this.tileCache.keys().next().value;
        if (oldestKey) this.tileCache.delete(oldestKey);
      }
      this.tileCache.set(key, terrainData);
      return terrainData;
    } catch {
      return this.emptyTile;
    }
  }
}
