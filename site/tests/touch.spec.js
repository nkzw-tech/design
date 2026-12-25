import assert from 'node:assert/strict';
import { expect } from 'playwright/test';
import { test } from '../../tests/page.js';
test.use({ hasTouch: true, isMobile: true, offline: true, viewport: { height: 780, width: 390 } });
test('touch navigation, search and tag selection', async ({ page: phone }) => {
  await phone.goto(new URL('../../dist/library.html', import.meta.url).href);
  await phone.locator('.overview-card').filter({ hasText: 'Text editing' }).tap();
  await phone.waitForURL('**#text-editing');
  await phone.locator('.demo .nkzw-markdown-editor').waitFor();
  await phone.evaluate(() => window.scrollTo(0, 360));
  await phone.getByRole('button', { name: 'Accent color, blue' }).tap();
  await phone.getByRole('menuitemradio', { exact: true, name: 'Purple' }).tap();
  await phone.getByRole('menu', { name: 'Accent color' }).waitFor({ state: 'hidden' });
  assert.equal(await phone.evaluate(() => window.scrollY), 360);
  await expect(phone.locator('.library')).toHaveAttribute('data-nkzw-accent', 'purple');
  await phone.locator('.library-brand').tap();
  await phone.waitForURL('**#components');
  const search = phone.getByRole('searchbox');
  assert.ok(
    await search.evaluate((input) => Number.parseFloat(getComputedStyle(input).fontSize) >= 16),
  );
  await search.tap();
  const sidebar = phone.locator('.catalog-nav');
  const frame = await sidebar.boundingBox();
  await search.fill('grid');
  await sidebar.getByRole('button', { name: 'Cards' }).tap();
  await expect(sidebar.getByRole('link')).toHaveText('Card grid');
  assert.deepEqual(await sidebar.boundingBox(), frame);
  await sidebar.getByRole('link').tap();
  await phone.waitForURL('**#card-grid');
  await expect(search).toHaveValue('');
  await expect(sidebar).toBeHidden();
  await phone.getByRole('button', { name: 'Browse components' }).tap();
  await sidebar.getByRole('button', { name: 'Charts' }).tap();
  await sidebar.getByRole('link', { name: 'Line chart' }).tap();
  await phone.waitForURL('**#line-chart');
  await expect(sidebar).toBeHidden();

  await phone.goto(new URL('../../dist/library.html#tag-input', import.meta.url).href);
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
  await expect(tags.locator('[data-tag]')).toHaveCount(4);

  await phone.goto(new URL('../../dist/library.html#typeahead', import.meta.url).href);
  const demo = phone.locator('.demo');
  const person = demo.getByRole('combobox');
  await person.tap();
  await person.fill('Jun');
  // Touch keyboards can dismiss the list before a compatibility click arrives.
  await demo.getByRole('listbox').evaluate((list) => {
    list.addEventListener('click', (event) => event.stopPropagation(), { capture: true });
  });
  await demo.getByRole('option', { name: 'Jun Park' }).tap();
  await expect(person).toHaveValue('Jun Park');
  await expect(person).toHaveAttribute('aria-expanded', 'false');
});
