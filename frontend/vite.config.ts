import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    strictPort: true,
    // Proxying /api keeps the browser on one origin, so no CORS round-trip in dev.
    // The ASP.NET Core API listens on http://localhost:5229 (see launchSettings.json).
    proxy: {
      '/api': {
        target: 'http://localhost:5229',
        changeOrigin: true,
      },
    },
  },
})
