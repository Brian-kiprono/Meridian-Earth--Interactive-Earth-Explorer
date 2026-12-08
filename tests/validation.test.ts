import { describe, expect, it } from 'vitest';
import {
  OpenMeteoWeatherSchema,
  PlaceCollectionInputSchema,
  SavedPlaceInputSchema,
  UsgsEarthquakeFeedSchema,
} from '@/src/validation/schemas';

describe('Schema Validation & Data Integrity', () => {
  it('accepts valid saved place matching firebase-blueprint limits', () => {
    const res = SavedPlaceInputSchema.safeParse({
      id: 'place_mount_kenya',
      name: 'Mount Kenya',
      subtitle: 'Central Highlands, Kenya',
      category: 'mountain',
      latitude: -0.1521,
      longitude: 37.3084,
      elevationMeters: 5199,
      country: 'Kenya',
      collectionId: 'col_example_wonders',
      notes: 'Batian Peak glaciated summit.',
      source: 'Curated World Reference Gazetteer',
    });
    expect(res.success).toBe(true);
  });

  it('rejects invalid coordinates, path-poisoning IDs, and oversized notes', () => {
    const badId = SavedPlaceInputSchema.safeParse({
      id: '../bad/id$',
      name: 'Test',
      category: 'place',
      latitude: 0,
      longitude: 0,
      collectionId: '',
      notes: '',
      source: 'test',
    });
    expect(badId.success).toBe(false);

    const badLat = SavedPlaceInputSchema.safeParse({
      id: 'valid_1',
      name: 'Test',
      category: 'place',
      latitude: 120,
      longitude: 0,
      collectionId: '',
      notes: '',
      source: 'test',
    });
    expect(badLat.success).toBe(false);

    const hugeNotes = SavedPlaceInputSchema.safeParse({
      id: 'valid_2',
      name: 'Test',
      category: 'place',
      latitude: 10,
      longitude: 10,
      collectionId: '',
      notes: 'a'.repeat(1200),
      source: 'test',
    });
    expect(hugeNotes.success).toBe(false);
  });

  it('validates collection accents and lengths', () => {
    const ok = PlaceCollectionInputSchema.safeParse({
      id: 'col_1',
      name: 'Rift Valley Sites',
      description: 'Volcanic lakes and escarpments',
      accentColor: 'cyan',
    });
    expect(ok.success).toBe(true);
  });

  it('validates external Open-Meteo and USGS API payloads', () => {
    const weather = OpenMeteoWeatherSchema.safeParse({
      latitude: -1.25,
      longitude: 36.8,
      elevation: 1680,
      timezone: 'Africa/Nairobi',
      current: {
        time: '2026-12-08T12:00',
        temperature_2m: 23.4,
        apparent_temperature: 22.9,
        relative_humidity_2m: 54,
        precipitation: 0,
        cloud_cover: 20,
        wind_speed_10m: 14.2,
        wind_direction_10m: 95,
        weather_code: 1,
      },
    });
    expect(weather.success).toBe(true);

    const quakes = UsgsEarthquakeFeedSchema.safeParse({
      features: [
        {
          id: 'us7000abc',
          properties: {
            mag: 5.2,
            place: '12 km NE of Example Ridge',
            time: 1700000000000,
            url: 'https://earthquake.usgs.gov/earthquakes/eventpage/us7000abc',
            tsunami: 0,
            alert: null,
            title: 'M 5.2 - 12 km NE of Example Ridge',
          },
          geometry: {
            coordinates: [36.1, -1.2, 10.0],
          },
        },
      ],
    });
    expect(quakes.success).toBe(true);
  });
});
