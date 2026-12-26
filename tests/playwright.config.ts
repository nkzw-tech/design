import { availableParallelism } from 'node:os';
import { defineConfig } from 'playwright/test';

export default defineConfig({
  expect: { timeout: 5000 },
  forbidOnly: !!process.env.CI,
  outputDir: '../.local/test-results/package',
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    // Concurrent WebKit pages can stall frame delivery on the Linux runners.
    { name: 'webkit', use: { browserName: 'webkit' }, workers: process.env.CI ? 1 : undefined },
  ],
  reporter: process.env.CI ? 'github' : 'list',
  retries: 0,
  testDir: './e2e',
  timeout: process.env.CI ? 60_000 : 30_000,
  use: {
    actionTimeout: process.env.CI ? 15_000 : 5000,
    // Motion tests opt in. Functional assertions should not sample a moving control.
    reducedMotion: 'reduce',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  workers: Math.min(process.env.CI ? 4 : 6, availableParallelism()),
});
