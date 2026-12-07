import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// In development the portal runs on 3001 and hands /api to its own API server
// (started together by `npm run dev`), so the session cookie is same-origin here
// exactly as in production, where both live on one Vercel project.
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  server: {
    port: 3001,
    strictPort: true,
    proxy: {
      '/api': {
        target: loadEnv(mode, '.', '').ADMIN_API_URL || 'http://localhost:5001',
        changeOrigin: false,
      },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
}))
