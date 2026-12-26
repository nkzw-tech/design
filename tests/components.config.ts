import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

declare module 'vitest/browser' {
  interface BrowserCommands {
    dragSlider(label: string, fraction: number): Promise<void>;
    releaseSlider(): Promise<void>;
    setReducedMotion(reduce: boolean): Promise<void>;
  }
}

export default defineConfig({
  // Scan the linked package before opening the browser, including imports reached through re-exports.
  optimizeDeps: {
    entries: ['tests/components/**/*.test.tsx', 'design/dist/index.js', 'editor/dist/code.js'],
  },
  resolve: { dedupe: ['react', 'react-dom'] },
  test: {
    attachmentsDir: '.local/test-results/components',
    browser: {
      commands: {
        async setReducedMotion({ page }, reduce: boolean) {
          await page.emulateMedia({ reducedMotion: reduce ? 'reduce' : 'no-preference' });
        },
        // Keep the real pointer captured so the test can inspect the preview before release.
        async dragSlider({ iframe, page }, label: string, fraction: number) {
          const track = iframe.getByRole('slider', { exact: true, name: label });
          await track.scrollIntoViewIfNeeded();
          const box = await track.boundingBox();
          if (!box) {
            throw new Error('No slider bounds for ' + label);
          }
          const middle = box.y + box.height / 2;
          await page.mouse.move(box.x + 2, middle);
          await page.mouse.down();
          await page.mouse.move(box.x + box.width * fraction, middle, { steps: 6 });
        },
        async releaseSlider({ page }) {
          await page.mouse.up();
        },
      },
      enabled: true,
      headless: true,
      instances: [{ browser: 'chromium' }, { browser: 'webkit' }],
      provider: playwright({ contextOptions: { reducedMotion: 'reduce' } }),
      viewport: { height: 720, width: 1024 },
    },
    include: ['tests/components/**/*.test.tsx'],
    // Avoid competing browser processes during focus changes on Linux CI.
    maxWorkers: process.env.CI ? 1 : 2,
  },
});
