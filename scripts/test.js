import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { renderDocument } from '@nkzw/design/document';
import { renderReport } from '@nkzw/design/reports';
import { chromium, webkit } from 'playwright';
import { build } from 'vite-plus';
import { checkLibrary } from './test-library.js';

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

const [target, ...extra] = process.argv.slice(2);
assert.equal(extra.length, 0, 'Pass a single suite name or component slug.');
const suites = new Map([
  ['core', checkCore],
  ['library', ({ page }) => checkLibrary(page)],
  ['reports', checkReports],
  ['slides', checkSlides],
  ['mockups', checkMockups],
]);
if (target === 'touch') {
  suites.set('touch', checkTouch);
} else if (target && !suites.has(target)) {
  suites.set(target, ({ page }) => checkLibrary(page, () => [target]));
}
const selected = [...suites].filter(([name]) => !target || name === target);
const fixtures = new Map();
function fixture(entry) {
  if (!fixtures.has(entry)) {
    fixtures.set(entry, bundle(entry));
  }
  return fixtures.get(entry);
}

async function runSuite(browser, name, check) {
  const start = performance.now();
  const page = await browser.newPage({
    offline: true,
    ...(name === 'touch' && {
      hasTouch: true,
      isMobile: true,
      viewport: { height: 780, width: 390 },
    }),
  });
  // CI runs all browser suites concurrently on a shared runner.
  page.setDefaultTimeout(process.env.CI ? 20_000 : 3500);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (req) => {
    if (/^https?:/.test(req.url())) {
      errors.push(req.url());
    }
  });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (text) => {
          window.copied = text;
        },
      },
    });
  });
  const open = (file) => page.goto(new URL('../dist/' + file, import.meta.url).href);
  const button = (name) => page.getByRole('button', { exact: true, name });
  const style = (selector, key) =>
    page
      .locator(selector)
      .first()
      .evaluate((node, k) => getComputedStyle(node)[k], key);
  const fits = async (width) => {
    await page.setViewportSize({ height: 820, width });
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      'overflow at ' + width + ' ' + page.url(),
    );
  };

  await check({ browser, button, errors, fits, open, page, style });
  await page.close();
  assert.deepEqual(errors, []);
  console.log(browser.browserType().name(), name, Math.round(performance.now() - start) + ' ms');
}

async function runBrowser(engine) {
  const browser = await engine.launch();
  try {
    // Share the available cores between engines. Starting every page at once can
    // starve the production site's hydration and prefetch on small CI runners.
    const cores = availableParallelism();
    const slots = process.env.CI
      ? Math.max(1, Math.floor((cores - 2) / 2))
      : Math.max(2, Math.ceil(cores / 2));
    const checks = [...selected];
    if (!target || target === 'library') {
      checks.push(['touch', checkTouch]);
      // Each engine visits every route once. Pages pull the next route when ready,
      // so a long interaction like text editing doesn't hold up the other pages.
      let queue;
      const components = (routes) => (queue ??= routes.values());
      const workers = Math.min(3, slots);
      for (let index = 0; index < workers; index++) {
        checks.push(['components ' + (index + 1), ({ page }) => checkLibrary(page, components)]);
      }
    }
    const queue = checks.values();
    async function worker() {
      for (const [name, check] of queue) {
        await runSuite(browser, name, check);
      }
    }
    await Promise.all(Array.from({ length: Math.min(slots, checks.length) }, worker));
  } finally {
    await browser.close();
  }
}
await Promise.all([chromium, webkit].map(runBrowser));

async function checkCore({ button, page, style }) {
  const [output, tokens] = await Promise.all([
    fixture('scripts/buttons.tsx'),
    fixture(fileURLToPath(import.meta.resolve('@nkzw/design/tokens.css'))),
  ]);
  assert.equal(tokens.length, 1);
  assert.ok(tokens[0].fileName.endsWith('.css'));
  assert.doesNotMatch(tokens[0].source, /@font-face|@import|color-scheme:|\.nkzw-/);

  // A button's explicit motion must win in either stylesheet order.
  const [apollo, cards] = await Promise.all([
    fixture(fileURLToPath(import.meta.resolve('@nkzw/design/apollo.css'))),
    fixture(fileURLToPath(import.meta.resolve('@nkzw/design/cards.css'))),
  ]);
  for (const sheets of [
    [cards, apollo],
    [apollo, cards],
  ]) {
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
    await page.emulateMedia({ reducedMotion: 'no-preference' });
  }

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

  await page.setContent('<div data-nkzw="light" id="root"></div>');
  await page.addStyleTag({
    content: output.find((item) => item.fileName.endsWith('.css')).source,
  });
  await page.addScriptTag({ content: output.find((item) => item.type === 'chunk').code });
  await page.locator('#fixed').waitFor();
  assert.equal(await style('span.nkzw-shimmer', 'color'), 'rgba(0, 0, 0, 0)');
  assert.equal(await style('.nkzw-shimmer > span', 'opacity'), '0');
  const pendingButton = page.locator('#shimmer-save');
  assert.equal(await style('#shimmer-save', 'animationName'), 'none');
  await pendingButton.click();
  await page.locator('#shimmer-save[aria-busy=true]').waitFor();
  assert.equal(await pendingButton.getAttribute('data-nkzw-shimmer'), 'silver');
  assert.equal(await style('#shimmer-save', 'animationName'), 'nkzw-shimmer');
  await page.evaluate(() => window.completeAction());
  await page.locator('#shimmer-save[aria-busy=true]').waitFor({ state: 'hidden' });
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
    assert.equal(await control.innerText(), label, id);
    assert.deepEqual(await rects(), before);
    await page.evaluate(() => window.completeAction());
    await page.locator('#' + id + '[aria-busy=true]').waitFor({ state: 'hidden' });
    assert.equal(await control.innerText(), 'Save');
    assert.deepEqual(await rects(), before);
  }
  const complete = async (expected) => {
    await page.evaluate(() => window.completeAction());
    await page.locator('#controls [aria-busy=true]').waitFor({ state: 'hidden' });
    if (expected) {
      await page.locator('#result').getByText(expected, { exact: true }).waitFor();
    }
  };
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
  assert.ok(await button('Submit').isDisabled());
  await button('Cancel').click();
  await complete('Cancelled');

  const pages = page.getByRole('navigation', { name: 'Pages' });
  await pages.getByRole('button', { name: 'Next' }).click();
  await page.locator('.nkzw-pagination[aria-busy=true]').waitFor();
  assert.equal(await pages.locator('button:disabled').count(), 2);
  await complete();
  assert.ok(await pages.getByRole('button', { name: 'Previous' }).isEnabled());

  await button('Open confirmation').click();
  const confirmation = page.getByRole('dialog', { name: 'Confirmation' });
  await button('Confirm').click();
  await confirmation.getByText('Try again').waitFor();
  await button('Confirm').click();
  await confirmation.locator('button:disabled').first().waitFor();
  await page.keyboard.press('Escape');
  assert.ok(await confirmation.isVisible());
  await page.evaluate(() => window.completeAction());
  await confirmation.waitFor({ state: 'hidden' });

  for (const [name, committed] of [
    ['Local tabs', 'Second'],
    ['Controlled tabs', 'First'],
  ]) {
    const list = page.getByRole('tablist', { name });
    await list.getByRole('tab', { name: 'Second' }).click();
    await page.locator('.nkzw-tabs[aria-busy=true]').waitFor();
    assert.equal(await list.getByRole('tab', { selected: true }).innerText(), 'Second');
    const first = list.getByRole('tab', { name: 'First' });
    assert.ok(await first.isDisabled());
    await complete();
    assert.ok(await first.isEnabled());
    assert.equal(await list.getByRole('tab', { selected: true }).innerText(), committed);
  }
  const picker = page.getByRole('combobox', { name: 'Choose tags' });
  await picker.click();
  await page.getByRole('option', { name: 'Design' }).click();
  await page.locator('.nkzw-tags[aria-busy=true]').waitFor();
  assert.ok(await button('Remove Design').isDisabled());
  await complete();
  await button('Remove Design').click();
  await page.locator('.nkzw-tags[aria-busy=true]').waitFor();
  assert.equal(await button('Remove Design').count(), 0);
  await complete();
  assert.equal(await button('Remove Design').count(), 0);
  await picker.press('Escape');
  const week = page.getByRole('radio', { name: 'Week' });
  await week.click();
  assert.ok(await week.isChecked());
  assert.ok(await week.isDisabled());
  await complete('Week');
  // The action did not commit a value. Return to the controlled selection.
  assert.ok(await page.getByRole('radio', { name: 'Day' }).isChecked());
  const field = page.getByRole('textbox', { name: 'Name' });
  await field.fill('Ada');
  assert.equal(await page.locator('#calls').innerText(), '1');
  await field.press('Enter');
  assert.ok(await field.evaluate((el) => el.readOnly));
  await complete('Ada');
  await field.blur();
  assert.equal(await page.locator('#calls').innerText(), '2');
  await field.fill('Hana');
  await field.blur();
  await complete('Hana');
  const offset = page.getByRole('textbox', { name: 'Offset value' });
  const range = page.getByRole('slider', { name: 'Offset' });
  const width = await offset.evaluate((node) => node.offsetWidth);
  await offset.fill('-0,75');
  assert.equal(await range.inputValue(), '-0.75');
  await offset.press('Enter');
  assert.equal(await offset.inputValue(), '-0.75');
  assert.equal(await offset.evaluate((node) => node.offsetWidth), width);
  await offset.fill('-');
  await offset.blur();
  assert.equal(await offset.inputValue(), '-0.75');
  await offset.fill('0.38');
  await offset.blur();
  assert.equal(await range.inputValue(), '0.5');
  const find = page.getByRole('combobox', { name: 'Find' });
  await find.click();
  await page.getByRole('option', { name: 'Web' }).click();
  assert.ok(await find.evaluate((el) => el.readOnly));
  await complete('Web');
  await find.press('Escape');
  for (const [label, result] of [
    ['Copy text', 'Example'],
    ['Profile', 'profile'],
    ['Filter', 'filter'],
  ]) {
    const item = button(label);
    await item.click();
    assert.ok(await item.isDisabled());
    await complete(result);
  }
  assert.equal(await page.locator('#calls').innerText(), '7');
  const sort = page.getByRole('combobox', { name: 'Sort' });
  await sort.selectOption('name');
  assert.equal(await sort.inputValue(), 'name');
  assert.ok(await sort.isDisabled());
  await complete('name');
  assert.equal(await sort.inputValue(), 'date');
  const actions = button('Actions');
  await actions.click();
  await page.getByRole('menuitem', { name: 'Archive' }).click();
  await page.locator('button[aria-busy=true]').waitFor();
  assert.ok(await actions.isDisabled());
  assert.equal(await actions.innerText(), 'Actions');
  await complete('archive');
  assert.ok(await actions.isEnabled());
  await button('Links').click();
  const disabledLink = page.getByRole('menuitem', { name: 'Restricted' });
  assert.ok(await disabledLink.isDisabled());
  assert.equal(await disabledLink.getAttribute('href'), null);
  assert.equal(
    await page.getByRole('menuitem', { name: 'Available' }).getAttribute('href'),
    '#allowed',
  );
  await page.keyboard.press('Escape');
  const grid = page.getByRole('grid', { name: 'Results' });
  await button('Items').press('ArrowDown');
  assert.equal(await grid.locator('[tabindex="0"]').innerText(), 'Item');
  await button('Clear rows').click();
  assert.equal(await grid.locator('[tabindex="0"]').innerText(), 'Items');
  const cardAction = button('Pin article');
  await cardAction.click();
  assert.equal(await cardAction.isDisabled(), true);
  assert.equal(await cardAction.innerText(), 'Pin article');
  await complete('card');
  assert.equal(await cardAction.isEnabled(), true);
  const equation = page.getByRole('slider', { name: 'Workers' });
  await equation.scrollIntoViewIfNeeded();
  const bounds = await equation.boundingBox();
  const middle = bounds.y + bounds.height / 2;
  await page.mouse.move(bounds.x + bounds.width / 2, middle);
  await page.mouse.down();
  await page.mouse.move(bounds.x + bounds.width - 12, middle, { steps: 4 });
  // React may batch the last pointer move until after Playwright returns.
  await equation.and(page.locator('[aria-valuenow="2"]')).waitFor();
  assert.equal(await page.locator('#controls [aria-busy=true]').count(), 0);
  await page.mouse.up();
  await page.locator('.nkzw-interactive-equation[aria-busy=true]').waitFor();
  await complete('Equation 2');
  assert.equal(await equation.getAttribute('aria-valuenow'), '0');
  assert.equal(await page.locator('#calls').innerText(), '11');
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
    assert.equal(await page.locator('#controls [aria-busy=true]').count(), 0);
    await page.mouse.up();
    await page.locator('#controls [aria-busy=true]').waitFor();
    await complete(expected);
  }
  await button('Undo crop').click();
  await page.locator('.nkzw-selective-undo[aria-busy=true]').waitFor();
  await complete('Undo crop');
  assert.equal(await page.locator('#calls').innerText(), '15');
  assert.equal(await page.getByRole('slider', { exact: true, name: 'Read' }).inputValue(), '20');
  assert.equal(await button('Try scale').getAttribute('data-nkzw-motion'), 'playful');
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
  assert.equal(await page.locator('script').count(), 0);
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
  const thumbRadius = () =>
    page
      .locator('.nkzw-switch input')
      .evaluate((node) => getComputedStyle(node, '::before').borderTopLeftRadius);
  await page.setContent(corners('default'));
  assert.equal(await thumbRadius(), '8px');
  assert.equal(await style('button', 'cornerShape'), 'superellipse(1.74)');
  await page.setContent(corners('rounded'));
  const rounded = await radii();
  assert.deepEqual(rounded.slice(0, 3), ['12px', '12px', '6px']);
  assert.equal(await style('button', 'cornerShape'), 'superellipse(1)');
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
}

async function checkTouch({ page: phone }) {
  await phone.goto(new URL('../dist/library.html', import.meta.url).href);
  await phone.locator('.overview-card').filter({ hasText: 'Text editing' }).tap();
  await phone.waitForURL('**#text-editing');
  await phone.locator('.demo .nkzw-markdown-editor').waitFor();
  await phone.evaluate(() => window.scrollTo(0, 360));
  await phone.getByRole('button', { name: 'Accent color, blue' }).tap();
  await phone.getByRole('menuitemradio', { exact: true, name: 'Purple' }).tap();
  await phone.getByRole('menu', { name: 'Accent color' }).waitFor({ state: 'hidden' });
  assert.equal(await phone.evaluate(() => window.scrollY), 360);
  assert.equal(await phone.locator('.library').getAttribute('data-nkzw-accent'), 'purple');
  await phone.locator('.library-brand').tap();
  await phone.waitForURL('**#components');
  const search = phone.getByRole('searchbox');
  assert.ok(
    await search.evaluate((input) => Number.parseFloat(getComputedStyle(input).fontSize) >= 16),
  );
  await search.tap();
  await phone.locator('.catalog-nav a[href="#grid"]').tap();
  await phone.waitForURL('**#grid');

  await phone.goto(new URL('../dist/library.html#tag-input', import.meta.url).href);
  const tags = phone.locator('.gallery .preview').first();
  const field = tags.getByRole('combobox');
  await field.tap();
  assert.equal(await field.evaluate((el) => getComputedStyle(el).fontSize), '16px');
  const list = tags.getByRole('listbox');
  assert.ok(await list.evaluate((el) => el.scrollHeight <= el.clientHeight));
  await tags.getByRole('option', { name: 'Documentation' }).tap();
  await tags.getByRole('button', { name: 'Remove Documentation' }).waitFor();
  assert.ok(await field.evaluate((el) => el === document.activeElement));
  await field.tap();
  await tags.getByRole('option', { name: 'Web' }).tap();
  await tags.getByRole('button', { name: 'Remove Web' }).waitFor();
  assert.equal(await tags.locator('[data-tag]').count(), 4);

  await phone.goto(new URL('../dist/library.html#typeahead', import.meta.url).href);
  const demo = phone.locator('.demo');
  const person = demo.getByRole('combobox');
  await person.tap();
  await person.fill('Jun');
  // Touch keyboards can dismiss the list before a compatibility click arrives.
  await demo.getByRole('listbox').evaluate((list) => {
    list.addEventListener('click', (event) => event.stopPropagation(), { capture: true });
  });
  await demo.getByRole('option', { name: 'Jun Park' }).tap();
  assert.equal(await person.inputValue(), 'Jun Park');
  assert.equal(await person.getAttribute('aria-expanded'), 'false');
}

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

async function checkReports({ browser, button, fits, open, page, style }) {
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
  assert.equal(await dialog.isVisible(), false);
  await dialog.evaluate((el) => el.showModal());
  assert.equal(await dialog.isVisible(), true);
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  await open('starter.html');
  assert.equal(await page.locator('script').count(), 0);
  const summary = page.locator('details.nkzw-disclosure > summary');
  await summary.locator('svg[aria-hidden="true"]').waitFor();
  assert.equal(await style('summary', 'listStyleType'), 'none');
  const content = page.locator('.nkzw-disclosure > div');
  assert.equal(await content.isVisible(), false);
  await summary.press('Enter');
  assert.ok(await content.isVisible());
  await summary.press('Space');
  assert.equal(await content.isVisible(), false);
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
  await page.setContent(
    await renderReport({
      body: '<main class="nkzw-page nkzw-report"><div data-nkzw-editor="Feedback">**Keep** this</div></main>',
      title: 'Feedback',
    }),
  );
  const feedback = page.getByRole('textbox', { name: 'Feedback' });
  await feedback.locator('strong').getByText('Keep').waitFor();
  assert.equal(await page.locator('textarea, .nkzw-markdown-tools').count(), 0);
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
  const staticReport = await browser.newPage({ javaScriptEnabled: false, offline: true });
  await staticReport.goto(new URL('../dist/technical.html', import.meta.url).href);
  assert.equal(await staticReport.locator('[data-nkzw-step]:visible').count(), 4);
  assert.equal(await staticReport.locator('#times tbody tr').count(), 4);
  const workers = await renderReport({
    body: await readFile(
      new URL('../design/skills/report/assets/workers.html', import.meta.url),
      'utf8',
    ),
    title: 'Export capacity',
  });
  await staticReport.setContent(workers);
  assert.equal(await staticReport.locator('#runs tbody tr').count(), 8);
  assert.equal(await staticReport.locator('#trace tbody tr').count(), 9);
  assert.equal(await staticReport.locator('#budget').innerText(), '640');
  await staticReport.getByRole('link', { name: 'Export time' }).click();
  await staticReport.locator('#duration:target').waitFor();
  await staticReport.close();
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
  assert.equal(await curve.getAttribute('aria-valuetext'), '8, 12 s');
  await page.locator('.nkzw-equation-inputs').getByText('896 MB', { exact: true }).waitFor();
  await page.getByRole('spinbutton', { name: 'Workers' }).press('ArrowLeft');
  assert.equal(await curve.getAttribute('aria-valuetext'), '7, 12.4 s');
  await page.getByRole('spinbutton', { name: 'Memory budget' }).press('ArrowRight');
  await page.locator('.nkzw-number-text').getByText('160', { exact: true }).waitFor();
  await page.getByText('What happens at peak memory?').click();
  const memory = page.getByRole('slider', { name: 'Memory' });
  const cpu = page.getByRole('slider', { name: 'CPU' });
  await memory.press('ArrowRight');
  assert.equal(await cpu.getAttribute('aria-valuetext'), '10 s, 88%');
  await cpu.press('Escape');
  assert.ok(await button('Follow pointer').isDisabled());
  for (const width of [320, 390, 1024]) {
    await fits(width);
  }

  const before = reportImage('Original', 'navy');
  const after = reportImage('Revision', 'teal');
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
  assert.equal(await button('Overlay').getAttribute('aria-pressed'), 'true');
  const layer = page.locator('.nkzw-layer-list').getByRole('button', { name: 'Revision' });
  await layer.click();
  assert.equal(await layer.getAttribute('aria-pressed'), 'false');
  await button('Assemble').click();
  assert.equal(await page.getByRole('slider').inputValue(), '0');
  await page.locator('.nkzw-surface-covers').getByText('Original').click();
  await page.getByText('Earlier version').waitFor();
  await button('Collection').press('Escape');
  await page.locator('.nkzw-surface-covers').waitFor();
  await page.locator('.nkzw-image-atmosphere[style*="--nkzw-ink-a"]').waitFor();
  assert.equal(
    await page.locator('[data-nkzw-interactive-equation]').innerText(),
    'Original result',
  );
  assert.equal(await page.locator('[data-nkzw-linked-exploration]').innerText(), 'Missing reading');
  await fits(320);
  await fits(1024);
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
  const report = await renderReport({ body: interactive, title: 'Explore' });
  const fallback = await browser.newPage({ javaScriptEnabled: false, offline: true });
  await fallback.setContent(report);
  assert.equal(await fallback.locator('img').count(), 10);
  assert.equal(await fallback.locator('#pool tbody tr').count(), 3);
  await fallback.close();
  await page.setContent(report);
  for (const name of ['Stage', 'Film']) {
    const slider = page.getByRole('slider', { exact: true, name });
    await slider.press('End');
    assert.equal(await slider.getAttribute('aria-valuetext'), 'Revision');
  }
  for (const name of ['Patches', 'Stack']) {
    const edits = page.getByRole('group', { exact: true, name });
    // Keep the pointer off the edit so its hover preview can't invert the committed scene.
    await edits.getByRole('button', { name: 'Remove Revision' }).press('Enter');
    await edits.getByRole('button', { name: 'Add Revision' }).waitFor();
    await edits.getByText('0 of 1 edits applied').waitFor();
    assert.equal(await edits.locator('.nkzw-undo-scene img').count(), 1);
  }
  await button('Face').click();
  assert.equal(await button('Face').getAttribute('aria-pressed'), 'true');
  const focus = page.getByRole('slider', { name: 'Crops focus' });
  await focus.press('End');
  assert.equal(await focus.getAttribute('aria-valuenow'), '75');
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
  assert.equal(await page.locator('#pool tbody td').first().textContent(), 'Read');
  await page.getByText('Keep the evidence').waitFor();
  await fits(320);
  await fits(1024);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.clock.install();
  await open('technical.html');
  const active = page.locator('[data-nkzw-step]:visible');
  await page.getByRole('group', { exact: true, name: 'Steps' }).waitFor();
  assert.equal(await button('Play').count(), 0);
  await page.clock.fastForward(10_000);
  assert.equal(await active.getAttribute('data-nkzw-step'), 'Check Design');
  await button('Next step').click();
  assert.match(await active.innerText(), /Skip Web/);
  await button('Previous step').click();
  assert.equal(await button('Previous step').isDisabled(), true);
  await page.getByRole('slider').press('End');
  assert.match(await active.innerText(), /Skip Icons/);
  assert.equal(await button('Next step').isDisabled(), true);
  await button('Restart').click();
  assert.match(await active.innerText(), /Keep Design/);
  for (const metric of ['Median', 'p95']) {
    await page.locator('.nkzw-segments label').filter({ hasText: metric }).click();
    const bars = page.getByRole('list', { name: metric }).getByRole('listitem');
    await bars.first().waitFor();
    assert.equal(await bars.count(), 4);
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
  await page.getByText('Measurements and method').click();
  await page.getByText('Show the filter').click();
  for (const width of [320, 390, 1024]) {
    await fits(width);
  }
  const simulation = await readFile(
    new URL('../design/skills/report/assets/playback.html', import.meta.url),
    'utf8',
  );
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setContent(await renderReport({ body: simulation, title: 'Queues' }));
  await button('Play').waitFor();
  await page.clock.fastForward(5000);
  assert.equal(await active.getAttribute('data-nkzw-step'), 'Ready');
  await button('Play').click();
  await button('Pause').click();
  await page.clock.fastForward(2000);
  assert.equal(await active.getAttribute('data-nkzw-step'), 'First round');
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
  assert.equal(await active.getAttribute('data-nkzw-step'), 'Fourth round');
  assert.deepEqual(await remaining(), [0, 0]);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await button('Play').click();
  await button('Next step').click();
  await page.clock.fastForward(2000);
  assert.equal(await active.getAttribute('data-nkzw-step'), 'First round');
  await button('Restart').click();
  assert.equal(await active.getAttribute('data-nkzw-step'), 'Ready');
}

async function checkSlides({ browser, errors }) {
  const deck = await fixture('scripts/deck.tsx');
  const slides = await browser.newPage();
  slides.setDefaultTimeout(process.env.CI ? 20_000 : 3500);
  slides.on('pageerror', (e) => errors.push(e.message));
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
  assert.equal(await appearancePicker.inputValue(), 'auto');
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
  assert.equal(await slides.getByRole('row').count(), 5);
  await slides.emulateMedia({ colorScheme: 'light', reducedMotion: 'no-preference' });
  await slides.goto('http://localhost/custom/slide-1');
  await slides.addStyleTag({
    content: deck.find((item) => item.fileName.endsWith('.css')).source,
  });
  await slides.addScriptTag({ content: deck.find((item) => item.type === 'chunk').code });
  await slides.getByRole('heading', { name: 'Start' }).waitFor();
  assert.equal(await appearancePicker.count(), 0);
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
  await slides.close();
}

async function checkMockups({ button, fits, page }) {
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
  }
  await page.keyboard.press('?');
  await page.getByRole('dialog', { name: 'Keyboard shortcuts' }).waitFor();
  await page.keyboard.press('Escape');
  await button('Open Cards').first().press('ArrowDown');
  assert.ok(
    await button('Open Cards')
      .last()
      .evaluate((node) => node === document.activeElement),
  );
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Enter');
  await button('Next').waitFor();
  const note = page.getByRole('textbox', { name: 'Notes on search' });
  await note.fill('Keep this');
  // Match ProseMirror's modifier to the browser platform, not the test host.
  const mac = await page.evaluate(() => /Mac|iP(hone|[oa]d)/.test(navigator.platform));
  await note.selectText();
  await page.keyboard.press(mac ? 'Meta+b' : 'Control+b');
  await note.locator('strong').waitFor();
  await note.press('ArrowLeft');
  await button('Overview').click();
  assert.equal(await page.locator('textarea, .nkzw-markdown-tools').count(), 0);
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
  await button('Open Rows').first().click();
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
  await button('Choose Rows').click();
  await page.getByRole('radio', { name: 'Cards' }).check();
  await combined.click();
  await page.locator('.mock-canvas').getByText('rows and rows').waitFor();
  await button('Preview').click();
  await button('Choose Cards').click();
  await page.keyboard.press('c');
  await button('Open Search · Cards').waitFor();
  assert.equal(await page.locator('.mock-tile').count(), 1);
  await page.keyboard.press('n');
  await button('Choose Rows').click();
  await page.locator('.mock-footer').getByRole('button', { name: 'Review choices' }).click();
  await button('Open Search · Cards').click();
  await button('Next').click();
  await page.locator('.mock-canvas').getByText('rows').waitFor();
  await page.keyboard.press('ArrowLeft');
  await page.locator('.mock-canvas').getByText('cards').waitFor();
  await page.keyboard.press('Escape');
  assert.ok(
    await button('Open Search · Cards').evaluate((node) => node === document.activeElement),
  );
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await button('Compare').click();
  await button('Clear Rows').click();
  await page.keyboard.press('k');
  await button('Clear Cards').waitFor();
  await fits(390);
  await button('More').click();
  await page.getByRole('menuitem', { name: 'Combined preview' }).click();
  await page.locator('.mock-canvas').getByText('cards and rows').waitFor();
  await button('Preview').click();
  await button('Clear Cards').waitFor();
}
