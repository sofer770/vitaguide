import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// תצורת Build: React + PWA (Service Worker עם Workbox)
export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['icons/*.png', 'icons/*.svg'],
      manifest: {
        id: '/vitaguide/', // מזהה ייחודי: כמה אפליקציות יושבות באותה כתובת (sofer770.github.io)
        name: 'VitaGuide – ויטמינים ותוספי תזונה',
        short_name: 'VitaGuide',
        description: 'המדריך המקיף לוויטמינים, מינרלים ותוספי תזונה, בעברית ועם מקורות מדעיים',
        lang: 'he',
        dir: 'rtl',
        start_url: './',
        scope: './',
        display: 'standalone',
        display_override: ['window-controls-overlay', 'standalone'],
        orientation: 'any',
        background_color: '#f6faf8',
        theme_color: '#0f3a4a',
        categories: ['health', 'education', 'medical', 'food'],
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        shortcuts: [
          { name: 'חיפוש', url: './#/search', icons: [{ src: 'icons/icon-192.png', sizes: '192x192' }] },
          { name: 'השוואה', url: './#/compare', icons: [{ src: 'icons/icon-192.png', sizes: '192x192' }] },
          { name: 'מועדפים', url: './#/favorites', icons: [{ src: 'icons/icon-192.png', sizes: '192x192' }] },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg,woff2,webmanifest}'],
        navigateFallbackDenylist: [/\/downloads\//],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
      },
    }),
  ],
  build: { target: 'es2020', chunkSizeWarningLimit: 1500 },
})
