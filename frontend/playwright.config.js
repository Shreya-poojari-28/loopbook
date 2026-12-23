import { defineConfig } from '@playwright/test';

const PORT = 4180;

/**
 * End-to-end tests in a real browser (the installed Chrome, so no browser download).
 * The app is a production build (in .e2e-dist) with a made-up API address; each test
 * answers the API calls itself (see e2e/fakeApi.js), so nothing reaches a real server.
 */
export default defineConfig({
  testDir: 'e2e',
  timeout: 30_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: 'chrome',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: `npx vite build --outDir .e2e-dist --emptyOutDir && npx vite preview --outDir .e2e-dist --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    // Wins over the .env files; this host is never contacted.
    env: { VITE_API_URL: 'http://api.e2e.test/api/v1' },
    timeout: 120_000,
  },
});
