import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  base: './',
  plugins: [tailwindcss()],
  build: { target: 'es2022', outDir: 'docs', license: { fileName: 'THIRD-PARTY-NOTICES.md' } },
})
