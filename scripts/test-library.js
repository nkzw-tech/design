import assert from 'node:assert/strict';
import { checkControls } from './test-controls.js';

const scheme = (locator) => locator.evaluate((element) => getComputedStyle(element).colorScheme);

function contrast(first, second) {
  const a = luminance(first);
  const b = luminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

export async function checkLogo(page) {
  const logo = page.locator('header .apollo-logo .nkzw-holo');
  const position = () =>
    logo.evaluate((node) => Number.parseFloat(node.style.getPropertyValue('--nkzw-holo-x')));
  await logo.hover({ position: { x: 14, y: 15 } });
  assert.ok((await position()) < 25);
  const [mark, word, mask] = await logo.locator('span').evaluate((node) => {
    const overlay = getComputedStyle(node, '::before');
    return [overlay.backgroundImage, getComputedStyle(node).backgroundImage, overlay.maskImage];
  });
  assert.match(mark, /linear-gradient/);
  assert.equal(mark, word);
  assert.match(mask, /image\/svg/);
  const { height, width } = await logo.boundingBox();
  await logo.hover({ position: { x: width * 0.85, y: height / 2 } });
  assert.ok((await position()) > 60);
  await page.mouse.move(0, 0);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await logo.hover({ position: { x: 14, y: 15 } });
  assert.ok(Number.isNaN(await position()));
  await page.emulateMedia({ reducedMotion: 'no-preference' });
}

const hrefs = (links) => links.map((link) => link.hash);

const headingPositions = (field) =>
  field.evaluate((node) => {
    const left = node.getBoundingClientRect().left;
    const x = (line, offset) => {
      const range = document.createRange();
      range.setStart(line.firstChild, offset);
      range.setEnd(line.firstChild, offset + 1);
      return range.getBoundingClientRect().left - left;
    };
    const [h1, h6, p] = node.querySelectorAll('.cm-line');
    return {
      body: x(p, 0),
      first: x(h1, 0),
      h1: x(h1, 2),
      h6: x(h6, 7),
      last: x(h6, 0),
      width: p.offsetWidth,
    };
  });
const assertInline = ({ body, first, h1, h6, last }) => {
  assert.ok(Math.abs(first - body) < 1 && Math.abs(last - body) < 1);
  assert.ok(h6 > h1 && h1 > body);
};
const assertHanging = ({ body, first, h1, h6, last }) => {
  assert.ok(last >= 15 && last < first && first < body);
  assert.ok(Math.abs(h1 - body) < 1 && Math.abs(h6 - body) < 1);
};

export async function checkLibrary(page, selectRoutes) {
  const button = (name) => page.getByRole('button', { exact: true, name });
  const props = page.locator('.properties');
  const demo = page.locator('.demo');
  const gallery = page.getByRole('group', { exact: true, name: 'Variants' });
  const stage = page.getByRole('group', { name: 'Live preview' });
  const checkCaptionGaps = async (slug) => {
    const gaps = await gallery.locator('.variant').evaluateAll((examples) =>
      examples.map((example) => {
        const caption = example.querySelector('.variant-caption');
        // Measure from the rendered example so empty space in a wrapper cannot mask a regression.
        const bottom = Math.max(
          ...Array.from(
            example.querySelectorAll(
              '.preview > :not(.notification-preview), .notification-preview > *',
            ),
          )
            .filter(
              (node) =>
                node.getBoundingClientRect().height &&
                !['absolute', 'fixed'].includes(getComputedStyle(node).position),
            )
            .map((node) => node.getBoundingClientRect().bottom),
        );
        return [caption.textContent, caption.getBoundingClientRect().top - bottom];
      }),
    );
    for (const [caption, gap] of gaps) {
      assert.ok(Math.abs(gap - 12) < 0.5, slug + ' ' + caption + ' caption gap: ' + gap);
    }
  };
  const previewLayout = () =>
    page.locator('.gallery, .variant-caption, .stage, .demo > :first-child').evaluateAll((nodes) =>
      nodes.map((node) => {
        const { x, y } = node.getBoundingClientRect();
        return [x + scrollX, y + scrollY, node.matches('.demo > *') ? null : node.offsetHeight];
      }),
    );
  const dialog = page.getByRole('dialog');
  const code = page.locator('.usage pre.highlights code:visible');
  const checkBackdrop = async () => {
    const blur = await page
      .locator('.nkzw-backdrop')
      .evaluate((node) => getComputedStyle(node).backdropFilter);
    assert.equal(blur, 'blur(6px)');
  };
  const go = async (slug) => {
    await page.locator('.catalog-nav a[href="#' + slug + '"]').click();
    await page.waitForURL('**#' + slug);
    await page.locator('.catalog-nav a[aria-current][href="#' + slug + '"]').waitFor();
  };
  const checkDialogCenter = async () => {
    for (const container of [gallery, stage]) {
      const offset = await container.evaluate((node) => {
        const frame = node.getBoundingClientRect();
        const items = Array.from(
          node.querySelectorAll('.preview > button, .variant-caption'),
          (item) => item.getBoundingClientRect(),
        );
        const top = Math.min(...items.map((item) => item.top));
        const bottom = Math.max(...items.map((item) => item.bottom));
        return (top + bottom - frame.top - frame.bottom) / 2;
      });
      assert.ok(Math.abs(offset) < 1, 'Dialog center offset: ' + offset);
    }
  };
  await page.setViewportSize({ height: 850, width: 1180 });
  await page.goto(new URL('../dist/library.html', import.meta.url).href);
  if (selectRoutes) {
    await page.locator('.catalog-nav a').first().waitFor({ state: 'attached' });
    const routes = (await page.locator('.catalog-nav a').evaluateAll(hrefs))
      .filter((hash) => hash !== '#text')
      .map((hash) => hash.slice(1));
    await page.evaluate(() => document.fonts.ready);
    for (const slug of selectRoutes(routes)) {
      assert.ok(routes.includes(slug), 'Unknown component: ' + slug);
      try {
        await checkComponent(slug);
      } catch (error) {
        throw new Error('Component check failed: ' + slug, { cause: error });
      }
    }
    return;
  }
  const overview = page.locator('.overview-grid');
  await overview.waitFor();
  const header = page.locator('.library-header');
  const swatch = header.getByRole('button', { name: /^Accent color,/ });
  const palette = page.getByRole('menu', { name: 'Accent color' });
  const chooseAccent = async (name) => {
    await swatch.press('Enter');
    await palette.getByRole('menuitemradio', { name }).press('Enter');
    await palette.waitFor({ state: 'hidden' });
    assert.equal(await swatch.getAttribute('aria-label'), 'Accent color, ' + name.toLowerCase());
  };
  assert.equal(await header.locator('.accent-chip').count(), 1);
  assert.equal(await palette.count(), 0);
  await swatch.click();
  await palette.waitFor();
  const names = await palette.getByRole('menuitemradio').allTextContents();
  assert.equal(names.length, 7);
  assert.ok(await palette.getByRole('menuitemradio', { name: 'Blue' }).isChecked());
  await page.keyboard.press('Escape');
  await palette.waitFor({ state: 'hidden' });
  const previews = overview.locator('.overview-preview');
  assert.equal(await previews.count(), await overview.getByRole('link').count());
  assert.equal(await overview.locator('.nkzw-card-stack[data-arrangement="fan"] img').count(), 7);
  assert.equal(await overview.locator('.overview-prints [data-nkzw-accent]').count(), 3);
  assert.equal(await overview.locator('.nkzw-scrubber').count(), 1);
  assert.equal(await overview.locator('[data-preview="generative-mark"] svg').count(), 1);
  assert.equal(await overview.getByRole('button').count(), 0);
  const cards = await overview.getByRole('link').evaluateAll(hrefs);
  const sidebarLinks = await page.locator('.catalog-nav a').evaluateAll(hrefs);
  assert.equal(new Set(cards).size, cards.length);
  assert.ok(cards.every((link) => sidebarLinks.includes(link)));
  await previews.locator('.nkzw-markdown-content').waitFor();
  await page.evaluate(() => document.fonts.ready);
  for (const [width, columns] of [
    [390, 2],
    [1380, 4],
    [1180, 3],
  ]) {
    await page.setViewportSize({ height: 850, width });
    const picker = await swatch.boundingBox();
    const modes = await header.getByRole('radiogroup', { name: 'Appearance' }).boundingBox();
    assert.equal(picker.x - (modes.x + modes.width), 8);
    assert.equal(picker.y, modes.y);
    assert.equal(
      await overview.evaluate(
        (node) => getComputedStyle(node).gridTemplateColumns.split(' ').length,
      ),
      columns,
    );
    assert.ok(
      await previews.evaluateAll((items) =>
        items.every((node) => {
          const box = node.getBoundingClientRect();
          const content = node.firstElementChild;
          const child = content.firstElementChild.getBoundingClientRect();
          const style = getComputedStyle(node);
          const cropped =
            node.matches('[data-preview="text-editing"],[data-preview="code-block"]') ||
            node.querySelector('.nkzw-plot');
          return (
            node.inert &&
            style.userSelect === 'none' &&
            style.overflow === 'clip' &&
            Number(getComputedStyle(content).zoom) === 1 &&
            child.top < box.bottom &&
            child.bottom > box.top &&
            child.left < box.right &&
            child.right > box.left &&
            (!cropped || child.right > box.right)
          );
        }),
      ),
      'overview at ' + width,
    );
  }
  const chart = overview.locator('[data-preview="ranked-bars"]');
  await chart.scrollIntoViewIfNeeded();
  const chartBounds = await chart.boundingBox();
  await page.mouse.click(
    chartBounds.x + chartBounds.width / 2,
    chartBounds.y + chartBounds.height / 2,
  );
  await page.waitForURL('**#ranked-bars');
  await page.locator('.catalog-nav a[href="#ranked-bars"][aria-current]').waitFor();
  await page.locator('.library-brand').click();
  await overview.getByRole('link', { name: 'Text editing' }).press('Enter');
  await page.waitForURL('**#text-editing');
  await page.locator('.library-brand').click();
  await overview.waitFor();
  const sidebar = page.locator('.catalog-nav');
  await sidebar.getByRole('button', { name: 'Charts' }).click();
  assert.ok(await sidebar.getByText('Line chart', { exact: true }).isVisible());
  await button('Expand all sections').click();
  await button('Collapse all sections').click();
  assert.equal(await sidebar.getByRole('link').count(), 0);
  await button('Expand all sections').click();
  await go('text');
  await sidebar
    .locator('div')
    .filter({ has: page.getByRole('button', { name: 'Layout' }) })
    .getByRole('link', { name: 'Text styles' })
    .waitFor();
  await page.getByLabel('Preview text').fill('Sample heading');
  assert.equal(
    await page.locator('.specimen').getByText('Sample heading', { exact: true }).count(),
    6,
  );
  assert.match(
    await page
      .locator('.specimen .nkzw-mono')
      .evaluate((node) => getComputedStyle(node).fontFamily),
    /Fira Code/,
  );
  await page.setViewportSize({ height: 740, width: 320 });
  const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  assert.ok(await fits());
  assert.equal(await page.locator('a[href="#color"]').count(), 0);
  await swatch.press('Enter');
  const blue = palette.getByRole('menuitemradio', { name: 'Blue' });
  const purple = palette.getByRole('menuitemradio', { name: 'Purple' });
  await blue.and(page.locator(':focus')).waitFor();
  assert.ok(await fits());
  await page.keyboard.press('ArrowDown');
  await purple.and(page.locator(':focus')).waitFor();
  await page.keyboard.press('Enter');
  await palette.waitFor({ state: 'hidden' });
  assert.ok(await swatch.evaluate((node) => node === document.activeElement));
  assert.equal(await swatch.getAttribute('aria-label'), 'Accent color, purple');
  assert.equal(await page.getByLabel('Preview text').inputValue(), 'Sample heading');
  await page.setViewportSize({ height: 850, width: 1180 });
  await go('checkbox');
  await props.getByLabel('Label', { exact: true }).fill('Keep my edits');
  const swatchBox = await swatch.boundingBox();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const colorScheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme });
    const colors = new Set();
    const light = colorScheme === 'light';
    for (const name of names) {
      await chooseAccent(name);
      assert.deepEqual(await swatch.boundingBox(), swatchBox);
      const { accent, danger, fill, focus, muted, nav, selected, subtle, success, surface, text } =
        await demo.evaluate((node) => {
          const probe = document.createElement('span');
          node.append(probe);
          function color(name) {
            probe.style.color = 'var(--nkzw-' + name + ')';
            return getComputedStyle(probe).color;
          }
          const tokens = {
            accent: color('accent'),
            danger: color('danger'),
            fill: color('accent-fill'),
            focus: color('focus'),
            muted: color('muted'),
            nav: color('nav-selected'),
            selected: color('selected'),
            subtle: color('subtle'),
            success: color('success'),
            surface: color('surface'),
            text: color('text'),
          };
          probe.remove();
          return tokens;
        });
      if (name === 'Blue') {
        assert.equal(accent, rgb(light ? '#005ecd' : '#93beff'));
        assert.equal(fill, rgb(light ? '#0173f5' : '#79affe'));
      }
      assert.notEqual(accent, fill);
      assert.equal(focus, accent);
      colors.add(accent);
      const fills = await page
        .locator(
          '.demo .nkzw-checkbox input:checked, .properties .nkzw-switch input:checked, .accent-trigger .accent-chip',
        )
        .evaluateAll((nodes) => nodes.map((node) => getComputedStyle(node).backgroundColor));
      assert.deepEqual(fills, [fill, fill, fill]);
      for (const background of [nav, selected, subtle, surface]) {
        assert.ok(contrast(fill, background) >= 3, fill);
        for (const foreground of [accent, danger, muted, success, text]) {
          assert.ok(contrast(foreground, background) >= 4.5, foreground + ' on ' + background);
        }
      }
      assert.equal(success, rgb(light ? '#1f7a44' : '#6fd094'));
      assert.equal(danger, rgb(light ? '#a33a3a' : '#ee8080'));
    }
    assert.equal(colors.size, 7);
  }
  await chooseAccent('Purple');
  assert.equal(await props.getByLabel('Label', { exact: true }).inputValue(), 'Keep my edits');
  assert.match(await code.textContent(), /data-nkzw-accent="purple"/);
  await go('settings');
  await code.waitFor();
  assert.match(await code.textContent(), /data-nkzw-accent="purple"/);
  await chooseAccent('Blue');
  await button('Preview settings').click();
  assert.equal(await dialog.getByRole('button', { name: /^Accent color,/ }).count(), 0);
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await demo.locator('.nkzw-settings').waitFor();
  await checkLogo(page);
  const links = page.locator('.catalog-nav a');
  const routes = await links.evaluateAll((nodes) => nodes.map((node) => node.hash.slice(1)));
  assert.equal(routes.length, new Set(routes).size);

  const checkNavigation = async (scope) => {
    const current = scope.locator('.nkzw-settings nav [aria-current]');
    const reference = await page
      .locator('.catalog-nav [aria-current]')
      .evaluate((node) => [
        getComputedStyle(node.closest('.library')).backgroundColor,
        getComputedStyle(node).backgroundColor,
        getComputedStyle(node).color,
      ]);
    await current.hover();
    const colors = await current.evaluate((node) => [
      getComputedStyle(node.parentElement).backgroundColor,
      getComputedStyle(node).backgroundColor,
      getComputedStyle(node).color,
    ]);
    assert.deepEqual(colors, reference);
    assert.equal(await current.evaluate((node) => getComputedStyle(node).boxShadow), 'none');
    assert.ok(contrast(colors[1], colors[2]) >= 4.5);
  };
  const appearance = page.getByRole('radiogroup', { name: 'Appearance' });
  const mode = (name) => appearance.getByRole('radio', { name });
  assert.ok(await mode('System').isChecked());
  await page.emulateMedia({ colorScheme: 'light' });
  await checkNavigation(demo);
  await mode('Dark').check();
  await page.reload();
  assert.ok(await mode('Dark').isChecked());
  await button('Expand all sections').click();
  assert.equal(await scheme(page.locator('.catalog-nav')), 'dark');
  assert.equal(await scheme(demo), 'dark');
  const settingsLayout = await previewLayout();
  await demo.getByRole('button', { name: 'Notifications' }).click();
  assert.deepEqual(await previewLayout(), settingsLayout);
  await checkNavigation(demo);
  await demo.getByRole('switch', { name: 'Email updates' }).check();
  assert.equal(await props.getByLabel('Section').inputValue(), 'notifications');
  await props.getByLabel('Section').selectOption('general');
  assert.equal(await demo.getByLabel('Workspace').inputValue(), 'Studio');
  await props.getByLabel('In dialog').check();
  await button('Open settings').click();
  await checkNavigation(dialog);
  await dialog.getByLabel('Workspace').fill('Apollo');
  await checkBackdrop();
  assert.equal(await scheme(dialog), 'dark');
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  await props.getByLabel('In dialog').uncheck();
  await demo.getByLabel('Workspace').waitFor();
  await page.emulateMedia({ colorScheme: 'dark' });
  await mode('Dark').press('ArrowLeft');
  assert.ok(await mode('Light').isChecked());
  assert.equal(await scheme(demo), 'light');
  assert.equal(await demo.getByLabel('Workspace').inputValue(), 'Apollo');
  await button('Preview settings').click();
  assert.equal(await scheme(dialog), 'light');
  const size = dialog.getByLabel('Size');
  await size.selectOption({ label: 'Large' });
  assert.equal(await page.locator('.stage').getAttribute('data-density'), 'large');
  assert.ok((await code.textContent()).includes('data-density="large"'));
  await size.selectOption('touch');
  const shape = dialog.getByLabel('Shape');
  for (const mode of ['rounded', 'rectangular']) {
    await shape.selectOption(mode);
    const [panel, preview, control] = await Promise.all(
      [dialog, page.locator('.stage'), demo.locator('.nkzw-button').first()].map((element) =>
        element.evaluate((node) => Number.parseFloat(getComputedStyle(node).borderTopLeftRadius)),
      ),
    );
    assert.equal(panel, preview);
    assert.ok(Math.abs(panel - (mode === 'rounded' ? 32 / 3 : 0)) < 0.01);
    assert.ok(Math.abs(control - (mode === 'rounded' ? 20 / 3 : 0)) < 0.01);
    assert.ok((await code.textContent()).includes('data-nkzw-shape="' + mode + '"'));
  }
  await shape.selectOption('softer');
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  assert.equal(await page.locator('.library').getAttribute('data-nkzw-shape'), 'softer');
  assert.equal(await page.locator('.stage').getAttribute('data-density'), 'touch');
  const finder = page.getByRole('searchbox', { name: 'Find a component' });
  await page.keyboard.press('Control+k');
  assert.equal(await dialog.count(), 0);
  await finder.fill('zzzzzz');
  await sidebar.getByText('No matching components').waitFor();
  assert.equal(await links.count(), 0);
  assert.ok(page.url().endsWith('#settings'));
  await button('Clear search').click();
  assert.equal(await links.count(), routes.length);
  assert.ok(await finder.evaluate((node) => document.activeElement === node));
  for (const term of ['rich text', 'markdown source', 'text editing']) {
    await finder.fill(term);
    assert.deepEqual(await links.allTextContents(), ['Text editing']);
  }
  for (const title of ['Button', 'Card', 'Select']) {
    await finder.fill(title.toLowerCase());
    assert.equal(await links.first().textContent(), title);
  }
  await finder.fill('markdown');
  assert.deepEqual(await links.allTextContents(), ['Markdown', 'Text editing']);
  const skip = page.getByRole('link', { name: 'Skip to content' });
  await skip.press('Enter');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'content');
  assert.ok(page.url().endsWith('#settings'));
  await finder.fill('buttons');
  assert.deepEqual(await links.allTextContents(), ['Button', 'Copy button', 'Stable label']);
  await finder.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Copy button');
  await page.keyboard.press('Escape');
  assert.equal(await finder.inputValue(), '');
  await page.setViewportSize({ height: 740, width: 320 });
  await finder.press('ArrowDown');
  assert.equal(await page.evaluate(() => document.activeElement.getAttribute('href')), '#page');
  await page.keyboard.press('ArrowUp');
  await sidebar.getByText('Grid', { exact: true }).press('Enter');
  await page.waitForFunction(() => document.activeElement.id === 'content');
  await page.waitForURL('**#grid');
  await sidebar.waitFor({ state: 'hidden' });
  await finder.fill('typeahead');
  await sidebar.getByText('Typeahead', { exact: true }).click();
  await page.waitForURL('**#typeahead');
  await sidebar.waitFor({ state: 'hidden' });
  await page.setViewportSize({ height: 850, width: 1180 });
  const person = demo.getByRole('combobox');
  const clear = demo.getByRole('button', { name: 'Clear search' });
  for (const variant of ['with-icon', 'plain', 'filled']) {
    await props.getByLabel('Variant').selectOption(variant);
    assert.equal(await clear.count(), 0);
    await person.fill('Hana');
    await demo.getByRole('option', { name: 'Hana Ito' }).waitFor();
    await clear.click();
    assert.equal(await person.inputValue(), '');
    assert.ok(await person.evaluate((node) => document.activeElement === node));
    assert.equal(await demo.getByRole('option').count(), 0);
  }
  await person.fill('Jun');
  await person.press('Enter');
  assert.equal(await person.inputValue(), 'Jun Park');
  for (const name of ['Read only', 'Disabled']) {
    await props.getByLabel(name).check();
    assert.equal(await clear.count(), 0);
    await props.getByLabel(name).uncheck();
  }
  await code.waitFor();
  assert.match(await code.textContent(), /clearable/);
  await props.getByLabel('Clearable').uncheck();
  assert.equal(await clear.count(), 0);
  await finder.fill('swtch');
  await finder.press('Enter');
  await page.waitForURL('**#switch');
  const toggle = demo.getByRole('switch');
  await toggle.waitFor();
  assert.equal(await finder.inputValue(), '');
  assert.equal(await scheme(demo), 'light');
  await mode('System').check();
  await props.getByLabel('Async action').check();
  await toggle.press('Space');
  await demo.locator('[aria-busy=true]').waitFor();
  assert.ok(await toggle.isDisabled());
  assert.equal(await toggle.isChecked(), false);
  await demo.locator('[aria-busy=true]').waitFor({ state: 'hidden' });
  assert.equal(await props.getByLabel('Checked').isChecked(), false);
  await props.getByLabel('Label').fill('Use spaces');
  await demo.getByRole('switch', { name: 'Use spaces' }).waitFor();
  await code.waitFor();
  assert.match(await code.textContent(), /action=\{async next/);
  await button('Reset').click();
  assert.ok(await toggle.isChecked());
  await go('checkbox');
  const checkbox = demo.getByRole('checkbox');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [colorScheme, fill, tick] of [
    ['light', 'rgb(1, 115, 245)', 'rgb(255, 255, 255)'],
    ['dark', 'rgb(121, 175, 254)', 'rgb(28, 28, 28)'],
  ]) {
    await page.emulateMedia({ colorScheme });
    const checked = await checkbox.evaluate((node) => {
      const style = getComputedStyle(node);
      const icon = getComputedStyle(node, '::before');
      return [
        style.width,
        style.height,
        style.cornerShape,
        style.backgroundColor,
        style.borderTopColor,
        icon.backgroundColor,
        icon.width,
        icon.maskImage !== 'none',
      ];
    });
    assert.ok(contrast(checked[3], checked[5]) >= 3);
    assert.deepEqual(checked, [
      '18px',
      '18px',
      'superellipse(1.3)',
      fill,
      fill,
      tick,
      '12px',
      true,
    ]);
  }
  await checkbox.press('Space');
  assert.equal(
    await checkbox.evaluate((node) => getComputedStyle(node, '::before').content),
    'none',
  );
  await button('Preview settings').click();
  await dialog.getByLabel('Size').selectOption('compact');
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  assert.equal(await checkbox.evaluate((node) => node.offsetWidth), 16);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  assert.equal(await props.getByLabel('Checked').isChecked(), false);

  async function checkPlayground(slug) {
    switch (slug) {
      case 'button': {
        // These sections and controls belong to the shared playground.
        assert.deepEqual(
          await page
            .locator('main > section > h2, main > section > .nkzw-row > h2')
            .allTextContents(),
          ['Props', 'Code', 'API'],
        );
        assert.ok(
          await props
            .locator(':scope > *')
            .evaluateAll((items) =>
              items.every((item) => getComputedStyle(item).borderBlockStartWidth === '0px'),
            ),
        );
        const save = demo.getByRole('button', { name: 'Save changes' });
        await save.waitFor();
        await gallery.getByRole('button', { name: 'Approve' }).click();
        assert.equal(await props.getByLabel('Tone').inputValue(), 'default');
        assert.equal(await demo.getByRole('button').textContent(), 'Save changes');
        await props.getByLabel('Appearance').selectOption('raised');
        assert.equal(await save.getAttribute('data-appearance'), 'raised');
        await props.getByLabel('Tone').selectOption('success');
        await props.getByLabel('Children').fill('Accept changes');
        await code.waitFor();
        assert.match(await code.textContent(), /Accept changes/);
        assert.match(await code.textContent(), /tone="success"/);
        assert.ok(await gallery.getByRole('button', { name: 'Approve' }).isVisible());
        await button('Reset').click();
        await save.waitFor();
        const icon = props.getByLabel('Icon', { exact: true });
        await icon.selectOption('start');
        assert.deepEqual(await dimensions(save), [16, '6px', '8px', '12px']);
        await icon.selectOption('end');
        assert.deepEqual(await dimensions(save), [16, '6px', '12px', '8px']);
        assert.equal(await save.evaluate((node) => node.lastChild.className), 'nkzw-button-icon');
        await icon.selectOption('icon-only');
        assert.deepEqual(
          await save.evaluate((node) => [node.offsetWidth, node.offsetHeight, node.textContent]),
          [32, 32, ''],
        );
        await code.waitFor();
        assert.match(await code.textContent(), /iconOnly/);
        assert.match(await code.textContent(), /action=\{save\}/);
        await button('Copy code').click();
        assert.equal(await page.evaluate(() => window.copied), await code.textContent());
        assert.equal(await icon.inputValue(), 'icon-only');
        break;
      }
      case 'segmented-control': {
        const group = demo.getByRole('radiogroup', { name: 'Range' });
        const widths = () =>
          group.locator('label').evaluateAll((items) => items.map((item) => item.offsetWidth));
        const compactWidths = await widths();
        const wide = gallery.locator('.nkzw-segments-wide');
        assert.deepEqual(
          await wide.locator('label').evaluateAll((nodes) => nodes.map((node) => node.offsetWidth)),
          [200, 200, 200],
        );
        await wide.getByRole('radio', { name: 'Month' }).check();
        assert.ok(await group.getByRole('radio', { name: 'Week' }).isChecked());
        assert.equal(await props.getByLabel('Wide').isChecked(), false);
        assert.equal(await props.getByLabel('Value').inputValue(), 'Week');
        await props.getByLabel('Wide').check();
        await group.getByRole('radio', { name: 'Month' }).check();
        assert.ok(
          await group.evaluate((node) => node.offsetWidth === node.parentElement.clientWidth),
        );
        const fitted = await widths();
        assert.equal(new Set(fitted).size, 1);
        assert.ok(fitted[0] > 120 && fitted[0] <= 200);
        await code.waitFor();
        assert.match(await code.textContent(), /\bwide\b/);
        await group.getByRole('radio', { name: 'Month' }).press('ArrowLeft');
        assert.ok(await group.getByRole('radio', { name: 'Week' }).isChecked());
        assert.ok(await wide.getByRole('radio', { name: 'Month' }).isChecked());
        for (const variant of ['bordered', 'accent', 'inset']) {
          await props.getByLabel('Variant').selectOption(variant);
          assert.deepEqual(await widths(), fitted);
        }
        await group.evaluate((node) => node.style.setProperty('--nkzw-segment-max-width', '144px'));
        assert.deepEqual(await widths(), [144, 144, 144]);
        await page.setViewportSize({ height: 740, width: 320 });
        assert.ok(await group.evaluate((node) => node.scrollWidth <= node.clientWidth + 1));
        assert.ok((await widths()).every((width) => width < 100));
        await page.setViewportSize({ height: 850, width: 1180 });
        await button('Reset').click();
        assert.deepEqual(await widths(), compactWidths);
        assert.ok(await wide.getByRole('radio', { name: 'Month' }).isChecked());
        break;
      }
      case 'copy-button': {
        assert.deepEqual(await dimensions(demo.getByRole('button')), [16, '6px', '8px', '12px']);
        await props.getByLabel('Variant').selectOption('icon-only');
        await demo.getByRole('button', { name: 'Copy' }).locator('.nkzw-button-icon').waitFor();
        break;
      }
      case 'field': {
        const field = demo.getByLabel('Display name');
        await props.getByLabel('Error').fill('Name taken');
        assert.equal(await field.getAttribute('aria-invalid'), 'true');
        assert.equal(
          await field.evaluate((input) =>
            input
              .getAttribute('aria-describedby')
              .split(' ')
              .map((id) => document.getElementById(id).textContent)
              .join(' '),
          ),
          'Shown to other members. Name taken',
        );
        break;
      }
      case 'fieldset': {
        const offsets = () =>
          demo.locator('.nkzw-fieldset').evaluate((node) => {
            const label = node.querySelector('label');
            const input = node.querySelector('input');
            const edge = input.getBoundingClientRect().left;
            const style = getComputedStyle(input);
            return [
              node.querySelector('legend').getBoundingClientRect().left - edge,
              label.getBoundingClientRect().left -
                edge +
                Number.parseFloat(getComputedStyle(label).paddingInlineStart),
              Number.parseFloat(style.paddingInlineStart) +
                Number.parseFloat(style.borderInlineStartWidth),
            ];
          });
        assert.deepEqual(await offsets(), [0, 0, 11]);
        await props.getByLabel('Label alignment').selectOption('text');
        assert.deepEqual(await offsets(), [0, 11, 11]);
        await props.getByLabel('Disabled').check();
        assert.ok(await demo.getByLabel('Email').isDisabled());
        break;
      }
      case 'holo': {
        const holo = demo.locator('.nkzw-holo');
        assert.equal(await holo.getAttribute('data-nkzw-holo'), 'spectrum');
        assert.equal(await holo.getAttribute('data-mode'), 'hover');
        await props.getByLabel('Children').fill('Sample title');
        await holo.hover({ position: { x: 16, y: 16 } });
        assert.ok(
          await holo.evaluate((el) => el.style.getPropertyValue('--nkzw-holo-x').endsWith('%')),
        );
        await props.getByLabel('Mode').selectOption('always');
        const gradients = new Set();
        for (const option of ['spectrum', 'opal', 'prism', 'aurora', 'gold-leaf', 'titanium']) {
          await props.getByLabel('Variant').selectOption(option);
          gradients.add(
            await holo.locator('span').evaluate((el) => getComputedStyle(el).backgroundImage),
          );
        }
        assert.equal(gradients.size, 6);
        assert.ok(!gradients.has('none'));
        await props.getByLabel('Mode').selectOption('static');
        await holo.hover();
        assert.equal(await holo.evaluate((el) => el.style.getPropertyValue('--nkzw-holo-x')), '');
        break;
      }
      case 'shimmer': {
        await props.getByLabel('Example', { exact: true }).selectOption('custom');
        const skeleton = demo.locator('.nkzw-shimmer');
        const details = demo.locator('.nkzw-disclosure');
        assert.equal(await skeleton.getAttribute('data-nkzw-shimmer'), 'silver');
        assert.equal(await details.evaluate((node) => getComputedStyle(node).opacity), '0');
        const busy = props.getByLabel('Loading');
        await busy.uncheck();
        await details.locator('summary').click();
        const expanded = await details.boundingBox();
        await busy.check();
        assert.deepEqual(await details.boundingBox(), expanded);
        assert.ok(await skeleton.evaluate((node) => node.inert));
        await busy.uncheck();
        assert.ok(await details.evaluate((node) => node.open));
        break;
      }
      case 'badge': {
        const badgeVariant = props.getByLabel('Variant');
        assert.deepEqual(await badgeVariant.locator('option').allTextContents(), [
          'Soft',
          'Outline',
        ]);
        await badgeVariant.selectOption('outline');
        assert.equal(await demo.locator('.nkzw-badge').getAttribute('data-variant'), 'outline');
        break;
      }
      case 'avatar': {
        const photo = demo.locator('img.nkzw-avatar');
        await photo.evaluate((image) => image.decode());
        assert.equal(await photo.getAttribute('alt'), 'Christoph Nakazawa');
        const initials = demo.locator('.nkzw-avatar[data-fallback]');
        assert.equal(await initials.textContent(), 'CN');
        await props.getByLabel('Name').fill('Hana Ito');
        assert.equal(await initials.textContent(), 'HI');
        await props.getByLabel('Size').selectOption('large');
        await props.getByLabel('Variant').selectOption('circle');
        assert.equal(await demo.locator('.nkzw-avatar.nkzw-round[data-size=large]').count(), 2);
        break;
      }
      case 'notification': {
        const notification = demo.locator('.nkzw-notification');
        assert.equal(await notification.getAttribute('data-tone'), 'neutral');
        await demo.getByRole('button', { name: 'Dismiss notification' }).click();
        await demo.getByRole('button', { name: 'Show notification' }).click();
        await props.getByLabel('Tone').selectOption('success');
        await props.getByLabel('Action label').fill('Refresh');
        assert.equal(await notification.getAttribute('data-tone'), 'success');
        await demo.getByRole('button', { name: 'Refresh' }).click();
        await demo.getByRole('button', { name: 'Show notification' }).waitFor();
        break;
      }
      case 'command-palette': {
        const search = dialog.getByRole('combobox');
        await page.keyboard.press('Meta+k');
        await search.waitFor();
        await dialog
          .getByRole('option', { name: /Open project/ })
          .and(page.locator('[data-highlighted]'))
          .waitFor();
        await checkBackdrop();
        await search.press('ArrowDown');
        await search.press('Enter');
        await demo.getByText('New project').waitFor();
        await dialog.waitFor({ state: 'hidden' });
        await demo.getByRole('button').click();
        assert.equal(await search.inputValue(), '');
        // Measure the layout independently of the dialog's opening scale transition.
        const paletteBounds = () =>
          dialog.evaluate((node) => [
            node.offsetTop,
            node.offsetLeft,
            node.offsetWidth,
            node.offsetHeight,
          ]);
        const paletteLayout = await paletteBounds();
        await search.fill('no match');
        await dialog.locator('.nkzw-command-empty').waitFor();
        assert.deepEqual(await paletteBounds(), paletteLayout);
        await search.fill('export');
        assert.deepEqual(await paletteBounds(), paletteLayout);
        await dialog.getByRole('option', { name: /Export/ }).click();
        await demo.getByText('Export').waitFor();
        await dialog.waitFor({ state: 'hidden' });
        break;
      }
      case 'dialog': {
        await props.getByLabel('Tone').selectOption('danger');
        await checkDialogCenter();
        const triggerLayout = await previewLayout();
        await gallery.getByRole('button', { name: 'Open dialog' }).first().click();
        await dialog.getByRole('button', { exact: true, name: 'Publish' }).click();
        await dialog.waitFor({ state: 'hidden' });
        await checkDialogCenter();
        await checkCaptionGaps('dialog');
        assert.deepEqual(await previewLayout(), triggerLayout);
        await demo.getByRole('button', { name: 'Open dialog' }).focus();
        await page.keyboard.press('Enter');
        const confirm = dialog.getByRole('button', { exact: true, name: 'Archive' });
        await confirm.waitFor();
        await checkBackdrop();
        assert.equal(await confirm.getAttribute('data-tone'), 'danger');
        const bounds = () =>
          dialog
            .locator('.nkzw-dialog-footer button')
            .evaluateAll((nodes) =>
              nodes.map((el) => [el.offsetLeft, el.offsetWidth, el.textContent]),
            );
        const before = await bounds();
        await confirm.click();
        await page.locator('.nkzw-dialog[aria-busy=true]').waitFor();
        assert.ok(await confirm.isDisabled());
        assert.deepEqual(await bounds(), before);
        await page.keyboard.press('Escape');
        assert.ok(await dialog.isVisible());
        await dialog.waitFor({ state: 'hidden' });
        await demo.getByText('Confirmed 1 time').waitFor();
        await checkDialogCenter();
        assert.deepEqual(await previewLayout(), triggerLayout);
        await demo.getByRole('button', { name: 'Open dialog' }).focus();
        await page.keyboard.press('Enter');
        await dialog.waitFor();
        assert.deepEqual(await bounds(), before);
        await page.keyboard.press('Escape');
        await dialog.waitFor({ state: 'hidden' });
        await page.waitForFunction(() => document.activeElement?.textContent === 'Open dialog');
        break;
      }
    }
  }

  async function checkComponent(slug) {
    await page.setViewportSize({ height: 850, width: 1180 });
    // Navigation is exercised above. Load each example at its public URL.
    await page.evaluate((hash) => {
      location.hash = hash;
    }, slug);
    await page
      .locator('.catalog-nav a[aria-current][href="#' + slug + '"]')
      .waitFor({ state: 'attached' });
    if (slug === 'motion') {
      const guide = page.locator('.motion-guide');
      const tracks = guide.locator('.motion-track span');
      const durations = () =>
        tracks.evaluateAll((nodes) =>
          nodes.map((node) =>
            Math.round(Number.parseFloat(getComputedStyle(node).transitionDuration) * 1000),
          ),
        );
      const regular = [80, 120, 140, 180, 220, 250, 320, 320, 320, 320, 320];
      assert.deepEqual(await durations(), regular);
      assert.deepEqual(
        (await guide.locator('.motion-value').allTextContents()).slice(0, 7),
        regular.slice(0, 7).map((n) => n + ' ms'),
      );
      await page.getByRole('radio', { name: '0.25×' }).check();
      assert.deepEqual(
        await durations(),
        regular.map((n) => n * 4),
      );
      await button('Compare durations').click();
      assert.equal(await guide.locator('[data-end]').count(), 7);
      await button('Compare curves').click();
      assert.equal(await guide.locator('[data-end]').count(), 11);
      await button('Open dialog').click();
      assert.equal(
        await dialog.evaluate((el) => getComputedStyle(el).transitionDuration.split(',')[0]),
        '0.56s',
      );
      await page.keyboard.press('Escape');
      await dialog.waitFor({ state: 'hidden' });
      const reduced = page.getByRole('switch', { name: 'Reduce motion' });
      await reduced.check();
      assert.deepEqual(
        await durations(),
        regular.map(() => 0),
      );
      await guide.locator('summary').click();
      assert.equal(
        await guide.locator('summary svg').evaluate((el) => getComputedStyle(el).rotate),
        '90deg',
      );
      await reduced.uncheck();
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.locator('.motion-guide[data-reduced]').waitFor();
      assert.ok(await reduced.isDisabled());
      assert.deepEqual(
        await durations(),
        regular.map(() => 0),
      );
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.setViewportSize({ height: 740, width: 320 });
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      return;
    }
    await props.waitFor();
    assert.ok((await gallery.locator('.variant').count()) >= 2, slug);
    if (slug === 'text-editing') {
      await gallery.locator('.nkzw-markdown-source-editor .cm-editor').waitFor();
    }
    await checkCaptionGaps(slug);
    const align = await stage.getAttribute('data-align');
    assert.ok(align === 'top' || align === 'center', slug);
    assert.equal(await gallery.getAttribute('data-align'), align);
    for (const container of [stage, gallery.locator('.preview').first()]) {
      const distance = await container.evaluate((node, placement) => {
        const box = node.getBoundingClientRect();
        const child = node.firstElementChild.getBoundingClientRect();
        const style = getComputedStyle(node);
        return placement === 'top'
          ? child.top -
              box.top -
              Number.parseFloat(style.paddingTop) -
              Number.parseFloat(style.borderTopWidth)
          : (child.top + child.bottom - box.top - box.bottom) / 2;
      }, align);
      assert.ok(Math.abs(distance) < 1, slug + ' ' + align + ' ' + distance);
    }
    const editorLayout = () =>
      page.locator('.editor').evaluate((node) => {
        const [preview, controls] = Array.from(node.children, (item) =>
          item.getBoundingClientRect(),
        );
        return {
          beside: preview.right <= controls.left && preview.top === controls.top,
          stacked: preview.bottom <= controls.top,
        };
      });
    assert.ok((await editorLayout()).beside, slug);
    await checkControls(page, slug);
    await checkPlayground(slug);

    if (slug === 'text-editing') {
      await demo.getByRole('radio', { exact: true, name: 'Markdown' }).check();
      await page.locator('.reference .layout-guide').getByText('MarkdownSource').waitFor();
      const input = demo.getByRole('textbox', { name: 'Markdown source' });
      await input.locator('.nkzw-md-fence span').first().waitFor();
      const original = await input.locator('.cm-line').allTextContents();
      const lines = [
        '# Heading',
        '###### Detail',
        'Body **bold** and *italic* with ==gold==',
        '- [x] Ready',
        '[Link](https://example.org)',
        '`**literal**`',
        '```js',
        'const check = x => x !== 42;',
        '```',
      ];
      await input.focus();
      await page.keyboard.press('ControlOrMeta+a');
      await page.keyboard.insertText(lines.join('\n'));
      await input.locator('.nkzw-md-fence span[style]').first().waitFor();
      assert.deepEqual(await input.locator('.cm-line').allTextContents(), lines);
      assert.deepEqual(await input.locator('.nkzw-md-strong').allTextContents(), ['**bold**']);
      assert.equal(await input.locator('.nkzw-md-emphasis').textContent(), '*italic*');
      assert.equal(await input.locator('.nkzw-md-highlight').textContent(), '==gold==');
      assert.equal(await input.locator('.nkzw-md-strike').textContent(), 'Ready');
      assert.equal(await input.locator('.nkzw-md-url').textContent(), 'https://example.org');
      assert.equal(await input.locator('.nkzw-md-code').textContent(), '`**literal**`');
      await page.evaluate(() => document.fonts.ready);
      const narrow = await headingPositions(input);
      assertInline(narrow);
      assert.ok(Math.abs(narrow.body - 16) < 1);
      const lineBoxes = await input
        .locator('.cm-line')
        .evaluateAll((lines) => lines.map((line) => [line.offsetLeft, line.offsetHeight]));
      // Inline code and fences keep the same inset and line height as plain text.
      for (const box of lineBoxes.slice(5)) {
        assert.deepEqual(box, lineBoxes[0]);
      }
      const corners = (shape) =>
        input.evaluate((node, preset) => {
          const code = node.querySelector('.nkzw-md-code');
          const lines = node.querySelectorAll('.nkzw-md-fence');
          node.setAttribute('data-nkzw-shape', preset);
          const radius = (line, edge) =>
            Number.parseFloat(getComputedStyle(lines[line], '::before')[edge]);
          const result = [
            Number.parseFloat(getComputedStyle(code).borderRadius),
            radius(0, 'borderTopLeftRadius'),
            radius(1, 'borderTopLeftRadius'),
            radius(2, 'borderBottomRightRadius'),
          ];
          node.removeAttribute('data-nkzw-shape');
          return result;
        }, shape);
      const [codeRadius, top, middle, bottom] = await corners('rounded');
      assert.ok(codeRadius > 0 && top > codeRadius && top === bottom && middle === 0);
      assert.deepEqual(await corners('rectangular'), [0, 0, 0, 0]);
      await page.keyboard.press('ControlOrMeta+z');
      await input.locator('.nkzw-md-heading').filter({ hasText: 'Release notes' }).waitFor();
      assert.deepEqual(await input.locator('.cm-line').allTextContents(), original);
      await page.keyboard.press(process.platform === 'darwin' ? 'Meta+Shift+z' : 'Control+y');
      await input.locator('.nkzw-md-heading').filter({ hasText: 'Detail' }).waitFor();
      const operator = input.locator('.nkzw-md-fence span').filter({ hasText: '=>' }).first();
      const ligatures = () => operator.evaluate((el) => getComputedStyle(el).fontVariantLigatures);
      const toggle = props.getByRole('switch', { name: 'Ligatures' });
      assert.match(await ligatures(), /contextual/);
      await toggle.uncheck();
      assert.equal(await ligatures(), 'none');
      assert.deepEqual(await input.locator('.cm-line').allTextContents(), lines);
      await toggle.check();
      assert.match(await ligatures(), /contextual/);
      await page.getByRole('switch', { exact: true, name: 'Read only' }).check();
      assert.equal(await input.getAttribute('contenteditable'), 'false');
      assert.deepEqual(await input.locator('.cm-line').allTextContents(), lines);
      await page.getByRole('switch', { exact: true, name: 'Read only' }).uncheck();
      assert.equal(await input.getAttribute('contenteditable'), 'true');
      const markers = props.getByLabel('Heading markers');
      assert.equal(await markers.inputValue(), 'auto');
      await markers.selectOption('hanging');
      assertHanging(await headingPositions(input));
      await code.filter({ hasText: 'headingMarkers="hanging"' }).waitFor();
      await markers.selectOption('auto');
      assert.deepEqual(await headingPositions(input), narrow);
      const dialog = page.getByRole('dialog', { name: 'Markdown source' });
      const expanded = dialog.getByRole('textbox');
      await button('Expand editor').click();
      await expanded.locator('.nkzw-md-heading').last().waitFor();
      const wide = await headingPositions(expanded);
      assertHanging(wide);
      assert.equal(wide.width, 640);
      await page.setViewportSize({ height: 850, width: 700 });
      assertInline(await headingPositions(expanded));
      await page.setViewportSize({ height: 850, width: 1180 });
      await page.keyboard.press('Escape');
      await dialog.waitFor({ state: 'hidden' });
      await markers.selectOption('inline');
      await button('Expand editor').click();
      await expanded.locator('.nkzw-md-heading').last().waitFor();
      assertInline(await headingPositions(expanded));
      await page.keyboard.press('Escape');
      await dialog.waitFor({ state: 'hidden' });
      await markers.selectOption('auto');
      assert.deepEqual(await input.locator('.cm-line').allTextContents(), lines);
      // The body must not reflow as an author adds or removes heading markers.
      await page.setViewportSize({ height: 780, width: 375 });
      await input.focus();
      await page.keyboard.press('ControlOrMeta+a');
      await page.keyboard.insertText('# Title\nBody');
      await page.keyboard.press(process.platform === 'darwin' ? 'Meta+ArrowUp' : 'Control+Home');
      const offsets = () =>
        input.evaluate((node) => {
          const [heading, body] = node.querySelectorAll('.cm-line');
          const left = node.getBoundingClientRect().left;
          const x = (offset) => {
            const range = document.createRange();
            range.setStart(heading.firstChild, offset);
            range.setEnd(heading.firstChild, offset + 1);
            return range.getBoundingClientRect().left - left;
          };
          return {
            body: body.getBoundingClientRect().left - left,
            marker: x(0),
            title: x(heading.textContent.indexOf('Title')),
            width: body.getBoundingClientRect().width,
          };
        });
      const initial = await offsets();
      for (let level = 1; level <= 6; level++) {
        if (level > 1) {
          await page.keyboard.type('#');
        }
        const position = await offsets();
        assert.equal(position.body, initial.body);
        assert.equal(position.width, initial.width);
        assert.ok(position.marker >= 15);
        assert.ok(Math.abs(position.marker - initial.body) < 1);
        assert.ok(position.title > initial.body);
      }
      await page.keyboard.press('Backspace');
      assert.equal((await offsets()).body, initial.body);
      await page.setViewportSize({ height: 850, width: 1180 });
      await button('Reset').click();
    }
    if (slug === 'text-editing') {
      await page.locator('.reference .layout-guide').getByText('MarkdownEditor').waitFor();
      const editor = demo.getByRole('textbox');
      const catalog = props.getByLabel('Catalog', { exact: true });
      const view = (name) => demo.getByRole('radio', { exact: true, name }).check();
      const frame = () => stage.evaluate((node) => [node.offsetWidth, node.offsetHeight]);
      const before = await frame();
      assert.ok(await props.getByLabel('Heading markers').isDisabled());
      const toolbar = props.getByRole('switch', { name: 'Toolbar' });
      await view('Markdown');
      assert.ok(await catalog.isDisabled());
      assert.ok(await toolbar.isDisabled());
      const markdown = demo.getByRole('textbox', { name: 'Markdown source' });
      await markdown.locator('.nkzw-md-fence span').first().waitFor();
      await markdown.focus();
      await page.keyboard.press('ControlOrMeta+a');
      await page.keyboard.insertText('## Changes\n\nReview **desktop**.');
      await markdown.locator('.nkzw-md-strong').waitFor();
      await view('Document');
      assert.deepEqual(await frame(), before);
      assert.ok(await catalog.isEnabled());
      assert.equal(await editor.locator('strong').innerText(), 'desktop');
      const documentEnd = process.platform === 'darwin' ? 'Meta+ArrowDown' : 'Control+End';
      await editor.focus();
      await page.keyboard.press(documentEnd);
      await page.keyboard.type(' Updated');
      await view('Markdown');
      assert.match(await markdown.innerText(), /Review \*\*desktop\*\*\. Updated/);
      assert.deepEqual(await frame(), before);
      await code.waitFor();
      const snippet = await code.textContent();
      assert.match(snippet, /<MarkdownSource/);
      assert.match(snippet, /<MarkdownEditor/);
      assert.match(snippet, /<SegmentedControl/);
      assert.equal(snippet.match(/onChange=\{setMarkdown\}/g)?.length, 2);
      await button('Reset').click();
      await editor.getByText('Release notes').waitFor();
      await catalog.selectOption('Custom');
      await editor.focus();
      await page.keyboard.press(documentEnd);
      await page.keyboard.type(' :app');
      const menu = page.locator('.nkzw-emoji-completion');
      await menu.waitFor();
      assert.equal(await menu.getByRole('option').count(), 1);
      await page.keyboard.press('Enter');
      assert.match(await editor.innerText(), /✅/);
      await catalog.selectOption('Off');
      await demo
        .locator('.nkzw-markdown-tools')
        .getByRole('button', { name: 'Insert emoji' })
        .waitFor({ state: 'hidden' });
      await editor.focus();
      await page.keyboard.press(documentEnd);
      await page.keyboard.type(' :smile:');
      await editor
        .locator('p')
        .filter({ hasText: /:smile:/ })
        .waitFor();
      assert.match(await editor.innerText(), /✅/);
      await page.getByRole('switch', { exact: true, name: 'Read only' }).check();
      assert.equal(await editor.getAttribute('contenteditable'), 'false');
      await page.getByRole('switch', { exact: true, name: 'Read only' }).uncheck();
      assert.equal(await editor.getAttribute('contenteditable'), 'true');
      await catalog.selectOption('GitHub');
      await demo.getByRole('button', { name: 'Insert emoji' }).waitFor();
      await editor.locator('p').filter({ hasText: /😄/ }).waitFor();
    }
    if (slug === 'dropdown-menu') {
      const icons = props.getByRole('switch', { name: 'Icons' });
      assert.ok(!(await icons.isChecked()));
      await icons.check();
      await demo.getByRole('button', { name: 'Actions' }).click();
      await page.getByRole('menuitem').first().waitFor();
      assert.equal(await page.getByRole('menuitem').locator('svg').count(), 3);
      await page.keyboard.press('Escape');
      await page.locator('.nkzw-menu').waitFor({ state: 'detached' });
      await code.waitFor();
      assert.match(await code.textContent(), /icon: <FolderIcon/);
    }
    if (slug === 'tag-input') {
      const before = await previewLayout();
      for (const scope of [gallery.locator('.preview').first(), demo]) {
        await scope.getByRole('button', { name: /Remove Design/ }).click();
        assert.deepEqual(await previewLayout(), before);
      }
      await page.keyboard.press('Escape');
    }
    const name = await demo.getAttribute('data-demo');
    const statement = await page.locator('.import-line code').textContent();
    if (name === 'Stack' || name === 'VStack') {
      const horizontal = name === 'Stack';
      assert.equal(
        statement,
        horizontal ? "import Stack from '@nkzw/stack';" : "import { VStack } from '@nkzw/stack';",
      );
      const layout = demo.locator(':scope > div');
      assert.deepEqual(
        await layout.evaluate((node) => {
          const style = getComputedStyle(node);
          return [style.flexDirection, style.gap];
        }),
        horizontal ? ['row', '8px'] : ['column', '12px'],
      );
      await props.getByLabel('Gap').selectOption('24');
      assert.equal(await layout.evaluate((node) => getComputedStyle(node).gap), '24px');
    } else {
      assert.ok(statement.includes('{ ' + name + ' }'));
    }
    assert.ok((await props.locator('select,input').count()) > 0, slug);
    await code.waitFor();
    assert.ok((await code.textContent()).includes('<' + name), slug);
    if (slug === 'button' || slug === 'dialog') {
      await page.getByRole('tab', { name: 'fate.tsx' }).click();
      const example = page.getByRole('tabpanel', { name: 'fate.tsx' });
      await example.locator('pre.highlights').waitFor();
      assert.ok(
        (await example.textContent()).includes(
          slug === 'button' ? 'useFateAction' : 'await fate.mutations',
        ),
      );
    }
    assert.ok((await page.locator('.reference dt').count()) > 0, slug);
    await page.setViewportSize({ height: 740, width: 320 });
    assert.ok(
      await page.evaluate(() =>
        [
          document.documentElement,
          document.querySelector('main'),
          document.querySelector('.stage'),
          document.querySelector('.gallery'),
          document.querySelector('.editor'),
        ].every((node) => node.scrollWidth <= node.clientWidth + 1),
      ),
      slug + ' overflow',
    );
    assert.ok((await editorLayout()).stacked, slug);
    if (slug === 'dialog') {
      await checkDialogCenter();
    }
    if (slug === 'text-editing') {
      await gallery.locator('.nkzw-markdown-source-editor .cm-editor').waitFor();
    }
    await checkCaptionGaps(slug);
  }
}

const rgb = (hex) =>
  'rgb(' +
  hex
    .slice(1)
    .match(/../g)
    .map((part) => Number.parseInt(part, 16))
    .join(', ') +
  ')';
const luminance = (color) => {
  const scale = color.startsWith('color(srgb') ? 1 : 255;
  const [r, g, b] = color.match(/[\d.]+/g).map((channel) => {
    const value = Number(channel) / scale;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const dimensions = (target) =>
  target.evaluate((node) => {
    const style = getComputedStyle(node);
    return [
      node.querySelector('svg').getBoundingClientRect().width,
      style.columnGap,
      style.paddingInlineStart,
      style.paddingInlineEnd,
    ];
  });
