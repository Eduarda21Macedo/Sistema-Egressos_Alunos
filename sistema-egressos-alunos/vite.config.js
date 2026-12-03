import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// No GitHub Pages o site fica em https://<usuario>.github.io/<repositorio>/,
// então o build precisa saber esse caminho. O workflow passa VITE_BASE; localmente é '/'.
export default defineConfig({
  base: process.env.VITE_BASE || '/',
  plugins: [react()],
})
