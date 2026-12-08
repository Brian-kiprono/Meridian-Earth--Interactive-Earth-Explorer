import { describe, expect, it } from 'vitest';
import {
  calculateGeodesicAreaKm2,
  calculateGeodesicPathKm,
  formatArea,
  formatCoordinatePair,
  formatDistance,
  isSafeExternalUrl,
  normalizeLongitude,
  parseCoordinateInput,
} from '@/src/utils/coordinates';

describe('Coordinate Parsing & Formatting', () => {
  it('parses decimal coordinate pairs accurately', () => {
    const res = parseCoordinateInput('-1.2921, 36.8219');
    expect(res).toEqual({ latitude: -1.2921, longitude: 36.8219 });
  });

  it('parses cardinal N/S/E/W coordinates', () => {
    const res = parseCoordinateInput('27.9881 N, 86.9250 E');
    expect(res).toEqual({ latitude: 27.9881, longitude: 86.925 });

    const southWest = parseCoordinateInput('33.8688 S, 151.2093 W');
    expect(southWest).toEqual({ latitude: -33.8688, longitude: -151.2093 });
  });

  it('parses DMS coordinate strings', () => {
    const res = parseCoordinateInput('1°17\'31"S 36°49\'19"E');
    expect(res).not.toBeNull();
    expect(res!.latitude).toBeCloseTo(-1.29194, 3);
    expect(res!.longitude).toBeCloseTo(36.82194, 3);
  });

  it('rejects out-of-bounds latitudes and longitudes', () => {
    expect(parseCoordinateInput('95.0, 10.0')).toBeNull();
    expect(parseCoordinateInput('10.0, 195.0')).toBeNull();
    expect(parseCoordinateInput('Nairobi, Kenya')).toBeNull();
  });

  it('normalizes wrapped longitudes into [-180, 180)', () => {
    expect(normalizeLongitude(190)).toBe(-170);
    expect(normalizeLongitude(-190)).toBe(170);
    expect(normalizeLongitude(36.8)).toBeCloseTo(36.8, 5);
  });

  it('formats decimal and DMS coordinate labels cleanly', () => {
    expect(formatCoordinatePair(-1.2921, 36.8219, 'decimal')).toBe('1.2921° S, 36.8219° E');
    expect(formatCoordinatePair(-1.2921, 36.8219, 'dms')).toContain('S');
  });
});

describe('Geodesic Calculations & Unit Formatting', () => {
  it('computes realistic geodesic distance between Nairobi and Mombasa', () => {
    const km = calculateGeodesicPathKm([
      { id: '1', latitude: -1.2921, longitude: 36.8219 },
      { id: '2', latitude: -4.0435, longitude: 39.6682 },
    ]);
    // True great-circle distance is ~440 km
    expect(km).toBeGreaterThan(430);
    expect(km).toBeLessThan(455);
  });

  it('computes realistic geodesic polygon area', () => {
    const areaKm2 = calculateGeodesicAreaKm2([
      { id: '1', latitude: 0, longitude: 0 },
      { id: '2', latitude: 0, longitude: 1 },
      { id: '3', latitude: 1, longitude: 1 },
      { id: '4', latitude: 1, longitude: 0 },
    ]);
    // 1x1 degree square near the equator is ~12,308 km^2
    expect(areaKm2).toBeGreaterThan(12_000);
    expect(areaKm2).toBeLessThan(12_600);
  });

  it('formats metric and imperial distances and areas', () => {
    expect(formatDistance(0.45, 'metric')).toBe('450 m');
    expect(formatDistance(12.345, 'metric')).toBe('12.35 km');
    expect(formatDistance(10, 'imperial')).toBe('6.21 mi');
    expect(formatArea(25.5, 'metric')).toBe('25.50 km²');
  });

  it('blocks unsafe javascript: and data: URLs', () => {
    expect(isSafeExternalUrl('https://en.wikipedia.org/wiki/Mount_Kenya')).toBe(true);
    expect(isSafeExternalUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeExternalUrl('data:text/html,<script>alert(1)</script>')).toBe(false);
  });
});
