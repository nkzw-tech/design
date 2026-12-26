import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { renderDocument } from '@nkzw/design/document';
import { renderReport } from '@nkzw/design/reports';
import { expect } from 'playwright/test';
import { test } from './fixtures.js';
function reportImage(name, color) {
  return (
    '<img alt="' +
    name +
    '" src="data:image/svg+xml,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48"><circle cx="18" cy="18" r="15" fill="' +
        color +
        '"/></svg>',
    ) +
    '">'
  );
}

test.use({ offline: true });
test('native controls and static reports', async ({ open, page, style }) => {
  await page.setContent(
    renderDocument({
      body: '<span class="nkzw-select" style="width:240px"><select><option>A</option></select></span><details class="nkzw-disclosure"><summary>More</summary><div>Text</div></details><dialog class="nkzw-dialog">Details</dialog>',
      title: 'Native controls',
    }),
  );
  assert.equal(
    await page.locator('summary').evaluate((el) => getComputedStyle(el).display),
    'flex',
  );
  assert.equal(await page.locator('select').evaluate((el) => el.offsetWidth), 240);
  const dialog = page.locator('dialog');
  await expect(dialog).not.toBeVisible();
  await dialog.evaluate((el) => el.showModal());
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  await open('starter.html');
  await expect(page.locator('script')).toHaveCount(0);
  const summary = page.locator('details.nkzw-disclosure > summary');
  await summary.locator('svg[aria-hidden="true"]').waitFor();
  assert.equal(await style('summary', 'listStyleType'), 'none');
  const content = page.locator('.nkzw-disclosure > div');
  await expect(content).not.toBeVisible();
  await summary.press('Enter');
  await expect(content).toBeVisible();
  await summary.press('Space');
  await expect(content).not.toBeVisible();
  await page.setContent(
    renderDocument({
      body: '<main class="nkzw-page nkzw-report" data-nkzw-width="wide"><section class="nkzw-report-demo"><figure class="nkzw-report-stage">Preview</figure><div>Notes</div></section></main>',
      title: 'Demo',
    }),
  );
  const size = page.viewportSize();
  for (const width of [1280, 390]) {
    await page.setViewportSize({ height: 850, width });
    const frame = await page.locator('figure').boundingBox();
    const notes = await page.locator('section > div').boundingBox();
    assert.equal(notes.y === frame.y, width === 1280);
    assert.equal(
      width === 1280 ? notes.x - frame.x - frame.width : notes.y - frame.y - frame.height,
      width === 1280 ? 32 : 16,
    );
    assert.ok(notes.x + notes.width <= width);
  }
  await page.setViewportSize(size);
});

test('editable feedback, search and syntax highlighting', async ({ button, open, page, style }) => {
  await page.setContent(
    await renderReport({
      body: '<main class="nkzw-page nkzw-report"><div data-nkzw-editor="Feedback">**Keep** this</div></main>',
      title: 'Feedback',
    }),
  );
  const feedback = page.getByRole('textbox', { name: 'Feedback' });
  await feedback.locator('strong').getByText('Keep').waitFor();
  await expect(page.locator('textarea, .nkzw-markdown-tools')).toHaveCount(0);
  await feedback.fill('Revise this');
  await page.locator('[data-nkzw-editor][data-value="**Revise this**"]').waitFor();
  await open('report.html');
  const search = page.getByRole('combobox');
  await search.fill('Inbox');
  await page.getByRole('option', { name: 'Inbox' }).waitFor();
  await search.press('Enter');
  await page.waitForURL('**#inbox');
  await button('Copy finding').click();
  assert.match(await page.evaluate(() => window.copied), /240 ms/);
  const token = page.locator('pre.highlights span').first();
  for (const [colorScheme, color] of [
    ['dark', 'rgb(235, 154, 61)'],
    ['light', 'rgb(171, 96, 12)'],
  ]) {
    await page.emulateMedia({ colorScheme });
    assert.equal(await token.evaluate((node) => getComputedStyle(node).color), color);
  }
  assert.match(await style('pre', 'fontFamily'), /Fira Code/);
  for (const weight of [400, 600]) {
    assert.equal(
      await page.evaluate(
        async (w) => (await document.fonts.load(w + ' 14px "Fira Code"'))[0]?.status,
        weight,
      ),
      'loaded',
    );
  }
});

async function workerReport() {
  return renderReport({
    body: await readFile(
      new URL('../../design/skills/report/assets/workers.html', import.meta.url),
      'utf8',
    ),
    title: 'Export capacity',
  });
}

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('read all measurements and follow anchors', async ({ page }) => {
    await page.goto(new URL('../../dist/technical.html', import.meta.url).href);
    await expect(page.locator('[data-nkzw-step]:visible')).toHaveCount(4);
    await expect(page.locator('#times tbody tr')).toHaveCount(4);
    await page.setContent(await workerReport());
    await expect(page.locator('#runs tbody tr')).toHaveCount(8);
    await expect(page.locator('#trace tbody tr')).toHaveCount(9);
    await expect(page.locator('#budget')).toHaveText('640');
    await page.getByRole('link', { name: 'Export time' }).click();
    await page.locator('#duration:target').waitFor();
  });
  test('all images and the source table stay visible', async ({ page }) => {
    await page.setContent(await interactiveReport());
    await expect(page.locator('img')).toHaveCount(10);
    await expect(page.locator('#pool tbody tr')).toHaveCount(3);
  });
});

test('worker comparison, navigation and responsive layout', async ({ button, fits, page }) => {
  const size = page.viewportSize();
  const workers = await workerReport();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setContent(workers);
  const nav = page.getByRole('navigation', { name: 'Report sections' });
  for (const width of [1024, 390]) {
    await fits(width);
    const links = await nav.boundingBox();
    const report = await page.getByRole('main').boundingBox();
    assert.ok(
      width === 1024 ? links.x + links.width <= report.x : links.y + links.height <= report.y,
    );
  }
  await page.setViewportSize(size);
  await nav.getByRole('link', { name: 'Memory budget' }).click();
  await page.locator('#memory:target .nkzw-panel #budget').waitFor();
  await nav.locator('a[aria-current="location"][href="#memory"]').waitFor();
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await nav.locator('a[aria-current="location"][href="#evidence"]').waitFor();
  await page.evaluate(() => window.scrollTo(0, 0));
  await nav.locator('a[aria-current="location"][href="#recommendation"]').waitFor();
  const curve = page.getByRole('slider', { name: 'Workers' });
  await curve.press('End');
  await expect(curve).toHaveAttribute('aria-valuetext', '8, 12 s');
  await page.locator('.nkzw-equation-inputs').getByText('896 MB', { exact: true }).waitFor();
  await page.getByRole('spinbutton', { name: 'Workers' }).press('ArrowLeft');
  await expect(curve).toHaveAttribute('aria-valuetext', '7, 12.4 s');
  await page.getByRole('spinbutton', { name: 'Memory budget' }).press('ArrowRight');
  await page.locator('.nkzw-number-text').getByText('160', { exact: true }).waitFor();
  const memory = page.getByRole('slider', { name: 'Memory' });
  const cpu = page.getByRole('slider', { name: 'CPU' });
  await memory.press('ArrowRight');
  await expect(cpu).toHaveAttribute('aria-valuetext', '10 s, 88%');
  await cpu.press('Escape');
  await expect(button('Follow pointer')).toBeDisabled();
  for (const width of [320, 390, 1024]) {
    await fits(width);
  }
});

const before = reportImage('Original', 'navy');
const after = reportImage('Revision', 'teal');
test('images, layers and framing', async ({ button, fits, page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setContent(
    await renderReport({
      body: `<main class="nkzw-page nkzw-report">
      <div data-nkzw-comparison-lens aria-label="Overlay" data-variant="split">${before}${after}</div>
      <div data-nkzw-exploded-view aria-label="Drawing" data-variant="spread">${before}${after}</div>
      <div data-nkzw-expandable-surface data-variant="panorama"><figure>${before}<figcaption>Earlier version</figcaption></figure><figure>${after}</figure></div>
      <div data-nkzw-image-atmosphere><figure>${after}<figcaption>Updated palette</figcaption></figure></div>
      <div data-nkzw-interactive-equation="missing">Original result</div>
      <div data-nkzw-linked-exploration="incomplete">Missing reading</div>
      <table id="incomplete"><thead><tr><th>Time</th><th>Rate</th></tr></thead><tbody><tr><td>0</td><td>1</td></tr><tr><td>1</td><td></td></tr></tbody></table>
    </main>`,
      title: 'Visual comparison',
    }),
  );
  await button('Overlay').press('Enter');
  await expect(button('Overlay')).toHaveAttribute('aria-pressed', 'true');
  const layer = page.locator('.nkzw-layer-list').getByRole('button', { name: 'Revision' });
  await layer.click();
  await expect(layer).toHaveAttribute('aria-pressed', 'false');
  await button('Assemble').click();
  await expect(page.getByRole('slider')).toHaveValue('0');
  await page.locator('.nkzw-surface-covers').getByText('Original').click();
  await page.getByText('Earlier version').waitFor();
  await button('Collection').press('Escape');
  await page.locator('.nkzw-surface-covers').waitFor();
  await page.locator('.nkzw-image-atmosphere[style*="--nkzw-ink-a"]').waitFor();
  assert.equal(
    await page.locator('[data-nkzw-interactive-equation]').innerText(),
    'Original result',
  );
  await expect(page.locator('[data-nkzw-linked-exploration]')).toHaveText('Missing reading');
  await fits(320);
  await fits(1024);
});

async function interactiveReport() {
  const interactive = `<main class="nkzw-page nkzw-report">
   <div data-nkzw-direct-manipulation aria-label="Stage">${before}${after}</div>
   <div data-nkzw-direct-manipulation data-variant="filmstrip" aria-label="Film">${before}${after}</div>
   <div data-nkzw-selective-undo aria-label="Patches">${before}${after.replace('<img', '<img data-x=".5" data-y=".5"')}</div>
   <div data-nkzw-selective-undo data-variant="stack" aria-label="Stack">${before}${after}</div>
   <div data-nkzw-shared-framing data-aspect-ratio="1" data-variant="pins">${before}<span data-ratio=".5">Portrait</span><span data-x=".2" data-y=".5">Face</span></div>
   <div data-nkzw-shared-framing data-aspect-ratio="1">${after}<span data-ratio=".5">Portrait</span></div>
   <div data-nkzw-elastic-budget="pool"></div>
   <div data-nkzw-elastic-budget="pool" data-variant="mix" aria-label="Mix"></div>
   <table id="pool"><thead><tr><th>Task</th><th data-unit="ms">Duration</th></tr></thead><tbody>
   <tr><td>Read</td><td>20</td></tr><tr><td>Write</td><td>35</td></tr><tr><td>Wait</td><td>45</td></tr></tbody></table>
   <div data-nkzw-elastic-budget="missing">Keep the evidence</div>
  </main>`;
  return renderReport({ body: interactive, title: 'Explore' });
}
test('interactive controls preserve the evidence', async ({ button, fits, page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const report = await interactiveReport();
  await page.setContent(report);
  for (const name of ['Stage', 'Film']) {
    const slider = page.getByRole('slider', { exact: true, name });
    await slider.press('End');
    await expect(slider).toHaveAttribute('aria-valuetext', 'Revision');
  }
  for (const name of ['Patches', 'Stack']) {
    const edits = page.getByRole('group', { exact: true, name });
    // Keep the pointer off the edit so its hover preview can't invert the committed scene.
    await edits.getByRole('button', { name: 'Remove Revision' }).press('Enter');
    await edits.getByRole('button', { name: 'Add Revision' }).waitFor();
    await edits.getByText('0 of 1 edits applied').waitFor();
    await expect(edits.locator('.nkzw-undo-scene img')).toHaveCount(1);
  }
  await button('Face').click();
  await expect(button('Face')).toHaveAttribute('aria-pressed', 'true');
  const focus = page.getByRole('slider', { name: 'Crops focus' });
  await focus.press('End');
  await expect(focus).toHaveAttribute('aria-valuenow', '75');
  const group = page.getByRole('group', { name: 'Duration' });
  await group.getByRole('slider', { name: 'Read' }).press('ArrowRight');
  assert.equal(
    await group.getByRole('slider', { name: 'Read' }).getAttribute('aria-valuetext'),
    '21 ms',
  );
  await page.getByRole('button', { name: /^Favor Write / }).click();
  assert.equal(
    await page
      .getByRole('group', { name: 'Mix' })
      .getByRole('slider', { name: 'Write' })
      .inputValue(),
    '100',
  );
  await expect(page.locator('#pool tbody td').first()).toHaveText('Read');
  await page.getByText('Keep the evidence').waitFor();
  await fits(320);
  await fits(1024);
});

test('standalone reports share localized labels and retain English fallbacks offline', async ({
  button,
  page,
}) => {
  const copy = 'Kopieren & "teilen" </script>';
  await page.setContent(
    await renderReport({
      body: '<div data-nkzw-steps><div data-nkzw-step="Start">A</div><div data-nkzw-step="Ende">B</div></div><span id="text">Hallo</span><span data-nkzw-copy="text"></span>',
      dir: 'ltr',
      locale: 'de-DE',
      messages: { copy, nextStep: 'Weiter' },
      title: 'Beispiel',
    }),
  );
  await expect(page.locator('html')).toHaveAttribute('lang', 'de-DE');
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  await expect(page.getByRole('button', { name: copy })).toBeVisible();
  await button('Weiter').click();
  await expect(page.locator('[data-nkzw-step]:visible')).toHaveText('B');
  await button('Restart').click();
  await expect(page.locator('[data-nkzw-step]:visible')).toHaveText('A');
});

test('manual steps and sorted measurements', async ({ button, fits, open, page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.clock.install();
  await open('technical.html');
  const active = page.locator('[data-nkzw-step]:visible');
  await page.getByRole('group', { exact: true, name: 'Steps' }).waitFor();
  await expect(button('Play')).toHaveCount(0);
  await page.clock.fastForward(10_000);
  await expect(active).toHaveAttribute('data-nkzw-step', 'Check Design');
  await button('Next step').click();
  assert.match(await active.innerText(), /Skip Web/);
  await button('Previous step').click();
  await expect(button('Previous step')).toBeDisabled();
  await page.getByRole('slider').press('End');
  assert.match(await active.innerText(), /Skip Icons/);
  await expect(button('Next step')).toBeDisabled();
  await button('Restart').click();
  assert.match(await active.innerText(), /Keep Design/);
  for (const metric of ['Median', 'p95']) {
    await page.locator('.nkzw-segments label').filter({ hasText: metric }).click();
    const bars = page.getByRole('list', { name: metric }).getByRole('listitem');
    await bars.first().waitFor();
    await expect(bars).toHaveCount(4);
    const values = await bars.locator('strong').allTextContents();
    assert.deepEqual(
      values,
      values.toSorted((a, b) => Number.parseFloat(a) - Number.parseFloat(b)),
    );
    assert.equal(
      await bars
        .last()
        .locator('.nkzw-bar-track span')
        .evaluate((el) => el.style.width),
      '100%',
    );
  }
  await expect(page.locator('#times')).toBeVisible();
  await page.getByText('Show the filter').click();
  for (const width of [320, 390, 1024]) {
    await fits(width);
  }
});

test('timed playback and reduced motion', async ({ button, page }) => {
  const active = page.locator('[data-nkzw-step]:visible');
  await page.clock.install();
  const simulation = await readFile(
    new URL('../../design/skills/report/assets/playback.html', import.meta.url),
    'utf8',
  );
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setContent(await renderReport({ body: simulation, title: 'Queues' }));
  await button('Play').waitFor();
  await page.clock.fastForward(5000);
  await expect(active).toHaveAttribute('data-nkzw-step', 'Ready');
  await button('Play').click();
  await button('Pause').click();
  await page.clock.fastForward(2000);
  await expect(active).toHaveAttribute('data-nkzw-step', 'First round');
  const remaining = () =>
    page
      .locator('.queues .nkzw-bar-track span')
      .evaluateAll((bars) =>
        bars.map((bar) =>
          Math.round(
            (4 * bar.getBoundingClientRect().width) /
              bar.parentElement.getBoundingClientRect().width,
          ),
        ),
      );
  assert.deepEqual(await remaining(), [3, 2]);
  await button('Play').click();
  await page.getByText('Second round', { exact: true }).waitFor();
  await page.clock.fastForward(600);
  await page.getByText('Third round', { exact: true }).waitFor();
  await page.clock.fastForward(600);
  await button('Play').waitFor();
  await expect(active).toHaveAttribute('data-nkzw-step', 'Fourth round');
  assert.deepEqual(await remaining(), [0, 0]);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await button('Play').click();
  await button('Next step').click();
  await page.clock.fastForward(2000);
  await expect(active).toHaveAttribute('data-nkzw-step', 'First round');
  await button('Restart').click();
  await expect(active).toHaveAttribute('data-nkzw-step', 'Ready');
});

test('the report starter lets readers find the cache break-even point', async ({ fits, page }) => {
  const body = await readFile(
    new URL('../../design/skills/report/assets/comparison.html', import.meta.url),
    'utf8',
  );
  await page.setContent(await renderReport({ body, title: 'Search latency' }));
  const hits = page.getByRole('spinbutton', { name: 'Cache hits per 100 searches' });
  await expect(page.locator('#times')).toBeVisible();
  const answer = page.locator('#decision');
  const first = page.locator('#ranking li').first();
  await expect(answer).toContainText('save 40 ms');
  await hits.press('Home');
  await expect(first).toContainText('Direct');
  await expect(answer).toContainText('Search directly to save 20 ms');
  await hits.press('PageUp');
  await hits.press('PageUp');
  await expect(answer).toContainText('Both take 120 ms');
  await hits.press('End');
  await expect(first).toContainText('With cache');
  await expect(first).toContainText('40 ms');
  await expect(answer).toContainText('save 80 ms');
  await fits(390);
});
