import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import type { Connect } from 'vite';
import { defineConfig } from 'vite';

const CESIUM_BASE_URL = '/cesium/';
const ROOT_DIR = import.meta.dirname;
const CESIUM_BUILD_DIR = path.resolve(ROOT_DIR, 'node_modules/cesium/Build/Cesium');
const CESIUM_STATIC_DIRS = ['Assets', 'Workers', 'ThirdParty', 'Widgets'] as const;

const MIME_BY_EXT: Record<string, string> = {
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.cjs': 'application/javascript; charset=utf-8',
  '.wasm': 'application/wasm',
  '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.glsl': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
};

function createCesiumStaticMiddleware(): Connect.NextHandleFunction {
  return (req, res, next) => {
    const rawUrl = (req.url || '').split('?')[0];
    if (!rawUrl) {
      next();
      return;
    }
    const cleanRel = decodeURIComponent(rawUrl).replace(/^\/+/, '');
    const resolved = path.resolve(CESIUM_BUILD_DIR, cleanRel);
    if (!resolved.startsWith(CESIUM_BUILD_DIR + path.sep)) {
      res.statusCode = 403;
      res.end('Forbidden');
      return;
    }
    if (!fs.existsSync(resolved) || fs.statSync(resolved).isDirectory()) {
      next();
      return;
    }
    const ext = path.extname(resolved).toLowerCase();
    res.setHeader('Content-Type', MIME_BY_EXT[ext] || 'application/octet-stream');
    fs.createReadStream(resolved).pipe(res);
  };
}

export default defineConfig(() => {
  return {
    define: {
      CESIUM_BASE_URL: JSON.stringify(CESIUM_BASE_URL),
    },
    plugins: [
      react(),
      tailwindcss(),
      // Serve Cesium static assets & Web Workers in dev/preview and copy them cleanly on build
      {
        name: 'meridian-cesium-assets',
        configureServer(server) {
          server.middlewares.use('/cesium', createCesiumStaticMiddleware());
        },
        configurePreviewServer(server) {
          server.middlewares.use('/cesium', createCesiumStaticMiddleware());
        },
        closeBundle(error?: Error): void {
          const distDir = path.resolve(ROOT_DIR, 'dist');
          if (error || !fs.existsSync(distDir)) {
            return;
          }
          const distCesiumDir = path.join(distDir, 'cesium');
          fs.mkdirSync(distCesiumDir, { recursive: true });
          for (const folder of CESIUM_STATIC_DIRS) {
            const srcDir = path.join(CESIUM_BUILD_DIR, folder);
            const destDir = path.join(distCesiumDir, folder);
            if (fs.existsSync(srcDir)) {
              fs.cpSync(srcDir, destDir, { recursive: true, force: true });
            }
          }
        },
      },
      // Local dev API middleware mirroring Vercel/Netlify serverless endpoints
      {
        name: 'meridian-local-api-middleware',
        configureServer(server) {
          server.middlewares.use('/api/health', (_req, res) => {
            res.setHeader('Content-Type', 'application/json');
            res.end(
              JSON.stringify({
                status: 'ok',
                service: 'meridian-earth-api',
                timestamp: new Date().toISOString(),
              })
            );
          });
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." still resolve in production builds.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(ROOT_DIR, 'dist');
          const srcAssets = path.resolve(ROOT_DIR, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(ROOT_DIR, '.'),
      },
    },
    build: {
      chunkSizeWarningLimit: 5000,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/cesium')) return 'cesium';
            if (id.includes('node_modules/firebase')) return 'firebase';
            if (id.includes('node_modules/@turf')) return 'geospatial';
            return undefined;
          },
        },
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
