import { defineConfig } from '@playwright/test';

const PORT = Number(process.env.E2E_PORT || 3000);

export default defineConfig({
  testDir: './e2e',
  timeout: 90_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${PORT}`,
    viewport: { width: 1600, height: 1000 },
    acceptDownloads: true,
    trace: 'off',
  },
  webServer: {
    command: `npm run start -- -p ${PORT}`,
    url: `http://localhost:${PORT}/api/project`,
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
