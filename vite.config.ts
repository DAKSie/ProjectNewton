import { fileURLToPath, URL } from 'node:url'

import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      // "@/..." maps to "src/..." so imports stay stable when files move.
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  // contrast.test.ts reads the real design tokens via `index.css?raw`.
  test: { css: true },
})
