# Meridian Earth

**Interactive 3D Planetary Exploration & Environmental Intelligence Platform**

Meridian Earth is an original, production-grade 3D Earth exploration web application built on **CesiumJS**, **React**, and **TypeScript**. It combines planetary visualization, real satellite imagery, progressive 3D terrain elevation, global geocoding, country and landmark discovery, environmental observation overlays, live weather and air quality, seismic telemetry, geodesic measurement, and local-first personal collections with optional Firebase cloud synchronization.

---

## 1. Project Overview

Meridian Earth launches directly into a full-viewport 3D globe without requiring user registration, paid API keys, or backend credentials. All default geospatial feeds rely on legitimate open datasets with transparent attribution, update cadence, and resolution disclosures. Optional provider tokens (Cesium ion, MapTiler, GeoNames) and Firebase cloud sync can be activated through environment variables.

## 2. Main Features

- **3D Planetary Globe (CesiumJS)**: Interactive spherical rendering, atmospheric scattering, toggleable real-time solar day/night lighting, smooth camera flight, camera history (`Previous View`), and adaptive quality presets (`Low`, `Balanced`, `High`).
- **Progressive 3D Terrain**: Open global elevation heightmaps via AWS Open Data / Mapzen Terrarium (`TerrariumTerrainProvider`), vertical exaggeration controls (`1.0×`–`3.5×`), smooth WGS84 ellipsoid mode, plus optional Cesium World Terrain and MapTiler Quantized-Mesh Terrain.
- **Verified Satellite & Map Layers**: Esri World Imagery, NASA EOSDIS GIBS MODIS Terra True Color, OpenStreetMap Standard, OpenTopoMap Relief, CARTO Dark Basemap, NASA/NOAA VIIRS Nighttime Lights, and optional Cesium ion / MapTiler satellite layers.
- **Global Search & Coordinate Navigation**: OpenStreetMap Nominatim geocoding with debounced suggestions, `AbortController`, recent search history in IndexedDB, plus direct coordinate parsing for Decimal Degrees (`-1.2921, 36.8219`), cardinal strings, and DMS (`1°17'31"S 36°49'19"E`).
- **Countries, Continents & Landmarks Explorer**: All 7 continents, full sovereign nation index via REST Countries v3.1 (cached in IndexedDB with offline fallback), Natural Earth 110m country boundary highlighting, rivers and lakes overlays, clustered curated world landmarks, and live Wikipedia GeoSearch & REST Summaries.
- **Environmental Intelligence**:
  - **NASA GIBS WMTS Overlays**: Land Surface Temperature (MODIS Day), IMERG Precipitation Rate, Vegetation Index (NDVI 8-Day), Aerosol Optical Depth, and Sea Ice Concentration with opacity controls, date picker, and calibrated legends.
  - **USGS Earthquake Hazards Feed**: Filterable by timeframe (`hour`, `day`, `week`, `month`) and magnitude (`all`, `2.5+`, `4.5+`, `significant`).
  - **NASA EONET Open Natural Events**: Active wildfires, severe storms, volcanic activity, and cryosphere alerts.
  - **Open-Meteo Weather & CAMS Air Quality**: Live/modeled current weather, 5-day forecast, elevation, PM2.5, PM10, and European AQI for any searched or clicked point.
- **Geodesic Measurement Tools**: Click-to-measure geodesic path distances, multi-point routes, polygon areas (`@turf/turf`), and point coordinate inspection.
- **Local-First Collections & Firebase Sync**:
  - **Mode A (Local Mode)**: Saved places, custom collections, exploration history, and preferences persisted locally in IndexedDB (`Dexie`).
  - **Mode B (Cloud Mode)**: Optional Google Sign-In via Firebase Authentication and owner-isolated Firestore synchronization (`firestore.rules`).
- **WebGL Fallback & Offline Shell**: Automatic 2D accessible Atlas fallback when WebGL is unavailable, offline connectivity banner, and static application shell caching (`public/sw.js`).

## 3. Screenshots

> Placeholders for captured application views:
> - Global Planetary View (`docs/screenshots/global-view.png` — pending capture)
> - 3D Terrain & Landmark Inspection (`docs/screenshots/terrain-view.png` — pending capture)
> - Environmental Intelligence & Seismic Layers (`docs/screenshots/environment-view.png` — pending capture)

## 4. Technologies

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide Icons
- **3D Geospatial Engine**: CesiumJS (`cesium`), `vite-plugin-static-copy`
- **Geospatial Math**: `@turf/turf`
- **State & Validation**: Zustand, Zod
- **Storage & Sync**: Dexie (IndexedDB), Firebase Auth & Cloud Firestore
- **Serverless Proxy**: Vercel Functions (`api/`) and Netlify Functions (`netlify/functions/`)
- **Testing & Quality**: Vitest, React Testing Library, jsdom, ESLint (`@firebase/eslint-plugin-security-rules`)

## 5. Architecture Overview

The codebase enforces strict separation between presentation, state, globe lifecycle management, and external provider adapters:

- `GlobeManager` owns the CesiumJS `Viewer` instance outside React component state so UI updates never recreate the 3D WebGL context.
- External APIs (`GeocodingService`, `WeatherService`, `EnvironmentalDataService`, `LandmarkService`, `AuthenticationService`) sit behind typed interfaces and Zod response validators.
- `SavedPlacesRepository` abstracts IndexedDB (`LocalDatabase`) and Firestore (`firebaseClient`) behind a unified API.

## 6. Folder Structure

```text
api/                        # Vercel serverless functions (/api/health, /api/geocode)
netlify/functions/          # Netlify serverless functions
public/                     # Favicon, robots.txt, sitemap.xml, offline shell sw.js
src/
  app/                      # Root App shell and centralized env/i18n config
  components/               # Reusable feedback & ErrorBoundary components
  data/                     # Continent metadata & curated landmarks reference catalog
  features/                 # Search, Discovery, Layers, Environment, Measurement, Collections, Auth, Settings
  globe/                    # GlobeViewer, GlobeManager, GlobeControlsHud, WebGLFallbackAtlas
  services/                 # Geocoding, Imagery, Terrain, Weather, Environmental, Landmarks, Storage, Firebase
  stores/                   # Zustand global explorer store
  types/                    # Domain TypeScript interfaces
  utils/                    # Coordinate parsing, geodesic math, network TTL cache & deduplication
  validation/               # Zod schemas synchronized with firebase-blueprint.json
tests/                      # Vitest unit, schema, security rules, and component tests
```

## 7. System Requirements

- Modern WebGL-capable browser (Chrome, Edge, Firefox, Safari) for 3D rendering (falls back to 2D Atlas if WebGL is disabled).
- At least 4 GB RAM recommended for smooth 3D terrain tile streaming.

## 8. Node.js Requirements

- **Node.js `>= 20.0.0`** and **npm `>= 10.0.0`**.

## 9. Installation Instructions

```bash
git clone <your-repository-url>
cd meridian-earth
npm install
```

## 10. VS Code Setup

1. Open the repository folder in Visual Studio Code.
2. Recommended extensions: **ESLint**, **Tailwind CSS IntelliSense**, **TypeScript Vue/React Language Features**.
3. Copy `.env.example` to `.env.local` if adding optional tokens.

## 11. Local Development Instructions

```bash
npm run dev
```

Open `http://localhost:3000` in your browser.

## 12. Environment Variables

See `.env.example` for all supported variables:

| Variable | Scope | Required | Purpose |
| :--- | :--- | :--- | :--- |
| `VITE_CESIUM_ION_TOKEN` | Client | Optional | Enables Cesium World Terrain & Bing/Sentinel-2 assets |
| `VITE_MAPTILER_KEY` | Client | Optional | Enables MapTiler satellite tiles, terrain & geocoding |
| `GEONAMES_USERNAME` | Server-only | Optional | Enables GeoNames lookup via `/api/geocode` |
| `VITE_FIREBASE_*` | Client | Optional | Firebase config override for standalone Vercel/Netlify deploys |

## 13. Cesium Configuration

CesiumJS requires static `Assets`, `Workers`, `ThirdParty`, and `Widgets` directories to be served alongside the application bundle. `vite.config.ts` uses `vite-plugin-static-copy` to copy these directories into `/cesium/` and defines `CESIUM_BASE_URL = "/cesium/"` at compile time.

## 14. Imagery Provider Configuration

- **Default (No Key)**: Esri World Imagery, NASA GIBS MODIS Terra True Color, OpenStreetMap Standard, OpenTopoMap, CARTO Dark, and NASA VIIRS Nighttime Lights.
- **Optional**: Configure `VITE_CESIUM_ION_TOKEN` or `VITE_MAPTILER_KEY` in `.env.local` to unlock those providers in the Layer Manager.

## 15. Terrain Provider Configuration

- **Default (No Key)**: `TerrariumTerrainProvider` decodes AWS Open Data / Mapzen Terrarium RGB elevation tiles (`Zoom 0–13`) progressively into Cesium `HeightmapTerrainData`.
- **Optional**: Cesium World Terrain (`VITE_CESIUM_ION_TOKEN`) or MapTiler Quantized-Mesh (`VITE_MAPTILER_KEY`).

## 16. Geocoding Configuration

- **Default**: OpenStreetMap Nominatim (`search` & `reverse`) with 380ms debounce, `AbortController`, and 5-minute TTL cache, plus built-in Decimal/DMS coordinate parsing.
- **Serverless Proxy**: `/api/geocode` supports `GEONAMES_USERNAME` on the server without exposing credentials to the browser.

## 17. Weather Configuration

Powered by the **Open-Meteo Weather Forecast API** (no API key required for non-commercial use; CC BY 4.0). Displays current conditions, feels-like temperature, humidity, wind, cloud cover, precipitation, and 5-day outlook with Metric/Imperial unit conversion.

## 18. Environmental Data Configuration

- **NASA EOSDIS GIBS**: WMTS `epsg3857` scientific layers (LST, IMERG Precipitation, NDVI, Aerosol, Sea Ice) with explicit lag-day handling and legends.
- **Open-Meteo CAMS**: Modeled atmospheric composition / air quality (`PM2.5`, `PM10`, `EU AQI`).
- **USGS Earthquake Hazards**: GeoJSON feeds (`hour`, `day`, `week`, `month`).
- **NASA EONET v3**: Active natural event coordinates.

## 19. Firebase Setup

Firebase is optional; exploration works locally without it. To enable cloud sync on standalone deployments:

1. Create a Firebase project and enable **Authentication -> Google** and **Cloud Firestore**.
2. Supply `VITE_FIREBASE_*` values in your `.env.local` or hosting environment variables (or use `firebase-applet-config.json` in AI Studio).

## 20. Authentication Configuration

Authentication uses Firebase `signInWithPopup` with Google (`FirebaseAuthAdapter`). Users remain in **Local Device Mode** until they explicitly choose to sign in.

## 21. Firestore Setup

Collections are structured per authenticated owner under `/users/{userId}`:

- `/users/{userId}` (`UserProfile`)
- `/users/{userId}/preferences/settings` (`UserPreferences`)
- `/users/{userId}/collections/{collectionId}` (`PlaceCollection`)
- `/users/{userId}/places/{placeId}` (`SavedPlace`)
- `/users/{userId}/history/{entryId}` (`ExplorationHistoryItem`)

## 22. Firebase Security Rules

`firestore.rules` enforces zero-trust default deny, verified email (`request.auth.token.email_verified == true`), strict `request.auth.uid == userId` owner isolation, path ID regex validation, server timestamp enforcement (`request.time`), strict field allowlists, and referential integrity checks on `collectionId`. Review and test rules thoroughly before broad production distribution.

## 23. Local Storage Behavior

When unauthenticated, Meridian Earth persists collections, saved places, exploration history, recent searches, country metadata cache, and preferences in browser **IndexedDB** (`MeridianEarthDB` via Dexie). Signing in allows one-click synchronization of local bookmarks into Firestore.

## 24. Testing Instructions

```bash
npm run typecheck   # TypeScript validation
npm run lint        # TypeScript + ESLint Firestore rules verification
npm run test        # Vitest unit, schema, rules, and React component suite
```

## 25. Production Build

```bash
npm run build
npm run preview
```

Verify that `dist/cesium/Workers`, `dist/cesium/Assets`, `dist/cesium/ThirdParty`, and `dist/cesium/Widgets` are present in the build output.

## 26. Vercel Deployment

`vercel.json` configures `npm run build`, output directory `dist`, immutable caching for `/cesium/*`, Cesium-compatible CSP headers, SPA rewrites, and serverless routes in `api/`.

1. Push repository to GitHub and import into Vercel.
2. Add optional environment variables (`VITE_CESIUM_ION_TOKEN`, `VITE_MAPTILER_KEY`, `GEONAMES_USERNAME`, `VITE_FIREBASE_*`).
3. Deploy.

## 27. Netlify Deployment

`netlify.toml` configures `npm run build`, publish directory `dist`, serverless functions in `netlify/functions/`, `/api/*` redirects, immutable `/cesium/*` caching, and security headers.

1. Connect repository in Netlify.
2. Configure optional environment variables in **Site configuration -> Environment variables**.
3. Deploy.

## 28. Security Considerations

- Private credentials (`GEONAMES_USERNAME`) are read exclusively inside serverless functions (`api/`, `netlify/functions/`), never exposed with `VITE_`.
- External URLs are validated (`https:`/`http:` only) prior to rendering links or images.
- Geolocation is never requested automatically; it requires explicit user confirmation in a consent dialog.
- CSP headers permit Cesium Web Workers (`worker-src 'self' blob:`) and WebAssembly while restricting origins.

## 29. API Provider Attribution

- **CesiumJS** — Apache-2.0
- **Esri World Imagery** — Esri, Maxar, Earthstar Geographics, and the GIS User Community
- **NASA EOSDIS GIBS & EONET** — NASA Earth Science Data and Information System
- **OpenStreetMap & Nominatim** — © OpenStreetMap contributors (ODbL)
- **OpenTopoMap** — © OpenTopoMap (CC-BY-SA) & SRTM
- **AWS Open Data / Mapzen Terrarium** — Public elevation dataset
- **Open-Meteo & Copernicus CAMS** — CC BY 4.0
- **USGS Earthquake Hazards Program** — Public Domain
- **REST Countries & Natural Earth** — Open reference datasets
- **Wikipedia / Wikimedia** — CC BY-SA

## 30. Troubleshooting

- **Cesium workers fail to load in production**: Ensure `dist/cesium/` is deployed and `CESIUM_BASE_URL` resolves to `/cesium/`.
- **WebGL context unavailable**: Check hardware acceleration settings in your browser; Meridian Earth automatically displays the 2D Accessible Atlas fallback.
- **Nominatim search throttled**: OpenStreetMap Nominatim enforces rate limits; avoid rapid repeated queries or configure `GEONAMES_USERNAME` on `/api/geocode`.

## 31. Known Limitations

- Default Esri imagery is a periodic composite mosaic, not real-time video.
- NASA GIBS daily satellite products carry a 1–10 day scientific processing lag depending on the instrument.
- High-resolution imagery and weather require active internet connectivity; offline support covers the app shell, saved places, collections, and cached country records.

## 32. Future Development Possibilities

- 3D Tiles photogrammetry & OSM 3D Buildings integration when Cesium ion is configured.
- Multi-language UI translation bundles built on top of `src/app/config/i18n.ts`.
- Exportable GeoJSON / KML route and collection packs.

## 33. License

Released under the [MIT License](LICENSE).
