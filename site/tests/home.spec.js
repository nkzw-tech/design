import assert from 'node:assert/strict';
import { setupPlan } from '@nkzw/design/setup';
import { expect } from 'playwright/test';
import { test } from '../../tests/page.js';
const cardOrder = (links) => links.map((link) => link.hash);
const url = process.env.APOLLO_PREVIEW_URL;
test.use({ reducedMotion: 'reduce' });
async function openHome(page) {
  await page.goto(url);
  await page.locator('.home:not([data-pending]) #setup').waitFor();
  // The examples hydrate independently from the setup panel.
  await page.locator('.folio').waitFor({ state: 'attached' });
}

function tools(page) {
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
  return { button, checkStyleFields, choice, control, home };
}
test('the component guide renders on the server', async ({ request }) => {
  const response = await request.get(url + 'components');
  expect(response.status()).toBe(200);
  const html = await response.text();
  expect(html).toContain('apolloHeader');
  expect(html).toContain('href="/async-react"');
  expect(html).toContain('property="og:url" content="https://design.nakazawa.tech/components"');
  expect(html).toContain('property="og:image" content="https://design.nakazawa.tech/og.png"');
  const image = await request.get(url + 'og.png');
  expect(image.status()).toBe(200);
  expect(image.headers()['content-type']).toContain('image/png');
});
test('component deep links never paint the default overview', async ({ page }) => {
  const scripts = Promise.withResolvers();
  await page.route('**/*', async (route) => {
    if (route.request().resourceType() === 'script') {
      await scripts.promise;
    }
    await route.continue();
  });
  await page.goto(url + 'components#pagination', { waitUntil: 'commit' });
  const overview = page.locator('.catalog .overview');
  try {
    await overview.waitFor({ state: 'attached' });
    await expect(page.locator('.apolloHeader')).toBeVisible();
    await expect(overview).toBeHidden();
  } finally {
    scripts.resolve();
  }
  await page.getByRole('heading', { name: 'Pagination and load more' }).waitFor();
  await page
    .locator('.apolloHeader')
    .getByRole('link', { exact: true, name: 'Components' })
    .click();
  await expect(overview).toBeVisible();
});
test('first paint, hydration and prefetch', async ({ page }) => {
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
          animation: getComputedStyle(document.querySelector('.home main > section')).animationName,
          intro: getComputedStyle(document.querySelector('.intro')).visibility,
          setup: setup.visibility,
        };
        document.adoptedStyleSheets = document.adoptedStyleSheets.filter((item) => item !== sheet);
      }
      return loaded;
    };
  });
  const response = await page.goto(url, { waitUntil: 'commit' });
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
  await expect(page.locator('.showcase > div:visible')).toHaveCount(1);
});
test('customization persists across client navigation', async ({ page }) => {
  const { button, checkStyleFields, choice, control, home } = tools(page);
  await openHome(page);
  await page.evaluate(() => {
    window.sameDocument = true;
  });
  await expect(page.locator('.sky canvas')).toHaveCount(0);
  await checkStyleFields();
  await expect(control('Size')).toHaveValue('default');
  await expect(control('Shape')).toHaveValue('default');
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
  await expect(preview.locator('li')).toHaveCount(4);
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
  await expect(page.locator('.setupCommand')).toHaveText(command);
  await expect(page.locator('.setupCommand .flag')).toHaveCount(5);
  assert.deepEqual(await copyLayout(), initialLayout);
  await button('Copy prompt').click();
  await page.waitForFunction((expected) => window.copied === expected, prompt);
  const homeCards = home.locator('.overview-link');
  for (const [width, visible] of [
    [390, 4],
    [980, 6],
    [1280, 16],
  ]) {
    await page.setViewportSize({ height: 720, width });
    await expect(homeCards.filter({ visible: true })).toHaveCount(visible);
  }
  const homeOrder = await homeCards.evaluateAll(cardOrder);
  await homeCards.first().click();
  await page.waitForURL('**/components' + homeOrder[0]);
  await page.locator('.properties').waitFor();
  await page.getByRole('link', { name: 'Apollo home' }).click();
  await page.getByRole('link', { name: 'Explore all components' }).click();
  await page.waitForURL('**/components');
  await expect(page.locator('.library')).toHaveAttribute('data-nkzw-accent', 'purple');
  const featured = page.locator('.library .overview-link');
  await expect(featured).toHaveCount(homeOrder.length);
  assert.deepEqual(await featured.evaluateAll(cardOrder), homeOrder);
  await button('Preview settings').click();
  await checkStyleFields();
  await expect(control('Size')).toHaveValue('large');
  await expect(control('Shape')).toHaveValue('rounded');
  await control('Shape').selectOption('rectangular');
  await page.keyboard.press('Escape');
  await page.getByRole('link', { name: 'Apollo home' }).click();
  await expect(home).toHaveAttribute('data-nkzw-shape', 'rectangular');
  assert.equal(await page.evaluate(() => window.sameDocument), true);
});
test('code review inbox and settings', async ({ page }) => {
  const { button, choice, control } = tools(page);
  await openHome(page);
  await control('Filter files').fill('rank');
  await expect(page.locator('.filetree button[aria-pressed]')).toHaveText([/rank\.ts/]);
  await control('Filter files').press('Enter');
  await expect(page.locator('.diff .filebar b')).toHaveText('catalog/rank.ts');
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
  await expect(patch).toHaveAttribute('data-numbers', 'false');
  await expect(patch).toHaveAttribute('data-split', 'true');
  assert.equal(await patch.evaluate((node) => getComputedStyle(node).fontSize), '14px');
  await expect(patch.locator('.patchRow')).toHaveCount(1);
});
test('switching mobile examples preserves layout and state', async ({ page }) => {
  const { button, choice, control, home } = tools(page);
  await openHome(page);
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
  await expect(stack).toHaveAttribute('aria-valuetext', 'Venusaur');
  await choice('Fan');
  await choice('Missing');
  await button('Add Blastoise to binder').click();
  await expect(progress).toHaveAttribute('value', '6');
  await expect(stack).toHaveAttribute('aria-valuetext', 'Blastoise');
  await expect(button('Blastoise')).toHaveCount(0);
  await choice('All cards');
  await control('Search cards').fill('Blastoise');
  const scan = page.locator('.shelf .card-scan').first();
  const face = scan.locator('.card-face');
  await scan.hover({ position: { x: 24, y: 26 } });
  assert.equal(await face.evaluate((node) => getComputedStyle(node).transform), 'none');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await scan.hover({ position: { x: 35, y: 37 } });
  await page.waitForFunction(() =>
    getComputedStyle(document.querySelector('.shelf .card-face')).transform.startsWith('matrix3d'),
  );
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await button('Blastoise').click();
  await button('Add to favorites').click();
  await page.keyboard.press('Escape');
  await showExample('Athena Crisis');
  await control('Unit').selectOption({ label: 'Infantry' });
  await expect(page.locator('.mixTracks span')).toHaveCount(3);
  await control('Unit').selectOption({ label: 'Heavy tank' });
  await button('Approve all').click();
  await page.getByRole('spinbutton', { name: 'Shots' }).press('ArrowRight');
  await button('Approve all').waitFor();
  await expect(page.locator('.mixTracks span')).toHaveCount(3);
  await expect(page.locator('.mixTiming .nkzw-number-text')).toHaveText('920');
  await page.getByRole('spinbutton', { name: 'Interval' }).press('Enter');
  const interval = page.getByRole('textbox', { name: 'Interval' });
  await interval.fill('200');
  await interval.press('Enter');
  await expect(page.locator('.mixTiming .nkzw-number-text')).toHaveText('640');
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
  assert.match(await demo.locator('pre').textContent(), /<fbt desc="Greeting a visitor by name">/);
  await translation.getByRole('textbox').fill('Kai');
  assert.match(await translation.locator('output').innerText(), /Bonjour, Kai/);
  await translation.getByRole('combobox').selectOption('ar');
  await expect(translation).toHaveAttribute('dir', 'rtl');
  assert.match(await translation.locator('output').innerText(), /مرحبًا، Kai/);
  await page.getByRole('button', { name: 'こんにちは！' }).click();
  await expect(translation).toHaveAttribute('dir', 'ltr');
  await expect(translation.locator('output')).toHaveText('こんにちは、Kaiさん！');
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
  await expect(translation.getByRole('textbox')).toHaveValue('Kai');
});
test('report playback and scroll restoration', async ({ page }) => {
  const { button, control } = tools(page);
  await openHome(page);
  await page.setViewportSize({ height: 920, width: 1360 });
  await button('Copy install command').click();
  await page.waitForFunction(() => window.copied === 'pnpx @nkzw/design install');
  await page.getByRole('link', { name: /\$report/ }).click();
  await button('Copy example prompt').click();
  await page.waitForFunction(() => window.copied?.startsWith('$report'));
  await page.evaluate(() => {
    window.copied = '';
  });
  await expect(page.getByRole('radio', { name: 'Technical report' })).toBeChecked();
  const elapsed = page.getByRole('slider', { name: 'Elapsed time' });
  await elapsed.press('End');
  await expect(elapsed).toHaveValue('906');
  await expect(page.locator('.musicGrid [aria-busy="true"]')).toHaveCount(0);
  await button('90 ms').click();
  await expect(elapsed).toHaveValue('302');
  await control('History delay').press('ArrowRight');
  await page.getByText('Simulation at half speed', { exact: false }).waitFor();
  await expect(page.getByRole('heading', { name: 'When does streaming help?' })).toBeVisible();
  await expect(page.locator('.streamEvidence table')).toBeVisible();
  await button('Try a 300 ms delay').click();
  await expect(page.locator('.traceReadout strong')).toHaveText('0 ms');
  const expand = page.getByRole('link', { exact: true, name: 'Expand' });
  await expand.evaluate((link) => window.scrollBy(0, link.getBoundingClientRect().top - 260));
  async function expandReport() {
    // WebKit can round the scroll offset by a pixel when Playwright focuses the link.
    // Record the position at navigation, after that adjustment, for each return path.
    await expand.evaluate((link) => {
      link.addEventListener(
        'click',
        () => {
          window.reportPosition = window.scrollY;
        },
        { capture: true, once: true },
      );
    });
    await expand.click();
  }
  await expandReport();
  await button('Source').click();
  await button('Copy prompt').click();
  await page.waitForFunction(() => window.copied?.startsWith('$report'));
  await page.keyboard.press('Escape');
  await page.getByRole('link', { exact: true, name: 'Apollo' }).click();
  await elapsed.waitFor();
  await page.waitForFunction(
    () => window.reportPosition > 0 && window.scrollY === window.reportPosition,
  );
  await expandReport();
  await page.getByRole('link', { exact: true, name: 'Close' }).click();
  await elapsed.waitFor();
  await page.waitForFunction(
    () => window.reportPosition > 0 && window.scrollY === window.reportPosition,
  );
});
test('mockup choices, expansion and reload', async ({ page }) => {
  const { button, choice, home } = tools(page);
  await openHome(page);
  const expand = page.getByRole('link', { exact: true, name: 'Expand' });
  await page.getByRole('radio', { name: 'Design review' }).check();
  await button('Copy example prompt').click();
  await page.waitForFunction(() => window.copied?.startsWith('$mockup'));
  await button('Open B · Viewfinder').click();
  await button('Choose B · Viewfinder').click();
  await button('Next').click();
  const speech = page.locator('.nkzw-direct-scene .portSpeech');
  await speech.click();
  await expect(speech.locator('b')).toHaveText('Sam');
  await choice('B · Bottom');
  assert.ok(
    await speech.evaluate(
      (node) =>
        Math.abs(
          node.getBoundingClientRect().bottom - node.parentElement.getBoundingClientRect().bottom,
        ) < 1,
    ),
  );
  await choice('C · Compact');
  await expect(speech.locator('img')).toHaveCount(0);
  await choice('A · Inline');
  await button('Choose A · Inline').click();
  await button('Next').click();
  await page.locator('.nkzw-direct-scene .portCommander').waitFor();
  await button('Layers').click();
  await button('Jetpack formation').click();
  await expect(button('Jetpack formation')).toHaveAttribute('aria-pressed', 'false');
  await button('Framing').click();
  await page.locator('.portPlayer .nkzw-frame-source').waitFor();
  await button('Framing').click();
  await button('Choose A · Cut-in').click();
  await button('Next').click();
  await button('Choose A · Field receipt').click();
  assert.equal(new URL(page.url()).hash, '#examples/mockup');
  await expand.click();
  await button('Clear A · Field receipt').waitFor();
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
});
test('mobile navigation and deep links', async ({ page }) => {
  const { home } = tools(page);
  await openHome(page);
  await page.setViewportSize({ height: 844, width: 390 });
  assert.ok(await home.evaluate((node) => node.scrollWidth <= node.clientWidth));
  const header = home.locator('.nkzw-header');
  await expect(header).toHaveAttribute('data-nkzw-align', 'center');
  await expect(home.locator('.nkzw-footer')).toHaveAttribute('data-nkzw-layout', 'inline');
  const menu = header.getByRole('button', { name: 'Menu' });
  await menu.click();
  await page.keyboard.press('Escape');
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  assert.ok(await menu.evaluate((button) => button === document.activeElement));
  await menu.click();
  await header.getByRole('link', { name: 'Get started' }).click();
  await page.waitForURL('**/#start');
  await page.waitForFunction(() => document.getElementById('start')?.matches(':target'));
  await page.goto(url + '#button');
  await page.waitForURL('**/components#button');
  await page.locator('.properties').waitFor();
  await page.waitForFunction(() => document.title === 'Button · Apollo');
});

test('site navigation stays in view across component pages and homepage sections', async ({
  page,
}) => {
  await page.goto(url + 'components#button');
  await page.locator('.properties').waitFor();
  const header = page.locator('.apolloHeader');
  const navigate = (name) => header.getByRole('link', { exact: true, name });
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect(navigate('Components')).toHaveAttribute('aria-current', 'page');
  await expect(header).toBeInViewport({ ratio: 1 });
  await navigate('Examples').click();
  await page.waitForURL('**/#examples');
  await page.locator('.home:not([data-pending]) #setup').waitFor();
  for (const [name, id] of [
    ['Examples', 'examples'],
    ['Get started', 'start'],
    ['Skills', 'agent-skills'],
  ]) {
    if (name !== 'Examples') {
      await navigate(name).click();
    }
    await expect(navigate(name)).toHaveAttribute('aria-current', 'location');
    const heading = page.locator('#' + id);
    await expect(heading).toBeInViewport();
    const bar = await header.boundingBox();
    expect(bar.y).toBe(0);
    expect((await heading.boundingBox()).y).toBeGreaterThanOrEqual(bar.height);
  }
});

test('header and content share the same edges on each page', async ({ page }) => {
  for (const [route, content] of [
    ['', '.homeWrap'],
    ['components#button', '.catalog'],
    ['async-react', '.asyncContent'],
  ]) {
    await page.goto(url + route);
    const row = page.locator('.apolloHeader > .nkzw-site-row');
    if (!route) {
      await expect(row.getByRole('link', { name: 'Nakazawa Tech' })).toHaveAttribute(
        'href',
        'https://nakazawa.tech',
      );
    }
    for (const width of [1440, 1720, 1024, 390, 320]) {
      await page.setViewportSize({ height: 850, width });
      const frame = await page.locator(content).boundingBox();
      const header = await row.boundingBox();
      expect(header.x).toBeCloseTo(frame.x);
      expect(header.width).toBeCloseTo(frame.width);
      if (route) {
        const logo = await row.locator('.apollo-logo').boundingBox();
        expect(logo.x).toBeCloseTo(frame.x);
        expect(logo.y + logo.height / 2).toBeCloseTo(header.y + header.height / 2);
      }
    }
  }
});

test('the Apollo title takes the studio link’s place as the page scrolls', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await openHome(page);
  const header = page.locator('.apolloHeader');
  const studio = header.getByRole('link', { name: 'Nakazawa Tech' });
  const logo = header.locator('.apollo-logo');
  const scroll = (y) => page.evaluate((top) => window.scrollTo(0, top), y);
  for (const width of [1280, 390]) {
    await page.setViewportSize({ height: 800, width });
    const start = await logo.boundingBox();
    const bar = await header.boundingBox();
    expect(start.y).toBeGreaterThan(bar.height);
    await scroll(60);
    await expect.poll(async () => (await logo.boundingBox()).width).toBeLessThan(start.width);
    const middle = await logo.boundingBox();
    await scroll(250);
    await expect(studio).toHaveCount(0);
    const end = await logo.boundingBox();
    expect(end.width).toBeLessThan(middle.width);
    expect(end.x).toBeCloseTo(start.x);
    expect(end.y + end.height / 2).toBeCloseTo(bar.height / 2);
    await scroll(60);
    await expect.poll(async () => (await logo.boundingBox()).width).toBeCloseTo(middle.width);
    await scroll(250);
    await expect(studio).toHaveCount(0);
    await header.getByRole('link', { name: 'Apollo home' }).click();
    await expect(studio).toBeVisible();
    await expect.poll(async () => (await logo.boundingBox()).width).toBeCloseTo(start.width);
  }
});
