import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  base: '/anndata-react/',
  plugins: [react()],
  optimizeDeps: {
    exclude: ['h5wasm'],
  },
})
