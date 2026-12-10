import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// In development the portal runs on 3001 and hands /api to the admin API
// (admin-backend/, `npm run dev` there), so the session cookie is same-origin here.
// In production the portal calls the API's own address — see VITE_API_URL in .env.example.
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
