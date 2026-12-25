import { test as base, expect } from 'playwright/test';
export const test = base.extend({
  page: async ({ offline, page }, provide) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    if (offline) {
      page.on('request', (req) => {
        if (/^https?:/.test(req.url()) && !req.url().startsWith('http://localhost/')) {
          errors.push(req.url());
        }
      });
    }
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          writeText: async (text) => {
            window.copied = text;
          },
        },
      });
    });

    await provide(page);
    expect(errors).toEqual([]);
  },
});
