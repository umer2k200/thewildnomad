import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'tests',
  testMatch: '*.spec.ts',
  workers: 1,
  timeout: 180000,
  expect: { timeout: 20000 },
  use: {
    baseURL: process.env.BASE_URL || 'http://127.0.0.1:3210',
    channel: process.env.BROWSER_CHANNEL || 'chrome',
    screenshot: 'only-on-failure',
    reducedMotion: 'reduce',
  },
  reporter: 'list',
})
