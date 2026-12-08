import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Tailwind is loaded from its CDN in index.html, so no CSS build step is needed.
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, host: true },
  preview: { port: 4173, host: true },
})
