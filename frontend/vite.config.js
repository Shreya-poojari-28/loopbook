import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vitest/config';

// Dev server on 2500 (the backend's CLIENT_URL must match it for CORS and cookies).
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: { port: 2500, strictPort: true },
  preview: { port: 2501, strictPort: true },
  test: {
    environment: 'node',
    include: ['src/**/*.test.{js,jsx}'],
    env: { VITE_API_URL: 'http://api.test/api/v1' },
    setupFiles: ['src/test/setup.js'],
    restoreMocks: true,
  },
});
