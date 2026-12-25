import assert from 'node:assert/strict';
import { build } from 'vite-plus';
import { test as base } from '../page.js';
async function bundle(entry) {
  const fixture = await build({
    build: {
      ...(entry.endsWith('.css')
        ? { rollupOptions: { input: entry } }
        : { lib: { entry, formats: ['iife'], name: 'Fixture' } }),
      write: false,
    },
    configFile: false,
    define: { 'process.env.NODE_ENV': '"production"' },
    logLevel: 'error',
  });
  return (Array.isArray(fixture) ? fixture[0] : fixture).output;
}
const fixtures = new Map();
export function fixture(entry) {
  if (!fixtures.has(entry)) {
    fixtures.set(entry, bundle(entry));
  }
  return fixtures.get(entry);
}

export const test = base.extend({
  button: async ({ page }, provide) => {
    await provide((name) => page.getByRole('button', { exact: true, name }));
  },
  fits: async ({ page }, provide) => {
    const fits = async (width) => {
      await page.setViewportSize({ height: 820, width });
      assert.ok(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        'overflow at ' + width + ' ' + page.url(),
      );
    };
    await provide(fits);
  },
  open: async ({ page }, provide) => {
    await provide((file) => page.goto(new URL('../../dist/' + file, import.meta.url).href));
  },
  style: async ({ page }, provide) => {
    const style = (selector, key) =>
      page
        .locator(selector)
        .first()
        .evaluate((node, k) => getComputedStyle(node)[k], key);
    await provide(style);
  },
});
