import assert from 'node:assert/strict';

export async function checkControls(page, slug) {
  const demo = page.locator('.demo');
  const props = page.locator('.properties');
  const chart = demo.locator('.nkzw-chart');
  if (await chart.count()) {
    assert.equal(await chart.locator('details,table,a[download]').count(), 0);
    assert.equal(await page.locator('.gallery .nkzw-disclosure').count(), 0);
    assert.equal(await page.locator('.reference dt').getByText('showData').count(), 0);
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
    await props.getByLabel('Data table').selectOption('inline');
    assert.equal(await summary.count(), 0);
    assert.ok(await table.isVisible());
    await props.getByLabel('Data table').selectOption('none');
    assert.equal(await table.count(), 0);
    assert.ok(await chart.isVisible());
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
    case 'header': {
      const header = demo.locator('.nkzw-header');
      await header.evaluate((node) => (node.style.width = '320px'));
      const menu = header.getByRole('button', { name: 'Menu' });
      const links = header.getByRole('navigation', { name: 'Main' });
      assert.equal(await links.isVisible(), false);
      await menu.press('Enter');
      await links.waitFor();
      await links.getByRole('link').first().focus();
      await page.keyboard.press('Escape');
      assert.equal(await menu.getAttribute('aria-expanded'), 'false');
      assert.ok(await menu.evaluate((node) => node === document.activeElement));
      await menu.click();
      await props.getByRole('switch', { name: 'GitHub' }).click();
      assert.equal(await links.isVisible(), false);
      assert.equal(await header.getByRole('link', { name: 'GitHub' }).count(), 0);
      await header.evaluate((node) => node.style.removeProperty('width'));
      break;
    }
    case 'footer': {
      const footer = demo.locator('.nkzw-footer');
      await props.getByLabel('Layout').selectOption('columns');
      assert.equal(await footer.getAttribute('data-nkzw-layout'), 'columns');
      assert.equal(await footer.getByRole('navigation').getByRole('link').count(), 4);
      assert.equal(
        await footer.getByRole('link', { name: 'GitHub' }).getAttribute('href'),
        'https://github.com/nkzw-tech/design',
      );
      break;
    }
    case 'direct-manipulation': {
      const slider = demo.getByRole('slider', { name: 'Time of day' });
      await slider.press('Shift+ArrowRight');
      assert.equal(await slider.getAttribute('aria-valuetext'), '17:58');
      await props.getByLabel('Variant').selectOption('filmstrip');
      await slider.press('End');
      assert.equal(await slider.getAttribute('aria-valuetext'), '20:00');
      await demo.getByRole('button', { name: '18:00' }).click();
      assert.equal(await slider.getAttribute('aria-valuetext'), '18:00');
      const track = await slider.boundingBox();
      await page.mouse.move(track.x + 2, track.y + 8);
      await page.mouse.down();
      await page.mouse.move(track.x + track.width * 0.625, track.y + 8, { steps: 6 });
      // Wait for React to render the final pointer sample before releasing the drag.
      await slider.and(page.locator('[aria-valuetext="18:30"]')).waitFor();
      await page.mouse.up();
      assert.equal(await slider.getAttribute('aria-valuetext'), '18:30');
      break;
    }
    case 'selective-undo': {
      const boat = demo.getByRole('button', { name: 'Restore boat' });
      const scene = demo.locator('.nkzw-undo-scene canvas');
      await boat.hover();
      assert.match(await scene.getAttribute('aria-label'), /sailboat/);
      await boat.click();
      await demo.getByRole('button', { name: 'Hide birds' }).click();
      await props.getByLabel('Variant').selectOption('stack');
      assert.equal(await demo.getByRole('status').textContent(), '2 of 4 edits applied');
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
      await props.getByLabel('Variant').selectOption('pins');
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
      await props.getByLabel('Variant').selectOption('mix');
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
      await props.getByLabel('Variant').selectOption('panorama');
      await demo.locator('[data-layout=panorama]').waitFor();
      await back.press('Escape');
      await cover.waitFor();
      await page.waitForFunction(() => document.activeElement?.closest('.nkzw-surface-covers'));
      assert.ok(await cover.evaluate((button) => document.activeElement === button));
      await cover.click();
      assert.equal(
        await demo.getByRole('button', { name: 'Save' }).getAttribute('aria-pressed'),
        'true',
      );
      break;
    }
    case 'exploded-view': {
      const sun = demo.getByRole('button', { name: 'Sun' });
      await sun.click();
      assert.equal(await sun.getAttribute('aria-pressed'), 'false');
      await props.getByLabel('Duration').selectOption('0');
      await demo.getByRole('button', { name: 'Assemble' }).click();
      const range = demo.getByRole('slider');
      assert.equal(await range.inputValue(), '0');
      await range.press('End');
      assert.equal(await range.inputValue(), '100');
      await props.getByLabel('Variant').selectOption('spread');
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
      await props.getByLabel('Variant').selectOption('light');
      await demo.locator('.nkzw-bleed').waitFor();
      break;
    }
    case 'interactive-equation': {
      const curve = demo.locator('.nkzw-plot-area');
      await curve.press('ArrowRight');
      assert.equal(await curve.getAttribute('aria-valuetext'), '5, 22.1 s');
      await props.getByLabel('Variant').selectOption('curve');
      await curve.press('End');
      assert.equal(await curve.getAttribute('aria-valuenow'), '15');
      await demo.getByRole('button', { name: 'Reset' }).click();
      assert.equal(await curve.getAttribute('aria-valuenow'), '3');
      break;
    }
    case 'linked-exploration': {
      const charts = demo.getByRole('slider');
      await demo.getByRole('button', { name: /Composite layers/ }).click();
      assert.equal(await charts.first().getAttribute('aria-valuenow'), '30');
      await charts.last().press('ArrowRight');
      assert.equal(await charts.first().getAttribute('aria-valuenow'), '31');
      const follow = demo.getByRole('button', { name: 'Follow pointer' });
      assert.ok(await follow.isEnabled());
      await charts.first().press('Escape');
      assert.ok(await follow.isDisabled());
      await charts.first().hover({ position: { x: 1, y: 12 } });
      assert.equal(await charts.last().getAttribute('aria-valuenow'), '0');
      break;
    }
    case 'card-stack': {
      const track = demo.getByRole('slider');
      const stack = demo.locator('.nkzw-card-stack');
      const arrangement = props.getByLabel('Arrangement');
      assert.equal(await stack.getAttribute('data-arrangement'), 'fan');
      assert.equal(await demo.locator('img').count(), 7);
      assert.ok(
        await demo
          .locator('img')
          .evaluateAll((images) => images.every((image) => image.naturalWidth > 0)),
      );
      await track.press('Home');
      assert.equal(await track.getAttribute('aria-valuetext'), 'Nightfall');
      await demo.getByRole('button', { name: 'Next item' }).click();
      assert.equal(await track.getAttribute('aria-valuetext'), 'Salt wind');
      assert.equal(
        await page.locator('.gallery [role=slider]').first().getAttribute('aria-valuetext'),
        'Blue hour',
      );
      await arrangement.selectOption('deck');
      assert.equal(await stack.getAttribute('data-arrangement'), 'deck');
      await arrangement.selectOption('row');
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
      assert.equal(await preview.count(), 0);
      await arrangement.selectOption('fan');
      break;
    }
    case 'scrubber': {
      const control = demo.getByRole('spinbutton');
      await control.press('ArrowRight');
      assert.equal(await control.getAttribute('aria-valuenow'), '25');
      await control.press('Enter');
      const input = demo.getByRole('textbox');
      await input.fill('50');
      await input.press('Escape');
      assert.equal(await control.getAttribute('aria-valuenow'), '25');
      await control.click();
      await input.fill('128');
      await input.press('Enter');
      assert.equal(await control.getAttribute('aria-valuenow'), '96');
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
    case 'comparison-lens': {
      const lens = demo.getByRole('button');
      // A reused page can leave the pointer over the lens as the demo mounts.
      // Move it away, then check the keyboard step from the actual starting point.
      await page.mouse.move(0, 0);
      await lens.focus();
      const position = () =>
        lens.evaluate((node) => Number.parseFloat(node.style.getPropertyValue('--nkzw-lens-x')));
      const before = await position();
      const step = before <= 95 ? 5 : -5;
      await lens.press(step > 0 ? 'ArrowRight' : 'ArrowLeft');
      assert.equal(await position(), before + step);
      await lens.press('Enter');
      assert.equal(await lens.getAttribute('aria-pressed'), 'true');
      break;
    }
    case 'generative-mark': {
      const path = demo.locator('polygon').first();
      const original = await path.getAttribute('points');
      await props.getByLabel('Seed').fill('Another print');
      assert.notEqual(await path.getAttribute('points'), original);
      await props.getByLabel('Seed').fill('Blue hour');
      assert.equal(await path.getAttribute('points'), original);
      break;
    }
    case 'image-accent': {
      await demo.getByRole('button').click();
      await demo.getByRole('img', { name: 'Red valley' }).waitFor();
      await demo.locator('[data-nkzw-accent="red"]').waitFor();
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
      assert.equal(await workspace.inputValue(), 'Design');
      break;
    }
    case 'textarea': {
      const input = demo.getByRole('textbox');
      const toggle = props.getByRole('switch', { name: 'Auto-grow' });
      const height = () => input.evaluate((node) => node.offsetHeight);
      const initial = await height();
      assert.ok(await toggle.isChecked());
      assert.equal(await input.evaluate((node) => getComputedStyle(node).resize), 'none');
      const draft = 'One\nTwo\nThree\nFour\nFive\nSix';
      await input.fill(draft);
      const expanded = await height();
      assert.ok(expanded > initial);
      await toggle.uncheck();
      assert.equal(await height(), initial);
      assert.equal(await input.inputValue(), draft);
      assert.ok(await input.evaluate((node) => node.scrollHeight > node.clientHeight));
      await page.locator('.usage code').filter({ hasText: 'autoGrow={false}' }).waitFor();
      await toggle.check();
      assert.equal(await height(), expanded);
      await input.clear();
      assert.equal(await height(), initial);
      await props.getByLabel('Rows').selectOption('2');
      assert.ok((await height()) < initial);
      await props.getByLabel('Rows').selectOption('4');
      break;
    }
    case 'search-field': {
      const input = demo.getByRole('searchbox');
      const y = await input.evaluate((node) => node.offsetTop);
      await input.fill('Nothing here');
      await demo.getByRole('status').waitFor();
      assert.equal(await input.evaluate((node) => node.offsetTop), y);
      await demo.getByRole('button', { name: 'Clear search' }).click();
      assert.equal(await input.inputValue(), '');
      assert.ok(await input.evaluate((node) => node === document.activeElement));
      break;
    }
    case 'note': {
      const note = demo.getByRole('note');
      assert.equal(await note.getAttribute('data-variant'), 'tint');
      assert.equal(await note.locator('.nkzw-note-title').count(), 0);
      const inline = props.getByRole('switch', { name: 'Inline title' });
      assert.ok(await inline.isDisabled());
      await props.getByLabel('Tone').selectOption('warning');
      assert.equal(await note.getAttribute('aria-label'), 'Warning');
      await props.getByLabel('Title', { exact: true }).fill('Check the target');
      await inline.check();
      assert.equal(
        await note.locator('.nkzw-note-title').evaluate((el) => getComputedStyle(el).display),
        'inline',
      );
      await props.getByLabel('Variant').selectOption('rule');
      assert.equal(
        await note.evaluate((el) => getComputedStyle(el, '::before').position),
        'absolute',
      );
      await props.getByLabel('Variant').selectOption('border');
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
      assert.equal(await demo.locator('.nkzw-file-label').textContent(), 'demo.py');
      await source.fill('- [x] Done\n- [ ] Next');
      assert.ok(await demo.getByRole('checkbox', { name: 'Done' }).isChecked());
      assert.ok(await demo.getByRole('checkbox', { name: 'Next' }).isDisabled());
      break;
    }
    case 'code-block': {
      await demo.getByRole('tab', { name: 'save.ts' }).click();
      await demo.getByRole('button', { name: 'Copy code' }).click();
      assert.equal(await page.evaluate(() => window.copied), 'export const save = () => true;');
      const files = props.getByLabel('Files');
      await files.selectOption('single');
      await demo.locator('.nkzw-file-label').waitFor();
      await files.selectOption('plain');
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
      assert.equal(await demo.getByText('Notes.txt').count(), 0);
      break;
    }
    case 'number-input': {
      const field = demo.getByRole('textbox');
      assert.equal(await field.getAttribute('inputmode'), 'numeric');
      await field.fill('007');
      assert.equal(await field.inputValue(), '007');
      await field.fill('-1,5');
      assert.equal(await field.evaluate((node) => node.validity.valid), false);
      await props.getByRole('switch', { name: 'Decimal' }).check();
      assert.equal(await field.getAttribute('inputmode'), 'decimal');
      await props.getByRole('switch', { name: 'Signed' }).check();
      assert.equal(await field.getAttribute('inputmode'), 'text');
      assert.equal(await field.evaluate((node) => node.validity.valid), true);
      break;
    }
    case 'slider': {
      const slider = demo.getByRole('slider');
      const input = demo.getByRole('textbox', { name: 'Spacing value' });
      assert.equal(await demo.getByRole('spinbutton').count(), 0);
      assert.equal(await input.getAttribute('inputmode'), 'numeric');
      const width = await input.evaluate((node) => node.offsetWidth);
      assert.ok(width < 56);
      await slider.press('ArrowRight');
      assert.equal(await input.inputValue(), '20');
      await input.fill('100000');
      assert.equal(await input.inputValue(), '20');
      await input.fill('9');
      await input.press('Enter');
      assert.equal(await slider.inputValue(), '8');
      await input.fill('99');
      await input.blur();
      assert.equal(await slider.inputValue(), '48');
      await input.fill('');
      await input.blur();
      assert.equal(await input.inputValue(), '48');
      assert.equal(await input.evaluate((node) => node.offsetWidth), width);
      break;
    }
    case 'tree': {
      const tree = demo.getByRole('tree', { name: 'Folders' });
      const root = tree.getByRole('treeitem').first();
      await props.getByLabel('Root label').fill('Projects');
      assert.match(await root.textContent(), /Projects/);
      assert.equal(await page.locator('.gallery').getByText('Studio').count(), 2);
      assert.match(
        await page.locator('.usage pre.highlights code').textContent(),
        /rootLabel="Projects"/,
      );
      await root.press('ArrowDown');
      assert.match(await demo.locator('[aria-selected=true]').textContent(), /Assets/);
      break;
    }
    case 'data-grid': {
      await demo.getByRole('button', { name: 'Size' }).click();
      assert.match(await demo.locator('tbody tr').first().textContent(), /Icon.svg/);
      await demo.getByLabel('Select Icon.svg').check();
      assert.match(await demo.getByRole('status').textContent(), /8 KB/);
      await demo.getByRole('button', { name: 'Icon.svg' }).press('Enter');
      const field = demo.getByLabel('Rename');
      await field.fill('Mark.svg');
      await field.press('Enter');
      await demo.getByRole('button', { name: 'Mark.svg' }).waitFor();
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
      assert.equal(await demo.locator('input:checked').count(), 0);
      break;
    }
    case 'side-sheet': {
      await demo.getByText('Inspect', { exact: true }).click();
      await page.getByRole('dialog').getByRole('switch').check();
      await page.keyboard.press('Escape');
      await page.getByRole('dialog').waitFor({ state: 'hidden' });
      await props.getByLabel('Mode').selectOption('docked');
      await demo.getByText('Inspect', { exact: true }).click();
      assert.ok(await demo.getByRole('switch').isChecked());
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
