import nkzw from '@nkzw/oxlint-config/vite-plus/with-sorting';
import { defineConfig } from 'vite-plus';
import { fastForks } from 'vitest-pool-fastforks';

const generated = ['.local/', 'coverage/', '**/dist/'];

export default defineConfig({
  fmt: {
    $schema: './node_modules/oxfmt/configuration_schema.json',
    experimentalSortImports: { newlinesBetween: false },
    experimentalSortPackageJson: { sortScripts: true },
    ignorePatterns: [...generated, 'pnpm-lock.yaml'],
    singleQuote: true,
  },
  lint: {
    env: { browser: true, node: true },
    extends: [nkzw],
    ignorePatterns: generated,
    jsPlugins: ['eslint-plugin-workspaces'],
    options: { typeCheck: true },
    overrides: [
      {
        files: ['**/scripts/**', '**/__tests__/**'],
        rules: { 'no-console': 'off', 'react/globals': 'off' },
      },
    ],
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
      'workspaces/no-absolute-imports': 'error',
      'workspaces/no-relative-imports': 'error',
    },
  },
  run: {
    tasks: {
      'build:all': { command: 'vp run build' },
      'test:all': {
        command: [
          'vp run build:all',
          'vp check',
          'vp test run',
          'vp run test:compiler',
          'node scripts/test-bundle.js',
          'vp run test:pack',
          'node scripts/test-site.js',
          'vp run test:browser',
        ],
      },
    },
  },
  staged: { '*': 'vp check --fix' },
  test: {
    clearMocks: true,
    include: ['design/src/**/__tests__/**/*.test.{ts,tsx}'],
    maxConcurrency: 2,
    pool: fastForks(),
  },
});
