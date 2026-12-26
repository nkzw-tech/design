import { expect } from 'playwright/test';
import { test as base } from '../../tests/page.js';
import { componentInfo, label } from '../src/componentInfo.ts';
import { reference } from '../src/reference.ts';

export const test = base.extend({
  guide: async ({ page }, provide) => {
    const button = (name) => page.getByRole('button', { exact: true, name });
    const props = page.locator('.properties');
    const demo = page.locator('.demo');
    const previewLayout = () =>
      page
        .locator('.gallery, .variant-caption, .stage, .demo > :first-child')
        .evaluateAll((nodes) =>
          nodes.map((node) => {
            const { x, y } = node.getBoundingClientRect();
            return [x + scrollX, y + scrollY, node.matches('.demo > *') ? null : node.offsetHeight];
          }),
        );
    const dialog = page.getByRole('dialog');
    const code = page.locator('.usage pre.highlights code:visible');
    const checkBackdrop = async () => {
      await expect(page.locator('.nkzw-backdrop')).toHaveCSS('backdrop-filter', 'blur(3px)');
    };
    const go = async (slug) => {
      await page.locator('.catalog-nav a[href="#' + slug + '"]').click();
      await page.waitForURL('**#' + slug);
      await page.locator('.catalog-nav a[aria-current][href="#' + slug + '"]').waitFor();
    };
    const header = page.locator('.library-header');
    const swatch = header.getByRole('button', { name: /^Accent color,/ });
    const palette = page.getByRole('menu', { name: 'Accent color' });

    await provide({
      button,
      checkBackdrop,
      code,
      demo,
      dialog,
      go,
      header,
      palette,
      previewLayout,
      props,
      swatch,
    });
  },
});
export async function openGuide(page, route) {
  await page.goto(
    new URL('../../dist/library.html' + (route ? '#' + route : ''), import.meta.url).href,
  );
  const link = route
    ? page.locator('.catalog-nav a[aria-current][href="#' + route + '"]')
    : page.locator('.catalog-nav a').first();
  await link.waitFor({ state: 'attached' });
  await page.evaluate(() => document.fonts.ready);
}
export const slugs = [
  ...Object.keys(reference)
    .filter((name) => name !== 'MarkdownSource')
    .map((name) => componentInfo(name).slug),
  'motion',
];

export function property(props, name) {
  return props.getByRole('group', { exact: true, name });
}

export async function chooseProperty(props, name, value) {
  const group = property(props, name);
  const item = { exact: true, name: label(value.replaceAll('-', ' ')) };
  const radio = group.getByRole('radio', item);
  if (await radio.count()) {
    await radio.check();
  } else {
    await group.getByRole('button').click();
    const menu = props.page().getByRole('menu', { exact: true, name });
    await menu.getByRole('menuitemradio', item).click();
    await expect(menu).toBeHidden();
  }
}
