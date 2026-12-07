import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// In development the portal runs on its own port (3001) and hands /api to the
// backend, so its session cookie is same-origin here exactly as in production,
// where the API serves the built portal at /admin.
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  server: {
    port: 3001,
    strictPort: true,
    proxy: {
      '/api': {
        target: loadEnv(mode, '.', '').BACKEND_URL || 'http://localhost:5000',
        changeOrigin: false,
      },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
}))
