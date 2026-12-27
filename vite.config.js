import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  // GitHub Pages serves this project from /farm-fp/, other hosts from the root.
  base: process.env.PAGES_BASE || '/',
  plugins: [react()],
  server: { host: true },
})
