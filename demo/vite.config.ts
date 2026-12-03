import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  base: process.env.DEMO_BASE ?? '/dialog-stack/',
  plugins: [react()],
  build: {
    outDir: fileURLToPath(new URL('../site', import.meta.url)),
    emptyOutDir: false,
  },
  server: { port: 5173 },
  preview: { port: 4173 },
});
