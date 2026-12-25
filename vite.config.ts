import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        injectRegister: false,
        useCredentials: true,
        includeAssets: [
          'favicon-32x32.png',
          'apple-touch-icon.png',
          'apple-splash.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
        ],
        manifest: {
          id: '/',
          name: 'CAMPUS AYTI ACADEMY',
          short_name: 'CAMPUS AYTI',
          description: "CAMPUS AYTI ACADEMY — Kelajak texnologiyalari shu yerdan boshlanadi.",
          theme_color: '#071329',
          background_color: '#050B18',
          display: 'standalone',
          display_override: ['standalone', 'minimal-ui'],
          orientation: 'portrait-primary',
          start_url: '/',
          scope: '/',
          lang: 'uz',
          categories: ['education', 'technology'],
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
          shortcuts: [
            {
              name: 'Kurslar katalogi',
              short_name: 'Kurslar',
              description: "CAMPUS AYTI ACADEMY ta'lim yo'nalishlari",
              url: '/#kurslar',
              icons: [{ src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
            },
            {
              name: 'O‘quvchi kabineti',
              short_name: 'O‘quvchi',
              description: "Baholar, davomat va dars jadvali",
              url: '/student/login',
              icons: [{ src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
            },
            {
              name: 'O‘qituvchi kabineti',
              short_name: 'O‘qituvchi',
              description: "Guruhlar va o‘quvchilar boshqaruvi",
              url: '/teacher/login',
              icons: [{ src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
            },
          ],
        },
        workbox: {
          cleanupOutdatedCaches: true,
          clientsClaim: true,
          skipWaiting: true,
          maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2,jpg}'],
          globIgnores: ['**/aistudio/**'],
          navigateFallback: '/index.html',
          navigateFallbackDenylist: [
            /^\/api\//,
            /^\/uploads\//,
            /^\/assets\//,
            /^\/src\/assets\//,
            /^\/manifest\.(?:json|webmanifest)$/,
            /^\/sw\.js$/,
            /^\/workbox-/,
            /^\/robots\.txt$/,
          ],
          runtimeCaching: [
            {
              urlPattern: /\/api\/(?:admin|teacher|student|auth|ai|certificates)\/.*/i,
              handler: 'NetworkOnly',
            },
            {
              urlPattern: /\/api\/public\/bootstrap$/i,
              handler: 'NetworkFirst',
              options: {
                cacheName: 'campus-public-bootstrap',
                networkTimeoutSeconds: 4,
                expiration: {
                  maxEntries: 4,
                  maxAgeSeconds: 60 * 60 * 24,
                },
                cacheableResponse: {
                  statuses: [200],
                },
              },
            },
            {
              urlPattern: /\/(?:assets|src\/assets)\/.*\.(?:png|jpg|jpeg|webp|svg|woff2?)$/i,
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'campus-media-assets',
                expiration: {
                  maxEntries: 60,
                  maxAgeSeconds: 60 * 60 * 24 * 30,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: true,
          type: 'classic',
          navigateFallback: 'index.html',
          navigateFallbackAllowlist: [
            /^\/(?!api\/|uploads\/|assets\/|src\/assets\/|manifest\.(?:json|webmanifest)$|sw\.js$|workbox-|favicon|pwa-|apple-|robots\.txt$).*/,
          ],
        },
      }),
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const rootDir = import.meta.dirname;
          const distDir = path.resolve(rootDir, 'dist');
          const srcAssets = path.resolve(rootDir, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
          const webmanifest = path.resolve(distDir, 'manifest.webmanifest');
          const manifestJson = path.resolve(distDir, 'manifest.json');
          if (fs.existsSync(webmanifest)) {
            fs.copyFileSync(webmanifest, manifestJson);
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: 'react-vendor',
                test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/,
                priority: 30,
              },
              {
                name: 'motion-vendor',
                test: /node_modules[\\/](motion|framer-motion)[\\/]/,
                priority: 25,
              },
              {
                name: 'charts-vendor',
                test: /node_modules[\\/](recharts|d3-.*|victory-vendor)[\\/]/,
                priority: 20,
              },
              {
                name: 'icons-vendor',
                test: /node_modules[\\/]lucide-react[\\/]/,
                priority: 15,
              },
            ],
          },
        },
      },
    },
    server: {
      hmr: process.env.ENABLE_HMR === 'true',
      ws: process.env.ENABLE_HMR === 'true' ? undefined : (false as const),
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
      fs: {
        deny: ['.env', '.env.*', 'data/**', 'server.ts', '.git/**'],
      },
    },
  };
});
