import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.ts',
  timeout: 20000,
  workers: 2,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:4323/HK-Explorer/',
    ...(process.env.HK_CHROME==='1'||(!process.env.CI && process.platform === 'win32')
      ? { channel: 'chrome' }
      : {}),
    serviceWorkers: 'block',
    viewport: { width: 1440, height: 960 },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  globalSetup: './tests/server.ts',
})
