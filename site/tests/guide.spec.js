import assert from 'node:assert/strict';
import { highlightCodeTokens } from '@nkzw/design/code';
import { expect } from 'playwright/test';
import { checkControls } from './controls.js';
import { test, openGuide, slugs, property, chooseProperty } from './guide.js';

// WebKit's gallery starts a fresh document in a reset context. Keep Chromium
// contexts fresh after observing intermittent Intl.Segmenter failures on reuse.
test.use({
  offline: true,
  reuseContext: async ({ browserName }, provide) => {
    await provide(browserName === 'webkit');
  },
  trace: { mode: 'retain-on-failure', snapshots: false },
  viewport: { height: 850, width: 1180 },
});

test.beforeEach(async ({ page, reuseContext }) => {
  if (!reuseContext) {
    return;
  }
  // Playwright's context reset leaves file:// storage intact in both engines.
  await page.addInitScript(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
});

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

const selection = (target) =>
  target.evaluate((node) => {
    const { backgroundColor, color } = getComputedStyle(node, '::selection');
    return { backgroundColor, color };
  });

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

for (const route of slugs) {
  test('component ' + route, async ({ guide, page }) => {
    const { button, checkBackdrop, code, demo, dialog, previewLayout, props } = guide;
    const gallery = page.getByRole('group', { exact: true, name: 'Variants' });
    const stage = page.getByRole('group', { name: 'Live preview' });
    // Read the entire layout in one browser turn so all measurements describe the same frame.
    async function checkLayout(layoutMode) {
      if (route === 'code-editor') {
        await gallery.locator('.nkzw-code-editor .cm-editor').first().waitFor();
        await stage.locator('.nkzw-code-editor .cm-editor').waitFor();
      }
      if (route === 'text-editing') {
        await gallery.locator('.nkzw-markdown-source-editor .cm-editor').waitFor();
      }
      const layout = await gallery.or(stage).evaluateAll(([variants, preview]) => {
        const editor = preview.parentElement;
        const frame = preview.getBoundingClientRect();
        const controls = preview.nextElementSibling.getBoundingClientRect();
        function offset(node) {
          const box = node.getBoundingClientRect();
          const child = node.firstElementChild.getBoundingClientRect();
          const style = getComputedStyle(node);
          return preview.dataset.align === 'top'
            ? child.top -
                box.top -
                Number.parseFloat(style.paddingTop) -
                Number.parseFloat(style.borderTopWidth)
            : (child.top + child.bottom - box.top - box.bottom) / 2;
        }
        const gaps = Array.from(variants.querySelectorAll('.variant'), (example) => {
          const caption = example.querySelector('.variant-caption');
          // Measure the visible content, including notifications inside their wrapper.
          const children = example.querySelectorAll(
            '.preview.nkzw-panel, .preview:not(.nkzw-panel) > :not(.notification-preview), .notification-preview > *',
          );
          const bottom = Math.max(
            ...Array.from(children)
              .filter(
                (node) =>
                  node.getBoundingClientRect().height &&
                  !['absolute', 'fixed'].includes(getComputedStyle(node).position),
              )
              .map((node) => node.getBoundingClientRect().bottom),
          );
          return [caption.textContent, caption.getBoundingClientRect().top - bottom];
        });
        return {
          align: preview.dataset.align,
          beside: frame.right <= controls.left && frame.top === controls.top,
          galleryAlign: variants.dataset.align,
          gaps,
          offsets: [offset(preview), offset(variants.querySelector('.preview'))],
          overflow: [
            document.documentElement,
            document.querySelector('main'),
            preview,
            variants,
            editor,
          ].flatMap((node) =>
            node.scrollWidth > node.clientWidth + 1 ? [node.className || node.tagName] : [],
          ),
          stacked: frame.bottom <= controls.top,
        };
      });
      assert.ok(layout.gaps.length >= 2, route);
      for (const [caption, gap] of layout.gaps) {
        assert.ok(Math.abs(gap - 12) < 0.5, route + ' ' + caption + ' caption gap: ' + gap);
      }
      if (layoutMode === 'stacked') {
        assert.deepEqual(layout.overflow, [], route + ' overflow');
        assert.ok(layout.stacked, route);
      } else {
        assert.ok(layout.beside, route);
        assert.ok(layout.align === 'top' || layout.align === 'center', route);
        assert.equal(layout.galleryAlign, layout.align);
        for (const distance of layout.offsets) {
          assert.ok(Math.abs(distance) < 1, route + ' ' + layout.align + ' ' + distance);
        }
      }
    }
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

    if (['animated-number', 'expandable-surface', 'holo', 'motion'].includes(route)) {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
    }
    await openGuide(page, route);
    await checkComponent(route);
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
          await expect(
            property(props, 'Tone').getByRole('radio', { name: 'Default' }),
          ).toBeChecked();
          await expect(demo.getByRole('button')).toHaveText('Save changes');
          await chooseProperty(props, 'Appearance', 'raised');
          await expect(save).toHaveAttribute('data-appearance', 'raised');
          await chooseProperty(props, 'Tone', 'success');
          await props.getByLabel('Children').fill('Accept changes');
          await code.waitFor();
          assert.match(await code.textContent(), /Accept changes/);
          assert.match(await code.textContent(), /tone="success"/);
          await expect(gallery.getByRole('button', { name: 'Approve' })).toBeVisible();
          await button('Reset').click();
          await save.waitFor();
          await chooseProperty(props, 'Icon', 'start');
          assert.deepEqual(await dimensions(save), [16, '6px', '8px', '12px']);
          await chooseProperty(props, 'Icon', 'end');
          assert.deepEqual(await dimensions(save), [16, '6px', '12px', '8px']);
          assert.equal(await save.evaluate((node) => node.lastChild.className), 'nkzw-button-icon');
          await chooseProperty(props, 'Icon', 'icon-only');
          assert.deepEqual(
            await save.evaluate((node) => [node.offsetWidth, node.offsetHeight, node.textContent]),
            [32, 32, ''],
          );
          await code.waitFor();
          assert.match(await code.textContent(), /iconOnly/);
          assert.match(await code.textContent(), /action=\{save\}/);
          await button('Copy code').click();
          assert.equal(await page.evaluate(() => window.copied), await code.textContent());
          await expect(
            property(props, 'Icon').getByRole('radio', { name: 'Icon only' }),
          ).toBeChecked();
          break;
        }
        case 'segmented-control': {
          const group = demo.getByRole('radiogroup', { name: 'Range' });
          const widths = () =>
            group.locator('label').evaluateAll((items) => items.map((item) => item.offsetWidth));
          const compactWidths = await widths();
          const wide = gallery.locator('.nkzw-segments-wide');
          assert.deepEqual(
            await wide
              .locator('label')
              .evaluateAll((nodes) => nodes.map((node) => node.offsetWidth)),
            [200, 200, 200],
          );
          await wide.getByRole('radio', { name: 'Month' }).check();
          await expect(group.getByRole('radio', { name: 'Week' })).toBeChecked();
          await expect(props.getByLabel('Wide')).not.toBeChecked();
          await expect(property(props, 'Value').getByRole('radio', { name: 'Week' })).toBeChecked();
          await props.getByLabel('Wide').check();
          await group.getByRole('radio', { name: 'Month' }).check();
          assert.ok(
            await group.evaluate((node) => {
              const box = node.parentElement;
              const style = getComputedStyle(box);
              const padding =
                Number.parseFloat(style.paddingLeft) + Number.parseFloat(style.paddingRight);
              return node.offsetWidth === box.clientWidth - padding;
            }),
          );
          const fitted = await widths();
          assert.equal(new Set(fitted).size, 1);
          assert.ok(fitted[0] > 120 && fitted[0] <= 200);
          await code.waitFor();
          assert.match(await code.textContent(), /\bwide\b/);
          await group.getByRole('radio', { name: 'Month' }).press('ArrowLeft');
          await expect(group.getByRole('radio', { name: 'Week' })).toBeChecked();
          await expect(wide.getByRole('radio', { name: 'Month' })).toBeChecked();
          for (const variant of ['bordered', 'accent', 'inset']) {
            await chooseProperty(props, 'Variant', variant);
            assert.deepEqual(await widths(), fitted);
          }
          await group.evaluate((node) =>
            node.style.setProperty('--nkzw-segment-max-width', '120px'),
          );
          assert.deepEqual(await widths(), [120, 120, 120]);
          await page.setViewportSize({ height: 740, width: 320 });
          assert.ok(await group.evaluate((node) => node.scrollWidth <= node.clientWidth + 1));
          assert.ok((await widths()).every((width) => width < 100));
          await page.setViewportSize({ height: 850, width: 1180 });
          await button('Reset').click();
          assert.deepEqual(await widths(), compactWidths);
          await expect(wide.getByRole('radio', { name: 'Month' })).toBeChecked();
          break;
        }
        case 'code-editor': {
          const content = demo.locator('.nkzw-code-editor .cm-content');
          const tokens = content.locator('.nkzw-md-token');
          const expected = highlightCodeTokens('export const speed = 1.5;', 'ts')[0];
          await expect(tokens).toHaveCount(expected.length);
          for (const scheme of ['light', 'dark']) {
            await page.emulateMedia({ colorScheme: scheme });
            const colors = await tokens.evaluateAll((nodes) =>
              nodes.map((node) => [node.textContent, getComputedStyle(node).color]),
            );
            assert.deepEqual(
              colors,
              expected.map((token) => {
                const hex = token.htmlStyle['--hls-' + scheme];
                return [
                  token.content,
                  'rgb(' +
                    hex
                      .slice(1)
                      .match(/../g)
                      .map((pair) => Number.parseInt(pair, 16))
                      .join(', ') +
                    ')',
                ];
              }),
            );
          }
          await page.emulateMedia({ colorScheme: 'light' });
          await content.click();
          await page.keyboard.press('End');
          await page.keyboard.type(' // edited');
          await expect(content).toContainText('// edited');
          await expect(tokens.last()).toContainText('// edited');
          await expect(gallery).not.toContainText('// edited');
          break;
        }
        case 'code-block': {
          const block = demo.locator('.nkzw-code-block');
          const snippet = block.locator('pre.highlights:visible').first();
          await snippet.waitFor();
          await block.evaluate((node) => (node.style.width = '120px'));
          await expect(snippet).toHaveAttribute('tabindex', '0');
          await block.evaluate((node) => node.style.removeProperty('width'));
          await expect(snippet).not.toHaveAttribute('tabindex', '0');
          break;
        }
        case 'copy-button': {
          assert.deepEqual(await dimensions(demo.getByRole('button')), [16, '6px', '8px', '12px']);
          await props.getByLabel('Icon only').check();
          await demo.getByRole('button', { name: 'Copy' }).locator('.nkzw-button-icon').waitFor();
          break;
        }
        case 'field': {
          const field = demo.getByLabel('Display name');
          await props.getByLabel('Error').fill('Name taken');
          await expect(field).toHaveAttribute('aria-invalid', 'true');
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
          await chooseProperty(props, 'Label alignment', 'text');
          assert.deepEqual(await offsets(), [0, 11, 11]);
          await props.getByLabel('Disabled').check();
          await expect(demo.getByLabel('Email')).toBeDisabled();
          break;
        }
        case 'holo': {
          const holo = demo.locator('.nkzw-holo');
          await expect(holo).toHaveAttribute('data-nkzw-holo', 'spectrum');
          await expect(holo).toHaveAttribute('data-mode', 'hover');
          // Negative tracking shortens the last advance, but the ink still needs the full width.
          const coverage = await holo.evaluate((node) => {
            const range = document.createRange();
            range.selectNodeContents(node.firstChild);
            const text = range.getBoundingClientRect();
            const finish = node.querySelector('[aria-hidden]');
            range.selectNodeContents(finish);
            return {
              aligned: range.getBoundingClientRect().left === text.left,
              end: finish.getBoundingClientRect().right,
              lines: text.height / Number.parseFloat(getComputedStyle(node).lineHeight),
              required: text.right - Number.parseFloat(getComputedStyle(node).letterSpacing),
            };
          });
          assert.ok(coverage.aligned && coverage.end >= coverage.required);
          assert.ok(coverage.lines < 1.5);
          await props.getByLabel('Children').fill('Sample title');
          await holo.hover({ position: { x: 16, y: 16 } });
          assert.ok(
            await holo.evaluate((el) => el.style.getPropertyValue('--nkzw-holo-x').endsWith('%')),
          );
          await chooseProperty(props, 'Mode', 'always');
          const gradients = new Set();
          for (const option of ['spectrum', 'opal', 'prism', 'aurora', 'gold-leaf', 'titanium']) {
            await chooseProperty(props, 'Variant', option);
            gradients.add(
              await holo.locator('span').evaluate((el) => getComputedStyle(el).backgroundImage),
            );
          }
          assert.equal(gradients.size, 6);
          assert.ok(!gradients.has('none'));
          await chooseProperty(props, 'Mode', 'static');
          await holo.hover();
          assert.equal(await holo.evaluate((el) => el.style.getPropertyValue('--nkzw-holo-x')), '');
          break;
        }
        case 'shimmer': {
          await chooseProperty(props, 'Example', 'custom');
          const skeleton = demo.locator('.nkzw-shimmer');
          const details = demo.locator('.nkzw-disclosure');
          await expect(skeleton).toHaveAttribute('data-nkzw-shimmer', 'silver');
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
          const badgeVariant = property(props, 'Variant');
          assert.deepEqual(await badgeVariant.locator('label').allTextContents(), [
            'Soft',
            'Outline',
          ]);
          await chooseProperty(props, 'Variant', 'outline');
          await expect(demo.locator('.nkzw-badge')).toHaveAttribute('data-variant', 'outline');
          break;
        }
        case 'avatar': {
          const photo = demo.locator('img.nkzw-avatar');
          await photo.evaluate((image) => image.decode());
          await expect(photo).toHaveAttribute('alt', 'Christoph Nakazawa');
          const initials = demo.locator('.nkzw-avatar[data-fallback]');
          await expect(initials).toHaveText('CN');
          await props.getByLabel('Name').fill('Hana Ito');
          await expect(initials).toHaveText('HI');
          await chooseProperty(props, 'Size', 'large');
          await chooseProperty(props, 'Variant', 'circle');
          await expect(demo.locator('.nkzw-avatar.nkzw-round[data-size=large]')).toHaveCount(2);
          break;
        }
        case 'notification': {
          const notification = demo.locator('.nkzw-notification');
          await expect(notification).toHaveAttribute('data-tone', 'neutral');
          await demo.getByRole('button', { name: 'Dismiss notification' }).click();
          await demo.getByRole('button', { name: 'Show notification' }).click();
          await chooseProperty(props, 'Tone', 'success');
          await props.getByLabel('Action label').fill('Refresh');
          await expect(notification).toHaveAttribute('data-tone', 'success');
          const refresh = demo.getByRole('button', { name: 'Refresh' });
          const border = await refresh.evaluate((node) => getComputedStyle(node).borderColor);
          await refresh.click();
          await expect(refresh).toHaveAttribute('aria-busy', 'true');
          await expect(refresh).toHaveCSS('border-color', border);
          await demo.getByRole('button', { name: 'Show notification' }).waitFor();
          break;
        }
        case 'command-palette': {
          const search = dialog.getByRole('combobox');
          await page.keyboard.press('Meta+k');
          await expect(page.getByRole('searchbox', { name: 'Find a component' })).toBeFocused();
          await props.getByRole('switch', { exact: true, name: 'Keyboard trigger' }).click();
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
          await expect(search).toHaveValue('');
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
          await chooseProperty(props, 'Tone', 'danger');
          await checkDialogCenter();
          const triggerLayout = await previewLayout();
          await gallery.getByRole('button', { name: 'Publish…' }).click();
          await dialog.getByRole('button', { exact: true, name: 'Publish' }).click();
          await dialog.waitFor({ state: 'hidden' });
          await checkDialogCenter();
          await checkLayout('beside');
          assert.deepEqual(await previewLayout(), triggerLayout);
          await demo.getByRole('button', { name: 'Open dialog' }).focus();
          await page.keyboard.press('Enter');
          const confirm = dialog.getByRole('button', { exact: true, name: 'Archive' });
          await confirm.waitFor();
          await checkBackdrop();
          await expect(confirm).toHaveAttribute('data-tone', 'danger');
          const bounds = () =>
            dialog
              .locator('.nkzw-dialog-footer button')
              .evaluateAll((nodes) =>
                nodes.map((el) => [el.offsetLeft, el.offsetWidth, el.textContent]),
              );
          const before = await bounds();
          await confirm.click();
          await page.locator('.nkzw-dialog[aria-busy=true]').waitFor();
          await expect(confirm).toBeDisabled();
          assert.deepEqual(await bounds(), before);
          await page.keyboard.press('Escape');
          await expect(dialog).toBeVisible();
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
        await expect(guide.locator('[data-end]')).toHaveCount(7);
        await button('Compare curves').click();
        await expect(guide.locator('[data-end]')).toHaveCount(11);
        const trigger = button('Open dialog');
        await trigger.press('Enter');
        await expect(dialog).toHaveCSS('opacity', '1');
        assert.equal(
          await dialog.evaluate((el) => getComputedStyle(el).transitionDuration.split(',')[0]),
          '0.56s',
        );
        await page.keyboard.press('Escape');
        await expect(dialog).toHaveCount(0);
        await expect(trigger).toBeFocused();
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
        await expect(reduced).toBeDisabled();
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
      if (slug === 'text-editing') {
        // The Markdown playground stacks below 800px of available content width.
        await checkLayout('stacked');
        await page.setViewportSize({ height: 850, width: 1280 });
      }
      await checkLayout('beside');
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
        await expect(input.locator('.nkzw-md-emphasis')).toHaveText('*italic*');
        await expect(input.locator('.nkzw-md-highlight')).toHaveText('==gold==');
        await expect(input.locator('.nkzw-md-strike')).toHaveText('Ready');
        await expect(input.locator('.nkzw-md-url')).toHaveText('https://example.org');
        await expect(input.locator('.nkzw-md-code')).toHaveText('`**literal**`');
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
        const ligatures = () =>
          operator.evaluate((el) => getComputedStyle(el).fontVariantLigatures);
        const toggle = props.getByRole('switch', { name: 'Ligatures' });
        assert.match(await ligatures(), /contextual/);
        await toggle.uncheck();
        assert.equal(await ligatures(), 'none');
        assert.deepEqual(await input.locator('.cm-line').allTextContents(), lines);
        await toggle.check();
        assert.match(await ligatures(), /contextual/);
        await page.getByRole('switch', { exact: true, name: 'Read only' }).check();
        await expect(input).toHaveAttribute('contenteditable', 'false');
        assert.deepEqual(await input.locator('.cm-line').allTextContents(), lines);
        await page.getByRole('switch', { exact: true, name: 'Read only' }).uncheck();
        await expect(input).toHaveAttribute('contenteditable', 'true');
        const markers = property(props, 'Heading markers');
        await expect(markers.getByRole('button')).toHaveText('Auto');
        await chooseProperty(props, 'Heading markers', 'hanging');
        assertHanging(await headingPositions(input));
        await code.filter({ hasText: 'headingMarkers="hanging"' }).waitFor();
        await chooseProperty(props, 'Heading markers', 'auto');
        assert.deepEqual(await headingPositions(input), narrow);
        await expect(demo.locator('.cm-scroller')).toHaveCSS('overscroll-behavior-y', 'contain');
        const dialog = page.getByRole('dialog', { name: 'Markdown source' });
        const expanded = dialog.getByRole('textbox');
        await button('Expand editor').click();
        await expanded.locator('.nkzw-md-heading').last().waitFor();
        await expect(dialog.locator('.cm-scroller')).toHaveCSS('overscroll-behavior-y', 'auto');
        const wide = await headingPositions(expanded);
        assertHanging(wide);
        assert.equal(wide.width, 640);
        await page.setViewportSize({ height: 850, width: 700 });
        assertInline(await headingPositions(expanded));
        await page.setViewportSize({ height: 850, width: 1180 });
        await page.keyboard.press('Escape');
        await dialog.waitFor({ state: 'hidden' });
        await chooseProperty(props, 'Heading markers', 'inline');
        await button('Expand editor').click();
        await expanded.locator('.nkzw-md-heading').last().waitFor();
        assertInline(await headingPositions(expanded));
        await page.keyboard.press('Escape');
        await dialog.waitFor({ state: 'hidden' });
        await chooseProperty(props, 'Heading markers', 'auto');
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
        const catalog = property(props, 'Catalog');
        const view = (name) => demo.getByRole('radio', { exact: true, name }).check();
        const frame = () => stage.evaluate((node) => [node.offsetWidth, node.offsetHeight]);
        const before = await frame();
        await expect(property(props, 'Heading markers')).toHaveAttribute('aria-disabled', 'true');
        const toolbar = props.getByRole('switch', { name: 'Toolbar' });
        await view('Markdown');
        await expect(catalog).toHaveAttribute('aria-disabled', 'true');
        await expect(toolbar).toBeDisabled();
        const markdown = demo.getByRole('textbox', { name: 'Markdown source' });
        await markdown.locator('.nkzw-md-fence span').first().waitFor();
        await markdown.focus();
        await page.keyboard.press('ControlOrMeta+a');
        await page.keyboard.insertText('## Changes\n\n- Mobile\n- Desktop\n\nReview **desktop**.');
        const sourceSelection = await selection(markdown.locator('.nkzw-md-strong').first());
        assert.deepEqual(sourceSelection, await selection(demo));
        await view('Document');
        assert.deepEqual(await frame(), before);
        await expect(catalog).not.toHaveAttribute('aria-disabled', 'true');
        await expect(editor.locator('strong')).toHaveText('desktop');
        await expect(editor.locator('ul > li + li')).toHaveCSS('margin-block-start', '4px');
        await expect(editor.locator('li > p').first()).toHaveCSS('margin-block-start', '0px');
        assert.deepEqual(await selection(editor.locator('strong')), sourceSelection);
        assert.deepEqual(await selection(code.locator('span').first()), sourceSelection);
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
        await chooseProperty(props, 'Catalog', 'Custom');
        await editor.focus();
        await page.keyboard.press(documentEnd);
        await page.keyboard.type(' :app');
        const menu = page.locator('.nkzw-emoji-completion');
        await menu.waitFor();
        await expect(menu.getByRole('option')).toHaveCount(1);
        await page.keyboard.press('Enter');
        assert.match(await editor.innerText(), /✅/);
        await chooseProperty(props, 'Catalog', 'Off');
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
        await expect(editor).toHaveAttribute('contenteditable', 'false');
        await page.getByRole('switch', { exact: true, name: 'Read only' }).uncheck();
        await expect(editor).toHaveAttribute('contenteditable', 'true');
        await chooseProperty(props, 'Catalog', 'GitHub');
        await demo.getByRole('button', { name: 'Insert emoji' }).waitFor();
        await editor.locator('p').filter({ hasText: /😄/ }).waitFor();
      }
      if (slug === 'dropdown-menu') {
        const icons = props.getByRole('switch', { name: 'Icons' });
        assert.ok(!(await icons.isChecked()));
        await icons.check();
        await demo.getByRole('button', { name: 'Actions' }).click();
        await page.getByRole('menuitem').first().waitFor();
        await expect(page.getByRole('menuitem').locator('svg')).toHaveCount(3);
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
        const gap = props.getByRole('spinbutton', { name: 'Gap' });
        await gap.press('Enter');
        const input = props.getByRole('textbox', { name: 'Gap' });
        await input.fill('23');
        await input.press('Enter');
        assert.equal(await layout.evaluate((node) => getComputedStyle(node).gap), '24px');
      } else {
        assert.ok(statement.includes('{ ' + name + ' }'));
      }
      assert.ok((await props.locator('input,[role=spinbutton],.nkzw-adaptive').count()) > 0, slug);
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
      await checkLayout('stacked');
      if (slug === 'dialog') {
        await checkDialogCenter();
      }
    }
  });
}
