import { defineConfig } from 'playwright/test';
import shared from './playwright.config.ts';

export default defineConfig(shared, {
  fullyParallel: true,
  globalSetup: './site-preview.js',
  outputDir: '../.local/test-results/website',
  testDir: '../site/tests',
});
