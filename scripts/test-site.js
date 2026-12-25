import assert from 'node:assert/strict';
import { setupPlan } from '@nkzw/design/setup';
import { chromium, webkit } from 'playwright';
import { preview } from 'vite-plus';

// Exercise Void's production worker, including SSR and client navigation.
process.chdir('site');
const server = await preview({
  logLevel: 'error',
  preview: { host: '127.0.0.1', port: 0 },
});
async function check(engine) {
  const browser = await engine.launch();
  const errors = [];
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    page.on('pageerror', (error) => errors.push(error.message));
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          writeText: async (text) => {
            window.copied = text;
          },
        },
      });
    });
    const button = (name) => page.getByRole('button', { exact: true, name });
    const choice = (name) =>
      page
        .locator('label:visible')
        .filter({ hasText: new RegExp('^' + name + '$') })
        .first()
        .click();
    const control = (name) => page.getByLabel(name, { exact: true });
    const labels = (name) => control(name).locator('option').allTextContents();
    async function checkStyleFields() {
      assert.deepEqual(await labels('Size'), ['Compact', 'Default', 'Large', 'Touch']);
      assert.deepEqual(await labels('Shape'), [
        'Rounded',
        'Softer squircle',
        'Squircle',
        'Tighter squircle',
        'Rectangular',
      ]);
    }
    const home = page.locator('.home');
    // Capture the pending layout synchronously when hydration requests the font.
    // Neither the measurement nor the assertion needs a WebKit animation frame.
    await page.addInitScript(() => {
      // Freeze the two-second fail-open animation at its first frame, even
      // when the CI runner takes longer than two seconds to hydrate.
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(
        '.home[data-pending] main > section { animation-play-state: paused !important; }',
      );
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
      const { load } = FontFaceSet.prototype;
      FontFaceSet.prototype.load = function (font, text) {
        const loaded = load.call(this, font, text);
        if (font.includes('Fira Code')) {
          FontFaceSet.prototype.load = load;
          const setup = getComputedStyle(document.querySelector('#setup'));
          window.pendingLayout = {
            animation: getComputedStyle(document.querySelector('.home main > section'))
              .animationName,
            intro: getComputedStyle(document.querySelector('.intro')).visibility,
            setup: setup.visibility,
          };
          document.adoptedStyleSheets = document.adoptedStyleSheets.filter(
            (item) => item !== sheet,
          );
        }
        return loaded;
      };
    });
    const response = await page.goto(server.resolvedUrls.local[0], { waitUntil: 'commit' });
    const timeout = process.env.CI ? 60_000 : 30_000;
    await page.waitForFunction(() => window.pendingLayout, undefined, { polling: 50, timeout });
    assert.deepEqual(await page.evaluate(() => window.pendingLayout), {
      animation: 'await-setup',
      intro: 'visible',
      setup: 'hidden',
    });
    await page.locator('#setup').waitFor();
    await page.locator('.overview-preview .ProseMirror').waitFor({ timeout });
    // Void schedules prefetch after hydration and visibility. Resource timing
    // includes requests that finished while the setup block was still pending.
    await page.waitForFunction(() =>
      performance
        .getEntriesByType('resource')
        .some((entry) => new URL(entry.name).pathname === '/components'),
    );
    const html = await response.text();
    assert.match(html, /Start using Apollo today/);
    assert.match(html, /<strong>Nakazawa Tech.*?Design System Apollo<\/strong>/);
    assert.match(html, /<li>Run <code>pnpm add @nkzw\/design<\/code>/);
    assert.match(html, /<title>Apollo · Nakazawa Tech<\/title>/);
    assert.match(html, /width=device-width/);
    await page.locator('.folio').waitFor({ state: 'attached' });
    await page.locator('.units').waitFor({ state: 'attached' });
    assert.equal(await page.locator('.showcase > div:visible').count(), 1);
    await page.evaluate(() => {
      window.sameDocument = true;
    });
    assert.equal(await page.locator('.sky canvas').count(), 0);
    await checkStyleFields();
    assert.equal(await control('Size').inputValue(), 'default');
    assert.equal(await control('Shape').inputValue(), 'default');
    await button('Purple').click();
    await control('Shape').selectOption('rounded');
    await control('Size').selectOption('large');
    await control('Project').selectOption('new');
    const { command, prompt } = setupPlan({
      accent: 'purple',
      density: 'large',
      project: 'new',
      shape: 'rounded',
    });
    const preview = page.getByRole('region', { name: 'Agent prompt' });
    assert.equal(await preview.locator('li').count(), 4);
    assert.equal(
      await preview.locator('strong').textContent(),
      "Nakazawa Tech's Design System Apollo",
    );
    assert.ok((await preview.textContent()).includes('data-nkzw-accent="purple"'));
    assert.ok(await preview.evaluate((node) => node.scrollHeight <= node.clientHeight + 1));
    const copyLayout = () =>
      page
        .locator('.copyActions')
        .evaluate((node) => [node.offsetTop, node.offsetLeft, node.offsetWidth, node.offsetHeight]);
    const initialLayout = await copyLayout();
    await button('Copy command').click();
    await page.waitForFunction((expected) => window.copied === expected, command);
    await choice('Terminal');
    assert.equal(await page.locator('.setupCommand').textContent(), command);
    assert.equal(await page.locator('.setupCommand .flag').count(), 5);
    assert.deepEqual(await copyLayout(), initialLayout);
    await button('Copy prompt').click();
    await page.waitForFunction((expected) => window.copied === expected, prompt);
    const homeCards = home.locator('.overview-link');
    for (const [width, visible] of [
      [390, 4],
      [980, 6],
      [1280, 12],
    ]) {
      await page.setViewportSize({ height: 720, width });
      // Let responsive content finish its layout before resizing the viewport again.
      await page.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
      );
      assert.equal(await homeCards.filter({ visible: true }).count(), visible);
    }
    await homeCards.first().click();
    await page.waitForURL('**/components#card-stack');
    await page.locator('.properties').waitFor();
    await page.getByRole('link', { name: 'Apollo home' }).click();
    await page.getByRole('link', { name: 'Explore all components' }).click();
    await page.waitForURL('**/components');
    assert.equal(await page.locator('.library').getAttribute('data-nkzw-accent'), 'purple');
    await button('Preview settings').click();
    await checkStyleFields();
    assert.equal(await control('Size').inputValue(), 'large');
    assert.equal(await control('Shape').inputValue(), 'rounded');
    await control('Shape').selectOption('rectangular');
    await page.keyboard.press('Escape');
    await page.getByRole('link', { name: 'Apollo home' }).click();
    assert.equal(await home.getAttribute('data-nkzw-shape'), 'rectangular');
    assert.equal(await page.evaluate(() => window.sameDocument), true);
    await control('Filter files').fill('rank');
    await control('Filter files').press('Enter');
    assert.equal(await page.locator('.diff .filebar b').textContent(), 'catalog/rank.ts');
    await button('Clear search').click();
    await choice('Inbox');
    await control('Filter pull requests').fill('archived');
    await page.locator('.inbox > button').click();
    await control('Viewed').check();
    await button('Review again').click();
    await button('Codiff settings').click();
    await page.getByText('Show line numbers').click();
    await page.getByRole('slider', { name: 'Font size' }).press('ArrowRight');
    await button('Diffs').click();
    await control('Diff layout').selectOption('Split');
    await page.getByText('Show unchanged lines').click();
    await page.keyboard.press('Escape');
    const patch = page.locator('.diff .code');
    assert.equal(await patch.getAttribute('data-numbers'), 'false');
    assert.equal(await patch.getAttribute('data-split'), 'true');
    assert.equal(await patch.evaluate((node) => getComputedStyle(node).fontSize), '14px');
    assert.equal(await patch.locator('.patchRow').count(), 1);
    await page.setViewportSize({ height: 844, width: 390 });
    await page
      .locator('.switcher img')
      .evaluateAll((images) => Promise.all(images.map((image) => image.decode())));
    const examples = page.getByRole('radiogroup', { name: 'Explore examples' });
    const offset = () =>
      examples.evaluate(
        (control) =>
          document.querySelector('.showcase').getBoundingClientRect().top -
          control.getBoundingClientRect().bottom,
      );
    // Check for layout shifts as we use each demo instead of cycling through them twice.
    const initialOffset = await offset();
    const showExample = async (name) => {
      await examples.getByRole('radio', { exact: true, name }).check();
      assert.equal(await offset(), initialOffset, name);
    };
    await showExample('Pocket Folio');
    const progress = page.getByRole('progressbar', { name: 'Base Set' });
    const stack = page.getByRole('slider', { name: 'Cards in binder' });
    await choice('Deck');
    await stack.press('ArrowRight');
    assert.equal(await stack.getAttribute('aria-valuetext'), 'Venusaur');
    await choice('Fan');
    await choice('Missing');
    await button('Add Blastoise to binder').click();
    assert.equal(await progress.getAttribute('value'), '6');
    assert.equal(await stack.getAttribute('aria-valuetext'), 'Blastoise');
    assert.equal(await button('Blastoise').count(), 0);
    await choice('All cards');
    await control('Search cards').fill('Blastoise');
    const scan = page.locator('.shelf .card-scan').first();
    const face = scan.locator('.card-face');
    await scan.hover({ position: { x: 24, y: 26 } });
    assert.equal(await face.evaluate((node) => getComputedStyle(node).transform), 'none');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await scan.hover({ position: { x: 35, y: 37 } });
    await page.waitForFunction(() =>
      getComputedStyle(document.querySelector('.shelf .card-face')).transform.startsWith(
        'matrix3d',
      ),
    );
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await button('Blastoise').click();
    await button('Add to favorites').click();
    await page.keyboard.press('Escape');
    await showExample('Athena Crisis');
    await control('Unit').selectOption({ label: 'Infantry' });
    assert.equal(await page.locator('.mixTracks span').count(), 3);
    await control('Unit').selectOption({ label: 'Heavy tank' });
    await button('Approve all').click();
    await page.getByRole('spinbutton', { name: 'Shots' }).press('ArrowRight');
    await button('Approve all').waitFor();
    assert.equal(await page.locator('.mixTracks span').count(), 3);
    assert.equal(await page.locator('.mixTiming .nkzw-number-text').textContent(), '920');
    await page.getByRole('spinbutton', { name: 'Interval' }).press('Enter');
    const interval = page.getByRole('textbox', { name: 'Interval' });
    await interval.fill('200');
    await interval.press('Enter');
    assert.equal(await page.locator('.mixTiming .nkzw-number-text').textContent(), '640');
    await choice('Sound');
    await page.getByRole('spinbutton', { name: 'Pitch' }).press('ArrowRight');
    assert.ok(await home.evaluate((node) => node.scrollWidth <= node.clientWidth));
    await showExample('Technical report');
    await showExample('Design review');
    await showExample('fbtee');
    const demo = page.locator('.fbteeDemo');
    const translation = demo.locator('.translation');
    await demo.getByRole('button', { name: 'Copy code' }).click();
    await page.waitForFunction(() => window.copied?.includes('<fbt:param name="name">'));
    assert.match(
      await demo.locator('pre').textContent(),
      /<fbt desc="Greeting a visitor by name">/,
    );
    await translation.getByRole('textbox').fill('Kai');
    assert.match(await translation.locator('output').innerText(), /Bonjour, Kai/);
    await translation.getByRole('combobox').selectOption('ar');
    assert.equal(await translation.getAttribute('dir'), 'rtl');
    assert.match(await translation.locator('output').innerText(), /مرحبًا، Kai/);
    await page.getByRole('button', { name: 'こんにちは！' }).click();
    assert.equal(await translation.getAttribute('dir'), 'ltr');
    assert.equal(await translation.locator('output').innerText(), 'こんにちは、Kaiさん！');
    await showExample('ReMDX');
    const deck = page.getByRole('group', { name: 'fate slides' });
    assert.deepEqual(
      await deck
        .locator('.nkzw-fate-slide')
        .evaluateAll((slides) => slides.map((slide) => slide.dataset.theme)),
      ['cover', 'define', 'read', 'request', 'optimistic'],
    );
    await button('Next slide').click();
    await deck.getByRole('heading', { name: 'Defining views' }).waitFor();
    await button('Present').click();
    const presentation = page.getByRole('dialog', { name: 'fate' });
    await presentation.getByRole('group', { name: 'fate slides' }).press('ArrowRight');
    await presentation.getByRole('heading', { name: 'Reading views' }).waitFor();
    await page.keyboard.press('Escape');
    await presentation.waitFor({ state: 'hidden' });
    await deck.getByRole('heading', { name: 'Reading views' }).waitFor();
    await deck.press('ArrowRight');
    await deck.getByRole('heading', { name: 'One request per screen' }).waitFor();
    await deck.press('End');
    await deck.getByRole('heading', { name: 'Optimistic updates' }).waitFor();
    await deck.getByRole('button', { name: 'Like' }).click();
    await deck.getByText('13 likes').waitFor();
    assert.equal(new URL(page.url()).hash, '#examples/remdx');
    await showExample('fbtee');
    assert.equal(await translation.getByRole('textbox').inputValue(), 'Kai');
    await page.setViewportSize({ height: 920, width: 1360 });
    await button('Copy install command').click();
    await page.waitForFunction(() => window.copied === 'pnpx @nkzw/design install');
    await page.getByRole('link', { name: /\$report/ }).click();
    await button('Copy example prompt').click();
    await page.waitForFunction(() => window.copied.startsWith('$report'));
    await page.evaluate(() => {
      window.copied = '';
    });
    assert.equal(await page.getByRole('radio', { name: 'Technical report' }).isChecked(), true);
    const elapsed = page.getByRole('slider', { name: 'Elapsed time' });
    await elapsed.press('End');
    assert.equal(await elapsed.inputValue(), '906');
    assert.equal(await page.locator('.musicGrid [aria-busy="true"]').count(), 0);
    await button('90 ms').click();
    assert.equal(await elapsed.inputValue(), '302');
    await control('History delay').press('ArrowRight');
    await page.getByText('Simulation at half speed', { exact: false }).waitFor();
    await page.getByText('When does streaming help?').click();
    await button('Try a 300 ms delay').click();
    assert.equal(await page.locator('.traceReadout strong').textContent(), '0 ms');
    const expand = page.getByRole('link', { exact: true, name: 'Expand' });
    const reportPosition = await expand.evaluate((link) => {
      window.scrollBy(0, link.getBoundingClientRect().top - 260);
      return window.scrollY;
    });
    await expand.click();
    await button('Source').click();
    await button('Copy prompt').click();
    await page.waitForFunction(() => window.copied.startsWith('$report'));
    await page.keyboard.press('Escape');
    await page.getByRole('link', { exact: true, name: 'Apollo' }).click();
    await elapsed.waitFor();
    await page.waitForFunction((y) => window.scrollY === y, reportPosition);
    await expand.click();
    await page.getByRole('link', { exact: true, name: 'Close' }).click();
    await elapsed.waitFor();
    await page.waitForFunction((y) => window.scrollY === y, reportPosition);

    await page.getByRole('radio', { name: 'Design review' }).check();
    await button('Copy example prompt').click();
    await page.waitForFunction(() => window.copied.startsWith('$mockup'));
    await button('Open Viewfinder').click();
    await button('Choose Viewfinder').click();
    await button('Next').click();
    const speech = page.locator('.nkzw-direct-scene .portSpeech');
    await speech.click();
    assert.equal(await speech.locator('b').textContent(), 'Sam');
    await choice('Bottom');
    assert.ok(
      await speech.evaluate(
        (node) =>
          Math.abs(
            node.getBoundingClientRect().bottom - node.parentElement.getBoundingClientRect().bottom,
          ) < 1,
      ),
    );
    await choice('Compact');
    assert.equal(await speech.locator('img').count(), 0);
    await choice('Inline');
    await button('Choose Inline').click();
    await button('Next').click();
    await page.locator('.nkzw-direct-scene .portCommander').waitFor();
    await button('Layers').click();
    await button('Jetpack formation').click();
    assert.equal(await button('Jetpack formation').getAttribute('aria-pressed'), 'false');
    await button('Framing').click();
    await page.locator('.portPlayer .nkzw-frame-source').waitFor();
    await button('Framing').click();
    await button('Choose Cut-in').click();
    await button('Next').click();
    await button('Choose Field receipt').click();
    assert.equal(new URL(page.url()).hash, '#examples/mockup');
    await expand.click();
    await button('Clear Field receipt').waitFor();
    await button('Combined preview').click();
    await button('Play opening').click();
    await button('Pause').click();
    const opening = page.getByRole('slider', { name: 'Opening time' });
    await opening.press('Home');
    await page.locator('.nkzw-direct-scene .portBracket').waitFor({ state: 'attached' });
    await opening.press('End');
    await page.locator('.nkzw-direct-scene .portResult').waitFor({ state: 'attached' });
    await page.reload();
    await button('Play opening').waitFor();
    await page.getByRole('link', { exact: true, name: 'Apollo' }).click();
    await home.getByRole('button', { name: 'Play opening' }).waitFor();
    await page.setViewportSize({ height: 844, width: 390 });
    assert.ok(await home.evaluate((node) => node.scrollWidth <= node.clientWidth));
    const header = home.locator('.nkzw-header');
    assert.equal(await header.getAttribute('data-nkzw-align'), 'center');
    assert.equal(await home.locator('.nkzw-footer').getAttribute('data-nkzw-layout'), 'inline');
    const menu = header.getByRole('button', { name: 'Menu' });
    await menu.click();
    await page.keyboard.press('Escape');
    assert.equal(await menu.getAttribute('aria-expanded'), 'false');
    assert.ok(await menu.evaluate((button) => button === document.activeElement));
    await menu.click();
    await header.getByRole('link', { name: 'Get started' }).click();
    await page.waitForURL('**/#start');
    await page.waitForFunction(() => document.getElementById('start')?.matches(':target'));
    await page.goto(server.resolvedUrls.local[0] + '#button');
    await page.waitForURL('**/components#button');
    await page.locator('.properties').waitFor();
    await page.waitForFunction(() => document.title === 'Button · Apollo');
    assert.deepEqual(errors, []);
  } catch (error) {
    console.error(engine.name(), 'site check failed', errors);
    throw error;
  } finally {
    await browser.close();
  }
}
try {
  const response = await fetch(server.resolvedUrls.local[0] + 'components');
  assert.equal(response.status, 200);
  assert.match(await response.text(), /class="library-header"/);
  await Promise.all([chromium, webkit].map(check));
} finally {
  await server.close();
}
