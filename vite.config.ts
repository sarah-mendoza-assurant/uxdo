import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// "/uxdo/" is the address GitHub Pages serves this site from.
export default defineConfig({
  base: '/uxdo/',
  plugins: [react()],
})
