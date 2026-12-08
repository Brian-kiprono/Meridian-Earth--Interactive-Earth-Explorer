import { z } from 'zod';
import { APP_URLS } from '@/src/app/config/env';
import { OFFLINE_FALLBACK_COUNTRIES } from '@/src/data/countries/continents';
import type { ContinentName, CountryInfo } from '@/src/types/geospatial';
import { fetchJsonWithCache } from '@/src/utils/network';
import { RestCountryItemSchema } from '@/src/validation/schemas';

function mapToContinent(region: string, subregion?: string): ContinentName {
  if (region === 'Africa') return 'Africa';
  if (region === 'Asia') return 'Asia';
  if (region === 'Europe') return 'Europe';
  if (region === 'Oceania') return 'Oceania';
  if (region === 'Antarctic') return 'Antarctica';
  if (region === 'Americas') {
    if (subregion === 'South America') return 'South America';
    return 'North America';
  }
  return 'Africa';
}

export async function fetchAllCountries(signal?: AbortSignal): Promise<CountryInfo[]> {
  try {
    const raw = await fetchJsonWithCache<unknown>(APP_URLS.restCountriesAll, {
      ttlMs: 24 * 60 * 60_000,
      timeoutMs: 12_000,
      signal,
    });

    const parsed = z.array(RestCountryItemSchema).safeParse(raw);
    if (!parsed.success) {
      return OFFLINE_FALLBACK_COUNTRIES;
    }

    return parsed.data
      .map((c): CountryInfo => {
        const currencies = c.currencies
          ? Object.entries(c.currencies).map(([code, val]) =>
              val.symbol ? `${val.name} (${code}, ${val.symbol})` : `${val.name} (${code})`
            )
          : [];
        const languages = c.languages ? Object.values(c.languages) : [];

        return {
          cca2: c.cca2,
          cca3: c.cca3,
          name: c.name.common,
          officialName: c.name.official,
          capital: c.capital?.[0] ?? 'N/A',
          region: c.region,
          subregion: c.subregion ?? c.region,
          continent: mapToContinent(c.region, c.subregion),
          areaKm2: c.area ?? 0,
          population: c.population ?? 0,
          languages,
          currencies,
          timezones: c.timezones ?? [],
          latitude: c.latlng?.[0] ?? 0,
          longitude: c.latlng?.[1] ?? 0,
          borders: c.borders ?? [],
          flagSvg: c.flags?.svg || c.flags?.png,
          flagEmoji: c.flag,
          source: 'REST Countries v3.1',
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  } catch {
    return OFFLINE_FALLBACK_COUNTRIES;
  }
}
