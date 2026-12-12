import { defineConfig } from 'vite'
import { renderPlugin } from './scripts/render-server.mjs'
export default defineConfig({
  plugins: [renderPlugin()],
  server: {
    host: '127.0.0.1',
    watch: { ignored: ['**/exports/**'] },
    // Keep Vite's default restrictions and keep movies behind job IDs.
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/exports/**'] },
  },
  preview: { host: '127.0.0.1' },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.endsWith('three.core.js')) return 'three-core'
          if (id.endsWith('three.module.js')) return 'three-webgl'
        },
      },
    },
  },
})
