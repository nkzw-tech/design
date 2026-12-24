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
      'build:all': {
        command: [],
        dependsOn: ['build:fixtures', 'build:site'],
      },
      'build:editor': {
        command: 'node --run build',
        cwd: 'editor',
      },
      'build:fixtures': {
        cache: { output: ['dist/*.html', 'dist/slides/index.html'] },
        command: 'node scripts/build.js',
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
        dependsOn: [
          'test:browser',
          'test:site',
          'test:pack',
          'test:bundle',
          'test:unit',
          'test:check',
          'test:compiler',
        ],
      },
      'test:browser': {
        // Playwright reads the file URLs in a separate process.
        cache: { input: [{ auto: true }, 'dist/*.html', 'dist/slides/index.html'], output: [] },
        command: 'node scripts/test.js',
        dependsOn: ['build:fixtures'],
      },
      'test:bundle': {
        command: 'node scripts/test-bundle.js',
        dependsOn: ['build:package'],
      },
      'test:check': {
        command: 'vp check',
        dependsOn: ['build:site'],
      },
      'test:compiler': {
        command: 'node scripts/test-compiler.js',
      },
      'test:pack': {
        // The release job needs the actual tested archives outside the workspace.
        cache: process.env.NKZW_PACK_DIR
          ? false
          : {
              input: [
                'scripts/test-pack.js',
                'pnpm-lock.yaml',
                'pnpm-workspace.yaml',
                'package.json',
                '{design,editor}/{package.json,LICENSE,README.md}',
                '{design,editor}/dist/**',
                'design/{skills,scripts}/**',
              ],
              output: [],
            },
        command: 'node scripts/test-pack.js',
        dependsOn: ['build:package'],
      },
      'test:site': {
        cache: {
          // Preview reads the built worker. Its local state and deploy pointer are transient.
          input: [
            { auto: true },
            'site/.cloudflare/output/**',
            '!site/.void',
            '!site/.void/**',
            '!site/.wrangler/**',
          ],
          output: [],
        },
        command: 'node scripts/test-site.js',
        dependsOn: ['build:site'],
      },
      'test:unit': {
        command: 'vp test run',
        dependsOn: ['build:package'],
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
