import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      // Custom service worker (src/sw/sw.ts) so it can show push reminders.
      strategies: 'injectManifest',
      srcDir: 'src/sw',
      filename: 'sw.ts',
      includeAssets: ['favicon.ico', 'apple-touch-icon-180x180.png', 'icon.svg'],
      manifest: {
        name: 'Daybook',
        short_name: 'Daybook',
        description: 'Tasks, ideas, saved reels and learning goals — synced across devices.',
        theme_color: '#e8590c',
        background_color: '#0f0f10',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        // Lets the installed app appear in the Android share sheet (e.g. from Instagram).
        share_target: {
          action: '/',
          method: 'GET',
          params: { title: 'title', text: 'text', url: 'url' },
        },
        // Long-press the app icon for these.
        shortcuts: [
          { name: 'Tasks', url: '/?tab=tasks' },
          { name: 'New idea', url: '/?tab=ideas&new' },
          { name: 'Saved reels', url: '/?tab=reels' },
        ],
      },
    }),
  ],
})
