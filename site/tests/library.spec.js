import assert from 'node:assert/strict';
import { expect } from 'playwright/test';
import { test, openGuide, slugs, property, chooseProperty } from './guide.js';

// Keep screenshots and call traces without snapshotting the multi-megabyte inline guide at every step.
test.use({
  offline: true,
  trace: { mode: 'retain-on-failure', snapshots: false },
  viewport: { height: 850, width: 1180 },
});
const scheme = (locator) => locator.evaluate((element) => getComputedStyle(element).colorScheme);

function contrast(first, second) {
  const a = luminance(first);
  const b = luminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

async function checkLogo(page) {
  const logo = page.locator('header .apollo-logo .nkzw-holo');
  const position = () =>
    logo.evaluate((node) => Number.parseFloat(node.style.getPropertyValue('--nkzw-holo-x')));
  await logo.hover({ position: { x: 14, y: 15 } });
  await expect.poll(position).toBeLessThan(25);
  const [mark, word, mask] = await logo.locator('span').evaluate((node) => {
    const overlay = getComputedStyle(node, '::before');
    return [overlay.backgroundImage, getComputedStyle(node).backgroundImage, overlay.maskImage];
  });
  assert.match(mark, /linear-gradient/);
  assert.equal(mark, word);
  assert.match(mask, /image\/svg/);
  const { height, width } = await logo.boundingBox();
  await logo.hover({ position: { x: width * 0.85, y: height / 2 } });
  await expect.poll(position).toBeGreaterThan(60);
  await page.mouse.move(0, 0);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await logo.hover({ position: { x: 14, y: 15 } });
  await expect.poll(position).toBeNaN();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
}

const hrefs = (links) => links.map((link) => link.hash);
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

test('library overview, responsive layout and keyboard navigation', async ({ guide, page }) => {
  const { go, header, palette, swatch } = guide;
  await openGuide(page);
  const overview = page.locator('.overview-grid');
  await overview.waitFor();
  const previews = overview.locator('.overview-preview');
  assert.equal(await previews.count(), await overview.getByRole('link').count());
  await expect(overview.locator('.nkzw-card-stack[data-arrangement="fan"] img')).toHaveCount(7);
  await expect(overview.locator('.overview-prints [data-nkzw-accent]')).toHaveCount(3);
  await expect(overview.locator('.nkzw-scrubber')).toHaveCount(1);
  await expect(overview.locator('[data-preview="generative-mark"] svg')).toHaveCount(1);
  await expect(overview.getByRole('button')).toHaveCount(0);
  const cards = await overview.getByRole('link').evaluateAll(hrefs);
  const sidebar = page.locator('.catalog-nav');
  const families = sidebar.getByRole('button');
  const sidebarLinks = [];
  for (const family of await families.all()) {
    await family.click();
    await expect(family).toHaveAttribute('aria-pressed', 'true');
    const links = sidebar.getByRole('link');
    sidebarLinks.push(...(await links.evaluateAll(hrefs)));
  }
  assert.deepEqual(sidebarLinks.slice(0, 5), ['#page', '#box', '#grid', '#stack', '#vstack']);
  assert.equal(sidebarLinks.length, new Set(sidebarLinks).size);
  assert.deepEqual(new Set(sidebarLinks), new Set([...slugs, 'text'].map((slug) => '#' + slug)));
  assert.equal(new Set(cards).size, cards.length);
  assert.ok(cards.every((link) => sidebarLinks.includes(link)));
  const all = sidebarLinks.filter((link) => link !== '#text' && link !== '#motion');
  assert.ok(cards.length < all.length);
  const view = page.getByRole('radiogroup', { name: 'Component view' });
  await view.getByText('All', { exact: true }).click();
  const directory = page.getByRole('navigation', { name: 'All components' });
  await directory.waitFor();
  assert.deepEqual(
    await directory.getByRole('heading').allTextContents(),
    await families.allTextContents(),
  );
  assert.deepEqual(await directory.getByRole('link').evaluateAll(hrefs), all);
  await directory.getByRole('link', { exact: true, name: 'Search' }).click();
  await page.waitForURL('**#search');
  await page.goBack();
  await directory.waitFor();
  await view.getByText('Featured').click();
  await overview.waitFor();
  await previews.locator('.nkzw-markdown-content').waitFor();
  await page.evaluate(() => document.fonts.ready);
  for (const [width, columns] of [
    [390, 2],
    [1380, 4],
    [1180, 3],
  ]) {
    await page.setViewportSize({ height: 850, width });
    const scene = overview.locator('[data-preview="direct-manipulation"]');
    const frame = await scene.boundingBox();
    const art = await scene.locator('canvas').first().boundingBox();
    assert.ok(art.width >= frame.width - 1 && art.height >= frame.height - 1);
    await expect(scene.locator('.nkzw-direct-scene')).toHaveCSS('border-radius', '0px');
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
  const chart = overview.locator('[data-preview="change-chart"]');
  await chart.scrollIntoViewIfNeeded();
  const chartBounds = await chart.boundingBox();
  await page.mouse.click(
    chartBounds.x + chartBounds.width / 2,
    chartBounds.y + chartBounds.height / 2,
  );
  await page.waitForURL('**#change-chart');
  await page.locator('.catalog-nav a[href="#change-chart"][aria-current]').waitFor();
  await page.locator('.library-brand').click();
  await overview.getByRole('link', { name: 'Text editing' }).press('Enter');
  await page.waitForURL('**#text-editing');
  await page.locator('.library-brand').click();
  await overview.waitFor();
  const tables = sidebar.getByRole('button', { name: 'Tables & trees' });
  await tables.click();
  const before = await tables.boundingBox();
  await tables.press('ArrowDown');
  const charts = sidebar.getByRole('button', { name: 'Charts' });
  await expect(charts).toBeFocused();
  await expect(charts).toHaveAttribute('aria-pressed', 'true');
  assert.deepEqual(await tables.boundingBox(), before);
  await charts.press('ArrowRight');
  await expect(sidebar.getByRole('link', { name: 'Line chart' })).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(charts).toBeFocused();
  await sidebar.getByRole('button', { name: 'Text & code' }).click();
  await go('text');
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
  await expect(page.locator('a[href="#color"]')).toHaveCount(0);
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
  await expect(swatch).toHaveAttribute('aria-label', 'Accent color, purple');
  await expect(page.getByLabel('Preview text')).toHaveValue('Sample heading');
});

test('library accent contrast in both appearances and persistence across previews', async ({
  guide,
  page,
}) => {
  const { code, demo, go, header, palette, props, swatch } = guide;
  // Measure the same unscaled swatch before and after each selection.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openGuide(page, 'checkbox');
  const chooseAccent = async (name) => {
    await swatch.press('Enter');
    await palette.getByRole('menuitemradio', { name }).press('Enter');
    await palette.waitFor({ state: 'hidden' });
    assert.equal(await swatch.getAttribute('aria-label'), 'Accent color, ' + name.toLowerCase());
  };
  await expect(header.locator('.accent-chip')).toHaveCount(1);
  await expect(palette).toHaveCount(0);
  await swatch.click();
  await palette.waitFor();
  const names = await palette.getByRole('menuitemradio').allTextContents();
  assert.equal(names.length, 7);
  await expect(palette.getByRole('menuitemradio', { name: 'Blue' })).toBeChecked();
  await page.keyboard.press('Escape');
  await palette.waitFor({ state: 'hidden' });
  await props.getByLabel('Text', { exact: true }).fill('Keep my edits');
  const swatchBox = await swatch.boundingBox();
  for (const colorScheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme });
    const colors = new Set();
    const light = colorScheme === 'light';
    for (const name of names) {
      await chooseAccent(name);
      assert.deepEqual(await swatch.boundingBox(), swatchBox);
      const {
        accent,
        danger,
        fill,
        focus,
        muted,
        nav,
        selected,
        selection,
        subtle,
        success,
        surface,
        text,
      } = await demo.evaluate((node) => {
        const probe = document.createElement('span');
        node.append(probe);
        function color(name) {
          probe.style.color = 'var(--nkzw-' + name + ')';
          return getComputedStyle(probe).color;
        }
        const selection = getComputedStyle(probe, '::selection');
        const tokens = {
          accent: color('accent'),
          danger: color('danger'),
          fill: color('accent-fill'),
          focus: color('focus'),
          muted: color('muted'),
          nav: color('nav-selected'),
          selected: color('selected'),
          selection: { background: selection.backgroundColor, text: selection.color },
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
      assert.equal(selection.text, text);
      assert.ok(contrast(selection.text, selection.background) >= 4.5, name);
      assert.ok(contrast(selection.background, surface) > contrast(nav, surface), name);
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
  await expect(props.getByLabel('Text', { exact: true })).toHaveValue('Keep my edits');
  assert.match(await code.textContent(), /data-nkzw-accent="purple"/);
  await page.locator('.catalog-nav').getByRole('button', { name: 'Navigation' }).click();
  await go('settings');
  await code.waitFor();
  assert.match(await code.textContent(), /data-nkzw-accent="purple"/);
  await chooseAccent('Blue');
});

test('library appearance, density and shape across settings and client navigation', async ({
  guide,
  page,
}) => {
  const { button, checkBackdrop, code, demo, dialog, go, previewLayout, props } = guide;
  await openGuide(page, 'settings');
  const sidebar = page.locator('.catalog-nav');
  await button('Preview settings').click();
  await expect(dialog.getByRole('button', { name: /^Accent color,/ })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await demo.locator('.nkzw-settings').waitFor();
  await checkLogo(page);
  const links = page.locator('.catalog-nav a');
  const navigationLinks = await links.evaluateAll(hrefs);
  assert.ok(navigationLinks.includes('#settings'));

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
  await expect(mode('System')).toBeChecked();
  await page.emulateMedia({ colorScheme: 'light' });
  await checkNavigation(demo);
  await mode('Dark').check();
  await page.reload();
  await expect(mode('Dark')).toBeChecked();
  assert.equal(await scheme(page.locator('.catalog-nav')), 'dark');
  assert.equal(await scheme(demo), 'dark');
  const settingsLayout = await previewLayout();
  await demo.getByRole('button', { name: 'Notifications' }).click();
  assert.deepEqual(await previewLayout(), settingsLayout);
  await checkNavigation(demo);
  await demo.getByRole('switch', { name: 'Email updates' }).check();
  await expect(
    property(props, 'Section').getByRole('radio', { name: 'Notifications' }),
  ).toBeChecked();
  await chooseProperty(props, 'Section', 'general');
  await expect(demo.getByLabel('Workspace')).toHaveValue('Studio');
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
  await expect(mode('Light')).toBeChecked();
  assert.equal(await scheme(demo), 'light');
  await expect(demo.getByLabel('Workspace')).toHaveValue('Apollo');
  await button('Preview settings').click();
  assert.equal(await scheme(dialog), 'light');
  const size = dialog.getByLabel('Size');
  await size.selectOption({ label: 'Large' });
  await expect(page.locator('.stage')).toHaveAttribute('data-density', 'large');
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
  await expect(page.locator('.library')).toHaveAttribute('data-nkzw-shape', 'softer');
  await expect(page.locator('.stage')).toHaveAttribute('data-density', 'touch');
  const finder = page.getByRole('searchbox', { name: 'Find a component' });
  await page.keyboard.press('Control+k');
  await expect(finder).toBeFocused();
  await expect(dialog).toHaveCount(0);
  const families = sidebar.getByRole('button');
  const panels = () =>
    sidebar.locator(':scope > div').evaluateAll((nodes) =>
      nodes.map((node) => {
        const { height, width, x, y } = node.getBoundingClientRect();
        return [x, y, width, height];
      }),
    );
  const before = await panels();
  assert.equal(before.length, 2);
  await finder.fill('grid');
  assert.deepEqual(await panels(), before);
  await expect(families).toHaveText(['Layout', 'Cards', 'Tables & trees']);
  await expect(links).toHaveText(['Grid']);
  await finder.press('ArrowDown');
  await page.keyboard.press('ArrowLeft');
  await expect(families.first()).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(links).toHaveText(['Card grid']);
  await page.keyboard.press('ArrowRight');
  await expect(links.first()).toBeFocused();
  await families.last().click();
  await expect(links).toHaveText(['Data grid']);
  await expect(finder).toHaveValue('grid');
  await finder.fill('zzzzzz');
  assert.deepEqual(await panels(), before);
  await expect(families).toHaveCount(0);
  await sidebar.getByText('No matching components').waitFor();
  await expect(links).toHaveCount(0);
  assert.ok(page.url().endsWith('#settings'));
  await button('Clear search').click();
  assert.deepEqual(await links.evaluateAll(hrefs), navigationLinks);
  assert.ok(await finder.evaluate((node) => document.activeElement === node));
  for (const [term, title] of [
    ['accordion', 'Disclosure'],
    ['load more', 'Pagination'],
    ['links', 'Breadcrumbs'],
    ['range picker', 'Date picker'],
    ['fallback', 'Image'],
    ['divider', 'Page header'],
    ['sidebar', 'Side sheet'],
    ['number field', 'Slider'],
  ]) {
    await finder.fill(term);
    await expect(links).toHaveText([title]);
  }
  for (const term of ['rich text', 'markdown source', 'text editing']) {
    await finder.fill(term);
    assert.deepEqual(await links.allTextContents(), ['Text editing']);
  }
  for (const title of ['Button', 'Card', 'Select']) {
    await finder.fill(title.toLowerCase());
    await expect(links.first()).toHaveText(title);
  }
  await finder.fill('markdown');
  assert.deepEqual(await links.allTextContents(), ['Markdown', 'Text editing']);
  const skip = page.getByRole('link', { name: 'Skip to content' });
  await skip.press('Enter');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'content');
  assert.ok(page.url().endsWith('#settings'));
  await finder.fill('button');
  assert.deepEqual(await links.allTextContents(), ['Button', 'Split button', 'Copy button']);
  await finder.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Split button');
  await page.keyboard.press('Escape');
  await expect(finder).toHaveValue('');
  await page.setViewportSize({ height: 740, width: 320 });
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.keyboard.press('Meta+k');
  await expect(finder).toBeFocused();
  await expect(finder).toBeInViewport();
  await finder.press('ArrowDown');
  assert.equal(await page.evaluate(() => document.activeElement.getAttribute('href')), '#tabs');
  await page.keyboard.press('ArrowUp');
  await sidebar.getByRole('button', { name: 'Layout' }).click();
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
  const icon = props.getByLabel('Icon', { exact: true });
  const glyph = demo.locator('.nkzw-search-input > svg');
  await expect(icon).toBeChecked();
  for (const variant of ['outline', 'filled', 'inset', 'quiet']) {
    await chooseProperty(props, 'Variant', variant);
    await icon.check();
    await expect(glyph).toHaveCount(1);
    await icon.uncheck();
    await expect(glyph).toHaveCount(0);
    await expect(clear).toHaveCount(0);
    await person.fill('Hana');
    await demo.getByRole('option', { name: 'Hana Ito' }).waitFor();
    await clear.click();
    await expect(person).toHaveValue('');
    assert.ok(await person.evaluate((node) => document.activeElement === node));
    await expect(demo.getByRole('option')).toHaveCount(0);
  }
  await person.fill('Jun');
  await person.press('Enter');
  await expect(person).toHaveValue('Jun Park');
  for (const name of ['Read only', 'Disabled']) {
    await props.getByLabel(name).check();
    await expect(clear).toHaveCount(0);
    await props.getByLabel(name).uncheck();
  }
  await code.waitFor();
  assert.match(await code.textContent(), /clearable/);
  await expect(code).toContainText('icon={false}');
  await expect(code).toContainText('variant="quiet"');
  await props.getByLabel('Clearable').uncheck();
  await expect(clear).toHaveCount(0);
  await finder.fill('swtch');
  await finder.press('Enter');
  await page.waitForURL('**#switch');
  const toggle = demo.getByRole('switch');
  await toggle.waitFor();
  await expect(finder).toHaveValue('');
  assert.equal(await scheme(demo), 'light');
  await mode('System').check();
  await props.getByLabel('Async action').check();
  await toggle.press('Space');
  await demo.locator('[aria-busy=true]').waitFor();
  await expect(toggle).toBeDisabled();
  await expect(toggle).not.toBeChecked();
  await demo.locator('[aria-busy=true]').waitFor({ state: 'hidden' });
  await expect(props.getByLabel('Checked')).not.toBeChecked();
  await props.getByLabel('Text', { exact: true }).fill('Use spaces');
  await demo.getByRole('switch', { name: 'Use spaces' }).waitFor();
  await code.waitFor();
  assert.match(await code.textContent(), /action=\{async next/);
  await button('Reset').click();
  await expect(toggle).toBeChecked();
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
  await expect(props.getByLabel('Checked')).not.toBeChecked();
});
