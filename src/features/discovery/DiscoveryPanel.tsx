import React, { useMemo, useState } from 'react';
import { Globe2, Landmark, MapPin, Mountain, Search } from 'lucide-react';
import { formatNumber } from '@/src/app/config/i18n';
import { CONTINENTS } from '@/src/data/countries/continents';
import { useExplorerStore } from '@/src/stores/useExplorerStore';
import type { ContinentName, CountryInfo, LandmarkItem } from '@/src/types/geospatial';
import { formatCoordinatePair, formatElevation } from '@/src/utils/coordinates';

type DiscoverySubTab = 'continents' | 'countries' | 'landmarks';

export const DiscoveryPanel: React.FC = () => {
  const [subTab, setSubTab] = useState<DiscoverySubTab>('continents');
  const [selectedContinent, setSelectedContinent] = useState<ContinentName | 'All'>('All');
  const [countrySearch, setCountrySearch] = useState('');
  const [landmarkCategory, setLandmarkCategory] = useState<string>('all');

  const countries = useExplorerStore((s) => s.countries);
  const countriesLoading = useExplorerStore((s) => s.countriesLoading);
  const selectedCountry = useExplorerStore((s) => s.selectedCountry);
  const landmarks = useExplorerStore((s) => s.landmarks);
  const preferences = useExplorerStore((s) => s.preferences);

  const requestFlyTo = useExplorerStore((s) => s.requestFlyTo);
  const setSelectedCountry = useExplorerStore((s) => s.setSelectedCountry);
  const setSelectedLocation = useExplorerStore((s) => s.setSelectedLocation);

  const filteredCountries = useMemo(() => {
    const q = countrySearch.trim().toLowerCase();
    return countries.filter((c) => {
      if (selectedContinent !== 'All' && c.continent !== selectedContinent) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.capital.toLowerCase().includes(q) ||
        c.cca3.toLowerCase().includes(q)
      );
    });
  }, [countries, selectedContinent, countrySearch]);

  const filteredLandmarks = useMemo(() => {
    return landmarks.filter((lm) => {
      if (selectedContinent !== 'All' && lm.continent !== selectedContinent) return false;
      if (landmarkCategory !== 'all' && lm.category !== landmarkCategory) return false;
      return true;
    });
  }, [landmarks, selectedContinent, landmarkCategory]);

  const handleFocusContinent = (continentName: ContinentName) => {
    const meta = CONTINENTS.find((c) => c.name === continentName);
    if (!meta) return;
    setSelectedContinent(continentName);
    requestFlyTo({
      latitude: meta.latitude,
      longitude: meta.longitude,
      heightMeters: meta.cameraHeightMeters,
      pitchDeg: -88,
    });
  };

  const handleSelectCountry = (country: CountryInfo) => {
    setSelectedCountry(country);
    const height = Math.min(Math.max(Math.sqrt(country.areaKm2 || 200_000) * 3_500, 450_000), 4_500_000);
    requestFlyTo({
      latitude: country.latitude,
      longitude: country.longitude,
      heightMeters: height,
      pitchDeg: -85,
    });
    setSelectedLocation({
      id: `country_${country.cca3}`,
      name: country.name,
      subtitle: `${country.officialName} · ${country.subregion}`,
      category: 'country',
      latitude: country.latitude,
      longitude: country.longitude,
      country: country.name,
      countryCode: country.cca2,
      population: country.population,
      timezone: country.timezones[0],
      description: `Capital: ${country.capital}. Area: ${formatNumber(
        country.areaKm2
      )} km². Languages: ${country.languages.join(', ') || 'N/A'}. Currencies: ${
        country.currencies.join(', ') || 'N/A'
      }.`,
      thumbnailUrl: country.flagSvg,
      source: country.source,
      attribution: country.source,
      retrievedAt: new Date().toISOString(),
    });
  };

  const handleSelectLandmark = (lm: LandmarkItem) => {
    requestFlyTo({
      latitude: lm.latitude,
      longitude: lm.longitude,
      heightMeters: 42_000,
      pitchDeg: -55,
    });
    setSelectedLocation({
      id: lm.id,
      name: lm.name,
      subtitle: `${lm.country} · ${lm.continent}`,
      category: lm.category,
      latitude: lm.latitude,
      longitude: lm.longitude,
      elevationMeters: lm.elevationMeters,
      country: lm.country,
      description: lm.summary,
      wikipediaUrl: lm.wikipediaTitle
        ? `https://en.wikipedia.org/wiki/${lm.wikipediaTitle}`
        : undefined,
      source: lm.source,
      attribution: lm.source,
      retrievedAt: new Date().toISOString(),
    });
  };

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-slate-800 p-4">
        <h2 className="text-sm font-semibold text-slate-100">Geographical Discovery</h2>
        <p className="mt-1 text-xs text-slate-400">
          Browse continents, sovereign nations, and natural landmarks.
        </p>

        <div className="mt-3 grid grid-cols-3 gap-1 rounded-lg bg-[#07090E] p-1 border border-slate-800">
          {(
            [
              { id: 'continents', label: 'Continents', icon: Globe2 },
              { id: 'countries', label: 'Countries', icon: MapPin },
              { id: 'landmarks', label: 'Landmarks', icon: Mountain },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubTab(tab.id)}
                className={`flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3 meridian-scroll">
        {subTab === 'continents' && (
          <div className="space-y-2.5">
            {CONTINENTS.map((cont) => {
              const count = countries.filter((c) => c.continent === cont.name).length;
              const isSelected = selectedContinent === cont.name;
              return (
                <button
                  key={cont.name}
                  type="button"
                  onClick={() => handleFocusContinent(cont.name)}
                  className={`w-full rounded-xl border p-3.5 text-left transition-colors ${
                    isSelected
                      ? 'border-cyan-500/50 bg-cyan-500/10'
                      : 'border-slate-800 bg-[#111827]/70 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-100">{cont.name}</span>
                    <span className="font-mono text-xs text-slate-400 tabular-nums">
                      {formatNumber(cont.areaKm2)} km²
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">
                    {cont.description}
                  </p>
                  <div className="mt-2 flex items-center gap-2 text-[11px] text-slate-500">
                    <span>{count > 0 ? `${count} indexed nations` : 'Polar region'}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {landmarks.filter((l) => l.continent === cont.name).length} featured landmarks
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {subTab === 'countries' && (
          <div className="space-y-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-500" />
              <input
                type="search"
                value={countrySearch}
                onChange={(e) => setCountrySearch(e.target.value)}
                placeholder="Filter by country, capital, or ISO code..."
                aria-label="Filter countries"
                className="h-9 w-full rounded-lg border border-slate-800 bg-[#07090E] pl-8 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-between gap-2">
              <select
                value={selectedContinent}
                onChange={(e) => setSelectedContinent(e.target.value as ContinentName | 'All')}
                aria-label="Filter by continent"
                className="h-8 rounded-lg border border-slate-800 bg-[#07090E] px-2.5 text-xs text-slate-200 focus:border-cyan-500 focus:outline-none"
              >
                <option value="All">All Continents</option>
                {CONTINENTS.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
              <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                {countriesLoading ? 'Loading...' : `${filteredCountries.length} nations`}
              </span>
            </div>

            {selectedCountry && (
              <div className="rounded-xl border border-cyan-500/40 bg-[#111827] p-3 text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-cyan-300">
                    Highlighted: {selectedCountry.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedCountry(null)}
                    className="text-slate-400 hover:text-slate-200"
                  >
                    Clear highlight
                  </button>
                </div>
                <p className="text-slate-400">
                  Capital: {selectedCountry.capital} · Pop:{' '}
                  <span className="font-mono tabular-nums">
                    {formatNumber(selectedCountry.population)}
                  </span>
                </p>
                {selectedCountry.borders.length > 0 && (
                  <p className="text-slate-400">
                    Neighbors: {selectedCountry.borders.join(', ')}
                  </p>
                )}
              </div>
            )}

            <div className="space-y-1.5">
              {filteredCountries.map((country) => (
                <button
                  key={country.cca3}
                  type="button"
                  onClick={() => handleSelectCountry(country)}
                  className={`flex w-full items-center gap-3 rounded-lg border p-2.5 text-left transition-colors ${
                    selectedCountry?.cca3 === country.cca3
                      ? 'border-cyan-500/50 bg-cyan-500/10'
                      : 'border-slate-800/80 bg-[#111827]/60 hover:border-slate-700'
                  }`}
                >
                  {country.flagSvg ? (
                    <img
                      src={country.flagSvg}
                      alt={`${country.name} flag`}
                      referrerPolicy="no-referrer"
                      className="h-5 w-8 shrink-0 rounded object-cover border border-slate-700"
                    />
                  ) : (
                    <span className="w-7 text-center text-base">{country.flagEmoji || '🏳️'}</span>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-semibold text-slate-100">
                        {country.name}
                      </span>
                      <span className="font-mono text-[11px] text-slate-500">{country.cca3}</span>
                    </div>
                    <div className="mt-0.5 truncate text-[11px] text-slate-400">
                      {country.capital} · {country.subregion}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {subTab === 'landmarks' && (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <select
                value={landmarkCategory}
                onChange={(e) => setLandmarkCategory(e.target.value)}
                aria-label="Filter landmark category"
                className="h-8 flex-1 rounded-lg border border-slate-800 bg-[#07090E] px-2.5 text-xs text-slate-200 focus:border-cyan-500 focus:outline-none"
              >
                <option value="all">All Categories</option>
                <option value="mountain">Mountains</option>
                <option value="national_park">National Parks</option>
                <option value="waterfall">Waterfalls</option>
                <option value="monument">Historical Monuments</option>
                <option value="river">Rivers & Deltas</option>
                <option value="lake">Lakes</option>
                <option value="island">Islands</option>
                <option value="landmark">Geological & Landmarks</option>
              </select>
              <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                {filteredLandmarks.length}
              </span>
            </div>

            <div className="space-y-2">
              {filteredLandmarks.map((lm) => (
                <button
                  key={lm.id}
                  type="button"
                  onClick={() => handleSelectLandmark(lm)}
                  className="w-full rounded-xl border border-slate-800 bg-[#111827]/70 p-3 text-left transition-colors hover:border-cyan-500/40"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-100">{lm.name}</span>
                    <Landmark className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
                  </div>
                  <div className="mt-1 text-[11px] text-slate-400">
                    {lm.country} · <span className="capitalize">{lm.category.replace('_', ' ')}</span>
                    {lm.elevationMeters !== undefined && (
                      <> · {formatElevation(lm.elevationMeters, preferences.unitSystem)}</>
                    )}
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-xs text-slate-300 leading-relaxed">
                    {lm.summary}
                  </p>
                  <div className="mt-2 font-mono text-[11px] text-slate-500 tabular-nums">
                    {formatCoordinatePair(lm.latitude, lm.longitude, preferences.coordinateFormat)}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
