import { expect, test } from 'playwright/test';

test('the installed archives hydrate the server markup without client errors', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') {
      errors.push(message.text());
    }
  });
  await page.goto(process.env.APOLLO_CONSUMER_URL);
  await expect(page.getByText('Browser preview', { exact: true }).first()).toBeVisible();
  await expect(page.getByRole('textbox', { exact: true, name: 'Markdown' })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Notes on home' })).toBeVisible();
  await expect(page.locator('.cm-editor')).toBeVisible();
  const localized = page.getByRole('region', { name: 'Locale' });
  await expect(localized).toHaveCSS('direction', 'rtl');
  await expect(localized.getByRole('button', { name: '[Kopieren]' })).toBeVisible();
  await expect(localized.getByRole('button', { name: 'Override' })).toBeVisible();
  await expect(localized.getByRole('checkbox', { name: 'Brief auswählen' })).toBeVisible();
  await expect(localized.getByRole('checkbox', { name: '[Alle auswählen]' })).toBeVisible();
  await expect(localized).toContainText('1.234,5');
  expect(errors).toEqual([]);
});
