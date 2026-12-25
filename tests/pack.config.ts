import { defineConfig } from 'playwright/test';
import shared from './playwright.config.ts';

export default defineConfig(shared, {
  globalSetup: './consumer/setup.js',
  outputDir: '../.local/test-results/consumer',
  testDir: './consumer',
});
