import assert from 'node:assert/strict';
import { expect } from 'playwright/test';
import { checkOverview } from '../../design/skills/mockup/scripts/check-overview.mjs';
import { test, fixture } from './fixtures.js';

test.use({ offline: true });
test('mockup choices, annotations and combined preview', async ({ button, fits, page }) => {
  const output = await fixture('scripts/mockup-fixture.tsx');
  const combined = button('Combined preview');
  for (const scenario of ['single', 'independent', 'combined']) {
    await page.setContent('<body data-scenario="' + scenario + '"><div id="root"></div></body>');
    await page.addStyleTag({
      content: output.find((item) => item.fileName.endsWith('.css')).source,
    });
    await page.addScriptTag({ content: output.find((item) => item.type === 'chunk').code });
    await page.locator(scenario === 'single' ? '.mock-canvas' : '.mock-overview').waitFor();
    assert.equal(await combined.count(), Number(scenario === 'combined'));
    if (scenario === 'independent') {
      const original = page.viewportSize();
      for (const width of [1280, 390]) {
        await page.setViewportSize({ height: 600, width });
        await checkOverview(page);
        await expect(page.locator('.mock-snapshot [inert] p')).toHaveCount(12);
        await expect(page.getByText(/Favorites books in cards/)).not.toBeInViewport();
      }
      await page.setViewportSize(original);
    }
  }
  await expect(page.locator('.mock-tile .mock-recommendation')).toHaveCount(2);
  await expect(page.locator('.mock-tile[data-picked="true"]')).toHaveCount(0);
  await page.keyboard.press('?');
  await page.getByRole('dialog', { name: 'Keyboard shortcuts' }).waitFor();
  await page.keyboard.press('Escape');
  await button('Open B · Cards').first().press('ArrowDown');
  assert.ok(
    await button('Open B · Cards')
      .last()
      .evaluate((node) => node === document.activeElement),
  );
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Enter');
  await button('Next').waitFor();
  await expect(page.locator('.mock-footer .mock-recommendation')).toHaveText(
    'Recommended · B · Cards — Cover art makes a familiar book easier to spot.',
  );
  const note = page.getByRole('textbox', { name: 'Notes on search' });
  await note.fill('Keep this');
  // Match ProseMirror's modifier to the browser platform, not the test host.
  const mac = await page.evaluate(() => /Mac|iP(hone|[oa]d)/.test(navigator.platform));
  await note.selectText();
  await page.keyboard.press(mac ? 'Meta+b' : 'Control+b');
  await note.locator('strong').waitFor();
  await note.press('ArrowLeft');
  await button('Overview').click();
  await expect(page.locator('textarea, .nkzw-markdown-tools')).toHaveCount(0);
  assert.deepEqual(
    await page
      .locator('.mock-heading')
      .evaluateAll((groups) => groups.map((group) => getComputedStyle(group).alignItems)),
    ['baseline', 'baseline'],
  );
  await button('Add note').last().click();
  const saved = page.getByRole('dialog').getByRole('textbox', { name: 'Notes on saved' });
  await saved.fill('Other note');
  await page.keyboard.press('Escape');
  await button('Open A · Rows').first().click();
  await note.locator('strong').getByText('Keep this').waitFor();
  await button('Decisions').click();
  await page.locator('.mock-record .nkzw-markdown strong').getByText('Keep this').waitFor();
  await page.locator('.mock-record .nkzw-markdown').getByText('Other note').waitFor();
  await page.locator('.nkzw-popover .mock-summary').waitFor();
  const records = page.locator('.mock-record');
  assert.deepEqual(
    await records.evaluateAll((rows) => rows.map((row) => getComputedStyle(row).borderTopWidth)),
    ['0px', '1px'],
  );
  await page.keyboard.press('Escape');
  await button('Choose A · Rows').click();
  await page.getByRole('radio', { name: 'B · Cards' }).check();
  await combined.click();
  await page.locator('.mock-canvas').getByText('rows and rows').waitFor();
  await button('Preview').click();
  await button('Choose B · Cards').click();
  await page.keyboard.press('c');
  await button('Open Search · B · Cards').waitFor();
  await expect(page.locator('.mock-tile')).toHaveCount(1);
  await page.keyboard.press('n');
  await button('Choose A · Rows').click();
  await page.locator('.mock-footer').getByRole('button', { name: 'Review choices' }).click();
  await button('Open Search · B · Cards').click();
  await button('Next').click();
  await page.locator('.mock-canvas').getByText('rows').waitFor();
  await page.keyboard.press('ArrowLeft');
  await page.locator('.mock-canvas').getByText('cards').waitFor();
  await page.keyboard.press('Escape');
  assert.ok(
    await button('Open Search · B · Cards').evaluate((node) => node === document.activeElement),
  );
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await button('Compare').click();
  await button('Clear A · Rows').click();
  await page.keyboard.press('k');
  await button('Clear B · Cards').waitFor();
  await fits(390);
  await button('More').click();
  await page.getByRole('menuitem', { name: 'Combined preview' }).click();
  await page.locator('.mock-canvas').getByText('cards and rows').waitFor();
  await button('Preview').click();
  await button('Clear B · Cards').waitFor();
});
