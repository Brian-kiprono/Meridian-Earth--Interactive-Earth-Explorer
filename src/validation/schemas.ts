import { z } from 'zod';

// Constants synchronized verbatim with firebase-blueprint.json & firestore.rules
export const FIREBASE_LIMITS = {
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  OPTIONAL_ID_PATTERN: /^[a-zA-Z0-9_-]*$/,
  MAX_ID_LENGTH: 128,
  MAX_DISPLAY_NAME_LENGTH: 120,
  MAX_COLLECTION_NAME_LENGTH: 100,
  MAX_COLLECTION_DESC_LENGTH: 500,
  MAX_PLACE_NAME_LENGTH: 160,
  MAX_PLACE_SUBTITLE_LENGTH: 240,
  MAX_CATEGORY_LENGTH: 64,
  MAX_COUNTRY_LENGTH: 120,
  MAX_NOTES_LENGTH: 1000,
  MAX_SOURCE_LENGTH: 120,
} as const;

export const SavedPlaceInputSchema = z.object({
  id: z.string().min(1).max(FIREBASE_LIMITS.MAX_ID_LENGTH).regex(FIREBASE_LIMITS.ID_PATTERN),
  name: z.string().trim().min(1).max(FIREBASE_LIMITS.MAX_PLACE_NAME_LENGTH),
  subtitle: z.string().trim().max(FIREBASE_LIMITS.MAX_PLACE_SUBTITLE_LENGTH).optional(),
  category: z.string().trim().min(1).max(FIREBASE_LIMITS.MAX_CATEGORY_LENGTH),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  elevationMeters: z.number().min(-12000).max(10000).optional(),
  country: z.string().trim().max(FIREBASE_LIMITS.MAX_COUNTRY_LENGTH).optional(),
  collectionId: z
    .string()
    .max(FIREBASE_LIMITS.MAX_ID_LENGTH)
    .regex(FIREBASE_LIMITS.OPTIONAL_ID_PATTERN),
  notes: z.string().trim().max(FIREBASE_LIMITS.MAX_NOTES_LENGTH),
  source: z.string().trim().min(1).max(FIREBASE_LIMITS.MAX_SOURCE_LENGTH),
});

export const PlaceCollectionInputSchema = z.object({
  id: z.string().min(1).max(FIREBASE_LIMITS.MAX_ID_LENGTH).regex(FIREBASE_LIMITS.ID_PATTERN),
  name: z.string().trim().min(1).max(FIREBASE_LIMITS.MAX_COLLECTION_NAME_LENGTH),
  description: z.string().trim().max(FIREBASE_LIMITS.MAX_COLLECTION_DESC_LENGTH),
  accentColor: z.enum(['cyan', 'emerald', 'amber', 'cobalt', 'slate']),
});

export const NominatimItemSchema = z.object({
  place_id: z.union([z.number(), z.string()]),
  display_name: z.string(),
  lat: z.string(),
  lon: z.string(),
  class: z.string().optional(),
  type: z.string().optional(),
  importance: z.number().optional(),
  boundingbox: z.array(z.string()).length(4).optional(),
  address: z
    .object({
      country: z.string().optional(),
      country_code: z.string().optional(),
      state: z.string().optional(),
      county: z.string().optional(),
      city: z.string().optional(),
      town: z.string().optional(),
      village: z.string().optional(),
    })
    .optional(),
});

export const OpenMeteoWeatherSchema = z.object({
  latitude: z.number(),
  longitude: z.number(),
  elevation: z.number().optional(),
  timezone: z.string().optional().default('UTC'),
  current: z.object({
    time: z.string(),
    temperature_2m: z.number(),
    apparent_temperature: z.number(),
    relative_humidity_2m: z.number(),
    precipitation: z.number(),
    cloud_cover: z.number(),
    wind_speed_10m: z.number(),
    wind_direction_10m: z.number(),
    weather_code: z.number(),
  }),
  daily: z
    .object({
      time: z.array(z.string()),
      weather_code: z.array(z.number()),
      temperature_2m_max: z.array(z.number()),
      temperature_2m_min: z.array(z.number()),
      precipitation_sum: z.array(z.number()),
      wind_speed_10m_max: z.array(z.number()),
    })
    .optional(),
});

export const OpenMeteoAirQualitySchema = z.object({
  latitude: z.number(),
  longitude: z.number(),
  current: z.object({
    time: z.string(),
    european_aqi: z.number().nullable().optional(),
    us_aqi: z.number().nullable().optional(),
    pm2_5: z.number().nullable().optional(),
    pm10: z.number().nullable().optional(),
    ozone: z.number().nullable().optional(),
    nitrogen_dioxide: z.number().nullable().optional(),
  }),
});

export const UsgsEarthquakeFeedSchema = z.object({
  features: z.array(
    z.object({
      id: z.string(),
      properties: z.object({
        mag: z.number().nullable(),
        place: z.string().nullable(),
        time: z.number(),
        url: z.string(),
        tsunami: z.number().optional(),
        alert: z.string().nullable().optional(),
        title: z.string(),
      }),
      geometry: z.object({
        coordinates: z.array(z.number()).min(2),
      }),
    })
  ),
});

export const NasaEonetFeedSchema = z.object({
  events: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      categories: z.array(
        z.object({
          id: z.string(),
          title: z.string(),
        })
      ),
      sources: z
        .array(
          z.object({
            id: z.string(),
            url: z.string().optional(),
          })
        )
        .optional(),
      geometry: z.array(
        z.object({
          date: z.string(),
          type: z.string(),
          coordinates: z.any(),
        })
      ),
    })
  ),
});

export const RestCountryItemSchema = z.object({
  cca2: z.string(),
  cca3: z.string(),
  name: z.object({
    common: z.string(),
    official: z.string(),
  }),
  capital: z.array(z.string()).optional(),
  region: z.string(),
  subregion: z.string().optional(),
  area: z.number().optional().default(0),
  population: z.number().optional().default(0),
  languages: z.record(z.string(), z.string()).optional(),
  currencies: z
    .record(
      z.string(),
      z.object({
        name: z.string(),
        symbol: z.string().optional(),
      })
    )
    .optional(),
  timezones: z.array(z.string()).optional(),
  latlng: z.array(z.number()).optional(),
  borders: z.array(z.string()).optional(),
  flags: z
    .object({
      svg: z.string().optional(),
      png: z.string().optional(),
    })
    .optional(),
  flag: z.string().optional(),
});
