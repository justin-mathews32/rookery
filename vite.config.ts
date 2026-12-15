import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vitest/config';

// VITE_BASE lets the GitHub Pages workflow serve from /<repo>/.
// VITE_ISOLATED=1 sends COOP/COEP headers so the optional multi-threaded engine can run.
// (Cross-origin isolation also blocks YouTube iframes, so it is opt-in and dev-only.)
export default defineConfig({
  base: process.env.VITE_BASE ?? './',
  plugins: [react(), tailwindcss()],
  // The opening catalog (~1 MB) is intentionally a lazily loaded chunk.
  build: { chunkSizeWarningLimit: 1100 },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '@scripts': fileURLToPath(new URL('./scripts', import.meta.url)),
    },
  },
  server: {
    headers:
      process.env.VITE_ISOLATED === '1'
        ? { 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'require-corp' }
        : {},
  },
  test: {
    include: ['tests/unit/**/*.test.ts', 'tests/unit/**/*.test.tsx'],
    environment: 'node',
    setupFiles: ['tests/setup.ts'],
  },
});
