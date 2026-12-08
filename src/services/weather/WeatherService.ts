import { APP_URLS } from '@/src/app/config/env';
import type { WeatherReport } from '@/src/types/geospatial';
import { fetchJsonWithCache } from '@/src/utils/network';
import { OpenMeteoWeatherSchema } from '@/src/validation/schemas';

export interface WeatherService {
  getWeather(latitude: number, longitude: number, signal?: AbortSignal): Promise<WeatherReport>;
}

const WMO_CODES: Record<number, string> = {
  0: 'Clear sky',
  1: 'Mainly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Fog',
  48: 'Depositing rime fog',
  51: 'Light drizzle',
  53: 'Moderate drizzle',
  55: 'Dense drizzle',
  61: 'Slight rain',
  63: 'Moderate rain',
  65: 'Heavy rain',
  71: 'Slight snowfall',
  73: 'Moderate snowfall',
  75: 'Heavy snowfall',
  80: 'Rain showers',
  81: 'Moderate rain showers',
  82: 'Violent rain showers',
  95: 'Thunderstorm',
  96: 'Thunderstorm with hail',
  99: 'Severe thunderstorm with hail',
};

export function describeWeatherCode(code: number): string {
  return WMO_CODES[code] ?? `Weather code ${code}`;
}

export class OpenMeteoWeatherAdapter implements WeatherService {
  async getWeather(
    latitude: number,
    longitude: number,
    signal?: AbortSignal
  ): Promise<WeatherReport> {
    const url =
      `${APP_URLS.openMeteoForecast}?latitude=${latitude.toFixed(4)}&longitude=${longitude.toFixed(
        4
      )}&current=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,cloud_cover,wind_speed_10m,wind_direction_10m,weather_code` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max&timezone=auto&forecast_days=5`;

    const raw = await fetchJsonWithCache<unknown>(url, {
      ttlMs: 5 * 60_000,
      timeoutMs: 9_000,
      signal,
    });

    const parsed = OpenMeteoWeatherSchema.safeParse(raw);
    if (!parsed.success) {
      throw new Error('Malformed weather payload received from Open-Meteo.');
    }

    const d = parsed.data;
    const daily = d.daily
      ? d.daily.time.map((date, idx) => ({
          date,
          weatherCode: d.daily!.weather_code[idx] ?? 0,
          tempMaxC: d.daily!.temperature_2m_max[idx] ?? 0,
          tempMinC: d.daily!.temperature_2m_min[idx] ?? 0,
          precipitationMm: d.daily!.precipitation_sum[idx] ?? 0,
          windMaxKmh: d.daily!.wind_speed_10m_max[idx] ?? 0,
        }))
      : [];

    return {
      latitude: d.latitude,
      longitude: d.longitude,
      elevationMeters: d.elevation,
      observedAt: d.current.time,
      timezone: d.timezone,
      temperatureC: d.current.temperature_2m,
      feelsLikeC: d.current.apparent_temperature,
      humidityPercent: d.current.relative_humidity_2m,
      windSpeedKmh: d.current.wind_speed_10m,
      windDirectionDeg: d.current.wind_direction_10m,
      precipitationMm: d.current.precipitation,
      cloudCoverPercent: d.current.cloud_cover,
      weatherCode: d.current.weather_code,
      conditionLabel: describeWeatherCode(d.current.weather_code),
      daily,
      source: 'Open-Meteo Weather Forecast API',
      attribution: 'Weather data by Open-Meteo.com (CC BY 4.0)',
      dataStatus: 'modeled',
    };
  }
}

export const weatherService: WeatherService = new OpenMeteoWeatherAdapter();
