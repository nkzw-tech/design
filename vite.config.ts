import { availableParallelism } from 'node:os';
import nkzw from '@nkzw/oxlint-config/vite-plus/with-sorting';
import { defineConfig } from 'vite-plus';
import { fastForks } from 'vitest-pool-fastforks';

// The Linux runner stalls WebKit frames when all three browser suites overlap.
// Let the component tests finish while the other two suites build their fixtures.
const afterComponents = process.env.CI ? ['test:components'] : [];
const generated = ['.local/', 'design/docs/', 'coverage/', '**/dist/'];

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
        // Starters are copied to standalone projects and import the public package.
        files: ['design/skills/{docs,report}/assets/**'],
        rules: { 'workspaces/no-absolute-imports': 'off' },
      },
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
      'build:all': {
        command: [],
        dependsOn: ['build:fixtures', 'build:guide', 'build:site'],
      },
      'build:docs': {
        cache: {
          input: [
            'site/src/**',
            'site/examples/offline.html',
            'scripts/build-docs.js',
            'docs/**',
            'design/package.json',
            'dist/library.html',
          ],
          output: ['design/docs/**'],
        },
        command: 'node scripts/build-docs.js',
        dependsOn: ['build:guide'],
      },
      'build:editor': {
        command: 'node --run build',
        cwd: 'editor',
      },
      'build:fixtures': {
        cache: {
          input: [
            { auto: true },
            'design/skills/report/assets/**',
            'design/skills/report/scripts/**',
          ],
          output: [
            'dist/starter.html',
            'dist/report.html',
            'dist/technical.html',
            'dist/workspace.html',
            'dist/slides/index.html',
          ],
        },
        command: 'node scripts/build.js',
        dependsOn: ['build:package'],
      },
      'build:guide': {
        cache: { output: ['dist/library.html'] },
        command: 'node scripts/build-guide.js',
        dependsOn: ['build:package'],
      },
      'build:package': {
        // Keep cleanup, declarations, compilation and assets in one cache entry per package.
        command: 'node --run build',
        cwd: 'design',
        dependsOn: ['build:editor'],
      },
      'build:site': {
        // Void passes deployment settings and writes a Wrangler pointer only for deploys.
        cache:
          process.env.VOID_CLOUDFLARE_DEPLOY_BUILD === '1'
            ? false
            : {
                input: [
                  { auto: true },
                  '!site/.void/**',
                  '!site/.cloudflare/**',
                  '!site/dist/**',
                  '!site/.wrangler/**',
                ],
                output: [
                  'site/.cloudflare/output/**',
                  'site/dist/**',
                  'site/.void/preview-deploy-config.json',
                  'site/.void/*.ts',
                  'site/.void/tsconfig.json',
                ],
              },
        command: 'vp build',
        cwd: 'site',
        dependsOn: ['build:package'],
      },
      'test:all': {
        command: [],
        dependsOn: ['test:package', 'test:website'],
      },
      'test:browser': {
        // Playwright reads the file URLs in a separate process.
        cache: {
          input: [
            { auto: true },
            'tests/e2e/**',
            'tests/page.js',
            'tests/playwright.config.ts',
            'dist/starter.html',
            'dist/report.html',
            'dist/technical.html',
            'dist/workspace.html',
            'dist/slides/index.html',
          ],
          output: [],
        },
        command: 'playwright test -c tests/playwright.config.ts',
        dependsOn: ['build:fixtures', ...afterComponents],
      },
      'test:bundle': {
        command: 'node scripts/test-bundle.js',
        dependsOn: ['build:package'],
      },
      'test:check': {
        command: 'vp check',
        dependsOn: ['build:site'],
      },
      'test:check:packages': {
        command: 'vp check design editor',
        dependsOn: ['build:package'],
      },
      'test:compiler': {
        command: [],
        dependsOn: ['test:compiler:packages', 'test:compiler:site'],
      },
      'test:compiler:packages': {
        command: 'node scripts/test-compiler.js design editor',
      },
      'test:compiler:site': {
        command: 'node scripts/test-compiler.js site',
      },
      'test:components': {
        command: 'vp test run --config tests/components.config.ts',
        dependsOn: ['build:package'],
      },
      'test:pack': {
        // The release job needs the actual tested archives outside the workspace.
        cache: process.env.NKZW_PACK_DIR
          ? false
          : {
              input: [
                'tests/consumer/**',
                'tests/pack.config.ts',
                'tests/playwright.config.ts',
                'pnpm-lock.yaml',
                'pnpm-workspace.yaml',
                'package.json',
                '{design,editor}/{package.json,LICENSE,README.md}',
                '{design,editor}/dist/**',
                'design/{skills,scripts,docs}/**',
              ],
              output: [],
            },
        command: 'playwright test -c tests/pack.config.ts',
        dependsOn: ['build:docs', ...afterComponents],
      },
      'test:package': {
        command: [],
        dependsOn: [
          'test:browser',
          'test:check:packages',
          'test:pack',
          'test:bundle',
          'test:unit',
          'test:components',
          'test:compiler:packages',
        ],
      },
      'test:site': {
        cache: {
          // Preview reads the built worker. Its local state and deploy pointer are transient.
          input: [
            { auto: true },
            'site/.cloudflare/output/**',
            'site/tests/**',
            'tests/page.js',
            'tests/playwright.config.ts',
            'tests/website.config.ts',
            'tests/site-preview.js',
            'dist/library.html',
            '!site/.void',
            '!site/.void/**',
            '!site/.wrangler/**',
          ],
          output: [],
        },
        command: 'playwright test -c tests/website.config.ts',
        dependsOn: ['build:site', 'build:guide'],
      },
      'test:unit': {
        command: 'vp test run',
        dependsOn: ['build:package'],
      },
      'test:website': {
        command: [],
        dependsOn: ['test:site', 'test:check', 'test:compiler:site'],
      },
    },
  },
  staged: { '*': 'vp check --fix' },
  test: {
    clearMocks: true,
    include: ['design/src/**/__tests__/**/*.test.{ts,tsx}'],
    // The CLI tests spend most of their time waiting for independent child processes.
    maxConcurrency: Math.min(6, availableParallelism()),
    maxWorkers: 2,
    pool: fastForks(),
  },
});
