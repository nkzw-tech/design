import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { expect } from 'playwright/test';
import { test, fixture } from './fixtures.js';

test.use({ offline: true, reducedMotion: 'no-preference' });
test('ReMDX appearance, transitions and custom slides', async ({ page: slides }) => {
  const deck = await fixture('scripts/deck.tsx');
  const html = await readFile('dist/slides/index.html', 'utf8');
  await slides.route('**/*', (route) =>
    route.fulfill({
      body: route.request().url().includes('custom') ? '<!doctype html><div id="app"></div>' : html,
      contentType: 'text/html',
    }),
  );
  await slides.addInitScript(() => {
    window.playback = [];
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (frames, options) {
      window.playback.push({ duration: options.duration, frames });
      return animate.call(this, frames, options);
    };
  });
  await slides.goto('http://localhost/slide-1');
  const appearancePicker = slides.getByLabel('Appearance');
  await appearancePicker.waitFor();
  await expect(appearancePicker).toHaveValue('auto');
  const checkColors = async (dark) => {
    assert.equal(
      await slides
        .locator('h1')
        .first()
        .evaluate((node) => getComputedStyle(node).color),
      dark ? 'rgb(230, 230, 230)' : 'rgb(17, 17, 17)',
    );
    assert.equal(
      await slides
        .locator('pre .line span')
        .first()
        .evaluate((node) => getComputedStyle(node).color),
      dark ? 'rgb(235, 154, 61)' : 'rgb(197, 110, 14)',
    );
  };
  await slides.emulateMedia({ colorScheme: 'dark' });
  await checkColors(true);
  await appearancePicker.selectOption('light');
  await checkColors(false);
  await slides.emulateMedia({ colorScheme: 'light' });
  await appearancePicker.selectOption('dark');
  await checkColors(true);
  await appearancePicker.selectOption('auto');
  await checkColors(false);
  await appearancePicker.focus();
  await appearancePicker.press('Escape');
  assert.match(
    await slides
      .locator('code')
      .first()
      .evaluate((node) => getComputedStyle(node).fontFamily),
    /Fira Code/,
  );
  const advance = async (key, title) => {
    await slides.evaluate(() => {
      window.playback = [];
    });
    await slides.keyboard.press(key);
    await slides.getByRole('heading', { name: title }).waitFor();
    return slides.evaluate(() => window.playback);
  };
  for (const [key, title, direction] of [
    ['ArrowRight', 'Which tags stay?', 18],
    ['ArrowLeft', 'Filtering selected tags', -18],
  ]) {
    const events = await advance(key, title);
    assert.equal(events.length, 2);
    assert.equal(
      events.find((event) => event.duration === 500).frames[0].transform,
      'translate(' + direction + 'px, 18px) scale(0.985)',
    );
    assert.equal(events.find((event) => event.duration === 360).frames[1].filter, 'blur(8px)');
  }
  await slides.emulateMedia({ reducedMotion: 'reduce' });
  assert.deepEqual(await advance('ArrowRight', 'Which tags stay?'), []);
  await expect(slides.getByRole('row')).toHaveCount(5);
  await slides.emulateMedia({ colorScheme: 'light', reducedMotion: 'no-preference' });
  await slides.goto('http://localhost/custom/slide-1');
  await slides.addStyleTag({
    content: deck.find((item) => item.fileName.endsWith('.css')).source,
  });
  await slides.addScriptTag({ content: deck.find((item) => item.type === 'chunk').code });
  await slides.getByRole('heading', { name: 'Start' }).waitFor();
  await expect(appearancePicker).toHaveCount(0);
  assert.equal(
    await slides
      .locator('.nkzw-round')
      .first()
      .evaluate((node) => getComputedStyle(node).cornerShape),
    'superellipse(1)',
  );
  assert.equal(
    await slides
      .locator('h1')
      .first()
      .evaluate((node) => getComputedStyle(node).color),
    'rgb(230, 230, 230)',
  );
  assert.deepEqual(await advance('ArrowRight', 'Finish'), []);
  assert.equal(
    await slides
      .getByRole('heading', { name: 'Finish' })
      .evaluate((node) => getComputedStyle(node).color),
    'rgb(102, 51, 153)',
  );
});
