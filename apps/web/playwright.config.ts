import { defineConfig, devices } from '@playwright/test';

const PORT = 3100;
const MOCK_BFF_PORT = 3200;

export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.spec.ts', // e2e/mock-bff/*.test.mjs son tests unitarios de Vitest
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: `http://localhost:${PORT}`, trace: 'on-first-retry' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  // El BFF falso arranca primero (Playwright levanta los webServer en orden), así ya responde durante el build.
  webServer: [
    {
      command: `node e2e/mock-bff/server.mjs`,
      url: `http://127.0.0.1:${MOCK_BFF_PORT}/v1/home/summary`,
      reuseExistingServer: !process.env.CI,
      timeout: 30_000,
    },
    {
      command: `pnpm build && pnpm start -p ${PORT}`,
      url: `http://localhost:${PORT}/es`,
      env: { BFF_URL: `http://127.0.0.1:${MOCK_BFF_PORT}` },
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
    },
  ],
});
