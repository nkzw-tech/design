import { defineConfig } from 'playwright/test';
import shared from './playwright.config.ts';

export default defineConfig(shared, {
  outputDir: '../.local/test-results/focus',
  testDir: '..',
  testMatch: ['**/tests/e2e/*.spec.js', '**/site/tests/{guide,library,touch}.spec.js'],
});
