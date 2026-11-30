import { defineConfig, devices } from '@playwright/test';

const baseURL = process.env.E2E_BASE_URL ?? 'http://127.0.0.1:3000';
const apiURL = process.env.E2E_API_URL ?? 'http://127.0.0.1:3001';

process.env.API_INTERNAL_URL ??= apiURL;
process.env.API_INTERNAL_SHARED_SECRET ??= 'e2e-only-internal-secret-change-me-32';
process.env.AUTH_ALLOWED_ORIGINS ??= baseURL;
process.env.AUTH_IDENTIFIER_HMAC_ACTIVE_VERSION ??= 'e2e-v1';
process.env.AUTH_IDENTIFIER_HMAC_ACTIVE_KEY_BASE64 ??=
  'MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  outputDir: 'test-results/e2e',
  use: {
    baseURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: 'pnpm --filter @juntosefaz/api start:dev',
      url: `${apiURL}/api/v1/health/database`,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      env: {
        API_INTERNAL_SHARED_SECRET: process.env.API_INTERNAL_SHARED_SECRET,
        AUTH_ALLOWED_ORIGINS: baseURL,
        AUTH_IDENTIFIER_HMAC_ACTIVE_VERSION:
          process.env.AUTH_IDENTIFIER_HMAC_ACTIVE_VERSION,
        AUTH_IDENTIFIER_HMAC_ACTIVE_KEY_BASE64:
          process.env.AUTH_IDENTIFIER_HMAC_ACTIVE_KEY_BASE64,
      },
    },
    {
      command: 'pnpm --filter @juntosefaz/web dev -- --hostname 127.0.0.1',
      url: baseURL,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      env: {
        API_INTERNAL_URL: apiURL,
        API_INTERNAL_SHARED_SECRET: process.env.API_INTERNAL_SHARED_SECRET,
      },
    },
  ],
});
