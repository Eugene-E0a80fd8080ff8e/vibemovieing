import { defineConfig } from 'vite'
import dotenv from 'dotenv'
import react from '@vitejs/plugin-react'
import { attachApiRoutes } from './src/server/api.js'

dotenv.config({ override: true })

// https://vite.dev/config/
export default defineConfig({
  build: {
    sourcemap: true
  },
  plugins: [
    react(),
    {
      name: 'vibemovieing-api',
      configureServer(server) {
        attachApiRoutes(server.middlewares)
      },
      configurePreviewServer(server) {
        attachApiRoutes(server.middlewares)
      },
    },
  ],
})
