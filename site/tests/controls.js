import assert from 'node:assert/strict';
import { expect } from 'playwright/test';
import { chooseProperty } from './guide.js';

async function checkWideTabList(strip) {
  const { available, overflow, tabs, width } = await strip.evaluate((node) => {
    const panel = node.closest('.preview');
    const style = getComputedStyle(panel);
    return {
      available:
        panel.clientWidth -
        Number.parseFloat(style.paddingLeft) -
        Number.parseFloat(style.paddingRight),
      overflow: node.scrollWidth - node.clientWidth,
      tabs: Array.from(node.querySelectorAll('[role="tab"]'), (tab) => tab.offsetWidth),
      width: node.offsetWidth,
    };
  });
  assert.ok(Math.abs(width - available) <= 1);
  assert.equal(overflow, 0);
  assert.ok(Math.max(...tabs) - Math.min(...tabs) <= 1);
}

export async function checkControls(page, slug) {
  const demo = page.locator('.demo');
  const props = page.locator('.properties');
  const chart = demo.locator('.nkzw-chart');
  if (await chart.count()) {
    await expect(chart.locator('details,table,a[download]')).toHaveCount(0);
    await expect(page.locator('.gallery .nkzw-disclosure')).toHaveCount(0);
    await expect(page.locator('.reference dt').getByText('showData')).toHaveCount(0);
    const summary = demo.locator('.nkzw-disclosure summary');
    await summary.press('Enter');
    const table = demo.getByRole('table');
    await table.waitFor();
    assert.ok(
      await page.locator('.stage').evaluate((node) => node.scrollHeight <= node.clientHeight + 1),
      slug,
    );
    const rows = await table.getByRole('row').count();
    assert.ok(rows > 1);
    const data = await demo.locator('a[download]').getAttribute('href');
    assert.equal(decodeURIComponent(data).split('\r\n').length, rows);
    await chooseProperty(props, 'Data table', 'inline');
    await expect(summary).toHaveCount(0);
    await expect(table).toBeVisible();
    await chooseProperty(props, 'Data table', 'none');
    await expect(table).toHaveCount(0);
    await expect(chart).toBeVisible();
    const plot = chart.locator('.nkzw-plot svg');
    if (await plot.count()) {
      if (slug === 'line-chart' || slug === 'histogram') {
        const ticks = await plot.locator('g > g > text:not(.nkzw-budget)').allTextContents();
        assert.ok(ticks.length > 1 && ticks.every((tick) => Number.isInteger(Number(tick))), slug);
      }
      await plot.press('ArrowRight');
      assert.ok(await chart.locator('output').textContent());
      assert.doesNotMatch(await plot.innerHTML(), /NaN|Infinity/);
    }
  }
  switch (slug) {
    case 'split-button': {
      const primary = demo.getByRole('button', { name: 'Export PDF' });
      const menu = demo.getByRole('button', { name: 'Other formats' });
      const left = await primary.boundingBox();
      const right = await menu.boundingBox();
      assert.equal(left.x + left.width, right.x);
      await primary.click();
      await expect(demo.getByRole('status')).toHaveText('PDF selected');
      await menu.press('Enter');
      await page.getByRole('menuitem', { name: 'PNG' }).click();
      await expect(demo.getByRole('status')).toHaveText('PNG selected');
      await props.getByRole('switch', { name: 'Disabled' }).check();
      await expect(primary).toBeDisabled();
      await expect(menu).toBeDisabled();
      break;
    }
    case 'toolbar': {
      const gallery = page.locator('.gallery');
      const format = gallery.getByRole('group', { name: 'Text formatting' });
      await format.getByRole('button', { name: 'Italic' }).click();
      await expect(format.getByText('Studio')).toHaveCSS('font-style', 'italic');
      await gallery.getByRole('button', { name: 'Zoom in' }).click();
      await expect(gallery.getByRole('status')).toHaveText('125%');
      await expect(demo.getByRole('status')).toHaveText('100%');
      await gallery.getByRole('combobox').selectOption('report');
      await gallery.getByRole('button', { name: 'Copy link' }).click();
      assert.equal(await page.evaluate(() => window.copied), 'https://design.nakazawa.tech/report');
      break;
    }
    case 'header': {
      const header = demo.locator('.nkzw-header');
      await header.evaluate((node) => (node.style.width = '320px'));
      const menu = header.getByRole('button', { name: 'Menu' });
      const links = header.getByRole('navigation', { name: 'Main' });
      await expect(links).not.toBeVisible();
      await menu.press('Enter');
      await links.waitFor();
      await links.getByRole('link').first().focus();
      await page.keyboard.press('Escape');
      await expect(menu).toHaveAttribute('aria-expanded', 'false');
      assert.ok(await menu.evaluate((node) => node === document.activeElement));
      await menu.click();
      await props.getByRole('switch', { name: 'GitHub' }).click();
      await expect(links).not.toBeVisible();
      await expect(header.getByRole('link', { name: 'GitHub' })).toHaveCount(0);
      await header.evaluate((node) => node.style.removeProperty('width'));
      break;
    }
    case 'footer': {
      const footer = demo.locator('.nkzw-footer');
      await chooseProperty(props, 'Layout', 'columns');
      await expect(footer).toHaveAttribute('data-nkzw-layout', 'columns');
      await expect(footer.getByRole('navigation').getByRole('link')).toHaveCount(4);
      assert.equal(
        await footer.getByRole('link', { name: 'GitHub' }).getAttribute('href'),
        'https://github.com/nkzw-tech/design',
      );
      break;
    }
    case 'direct-manipulation': {
      const slider = demo.getByRole('slider', { name: 'Time of day' });
      await slider.press('Shift+ArrowRight');
      await expect(slider).toHaveAttribute('aria-valuetext', '17:58');
      await chooseProperty(props, 'Variant', 'filmstrip');
      await slider.press('End');
      await expect(slider).toHaveAttribute('aria-valuetext', '20:00');
      await demo.getByRole('button', { name: '18:00' }).click();
      await expect(slider).toHaveAttribute('aria-valuetext', '18:00');
      break;
    }
    case 'selective-undo': {
      const boat = demo.getByRole('button', { name: 'Restore boat' });
      const scene = demo.locator('.nkzw-undo-scene canvas');
      await boat.hover();
      assert.match(await scene.getAttribute('aria-label'), /sailboat/);
      await boat.click();
      await demo.getByRole('button', { name: 'Hide birds' }).click();
      await chooseProperty(props, 'Variant', 'stack');
      await expect(demo.getByRole('status')).toHaveText('2 of 4 edits applied');
      await demo.getByRole('button', { name: 'Add birds' }).press('Enter');
      assert.match(await scene.getAttribute('aria-label'), /sailboat/);
      await demo.getByRole('button', { name: 'Restore all edits' }).click();
      assert.doesNotMatch(await scene.getAttribute('aria-label'), /sailboat/);
      break;
    }
    case 'shared-framing': {
      const status = demo.getByRole('status');
      assert.doesNotMatch(await status.textContent(), /Boat/);
      await demo.getByRole('slider').press('Shift+ArrowRight');
      assert.match(await status.textContent(), /Sun, Boat/);
      await demo.getByRole('button', { name: 'Recenter' }).click();
      await chooseProperty(props, 'Variant', 'pins');
      for (const name of ['Sun', 'Boat']) {
        await demo.getByRole('button', { name }).click();
      }
      assert.match(await status.textContent(), /Sun, Boat/);
      await demo.getByRole('button', { name: 'Peak' }).click();
      assert.match(await status.textContent(), /cannot fit/);
      break;
    }
    case 'elastic-budget': {
      const values = () =>
        demo.getByRole('slider').evaluateAll((inputs) => inputs.map((el) => el.valueAsNumber));
      const phone = demo.getByRole('slider', { name: 'Phone' });
      await demo.locator('.nkzw-allocation-preview img').first().waitFor();
      const start = await values();
      await demo.getByRole('button', { name: 'Lock Desktop' }).click();
      await phone.press('ArrowRight');
      assert.deepEqual(await values(), [start[0], start[1] - 1, start[2] + 1]);
      await chooseProperty(props, 'Variant', 'mix');
      await demo.getByRole('button', { name: 'Favor Phone' }).click();
      const amounts = await values();
      assert.ok(amounts[2] > start[2]);
      assert.equal(
        amounts.reduce((a, b) => a + b, 0),
        400,
      );
      await demo.getByRole('button', { name: 'Inspect Phone' }).click();
      await page.getByRole('dialog').locator('img').waitFor();
      await page.keyboard.press('Escape');
      await demo.getByRole('spinbutton', { name: 'Size limit' }).press('ArrowRight');
      assert.equal(
        (await values()).reduce((a, b) => a + b, 0),
        410,
      );
      break;
    }
    case 'expandable-surface': {
      // Start with the already expanded gallery example, with no previous cover measurement.
      const panorama = page.getByRole('group', { exact: true, name: 'Panorama' });
      const pause = await page.addStyleTag({
        content: '.gallery .nkzw-surface-panorama { animation-play-state: paused !important; }',
      });
      await panorama.getByRole('button', { name: 'Collection' }).click();
      const print = panorama.getByRole('button', { name: 'Blue hour' });
      await expect(print).toBeFocused();
      const widths = await print.evaluate((button) => {
        const art = button.querySelector('img');
        const frame = button.closest('.nkzw-expandable-surface');
        const animation = button
          .getAnimations({ subtree: true })
          .find((a) => a.animationName === 'nkzw-surface-return');
        if (!animation) {
          throw new Error('Expected a return animation');
        }
        const start = art.getBoundingClientRect().width;
        animation.currentTime = animation.effect.getComputedTiming().duration / 2;
        const middle = art.getBoundingClientRect().width;
        animation.finish();
        return [frame.clientWidth, start, middle, art.getBoundingClientRect().width];
      });
      assert.ok(
        Math.abs(widths[0] - widths[1]) < 1 && widths[1] > widths[2] && widths[2] > widths[3],
      );
      await pause.evaluate((node) => node.remove());
      const cover = demo.getByRole('button', { name: 'Blue hour' });
      await cover.click();
      const back = demo.getByRole('button', { name: 'Collection' });
      await back.waitFor();
      await demo.getByRole('button', { name: 'Actual size' }).click();
      const dialog = page.getByRole('dialog');
      await dialog.waitFor();
      await page.keyboard.press('Escape');
      await dialog.waitFor({ state: 'hidden' });
      await back.waitFor();
      await demo.getByRole('button', { name: 'Save' }).click();
      await chooseProperty(props, 'Variant', 'panorama');
      await demo.locator('[data-layout=panorama]').waitFor();
      await back.press('Escape');
      await cover.waitFor();
      await page.waitForFunction(() => document.activeElement?.closest('.nkzw-surface-covers'));
      assert.ok(await cover.evaluate((button) => document.activeElement === button));
      // Keep the panorama inside the surface, including during its entrance.
      const surface = demo.locator('.nkzw-expandable-surface');
      const size = await surface.boundingBox();
      await cover.click();
      const image = surface.locator('[data-layout=panorama] img').first();
      await image.waitFor();
      assert.deepEqual(await surface.boundingBox(), size);
      assert.ok(
        await image.evaluate((art) => {
          const outer = art.closest('.nkzw-expandable-surface').getBoundingClientRect();
          const rect = art.getBoundingClientRect();
          return (
            getComputedStyle(art).viewTransitionName === 'none' &&
            rect.left >= outer.left &&
            rect.top >= outer.top &&
            rect.right <= outer.right &&
            rect.bottom <= outer.bottom
          );
        }),
      );
      assert.equal(
        await demo.getByRole('button', { name: 'Save' }).getAttribute('aria-pressed'),
        'true',
      );
      break;
    }
    case 'exploded-view': {
      const sun = demo.getByRole('button', { name: 'Sun' });
      await sun.click();
      await expect(sun).toHaveAttribute('aria-pressed', 'false');
      await props.getByRole('spinbutton', { name: 'Duration' }).press('Home');
      await demo.getByRole('button', { name: 'Assemble' }).click();
      const range = demo.getByRole('slider');
      await expect(range).toHaveValue('0');
      await range.press('End');
      await expect(range).toHaveValue('100');
      await chooseProperty(props, 'Variant', 'spread');
      assert.match(
        await demo
          .locator('.nkzw-plane')
          .first()
          .evaluate((el) => el.style.transform),
        /translate\(/,
      );
      break;
    }
    case 'image-atmosphere': {
      const palette = demo.locator('[aria-label="Sampled colors"] span');
      await palette.nth(3).waitFor();
      const initial = await palette.first().getAttribute('title');
      await demo.getByRole('button', { name: 'Salt wind' }).press('ArrowRight');
      await demo.getByRole('button', { name: 'Red valley', pressed: true }).waitFor();
      await palette.nth(3).waitFor();
      assert.notEqual(await palette.first().getAttribute('title'), initial);
      await chooseProperty(props, 'Variant', 'light');
      await demo.locator('.nkzw-bleed').waitFor();
      break;
    }
    case 'interactive-equation': {
      const curve = demo.locator('.nkzw-plot-area');
      await curve.press('ArrowRight');
      await expect(curve).toHaveAttribute('aria-valuetext', '5, 22.1 s');
      await chooseProperty(props, 'Variant', 'curve');
      await curve.press('End');
      await expect(curve).toHaveAttribute('aria-valuenow', '15');
      await demo.getByRole('button', { name: 'Reset' }).click();
      await expect(curve).toHaveAttribute('aria-valuenow', '3');
      break;
    }
    case 'linked-exploration': {
      const charts = demo.getByRole('slider');
      await demo.getByRole('button', { name: /Composite layers/ }).click();
      await expect(charts.first()).toHaveAttribute('aria-valuenow', '30');
      await charts.last().press('ArrowRight');
      await expect(charts.first()).toHaveAttribute('aria-valuenow', '31');
      const follow = demo.getByRole('button', { name: 'Follow pointer' });
      await expect(follow).toBeEnabled();
      await charts.first().press('Escape');
      await expect(follow).toBeDisabled();
      await charts.first().hover({ position: { x: 1, y: 12 } });
      await expect(charts.last()).toHaveAttribute('aria-valuenow', '0');
      break;
    }
    case 'card-stack': {
      const track = demo.getByRole('slider');
      const stack = demo.locator('.nkzw-card-stack');
      await expect(stack).toHaveAttribute('data-arrangement', 'fan');
      await expect(demo.locator('img')).toHaveCount(7);
      assert.ok(
        await demo
          .locator('img')
          .evaluateAll((images) => images.every((image) => image.naturalWidth > 0)),
      );
      await track.press('Home');
      await expect(track).toHaveAttribute('aria-valuetext', 'Nightfall');
      await demo.getByRole('button', { name: 'Next item' }).click();
      await expect(track).toHaveAttribute('aria-valuetext', 'Salt wind');
      assert.equal(
        await page.locator('.gallery [role=slider]').first().getAttribute('aria-valuetext'),
        'Blue hour',
      );
      await chooseProperty(props, 'Arrangement', 'deck');
      await expect(stack).toHaveAttribute('data-arrangement', 'deck');
      await chooseProperty(props, 'Arrangement', 'row');
      const preview = stack.locator('.nkzw-stack-preview img');
      await preview.waitFor();
      await track.press('ArrowRight');
      assert.ok(
        await preview.evaluate(
          (img) =>
            img.src === img.closest('.nkzw-card-stack').querySelector('[data-selected] img').src,
        ),
      );
      await props.getByRole('switch', { name: 'Row preview' }).uncheck();
      await expect(preview).toHaveCount(0);
      await chooseProperty(props, 'Arrangement', 'fan');
      break;
    }
    case 'adaptive-select': {
      const control = demo.getByRole('group', { name: 'Finish' });
      const trigger = control.getByRole('button');
      const width = props.getByRole('spinbutton', { name: 'Preview width' });
      const gold = control.getByRole('radio', { name: 'Gold leaf' });
      await expect(gold).toBeChecked();
      await trigger.scrollIntoViewIfNeeded();
      const frame = await trigger.boundingBox();
      await trigger.press('Enter');
      await page.getByRole('menuitemradio', { name: 'Titanium' }).click();
      await expect(control.getByRole('radio', { name: 'Titanium' })).toBeChecked();
      await expect(gold).toHaveCount(0);
      assert.deepEqual(await trigger.boundingBox(), frame);
      await width.press('Home');
      await expect(trigger).toHaveText('Titanium');
      await expect(control.getByRole('radio')).toHaveCount(0);
      await trigger.click();
      await page.getByRole('menuitemradio', { name: 'Gold leaf' }).click();
      await expect(trigger).toHaveText('Gold leaf');
      await page.setViewportSize({ height: 850, width: 1440 });
      await expect
        .poll(async () => Number(await width.getAttribute('aria-valuemax')))
        .toBeGreaterThan(450);
      await width.press('End');
      await expect(control.getByRole('radio')).toHaveCount(6);
      await expect(gold).toBeChecked();
      await expect(trigger).toHaveCount(0);
      await page.getByRole('button', { exact: true, name: 'Reset' }).click();
      await chooseProperty(props, 'Overflow', 'order');
      await expect(trigger).toHaveText('Gold leaf');
      await chooseProperty(props, 'Overflow', 'menu');
      await expect(control.getByRole('radio')).toHaveCount(0);
      await props.getByLabel('Disabled').check();
      await expect(trigger).toBeDisabled();
      break;
    }
    case 'pagination': {
      const current = demo.getByRole('spinbutton', { name: 'Current page' });
      await current.press('End');
      await expect(demo.getByText('Library', { exact: true })).toBeVisible();
      await expect(demo.getByRole('button', { name: 'Next' })).toBeDisabled();
      await current.click();
      const input = demo.getByRole('textbox', { name: 'Current page' });
      await input.fill('2');
      await input.press('Enter');
      await expect(demo.getByText('Orbit')).toBeVisible();
      await props.getByRole('switch', { name: 'Scrubbable' }).uncheck();
      await expect(current).toHaveCount(0);
      await expect(demo.getByText('2 / 3')).toBeVisible();
      await chooseProperty(props, 'Mode', 'load-more');
      await demo.getByRole('button', { name: 'Load more' }).click();
      await expect(demo.getByText('Library', { exact: true })).toBeAttached();
      await expect(demo.locator('output')).toHaveCount(0);
      break;
    }
    case 'path': {
      const row = demo.locator('.nkzw-path').first();
      await expect(page.locator('.gallery .nkzw-panel .nkzw-path')).toHaveCount(4);
      await expect(demo.locator('.nkzw-panel .nkzw-path')).toHaveCount(3);
      const active = row.locator('[data-nkzw-active] .nkzw-path-name');
      const folder = row.getByText('Projects', { exact: true });
      await chooseProperty(props, 'Shortening', 'fish');
      const bounds = await row.boundingBox();
      await folder.hover();
      await expect(active).toHaveText('Projects');
      await expect.poll(() => folder.evaluate((el) => el.clientWidth >= el.scrollWidth)).toBe(true);
      assert.deepEqual(await row.boundingBox(), bounds);
      await page.mouse.move(0, 0);
      await row.press('Home');
      await row.press('ArrowRight');
      await expect(active).toHaveText('Projects');
      await row.press('Escape');
      await expect(active).toHaveCount(0);
      await chooseProperty(props, 'Reveal', 'above');
      await row.press('End');
      await expect(row.locator('.nkzw-path-peek')).toHaveText('CommandMenu.tsx');
      await row.press('Escape');
      await expect(row.locator('.nkzw-path-peek')).toHaveCount(0);
      await chooseProperty(props, 'Reveal', 'inline');
      await chooseProperty(props, 'Shortening', 'middle-ellipsis');
      const path = 'Projects/studio/engine/lib/MapData.tsx';
      await props.getByLabel('Path', { exact: true }).fill(path);
      const width = props.getByRole('spinbutton', { name: 'Preview width' });
      await width.click();
      const input = props.getByRole('textbox', { name: 'Preview width' });
      await input.fill('320');
      await input.press('Enter');
      await expect(demo).toHaveCSS('width', '320px');
      await expect(row.locator('.nkzw-path-line')).toHaveText('Projects/…/lib/MapData.tsx');
      await row.getByText('…', { exact: true }).hover();
      await expect(row.locator('.nkzw-path-peek')).toHaveText('studio/engine');
      await expect(row).toHaveAttribute('aria-label', path);
      const viewport = page.viewportSize();
      await page.setViewportSize({ ...viewport, width: 1440 });
      await expect
        .poll(async () => Number(await width.getAttribute('aria-valuemax')))
        .toBeGreaterThan(472);
      await width.press('End');
      await expect(row.locator('.nkzw-path-line')).toHaveText(path);
      const full = await row.boundingBox();
      await props.getByRole('switch', { name: 'Inline' }).click();
      await expect.poll(async () => (await row.boundingBox()).width).toBeLessThan(full.width);
      await expect(row.locator('.nkzw-path-line')).toHaveText(path);
      await props.getByRole('switch', { name: 'Focusable' }).click();
      await expect(row).not.toHaveAttribute('tabindex');
      await row.click();
      await expect(demo.getByRole('checkbox').first()).not.toBeChecked();
      const pin = page.getByRole('button', { name: 'Pin ~/Projects/Studio/Notes.md' });
      await pin.locator('.nkzw-path').click();
      await expect(pin).toHaveAttribute('aria-pressed', 'true');
      await pin.press('Space');
      await expect(pin).toHaveAttribute('aria-pressed', 'false');
      await page.getByRole('button', { exact: true, name: 'Reset' }).click();
      await expect(demo).toHaveCSS('width', '472px');
      await page.setViewportSize(viewport);
      break;
    }
    case 'scrubber': {
      const control = demo.getByRole('spinbutton');
      await control.press('ArrowRight');
      await expect(control).toHaveAttribute('aria-valuenow', '25');
      await control.press('Enter');
      const input = demo.getByRole('textbox');
      await input.fill('50');
      await input.press('Escape');
      await expect(control).toHaveAttribute('aria-valuenow', '25');
      await control.click();
      await input.fill('128');
      await input.press('Enter');
      await expect(control).toHaveAttribute('aria-valuenow', '96');
      break;
    }
    case 'animated-number': {
      const number = demo.locator('.nkzw-animated-number');
      const digits = number.locator('[aria-hidden]');
      assert.equal(await number.evaluate((node) => getComputedStyle(node).overflowX), 'visible');
      await number.evaluate((node) => node.style.setProperty('--nkzw-duration-enter', '520ms'));
      assert.equal(
        await digits.evaluate((node) =>
          Number.parseFloat(getComputedStyle(node).animationDuration),
        ),
        0.52,
      );
      const gallery = page.locator('.gallery[data-gallery="AnimatedNumber"]');
      const positions = () =>
        gallery
          .locator('button')
          .evaluateAll((buttons) => buttons.map((button) => button.getBoundingClientRect().x));
      const before = await positions();
      await gallery.getByRole('button').first().click();
      await gallery
        .locator('.nkzw-animated-number [aria-hidden]')
        .filter({ hasText: '€1,440' })
        .waitFor();
      assert.deepEqual(await positions(), before);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await demo.getByRole('button').click();
      assert.equal(
        await demo.locator('.nkzw-animated-number [aria-hidden]').textContent(),
        '€1,440',
      );
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      break;
    }
    case 'generative-mark': {
      const path = demo.locator('polygon').first();
      const original = await path.getAttribute('points');
      await props.getByLabel('Seed').fill('Another print');
      assert.notEqual(await path.getAttribute('points'), original);
      await props.getByLabel('Seed').fill('Blue hour');
      await expect(path).toHaveAttribute('points', original);
      break;
    }
    case 'image-accent': {
      await demo.getByRole('button').click();
      await demo.getByRole('img', { name: 'Red valley' }).waitFor();
      await demo.locator('[data-nkzw-accent="red"]').waitFor();
      break;
    }
    case 'switch': {
      const input = demo.getByRole('switch');
      await demo.evaluate((node) => node.setAttribute('data-nkzw-shape', 'rectangular'));
      await expect(input).toHaveCSS('border-top-left-radius', '0px');
      await chooseProperty(props, 'Shape', 'rounded');
      await expect(input).toHaveCSS('border-top-left-radius', '10px');
      await expect(page.locator('.usage pre.highlights code')).toContainText('shape="rounded"');
      await chooseProperty(props, 'Shape', 'inherit');
      await expect(input).toHaveCSS('border-top-left-radius', '0px');
      await expect(page.locator('.usage pre.highlights code')).not.toContainText('shape=');
      await demo.evaluate((node) => node.removeAttribute('data-nkzw-shape'));
      break;
    }
    case 'tab-list': {
      const wide = props.getByRole('switch', { name: 'Wide' });
      const list = demo.getByRole('tablist');
      await checkWideTabList(page.locator('.gallery .nkzw-segments-wide'));
      await expect(wide).toBeChecked();
      await wide.uncheck();
      const compact = await list.boundingBox();
      await wide.check();
      assert.ok((await list.boundingBox()).width > compact.width);
      await checkWideTabList(list);
      await chooseProperty(props, 'Variant', 'underline');
      await checkWideTabList(list);
      for (const preview of [page.locator('.gallery .nkzw-tab-strip'), list]) {
        const week = preview.getByRole('tab', { name: 'Week' });
        await expect(week).toHaveCSS('white-space', 'nowrap');
        await expect(week).toHaveCSS('text-overflow', 'ellipsis');
        assert.ok(await week.evaluate((tab) => tab.scrollWidth <= tab.clientWidth));
      }
      break;
    }
    case 'tabs': {
      const workspace = demo.getByLabel('Workspace', { exact: true }).and(demo.locator('input'));
      await workspace.fill('Design');
      const box = demo.locator('.nkzw-tabs');
      const before = await box.evaluate((node) => node.offsetHeight);
      await demo.getByRole('tab', { name: 'General' }).press('ArrowRight');
      await demo.getByLabel('Allow invites').waitFor();
      assert.equal(await box.evaluate((node) => node.offsetHeight), before);
      await demo.getByRole('tab', { name: 'General' }).click();
      await expect(workspace).toHaveValue('Design');
      break;
    }
    case 'textarea': {
      const input = demo.getByRole('textbox');
      const toggle = props.getByRole('switch', { name: 'Auto-grow' });
      const height = () => input.evaluate((node) => node.offsetHeight);
      const initial = await height();
      await expect(toggle).toBeChecked();
      assert.equal(await input.evaluate((node) => getComputedStyle(node).resize), 'none');
      const draft = 'One\nTwo\nThree\nFour\nFive\nSix';
      await input.fill(draft);
      const expanded = await height();
      assert.ok(expanded > initial);
      await toggle.uncheck();
      assert.equal(await height(), initial);
      await expect(input).toHaveValue(draft);
      assert.ok(await input.evaluate((node) => node.scrollHeight > node.clientHeight));
      await page.locator('.usage code').filter({ hasText: 'autoGrow={false}' }).waitFor();
      await toggle.check();
      assert.equal(await height(), expanded);
      await input.clear();
      assert.equal(await height(), initial);
      const rows = props.getByRole('spinbutton', { name: 'Rows' });
      await rows.press('Home');
      assert.ok((await height()) < initial);
      await rows.press('ArrowUp');
      await rows.press('ArrowUp');
      assert.equal(await height(), initial);
      break;
    }
    case 'search-field': {
      const input = demo.getByRole('searchbox');
      const y = await input.evaluate((node) => node.offsetTop);
      await input.fill('Nothing here');
      await demo.getByRole('status').waitFor();
      assert.equal(await input.evaluate((node) => node.offsetTop), y);
      await demo.getByRole('button', { name: 'Clear search' }).click();
      await expect(input).toHaveValue('');
      assert.ok(await input.evaluate((node) => node === document.activeElement));
      break;
    }
    case 'note': {
      const note = demo.getByRole('note');
      await expect(note).toHaveAttribute('data-variant', 'tint');
      await expect(note.locator('.nkzw-note-title')).toHaveCount(0);
      const inline = props.getByRole('switch', { name: 'Inline title' });
      await expect(inline).toBeDisabled();
      await chooseProperty(props, 'Tone', 'warning');
      await expect(note).toHaveAttribute('aria-label', 'Warning');
      await props.getByLabel('Title', { exact: true }).fill('Check the target');
      await inline.check();
      assert.equal(
        await note.locator('.nkzw-note-title').evaluate((el) => getComputedStyle(el).display),
        'inline',
      );
      await chooseProperty(props, 'Variant', 'rule');
      assert.equal(
        await note.evaluate((el) => getComputedStyle(el, '::before').position),
        'absolute',
      );
      await chooseProperty(props, 'Variant', 'border');
      assert.notEqual(await note.evaluate((el) => getComputedStyle(el).boxShadow), 'none');
      break;
    }
    case 'markdown': {
      const source = props.getByRole('textbox', { name: 'Source' });
      await demo.getByRole('heading', { level: 2, name: 'Build times' }).waitFor();
      await demo.locator('summary').press('Enter');
      await demo.getByRole('table').waitFor();
      await demo.getByRole('button', { name: 'Copy code' }).click();
      assert.equal(await page.evaluate(() => window.copied), 'vp run build');
      await source.fill(
        '> [!NOTE]\n> Read the [guide](/guide).\n\n> [!TIP]\n> Try it.\n\n> [!CONTEXT]\n> Background.',
      );
      const notes = demo.getByRole('note');
      await notes.nth(2).waitFor();
      const [note, tip, context] = await notes.evaluateAll((nodes) =>
        nodes.map((el) => getComputedStyle(el).backgroundColor),
      );
      const link = notes.first().getByRole('link', { name: 'guide' });
      assert.equal(
        await link.evaluate((el) => getComputedStyle(el).textDecorationLine),
        'underline',
      );
      assert.equal(tip, note);
      assert.notEqual(context, tip);
      await source.fill('## Code\n\n```python title="demo.py"\nprint(42)\n```');
      await demo.locator('pre.highlights code span').first().waitFor();
      await expect(demo.locator('.nkzw-file-label')).toHaveText('demo.py');
      await source.fill('- [x] Done\n- [ ] Next');
      await expect(demo.getByRole('checkbox', { name: 'Done' })).toBeChecked();
      await expect(demo.getByRole('checkbox', { name: 'Next' })).toBeDisabled();
      break;
    }
    case 'code-block': {
      await demo.getByRole('tab', { name: 'save.ts' }).click();
      await demo.getByRole('button', { name: 'Copy code' }).click();
      assert.equal(await page.evaluate(() => window.copied), 'export const save = () => true;');
      await chooseProperty(props, 'Files', 'single');
      await demo.locator('.nkzw-file-label').waitFor();
      await chooseProperty(props, 'Files', 'plain');
      const block = demo.locator('.nkzw-code-block');
      const [top, bottom, gap] = await block.evaluate((node) => {
        const outer = node.getBoundingClientRect();
        const code = node.querySelector('code').getBoundingClientRect();
        const copy = node.querySelector('.nkzw-copy').getBoundingClientRect();
        return [code.top - outer.top, outer.bottom - code.bottom, copy.left - code.right];
      });
      assert.ok(Math.abs(top - bottom) < 4 && top <= 22, 'Plain code has balanced padding');
      assert.ok(gap >= 0, 'The copy button has its own space');
      await demo.getByRole('button', { name: 'Copy code' }).click();
      assert.equal(await page.evaluate(() => window.copied), 'const title = "Studio";');
      break;
    }
    case 'file-upload': {
      await demo
        .locator('input[type=file]')
        .setInputFiles({ buffer: Buffer.from('Hello'), mimeType: 'text/plain', name: 'Notes.txt' });
      await demo.getByText('Notes.txt').waitFor();
      await demo.getByRole('button', { name: 'Remove file' }).click();
      await expect(demo.getByText('Notes.txt')).toHaveCount(0);
      break;
    }
    case 'number-input': {
      const field = demo.getByRole('textbox');
      await expect(field).toHaveAttribute('inputmode', 'numeric');
      await field.fill('007');
      await expect(field).toHaveValue('007');
      await field.fill('-1,5');
      assert.equal(await field.evaluate((node) => node.validity.valid), false);
      await props.getByRole('switch', { name: 'Decimal' }).check();
      await expect(field).toHaveAttribute('inputmode', 'decimal');
      await props.getByRole('switch', { name: 'Signed' }).check();
      await expect(field).toHaveAttribute('inputmode', 'text');
      assert.equal(await field.evaluate((node) => node.validity.valid), true);
      break;
    }
    case 'progress': {
      const bar = demo.getByRole('progressbar', { name: 'Export' });
      await expect(bar).toHaveAttribute('value', '65');
      await props.getByLabel('Indeterminate').check();
      await expect(bar).not.toHaveAttribute('value');
      await expect(demo.getByText('65 / 100')).toHaveCount(0);
      break;
    }
    case 'slider': {
      const slider = demo.getByRole('slider');
      await expect(demo.locator('output')).toHaveText('16px');
      await chooseProperty(props, 'Number field', 'number');
      const input = demo.getByRole('textbox', { name: 'Spacing value' });
      await expect(demo.getByRole('spinbutton')).toHaveCount(0);
      await expect(input).toHaveAttribute('inputmode', 'numeric');
      const width = await input.evaluate((node) => node.offsetWidth);
      assert.ok(width < 56);
      await slider.press('ArrowRight');
      await expect(input).toHaveValue('20');
      await input.fill('100000');
      await expect(input).toHaveValue('20');
      await input.fill('9');
      await input.press('Enter');
      await expect(slider).toHaveValue('8');
      await input.fill('99');
      await input.blur();
      await expect(slider).toHaveValue('48');
      await input.fill('');
      await input.blur();
      await expect(input).toHaveValue('48');
      assert.equal(await input.evaluate((node) => node.offsetWidth), width);
      await chooseProperty(props, 'Number field', 'scrubber');
      const scrubber = demo.getByRole('spinbutton', { name: 'Spacing value' });
      await scrubber.press('ArrowLeft');
      await expect(slider).toHaveValue('44');
      await slider.press('Home');
      await expect(scrubber).toHaveAttribute('aria-valuenow', '0');
      await props.getByLabel('Disabled').check();
      await expect(scrubber).toBeDisabled();
      break;
    }
    case 'tree': {
      const tree = demo.getByRole('tree', { name: 'Folders' });
      const root = tree.getByRole('treeitem').first();
      await props.getByLabel('Root label').fill('Projects');
      assert.match(await root.textContent(), /Projects/);
      await expect(page.locator('.gallery').getByText('Studio')).toHaveCount(1);
      await expect(page.locator('.gallery').getByText('Downloads')).toHaveCount(1);
      assert.match(
        await page.locator('.usage pre.highlights code').textContent(),
        /rootLabel="Projects"/,
      );
      await root.press('ArrowDown');
      assert.match(await demo.locator('[aria-selected=true]').textContent(), /Assets/);
      await props.getByRole('switch', { name: 'Select branches' }).uncheck();
      const icons = tree.getByRole('treeitem', { name: 'Icons' });
      await icons.click();
      await icons.press('ArrowLeft');
      const assets = tree.getByRole('treeitem', { name: /Assets/ });
      await expect(assets).toBeFocused();
      await expect(icons).toHaveAttribute('aria-selected', 'true');
      await assets.click();
      await expect(icons).toHaveCount(0);
      await expect(tree.locator('[aria-selected=true]')).toHaveCount(0);
      await assets.click();
      await expect(icons).toHaveAttribute('aria-selected', 'true');
      break;
    }
    case 'search': {
      const input = demo.getByRole('combobox');
      const bounds = () =>
        input.evaluate((node) => [
          node.clientWidth,
          node.offsetLeft,
          node.parentElement.clientWidth,
          node.parentElement.clientHeight,
        ]);
      const table = demo.locator('.nkzw-table');
      const results = () =>
        table.evaluate((node) => [
          node.offsetHeight,
          ...Array.from(node.querySelectorAll('th'), (th) => th.offsetLeft),
        ]);
      const populated = await results();
      await input.click();
      await input.pressSequentially('min');
      await expect(page.getByRole('option').first()).toContainText('Mina');
      await input.pressSequentially('eral');
      await expect(table.locator('.nkzw-empty')).toHaveText('No matching changes');
      await expect(input).toHaveAttribute('aria-expanded', 'false');
      await expect(page.locator('.nkzw-search-results')).toHaveCount(0);
      await expect(input).toHaveValue('mineral');
      await input.pressSequentially(' xyz');
      await input.blur();
      await expect(input).toHaveValue('mineral xyz');
      assert.deepEqual(await results(), populated);
      await input.fill('Mina');
      await expect(page.getByRole('option').first()).toContainText('Mina');
      await expect(table.locator('.nkzw-empty')).toHaveCount(0);
      await input.fill('');
      await input.press('Escape');
      const initial = await bounds();
      await input.click();
      await page.getByRole('option').first().waitFor();
      assert.deepEqual(await bounds(), initial);
      await input.press('Escape');
      const status = demo.getByRole('button', { name: 'Edit Status is Open' });
      await status.click();
      const editor = page.getByRole('dialog');
      await editor.waitFor();
      assert.deepEqual(await bounds(), initial);
      await expect(status.locator('strong')).toHaveText('is Open');
      const rows = demo.locator('tbody tr');
      await editor.getByLabel('Status', { exact: true }).selectOption('Draft');
      await expect(rows).toHaveCount(1);
      await editor.getByLabel('Operator').selectOption('is not');
      await expect(rows).toHaveCount(4);
      await page.keyboard.press('Escape');
      await expect(demo.getByRole('button', { name: 'Edit Status is not Draft' })).toBeVisible();
      for (const text of ['Mina', '80']) {
        await input.fill(text);
        await expect(page.getByRole('option').first()).toContainText(text);
        await input.press('Enter');
      }
      await expect(demo.locator('tbody tr')).toHaveCount(2);
      const editLines = demo.getByRole('button', { name: 'Edit Lines > 80' });
      await editLines.click();
      const lines = editor.getByLabel('Lines', { exact: true });
      await lines.fill('100');
      await expect(rows).toHaveCount(1);
      await lines.fill('80');
      await expect(rows).toHaveCount(2);
      await page.keyboard.press('Escape');
      await chooseProperty(props, 'Apply on', 'done');
      await editLines.click();
      await lines.fill('100');
      await expect(rows).toHaveCount(2);
      await page.keyboard.press('Escape');
      await editLines.click();
      await expect(lines).toHaveValue('80');
      await lines.fill('');
      const done = editor.getByRole('button', { exact: true, name: 'Done' });
      await expect(done).toBeDisabled();
      await lines.fill('100');
      await done.click();
      await expect(demo.locator('tbody tr')).toHaveCount(1);
      await demo.getByRole('button', { name: 'Clear search' }).click();
      await expect(input).toBeFocused();
      await expect(demo.locator('tbody tr')).toHaveCount(5);
      break;
    }
    case 'filter-input': {
      await demo.getByRole('button').click();
      await page.getByRole('dialog').getByText('Draft').click();
      await expect(demo.getByRole('button')).toContainText('Draft');
      break;
    }
    case 'data-grid': {
      const control = (name) => demo.getByRole('button', { exact: true, name });
      const rows = demo.locator('tbody tr');
      await control('Filter by Author').click();
      await page.getByRole('dialog').getByText('Mina').click();
      await expect(rows).toHaveCount(2);
      await control('Move Notes.md').dragTo(control('Move Cover.png'));
      await expect(rows.first()).toContainText('Notes.md');
      await control('Filter by Author · Mina').click();
      await page.getByRole('dialog').getByText('Any').click();
      await expect(rows.nth(1)).toContainText('Icon.svg');
      await control('Move Notes.md').press('Alt+ArrowDown');
      await expect(rows.nth(1)).toContainText('Notes.md');
      await control('Details for Notes.md').click();
      await control('Approve').click();
      await expect(control('Undo approval')).toBeVisible();
      await expect(rows.nth(1)).toHaveAttribute('aria-selected', 'false');
      await control('Details for Notes.md').click();
      await control('Columns').click();
      const menu = page.getByRole('dialog');
      await menu.getByRole('button', { name: 'Move Size' }).press('Alt+ArrowUp');
      await menu.getByRole('checkbox', { name: 'Author' }).uncheck();
      await page.keyboard.press('Escape');
      await expect(demo.getByRole('columnheader', { name: 'Author' })).toHaveCount(0);
      await control('Columns').click();
      await menu.getByRole('button', { name: 'Reset' }).click();
      await page.keyboard.press('Escape');
      await chooseProperty(props, 'Filter placement', 'header');
      await expect(demo.locator('thead .nkzw-filter-trigger')).toHaveCount(2);

      await demo.getByRole('button', { exact: true, name: 'Size' }).click();
      assert.match(await demo.locator('tbody tr').first().textContent(), /Icon.svg/);
      await demo.getByLabel('Select Icon.svg').check();
      assert.match(await demo.getByRole('status').textContent(), /8 KB/);
      await demo.getByRole('button', { exact: true, name: 'Icon.svg' }).press('Enter');
      const field = demo.getByLabel('Rename');
      await field.fill('Mark.svg');
      await field.press('Enter');
      await demo.getByRole('button', { exact: true, name: 'Mark.svg' }).waitFor();
      break;
    }
    case 'multi-select': {
      const options = demo.locator('.nkzw-options');
      assert.deepEqual(
        await options.evaluate((list) => {
          const before = getComputedStyle(list).gap;
          list.style.setProperty('--nkzw-space-8', '11px');
          const after = getComputedStyle(list).gap;
          list.style.removeProperty('--nkzw-space-8');
          return [before, after];
        }),
        ['8px', '11px'],
      );
      await demo.getByRole('button', { name: 'Clear selection' }).click();
      await expect(demo.locator('input:checked')).toHaveCount(0);
      break;
    }
    case 'side-sheet': {
      await demo.getByText('Inspect', { exact: true }).click();
      await page.getByRole('dialog').getByRole('switch').check();
      await page.keyboard.press('Escape');
      await page.getByRole('dialog').waitFor({ state: 'hidden' });
      await chooseProperty(props, 'Mode', 'docked');
      await demo.getByText('Inspect', { exact: true }).click();
      await expect(demo.getByRole('switch')).toBeChecked();
      break;
    }
    case 'popover': {
      await demo.getByRole('button').click();
      await page.getByLabel('Owned by me').check();
      await page.keyboard.press('Escape');
      await page.locator('.nkzw-popover').waitFor({ state: 'hidden' });
      break;
    }
  }
}
