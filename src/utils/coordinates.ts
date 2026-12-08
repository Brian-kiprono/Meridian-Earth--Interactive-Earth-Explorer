import { area as turfArea, distance as turfDistance, length as turfLength, lineString, polygon } from '@turf/turf';
import type { CoordinateFormat, Coordinates, MeasurementPoint, UnitSystem } from '@/src/types/geospatial';

export function isValidLatitude(lat: number): boolean {
  return Number.isFinite(lat) && lat >= -90 && lat <= 90;
}

export function isValidLongitude(lng: number): boolean {
  return Number.isFinite(lng) && lng >= -180 && lng <= 180;
}

export function normalizeLongitude(lng: number): number {
  if (!Number.isFinite(lng)) return 0;
  return ((((lng + 180) % 360) + 360) % 360) - 180;
}

/**
 * Parses coordinate strings in decimal degrees (-1.2921, 36.8219),
 * cardinal suffix (1.2921 S, 36.8219 E), or DMS (1°17'31"S 36°49'19"E).
 */
export function parseCoordinateInput(raw: string): Coordinates | null {
  const input = raw.trim();
  if (!input) return null;

  // 1. DMS pattern: e.g. 1°17'31.5"S, 36°49'19"E
  const dmsRegex =
    /^(\d{1,2})°\s*(\d{1,2})['′]\s*(\d{1,2}(?:\.\d+)?)["″]?\s*([NSns])\s*[,;\s]+\s*(\d{1,3})°\s*(\d{1,2})['′]\s*(\d{1,2}(?:\.\d+)?)["″]?\s*([EWew])$/;
  const dmsMatch = input.match(dmsRegex);
  if (dmsMatch) {
    const latD = Number(dmsMatch[1]);
    const latM = Number(dmsMatch[2]);
    const latS = Number(dmsMatch[3]);
    const latHem = dmsMatch[4].toUpperCase();
    const lngD = Number(dmsMatch[5]);
    const lngM = Number(dmsMatch[6]);
    const lngS = Number(dmsMatch[7]);
    const lngHem = dmsMatch[8].toUpperCase();

    if (latM < 60 && latS < 60 && lngM < 60 && lngS < 60) {
      let lat = latD + latM / 60 + latS / 3600;
      let lng = lngD + lngM / 60 + lngS / 3600;
      if (latHem === 'S') lat = -lat;
      if (lngHem === 'W') lng = -lng;
      if (isValidLatitude(lat) && isValidLongitude(lng)) {
        return { latitude: Number(lat.toFixed(6)), longitude: Number(lng.toFixed(6)) };
      }
    }
  }

  // 2. Decimal with optional N/S/E/W cardinal indicators
  const cardinalRegex =
    /^([+-]?\d{1,2}(?:\.\d+)?)\s*°?\s*([NSns])?\s*[,;\s]+\s*([+-]?\d{1,3}(?:\.\d+)?)\s*°?\s*([EWew])?$/;
  const decMatch = input.match(cardinalRegex);
  if (decMatch) {
    let lat = Number(decMatch[1]);
    const latDir = decMatch[2]?.toUpperCase();
    let lng = Number(decMatch[3]);
    const lngDir = decMatch[4]?.toUpperCase();

    if (latDir === 'S') lat = -Math.abs(lat);
    if (latDir === 'N') lat = Math.abs(lat);
    if (lngDir === 'W') lng = -Math.abs(lng);
    if (lngDir === 'E') lng = Math.abs(lng);

    if (isValidLatitude(lat) && isValidLongitude(lng)) {
      return { latitude: lat, longitude: lng };
    }
  }

  return null;
}

export function toDms(value: number, isLat: boolean): string {
  const abs = Math.abs(value);
  const degrees = Math.floor(abs);
  const minutesFloat = (abs - degrees) * 60;
  const minutes = Math.floor(minutesFloat);
  const seconds = ((minutesFloat - minutes) * 60).toFixed(1);
  const dir = isLat ? (value >= 0 ? 'N' : 'S') : value >= 0 ? 'E' : 'W';
  return `${degrees}°${String(minutes).padStart(2, '0')}'${String(seconds).padStart(4, '0')}"${dir}`;
}

export function formatCoordinatePair(
  lat: number,
  lng: number,
  format: CoordinateFormat = 'decimal'
): string {
  if (!isValidLatitude(lat) || !isValidLongitude(lng)) return 'Invalid coordinates';
  if (format === 'dms') {
    return `${toDms(lat, true)}  ${toDms(lng, false)}`;
  }
  const latLabel = `${Math.abs(lat).toFixed(4)}° ${lat >= 0 ? 'N' : 'S'}`;
  const lngLabel = `${Math.abs(lng).toFixed(4)}° ${lng >= 0 ? 'E' : 'W'}`;
  return `${latLabel}, ${lngLabel}`;
}

export function calculateGeodesicPathKm(points: MeasurementPoint[]): number {
  if (points.length < 2) return 0;
  const line = lineString(points.map((p) => [p.longitude, p.latitude]));
  return turfLength(line, { units: 'kilometers' });
}

export function calculateSegmentKm(a: MeasurementPoint, b: MeasurementPoint): number {
  return turfDistance([a.longitude, a.latitude], [b.longitude, b.latitude], {
    units: 'kilometers',
  });
}

export function calculateGeodesicAreaKm2(points: MeasurementPoint[]): number {
  if (points.length < 3) return 0;
  const ring = points.map((p) => [p.longitude, p.latitude]);
  const first = ring[0];
  const last = ring[ring.length - 1];
  if (first[0] !== last[0] || first[1] !== last[1]) {
    ring.push([...first]);
  }
  const poly = polygon([ring]);
  return turfArea(poly) / 1_000_000;
}

export function formatDistance(km: number, unitSystem: UnitSystem): string {
  if (unitSystem === 'imperial') {
    const miles = km * 0.621371;
    if (miles < 0.2) {
      return `${Math.round(miles * 5280).toLocaleString()} ft`;
    }
    return `${miles >= 100 ? miles.toFixed(1) : miles.toFixed(2)} mi`;
  }
  if (km < 1) {
    return `${Math.round(km * 1000).toLocaleString()} m`;
  }
  return `${km >= 100 ? km.toFixed(1) : km.toFixed(2)} km`;
}

export function formatArea(km2: number, unitSystem: UnitSystem): string {
  if (unitSystem === 'imperial') {
    const sqMiles = km2 * 0.386102;
    return `${sqMiles >= 100 ? sqMiles.toFixed(1) : sqMiles.toFixed(2)} mi²`;
  }
  if (km2 < 0.1) {
    const hectares = km2 * 100;
    return `${hectares.toFixed(2)} ha`;
  }
  return `${km2 >= 100 ? km2.toFixed(1) : km2.toFixed(2)} km²`;
}

export function formatElevation(meters: number | undefined, unitSystem: UnitSystem): string {
  if (meters === undefined || !Number.isFinite(meters)) return 'Unavailable';
  if (unitSystem === 'imperial') {
    return `${Math.round(meters * 3.28084).toLocaleString()} ft`;
  }
  return `${Math.round(meters).toLocaleString()} m`;
}

export function isSafeExternalUrl(rawUrl: string | undefined): boolean {
  if (!rawUrl) return false;
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function createSafeId(prefix = 'id'): string {
  const random = Math.random().toString(36).slice(2, 10);
  const stamp = Date.now().toString(36);
  return `${prefix}_${stamp}_${random}`.replace(/[^a-zA-Z0-9_-]/g, '');
}
