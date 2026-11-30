import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, devices } from '@playwright/test';

function loadStagingTokenFromRootEnv() {
  if (process.env.JUNTOS_SE_FAZ_API_TOKEN) return;
  try {
    const envFile = readFileSync(resolve(process.cwd(), '.env'), 'utf8');
    const entry = envFile
      .split(/\r?\n/)
      .find((line) => line.trim().startsWith('JUNTOS_SE_FAZ_API_TOKEN='));
    if (!entry) return;
    const value = entry.slice(entry.indexOf('=') + 1).trim();
    const unquoted = value.replace(/^['"]|['"]$/g, '');
    if (unquoted && !unquoted.startsWith('#')) {
      process.env.JUNTOS_SE_FAZ_API_TOKEN = unquoted;
    }
  } catch {
    // CI may not have a local .env file; the workflow secret is optional.
  }
}

loadStagingTokenFromRootEnv();

const baseURL = process.env.E2E_BASE_URL ?? 'http://127.0.0.1:3000';
const apiURL = process.env.E2E_API_URL ?? 'http://127.0.0.1:3001';

process.env.API_INTERNAL_URL ??= apiURL;
process.env.API_INTERNAL_SHARED_SECRET ??=
  'e2e-only-internal-secret-change-me-32';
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
      url: apiURL,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      env: {
        API_INTERNAL_SHARED_SECRET: process.env.API_INTERNAL_SHARED_SECRET,
        AUTH_ALLOWED_ORIGINS: baseURL,
        AUTH_IDENTIFIER_HMAC_ACTIVE_VERSION:
          process.env.AUTH_IDENTIFIER_HMAC_ACTIVE_VERSION,
        AUTH_IDENTIFIER_HMAC_ACTIVE_KEY_BASE64:
          process.env.AUTH_IDENTIFIER_HMAC_ACTIVE_KEY_BASE64,
        JUNTOS_SE_FAZ_API_TOKEN: process.env.JUNTOS_SE_FAZ_API_TOKEN,
      },
    },
    {
      command: 'pnpm --filter @juntosefaz/web dev:e2e',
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
