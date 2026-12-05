import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

const frontendRoot = fileURLToPath(new URL('.', import.meta.url));
const devCertPath = resolve(frontendRoot, 'certs', 'dev.pem');
const devKeyPath = resolve(frontendRoot, 'certs', 'dev-key.pem');
const hasDevCert = existsSync(devCertPath);
const hasDevKey = existsSync(devKeyPath);

if (hasDevCert !== hasDevKey) {
  throw new Error('El certificado HTTPS de desarrollo requiere ambos archivos: certs/dev.pem y certs/dev-key.pem.');
}

const devHttps = hasDevCert
  ? { cert: readFileSync(devCertPath), key: readFileSync(devKeyPath) }
  : undefined;

export default defineConfig(({ mode }) => {
  if (mode === 'development' && !devHttps) {
    console.warn('Geolocalización requiere HTTPS en la red local. Consulta la sección de geolocalización del README.');
  }

  return {
    server: {
      host: true, // Permite acceso desde la red local (IPs como 10.0.0.117)
      port: 5178,
      strictPort: true,
      ...(devHttps ? { https: devHttps } : {}),
      proxy: {
        // Redirige /api a tu servidor de Laravel en el puerto 8050
        '/api': {
          target: 'http://127.0.0.1:8050',
          changeOrigin: true,
          secure: false,
        },
        // Redirige /storage para las imágenes
        '/storage': {
          target: 'http://127.0.0.1:8050',
          changeOrigin: true,
          secure: false,
        },
      },
    },
    plugins: [
      react(),
      VitePWA({
        registerType: 'autoUpdate',
        devOptions: { enabled: Boolean(devHttps) },
        includeAssets: ['favicon.svg', 'pwa-icon.svg', 'pwa-icon-192.png', 'pwa-icon-512.png'],
        manifest: {
          name: 'Garabito Shop RD',
          short_name: 'Garabito',
          description: 'Compra tecnología y accesorios en Santo Domingo.',
          theme_color: '#101827',
          background_color: '#101827',
          display: 'standalone',
          lang: 'es',
          orientation: 'portrait',
          start_url: '/',
          scope: '/',
          icons: [
            { src: '/pwa-icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
            { src: '/pwa-icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
            { src: '/pwa-icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'maskable' },
          ],
        },
        workbox: {
          runtimeCaching: [
            {
              urlPattern: ({ url }) => /\/api\/(products|categories)$/.test(url.pathname),
              handler: 'NetworkFirst',
              options: {
                cacheName: 'store-catalog',
                networkTimeoutSeconds: 3,
                expiration: { maxEntries: 40, maxAgeSeconds: 60 * 60 * 24 },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
            {
              urlPattern: ({ url }) => /\/storage\/.+/.test(url.pathname),
              handler: 'CacheFirst',
              options: {
                cacheName: 'store-images',
                expiration: { maxEntries: 100, maxAgeSeconds: 60 * 60 * 24 * 30 },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
          ],
        },
      }),
    ],
  };
});
