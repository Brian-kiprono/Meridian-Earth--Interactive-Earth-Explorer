import React, { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Compass,
  Globe2,
  Layers,
  Satellite,
  Settings,
  User,
  WifiOff,
  X,
} from 'lucide-react';
import { UI_COPY } from '@/src/app/config/i18n';
import { ErrorBoundary } from '@/src/components/feedback/ErrorBoundary';
import { AccountModal } from '@/src/features/authentication/AccountModal';
import { CollectionsPanel } from '@/src/features/collections/CollectionsPanel';
import { DiscoveryPanel } from '@/src/features/discovery/DiscoveryPanel';
import { ExplorePanel } from '@/src/features/discovery/ExplorePanel';
import { EnvironmentPanel } from '@/src/features/environment/EnvironmentPanel';
import { LayersPanel } from '@/src/features/layers/LayersPanel';
import { MeasurementToolbar } from '@/src/features/measurement/MeasurementToolbar';
import { LocationInfoPanel } from '@/src/features/panels/LocationInfoPanel';
import { SearchBar } from '@/src/features/search/SearchBar';
import { SettingsPanel } from '@/src/features/settings/SettingsPanel';
import { GlobeControlsHud } from '@/src/globe/controls/GlobeControlsHud';
import { GlobeViewer, type GlobeViewerHandle } from '@/src/globe/GlobeViewer';
import { authService } from '@/src/services/authentication/AuthService';
import { fetchAllCountries } from '@/src/services/countries/CountryService';
import { landmarkService } from '@/src/services/landmarks/LandmarkService';
import { ensureStarterCollections } from '@/src/services/storage/LocalDatabase';
import { savedPlacesRepository } from '@/src/services/storage/SavedPlacesRepository';
import { useExplorerStore, type ActiveNavTab } from '@/src/stores/useExplorerStore';

const NAV_ITEMS: Array<{ id: ActiveNavTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'explore', label: UI_COPY.nav.explore, icon: Compass },
  { id: 'discover', label: UI_COPY.nav.discover, icon: Globe2 },
  { id: 'layers', label: UI_COPY.nav.layers, icon: Layers },
  { id: 'environment', label: UI_COPY.nav.environment, icon: Satellite },
  { id: 'collections', label: UI_COPY.nav.collections, icon: Bookmark },
  { id: 'settings', label: UI_COPY.nav.settings, icon: Settings },
];

export default function App() {
  const globeRef = useRef<GlobeViewerHandle | null>(null);
  const [accountOpen, setAccountOpen] = useState(false);

  const activeTab = useExplorerStore((s) => s.activeTab);
  const sidebarOpen = useExplorerStore((s) => s.sidebarOpen);
  const isOnline = useExplorerStore((s) => s.isOnline);
  const user = useExplorerStore((s) => s.user);
  const theme = useExplorerStore((s) => s.preferences.theme);

  const setActiveTab = useExplorerStore((s) => s.setActiveTab);
  const setSidebarOpen = useExplorerStore((s) => s.setSidebarOpen);
  const setIsOnline = useExplorerStore((s) => s.setIsOnline);
  const setAuthState = useExplorerStore((s) => s.setAuthState);
  const setLandmarks = useExplorerStore((s) => s.setLandmarks);
  const setCountries = useExplorerStore((s) => s.setCountries);
  const setCollections = useExplorerStore((s) => s.setCollections);
  const setSavedPlaces = useExplorerStore((s) => s.setSavedPlaces);
  const setHistory = useExplorerStore((s) => s.setHistory);
  const setPreferences = useExplorerStore((s) => s.setPreferences);
  const requestFlyTo = useExplorerStore((s) => s.requestFlyTo);
  const setSelectedLocation = useExplorerStore((s) => s.setSelectedLocation);

  // Sync Tailwind dark class with user theme preference
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  // Network connectivity listener
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [setIsOnline]);

  // Keyboard shortcuts ('/' to focus search, 'R' to reset global view)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT');
      if (inInput) return;

      if (e.key === '/') {
        e.preventDefault();
        const searchEl = document.querySelector<HTMLInputElement>('input[type="search"]');
        searchEl?.focus();
      } else if (e.key.toLowerCase() === 'r') {
        globeRef.current?.resetView();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Boot local data, landmarks, countries, URL deep-link, and auth subscription
  useEffect(() => {
    setLandmarks(landmarkService.getCuratedLandmarks());

    const init = async () => {
      await ensureStarterCollections();

      const cachedCountries = await savedPlacesRepository.getCachedCountries();
      if (cachedCountries.length > 0) {
        setCountries(cachedCountries, false);
      } else {
        setCountries([], true);
      }

      const freshCountries = await fetchAllCountries();
      setCountries(freshCountries, false);
      if (freshCountries.length > 20) {
        await savedPlacesRepository.setCachedCountries(freshCountries);
      }
    };
    void init();

    // Handle shared URL coordinates (?lat=...&lng=...&name=...)
    const params = new URLSearchParams(window.location.search);
    const latStr = params.get('lat');
    const lngStr = params.get('lng');
    const nameStr = params.get('name');
    if (latStr && lngStr) {
      const lat = Number(latStr);
      const lng = Number(lngStr);
      if (Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
        requestFlyTo({ latitude: lat, longitude: lng, heightMeters: 35_000, pitchDeg: -55 });
        setSelectedLocation({
          id: `shared_${lat}_${lng}`,
          name: nameStr || `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
          subtitle: 'Shared Coordinate Link',
          category: 'coordinates',
          latitude: lat,
          longitude: lng,
          source: 'URL Coordinate Link',
          attribution: 'WGS84',
          retrievedAt: new Date().toISOString(),
        });
      }
    }

    const unsubscribe = authService.subscribe((nextUser, ready) => {
      setAuthState(nextUser, ready);
      const uid = nextUser?.uid ?? null;
      void Promise.all([
        savedPlacesRepository.loadPreferences(uid).catch(() => null),
        savedPlacesRepository.listCollections(uid).catch(() => []),
        savedPlacesRepository.listPlaces(uid).catch(() => []),
        savedPlacesRepository.listHistory(uid).catch(() => []),
      ]).then(([prefs, cols, pls, hist]) => {
        if (prefs) setPreferences(prefs);
        setCollections(cols);
        setSavedPlaces(pls);
        setHistory(hist);
      });
    });

    return () => unsubscribe();
  }, []);

  const renderSidebarContent = () => {
    switch (activeTab) {
      case 'discover':
        return <DiscoveryPanel />;
      case 'layers':
        return <LayersPanel />;
      case 'environment':
        return <EnvironmentPanel />;
      case 'collections':
        return <CollectionsPanel />;
      case 'settings':
        return <SettingsPanel />;
      case 'explore':
      default:
        return <ExplorePanel />;
    }
  };

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#07090E] text-slate-100">
      {/* Top Bar: 3-Zone Contract */}
      <header className="z-30 flex h-14 shrink-0 items-center justify-between gap-8 border-b border-slate-800 bg-[#0B0E17] px-4 md:px-6">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            setActiveTab('explore');
            globeRef.current?.resetView();
          }}
          className="text-base font-bold tracking-tight text-slate-100 whitespace-nowrap shrink-0"
        >
          {UI_COPY.brandName}
        </a>

        {/* Zone 2: Primary Desktop Navigation Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-xs font-medium text-slate-400"
        >
          {NAV_ITEMS.slice(0, 5).map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`whitespace-nowrap shrink-0 py-1 transition-colors border-b-2 ${
                  active
                    ? 'border-cyan-400 text-slate-100'
                    : 'border-transparent hover:text-slate-100'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action (Account / Local Mode) */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setAccountOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-[#111827] px-3 py-1.5 text-xs font-medium text-slate-100 hover:border-cyan-500/50 whitespace-nowrap shrink-0"
          >
            <User className="h-3.5 w-3.5 text-cyan-400" />
            <span className="max-w-[120px] truncate">
              {user ? user.displayName.split(' ')[0] : 'Local Mode'}
            </span>
          </button>
        </div>
      </header>

      {/* Offline Connectivity Banner */}
      {!isOnline && (
        <div
          role="status"
          className="z-20 flex items-center justify-center gap-2 border-b border-amber-500/30 bg-amber-500/15 px-4 py-1.5 text-xs text-amber-200"
        >
          <WifiOff className="h-3.5 w-3.5 shrink-0" />
          <span>{UI_COPY.globe.offlineBanner}</span>
        </div>
      )}

      {/* Main Workspace: Collapsible Sidebar + 3D Globe Stage */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {/* Desktop Left Navigation Rail */}
        <aside
          aria-label="Workspace tool selector"
          className="hidden md:flex w-14 shrink-0 flex-col items-center justify-between border-r border-slate-800 bg-[#0B0E17] py-3"
        >
          <div className="flex flex-col items-center gap-2">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id && sidebarOpen;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (activeTab === item.id && sidebarOpen) {
                      setSidebarOpen(false);
                    } else {
                      setActiveTab(item.id);
                    }
                  }}
                  title={item.label}
                  aria-label={item.label}
                  aria-pressed={active}
                  className={`flex h-10 w-10 items-center justify-center rounded-lg transition-colors ${
                    active
                      ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/40'
                      : 'text-slate-400 hover:bg-slate-800 hover:text-slate-100'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-label={sidebarOpen ? 'Collapse side panel' : 'Expand side panel'}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-slate-100"
          >
            {sidebarOpen ? (
              <ChevronLeft className="h-4 w-4" />
            ) : (
              <ChevronRight className="h-4 w-4" />
            )}
          </button>
        </aside>

        {/* Desktop & Mobile Active Panel */}
        {sidebarOpen && (
          <section
            aria-label="Active workspace panel"
            className="
              z-20 flex flex-col border-slate-800 bg-[#0B0E17]
              md:relative md:h-full md:w-[356px] md:shrink-0 md:border-r
              fixed inset-x-0 bottom-14 top-auto max-h-[54vh] border-t rounded-t-2xl md:rounded-none md:max-h-none md:inset-auto
            "
          >
            <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2 md:hidden">
              <span className="text-xs font-medium text-slate-300 capitalize">
                {activeTab}
              </span>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close panel"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="min-h-0 flex-1">
              <ErrorBoundary fallbackTitle="Workspace Panel Error">
                {renderSidebarContent()}
              </ErrorBoundary>
            </div>
          </section>
        )}

        {/* Primary 3D Planetary Globe Stage */}
        <main className="relative min-w-0 flex-1 overflow-hidden">
          <ErrorBoundary fallbackTitle="Planetary Engine Error">
            <GlobeViewer ref={globeRef} />
          </ErrorBoundary>

          {/* Top Floating Search + Measurement Bar */}
          <div className="pointer-events-none absolute inset-x-3 top-3 z-30 flex flex-wrap items-start justify-between gap-2 md:inset-x-4 md:top-4">
            <div className="pointer-events-auto w-full max-w-md">
              <SearchBar />
            </div>
            <MeasurementToolbar />
          </div>

          {/* Right Location Information Overlay */}
          <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-20 flex justify-end md:bottom-auto md:left-auto md:right-4 md:top-16">
            <ErrorBoundary fallbackTitle="Location Details Error">
              <LocationInfoPanel />
            </ErrorBoundary>
          </div>

          {/* Bottom-Right Globe Controls & Coordinate Telemetry */}
          <div className="pointer-events-none absolute bottom-3 right-3 z-10 md:bottom-4 md:right-4">
            <GlobeControlsHud globeRef={globeRef} />
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar (Compact, <=15% mobile height) */}
      <nav
        aria-label="Mobile navigation"
        className="z-30 flex h-14 shrink-0 items-center justify-around border-t border-slate-800 bg-[#0B0E17] px-1 md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id && sidebarOpen;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (activeTab === item.id && sidebarOpen) {
                  setSidebarOpen(false);
                } else {
                  setActiveTab(item.id);
                }
              }}
              className={`flex min-w-[44px] flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-medium ${
                active ? 'text-cyan-300' : 'text-slate-400'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span className="truncate max-w-[56px]">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <AccountModal open={accountOpen} onClose={() => setAccountOpen(false)} />
    </div>
  );
}
