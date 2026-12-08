export type LocaleCode = 'en';

export const UI_COPY = {
  brandName: 'Meridian Earth',
  tagline: 'Planetary Exploration & Environmental Intelligence',
  nav: {
    explore: 'Explore',
    discover: 'Discover',
    layers: 'Layers',
    environment: 'Environment',
    collections: 'Collections',
    settings: 'Settings',
  },
  search: {
    placeholder: 'Search places, landmarks, or coordinates (e.g. -1.2921, 36.8219)',
    recentHeading: 'Recent searches',
    noResults: 'No matching geographical features found. Try a broader place name or latitude, longitude pair.',
    clear: 'Clear search',
    searching: 'Searching global gazetteer...',
  },
  globe: {
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    resetView: 'Reset global view',
    previousView: 'Previous camera view',
    locateMe: 'Find my location',
    fullscreen: 'Toggle fullscreen',
    initializing: 'Initializing 3D planetary engine...',
    webglUnavailableTitle: '3D WebGL Rendering Unavailable',
    webglUnavailableBody:
      'Your browser or hardware environment does not currently expose WebGL acceleration. You can continue exploring geographical data, countries, weather, earthquakes, and saved places in 2D Atlas mode.',
    offlineBanner:
      'Offline mode active. Saved places, collections, and cached country records remain available locally; live weather and satellite tile updates require connectivity.',
  },
  storage: {
    localMode: 'Local Device Mode',
    cloudSynced: 'Cloud Synced',
    localDescription: 'Data persists locally in IndexedDB. Sign in to synchronize across devices.',
  },
  privacy: {
    geolocationTitle: 'Share Current Location',
    geolocationReason:
      'Meridian Earth only reads your browser location when you explicitly click Find my location, strictly to center the globe on your coordinates. Your position is never transmitted or stored automatically.',
  },
} as const;

export function formatNumber(value: number, locale = 'en-US', maximumFractionDigits = 0): string {
  return new Intl.NumberFormat(locale, { maximumFractionDigits }).format(value);
}

export function formatDateTime(isoString: string, locale = 'en-US'): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}
