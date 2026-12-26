import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { renderDocument } from '@nkzw/design/document';
import { expect } from 'playwright/test';
import { test, fixture } from './fixtures.js';
const corners = (shape) =>
  renderDocument({
    body: `<main data-nkzw="dark">
      <div class="nkzw-panel"></div><div class="nkzw-card"></div>
      <div class="nkzw-segments"><button class="nkzw-button">One</button></div>
      <label class="nkzw-checkbox"><input type="checkbox"></label>
      <label class="nkzw-switch"><input type="checkbox"></label>
      <div class="nkzw-avatar"></div><span class="nkzw-round"></span>
    </main>`,
    shape,
    styles: ':root { --nkzw-base-panel-radius: 36px; }',
    title: 'Corners',
  });

test.use({ offline: true });
test('motion respects overrides in both stylesheet orders', async ({ page, style }) => {
  // A button's explicit motion must win in either stylesheet order.
  const [apollo, cards] = await Promise.all([
    fixture(fileURLToPath(import.meta.resolve('@nkzw/design/apollo.css'))),
    fixture(fileURLToPath(import.meta.resolve('@nkzw/design/cards.css'))),
  ]);
  for (const sheets of [
    [cards, apollo],
    [apollo, cards],
  ]) {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.setContent(`<style>${sheets.map((files) => files.find((file) => file.fileName.endsWith('.css')).source).join('\n')}</style>
      <main data-nkzw="auto">
        <button class="nkzw-button" data-nkzw-motion="playful">Scale</button>
        <div class="nkzw-tree"><span class="nkzw-caret"></span></div>
      </main>`);
    assert.match(await style('button', 'transitionProperty'), /scale/);
    assert.equal(await style('.nkzw-caret', 'transitionDuration'), '0.14s');
    await page
      .locator('main')
      .evaluate((el) => el.style.setProperty('--nkzw-duration-spring', '420ms'));
    assert.equal((await style('button', 'transitionDuration')).split(',')[0], '0.42s');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    assert.equal(await style('button', 'transitionDuration'), '0s');
    assert.equal(await style('.nkzw-caret', 'transitionDuration'), '0s');
  }
});

test('token imports preserve the host layout and appearance', async ({ page, style }) => {
  const tokens = await fixture(fileURLToPath(import.meta.resolve('@nkzw/design/tokens.css')));
  assert.equal(tokens.length, 1);
  assert.ok(tokens[0].fileName.endsWith('.css'));
  assert.doesNotMatch(tokens[0].source, /@font-face|@import|color-scheme:|\.nkzw-/);
  // The host owns appearance and layout when only the variables are imported.
  await page.setContent(`<style>
      :root { --nkzw-space-16: 18px; }
      section { padding: var(--nkzw-space-16); background: var(--nkzw-surface); color: var(--nkzw-text); }
      aside { color-scheme: dark; color: var(--nkzw-accent); background: var(--nkzw-surface); }
    </style>
    <main data-nkzw="auto"><section><aside data-nkzw-accent="green"></aside></section></main>`);
  const original = await page.locator('main').evaluate((node) => {
    const style = getComputedStyle(node);
    return [style.backgroundColor, style.fontFamily, style.colorScheme];
  });
  await page.addStyleTag({ content: tokens[0].source });
  assert.deepEqual(
    await Promise.all(
      ['backgroundColor', 'fontFamily', 'colorScheme'].map((key) => style('main', key)),
    ),
    original,
  );
  assert.equal(await style('section', 'paddingTop'), '18px');
  assert.equal(await style('section', 'color'), 'rgb(17, 17, 17)');
  assert.equal(await style('section', 'backgroundColor'), 'rgb(255, 255, 255)');
  assert.equal(await style('aside', 'color'), 'rgb(113, 206, 135)');
  assert.equal(await style('aside', 'backgroundColor'), 'rgb(28, 28, 28)');

  const themed = page.locator('main');
  await themed.evaluate((node) => {
    node.style.cssText =
      '--nkzw-accent-light:#216747;--nkzw-accent-dark:#98dab8;color:var(--nkzw-accent);background:var(--nkzw-accent-fill);color-scheme:light';
  });
  assert.equal(await style('main', 'color'), 'rgb(33, 103, 71)');
  assert.equal(await style('main', 'backgroundColor'), 'rgb(33, 103, 71)');
  await themed.evaluate((node) => {
    node.style.colorScheme = 'dark';
  });
  assert.equal(await style('main', 'backgroundColor'), 'rgb(152, 218, 184)');
  await themed.evaluate((node) => node.style.setProperty('--nkzw-accent-fill-dark', '#76cf9e'));
  assert.equal(await style('main', 'color'), 'rgb(152, 218, 184)');
  assert.equal(await style('main', 'backgroundColor'), 'rgb(118, 207, 158)');
  await page.locator('aside').evaluate((node) => {
    node.style.backgroundColor = 'var(--nkzw-accent-fill)';
  });
  assert.equal(await style('aside', 'color'), 'rgb(113, 206, 135)');
  assert.equal(await style('aside', 'backgroundColor'), 'rgb(53, 197, 102)');
});

async function complete(page, expected) {
  await page.evaluate(() => window.completeAction());
  await expect(page.locator('#controls [aria-busy=true]')).toHaveCount(0);
  if (expected) {
    await page.locator('#result').getByText(expected, { exact: true }).waitFor();
  }
}

test.describe('async controls', () => {
  test.beforeEach(async ({ page }) => {
    const output = await fixture('scripts/buttons.tsx');
    await page.setContent('<div data-nkzw="light" id="root"></div>');
    await page.addStyleTag({
      content: output.find((item) => item.fileName.endsWith('.css')).source,
    });
    await page.addScriptTag({ content: output.find((item) => item.type === 'chunk').code });
    await page.locator('#fixed').waitFor();
  });
  test('shimmer animates while a button is pending', async ({ page, style }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    assert.equal(await style('span.nkzw-shimmer', 'color'), 'rgba(0, 0, 0, 0)');
    assert.equal(await style('.nkzw-shimmer > span', 'opacity'), '0');
    const pendingButton = page.locator('#shimmer-save');
    assert.equal(await style('#shimmer-save', 'animationName'), 'none');
    await pendingButton.click();
    await page.locator('#shimmer-save[aria-busy=true]').waitFor();
    await expect(pendingButton).toHaveAttribute('data-nkzw-shimmer', 'silver');
    assert.equal(await style('#shimmer-save', 'animationName'), 'nkzw-shimmer');
    await page.evaluate(() => window.completeAction());
    await page.locator('#shimmer-save[aria-busy=true]').waitFor({ state: 'hidden' });
  });
  test('pending labels keep adjacent controls in place', async ({ page }) => {
    for (const [id, label] of [
      ['fixed', 'Saving…'],
      ['plain', 'Saving…'],
      ['small', 'Save'],
      ['unsafe', 'Save'],
      ['invalid', 'Save'],
    ]) {
      const control = page.locator('#' + id);
      const rects = () =>
        control.evaluate((node) =>
          [node, node.nextElementSibling].map((el) => [
            el.offsetLeft,
            el.offsetTop,
            el.offsetWidth,
            el.offsetHeight,
          ]),
        );
      const before = await rects();
      await control.click();
      await page.locator('#' + id + '[aria-busy=true]').waitFor();
      await expect(control, id).toHaveText(label, { useInnerText: true });
      assert.deepEqual(await rects(), before);
      await page.evaluate(() => window.completeAction());
      await page.locator('#' + id + '[aria-busy=true]').waitFor({ state: 'hidden' });
      await expect(control).toHaveText('Save', { useInnerText: true });
      assert.deepEqual(await rects(), before);
    }
  });
  test('field sizing, submission, pagination and confirmation', async ({ button, page, style }) => {
    const mixed = page.locator('#mixed');
    const heights = await mixed.evaluate((row) => {
      const root = row.closest('[data-nkzw]');
      const sizes = ['compact', 'default', 'large', 'touch'].map((density) => {
        root.dataset.density = density;
        const fields = [
          ...row.querySelectorAll('input, select, button'),
          root.querySelector('.nkzw-search .nkzw-typeahead__input'),
        ];
        return fields.map((el) => el.offsetHeight);
      });
      delete root.dataset.density;
      return sizes;
    });
    assert.deepEqual(
      heights,
      [30, 32, 40, 44].map((size) => Array(6).fill(size)),
    );
    await mixed.evaluate((row) => row.style.setProperty('--nkzw-field-height', '42px'));
    assert.equal(await style('#mixed input', 'minHeight'), '42px');
    await button('Submit').click();
    await mixed.locator('[type=submit][aria-busy=true]').waitFor();
    await expect(button('Submit')).toBeDisabled();
    await button('Cancel').click();
    await complete(page, 'Cancelled');

    const pages = page.getByRole('navigation', { name: 'Pages' });
    const currentPage = pages.getByRole('spinbutton', { name: 'Current page' });
    await pages.getByRole('button', { name: 'Next' }).click();
    await page.locator('.nkzw-pagination[aria-busy=true]').waitFor();
    await expect(pages.locator('button:disabled')).toHaveCount(2);
    await expect(currentPage).toBeDisabled();
    await expect(currentPage).toHaveAttribute('aria-valuenow', '3');
    await complete(page);
    await expect(pages.getByRole('button', { name: 'Previous' })).toBeEnabled();
    await expect(currentPage).toHaveAttribute('aria-valuenow', '2');
    await currentPage.hover();
    const box = await currentPage.boundingBox();
    await page.mouse.down();
    await page.mouse.move(box.x - 20, box.y + box.height / 2);
    await expect(currentPage).toHaveAttribute('aria-valuenow', '1');
    await expect(pages).not.toHaveAttribute('aria-busy', 'true');
    await page.mouse.up();
    await expect(pages).toHaveAttribute('aria-busy', 'true');
    await complete(page);

    await button('Open confirmation').click();
    const confirmation = page.getByRole('dialog', { name: 'Confirmation' });
    await button('Confirm').click();
    await confirmation.getByText('Try again').waitFor();
    await button('Confirm').click();
    await confirmation.locator('button:disabled').first().waitFor();
    await page.keyboard.press('Escape');
    await expect(confirmation).toBeVisible();
    await page.evaluate(() => window.completeAction());
    await confirmation.waitFor({ state: 'hidden' });
  });
  test('tabs and tags can commit or roll back', async ({ button, page }) => {
    for (const [name, committed] of [
      ['Local tabs', 'Second'],
      ['Controlled tabs', 'First'],
    ]) {
      const list = page.getByRole('tablist', { name });
      await list.getByRole('tab', { name: 'Second' }).click();
      await page.locator('.nkzw-tabs[aria-busy=true]').waitFor();
      await expect(list.getByRole('tab', { selected: true })).toHaveText('Second');
      const first = list.getByRole('tab', { name: 'First' });
      await expect(first).toBeDisabled();
      await complete(page);
      await expect(first).toBeEnabled();
      await expect(list.getByRole('tab', { selected: true })).toHaveText(committed);
    }
    const picker = page.getByRole('combobox', { name: 'Choose tags' });
    await picker.click();
    await page.getByRole('option', { name: 'Design' }).click();
    await page.locator('.nkzw-tags[aria-busy=true]').waitFor();
    await expect(button('Remove Design')).toBeEnabled();
    await picker.fill('We');
    const web = page.getByRole('option', { name: 'Web' });
    await expect(web).toBeVisible();
    await complete(page);
    await expect(picker).toHaveValue('We');
    await expect(web).toBeVisible();
    await picker.press('Escape');
    await button('Remove Design').click();
    await page.locator('.nkzw-tags[aria-busy=true]').waitFor();
    await expect(button('Remove Design')).toHaveCount(0);
    await complete(page);
    await expect(button('Remove Design')).toHaveCount(0);
    await picker.press('Escape');
  });
  test('controlled choices and text changes submit once', async ({ page }) => {
    const week = page.getByRole('radio', { name: 'Week' });
    await week.click();
    await expect(week).toBeChecked();
    await expect(week).toBeDisabled();
    await complete(page, 'Week');
    // The action did not commit a value. Return to the controlled selection.
    await expect(page.getByRole('radio', { name: 'Day' })).toBeChecked();
    const field = page.getByRole('textbox', { name: 'Name' });
    await field.fill('Ada');
    await expect(page.locator('#calls')).toHaveText('1');
    await field.press('Enter');
    assert.ok(await field.evaluate((el) => el.readOnly));
    await complete(page, 'Ada');
    await field.blur();
    await expect(page.locator('#calls')).toHaveText('2');
    await field.fill('Hana');
    await field.blur();
    await complete(page, 'Hana');
  });
  test('sliders, typeahead and compact actions', async ({ button, page }) => {
    const offset = page.getByRole('textbox', { name: 'Offset value' });
    const range = page.getByRole('slider', { name: 'Offset' });
    const width = await offset.evaluate((node) => node.offsetWidth);
    await offset.fill('-0,75');
    await expect(range).toHaveValue('-0.75');
    await offset.press('Enter');
    await expect(offset).toHaveValue('-0.75');
    assert.equal(await offset.evaluate((node) => node.offsetWidth), width);
    await offset.fill('-');
    await offset.blur();
    await expect(offset).toHaveValue('-0.75');
    await offset.fill('0.38');
    await offset.blur();
    await expect(range).toHaveValue('0.5');
    const find = page.getByRole('combobox', { name: 'Find' });
    await find.click();
    await page.getByRole('option', { name: 'Web' }).click();
    assert.ok(await find.evaluate((el) => el.readOnly));
    await complete(page, 'Web');
    await find.press('Escape');
    for (const [label, result] of [
      ['Copy text', 'Example'],
      ['Profile', 'profile'],
      ['Filter', 'filter'],
    ]) {
      const item = button(label);
      await item.click();
      await expect(item).toBeDisabled();
      await complete(page, result);
    }
    await expect(page.locator('#calls')).toHaveText('4');
  });
  test('selection, menus, grid and cards', async ({ button, page }) => {
    const sort = page.getByRole('combobox', { name: 'Sort' });
    await sort.selectOption('name');
    await expect(sort).toHaveValue('name');
    await expect(sort).toBeDisabled();
    await complete(page, 'name');
    await expect(sort).toHaveValue('date');
    const actions = button('Actions');
    await actions.click();
    await page.getByRole('menuitem', { name: 'Archive' }).click();
    await page.locator('button[aria-busy=true]').waitFor();
    await expect(actions).toBeDisabled();
    await expect(actions).toHaveText('Actions');
    await complete(page, 'archive');
    await expect(actions).toBeEnabled();
    await button('Links').click();
    const disabledLink = page.getByRole('menuitem', { name: 'Restricted' });
    await expect(disabledLink).toBeDisabled();
    await expect(disabledLink).not.toHaveAttribute('href');
    assert.equal(
      await page.getByRole('menuitem', { name: 'Available' }).getAttribute('href'),
      '#allowed',
    );
    await page.keyboard.press('Escape');
    const grid = page.getByRole('grid', { name: 'Results' });
    await button('Items').press('ArrowDown');
    await expect(grid.locator('[tabindex="0"]')).toHaveText('Item');
    await button('Clear rows').click();
    await expect(grid.locator('[tabindex="0"]')).toHaveText('Items');
    const cardAction = button('Pin article');
    await cardAction.click();
    await expect(cardAction).toBeDisabled();
    await expect(cardAction).toHaveText('Pin article');
    await complete(page, 'card');
    await expect(cardAction).toBeEnabled();
    assert.equal(await page.locator('#calls').innerText(), '3');
  });
  test('drag actions commit on release and undo restores the prior value', async ({
    button,
    page,
  }) => {
    for (const [name, expected] of [
      ['Position', 'Position 100'],
      ['Read', 'Capacity 100'],
      ['Area focus', 'Frame 0.75'],
    ]) {
      const control = page.getByRole('slider', { exact: true, name });
      await control.scrollIntoViewIfNeeded();
      const box = await control.boundingBox();
      const y = box.y + box.height / 2;
      await page.mouse.move(box.x + box.width * 0.2, y);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width - 2, y, { steps: 6 });
      await expect(page.locator('#controls [aria-busy=true]')).toHaveCount(0);
      await page.mouse.up();
      await page.locator('#controls [aria-busy=true]').waitFor();
      await complete(page, expected);
    }
    await button('Undo crop').click();
    await page.locator('.nkzw-selective-undo[aria-busy=true]').waitFor();
    await complete(page, 'Undo crop');
    await expect(page.locator('#calls')).toHaveText('4');
    await expect(page.getByRole('slider', { exact: true, name: 'Read' })).toHaveValue('20');
    await expect(button('Try scale')).toHaveAttribute('data-nkzw-motion', 'playful');
  });
});
test('layout, corner fallbacks and scoped accents', async ({ page, style }) => {
  await page.setViewportSize({ height: 820, width: 1280 });
  await page.setContent(
    renderDocument({
      body: `<main class="nkzw-page" data-nkzw-width="standard" dir="rtl">
        <div class="nkzw-grid" data-nkzw-columns="3"><div class="nkzw-stack"><span>A</span><span>B</span></div><div class="nkzw-row">C</div><div>D</div></div>
        <div class="nkzw-grid" data-nkzw-gap="11"><span>Test</span></div>
        <div class="nkzw-grid" data-nkzw-columns="4" data-nkzw-gap="24" style="width:420px"><div>A</div><div>B</div></div>
      </main>`,
      title: 'Layout',
    }),
  );
  assert.equal(await style('.nkzw-page', 'width'), '896px');
  assert.equal(await style('.nkzw-grid', 'gap'), '16px');
  assert.equal(await style('.nkzw-row', 'gap'), '8px');
  assert.equal(await style('.nkzw-stack', 'gap'), '12px');
  assert.equal(await style('[data-nkzw-gap="11"]', 'gap'), '16px');
  assert.equal(await style('[data-nkzw-gap="24"]', 'gap'), '24px');
  assert.equal(await style('[data-nkzw-gap="24"] > div', 'width'), '420px');
  await expect(page.locator('script')).toHaveCount(0);
  await page.setContent(
    renderDocument({
      body: '<div data-nkzw="dark"><button class="nkzw-button">Next</button><span class="nkzw-round">A</span></div>',
      styles: ':root { --nkzw-shape: superellipse(1.3); }',
      title: 'Custom curves',
    }),
  );
  assert.equal(await style('button', 'cornerShape'), 'superellipse(1.3)');
  assert.equal(await style('.nkzw-round', 'cornerShape'), 'superellipse(1)');
  const radii = () =>
    page
      .locator('.nkzw-panel,.nkzw-card,.nkzw-segments,.nkzw-button,input,.nkzw-avatar,.nkzw-round')
      .evaluateAll((nodes) => nodes.map((node) => getComputedStyle(node).borderTopLeftRadius));
  const switchCurves = () =>
    page
      .locator('.nkzw-switch input')
      .evaluate((node) => [
        getComputedStyle(node).cornerShape,
        getComputedStyle(node, '::before').cornerShape,
      ]);
  const thumbRadius = () =>
    page
      .locator('.nkzw-switch input')
      .evaluate((node) => getComputedStyle(node, '::before').borderTopLeftRadius);
  await page.setContent(corners('default'));
  assert.equal(await thumbRadius(), '8px');
  assert.equal(await style('button', 'cornerShape'), 'superellipse(1.74)');
  assert.deepEqual(await switchCurves(), ['superellipse(1.74)', 'superellipse(1.74)']);
  await page.setContent(corners('rounded'));
  const rounded = await radii();
  assert.deepEqual(rounded.slice(0, 3), ['12px', '12px', '6px']);
  assert.equal(await style('button', 'cornerShape'), 'superellipse(1)');
  assert.deepEqual(await switchCurves(), ['superellipse(1)', 'superellipse(1)']);
  // Exercise the unsupported branch even on engines that implement superellipse().
  await page.setContent(
    corners('default').replaceAll(
      '@supports (corner-shape: superellipse(1.74))',
      '@supports (corner-shape: unsupported)',
    ),
  );
  assert.deepEqual(await radii(), rounded);
  await page.setContent(corners('rectangular'));
  assert.equal(await thumbRadius(), '0px');
  assert.ok((await radii()).slice(0, -1).every((value) => Number.parseFloat(value) === 0));
  assert.equal(await style('.nkzw-round', 'borderTopLeftRadius'), '50%');
  await page.locator('main').evaluate((node) => node.setAttribute('data-nkzw-shape', 'tighter'));
  assert.equal(await style('.nkzw-panel', 'borderTopLeftRadius'), '36px');
  assert.equal(await style('button', 'cornerShape'), 'superellipse(2.4)');
  assert.deepEqual(await switchCurves(), ['superellipse(2.4)', 'superellipse(2.4)']);
  await page.setContent(
    renderDocument({
      accent: 'green',
      body: `<a href="#">Link</a>
        <div data-nkzw="dark">
          <label class="nkzw-checkbox"><input checked type="checkbox"></label>
          <section data-nkzw-accent="blue"><input type="range" class="nkzw-slider"></section>
          <section data-nkzw-accent="purple"><label class="nkzw-switch"><input checked type="checkbox"></label></section>
        </div>`,
      theme: 'light',
      title: 'Accents',
    }),
  );
  assert.equal(await style('a', 'color'), 'rgb(0, 115, 51)');
  assert.equal(await style('.nkzw-checkbox input', 'backgroundColor'), 'rgb(53, 197, 102)');
  assert.equal(await style('.nkzw-slider', 'accentColor'), 'rgb(121, 175, 254)');
  assert.equal(await style('.nkzw-switch input', 'backgroundColor'), 'rgb(189, 157, 254)');
});
