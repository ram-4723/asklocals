import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  server: { proxy: { '/api': process.env.API_URL || 'http://127.0.0.1:8080' } },
  plugins: [react(), tailwindcss()],
})
