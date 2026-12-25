import { expect } from 'playwright/test';
import { test } from '../../tests/page.js';

const url = process.env.APOLLO_PREVIEW_URL;
test.use({ reducedMotion: 'reduce' });

test('the Async React guide renders on the server and shares site preferences', async ({
  page,
  request,
}) => {
  const response = await request.get(url + 'async-react');
  expect(response.status()).toBe(200);
  expect(await response.text()).toContain('<h1>Async React</h1>');
  await page.goto(url);
  await page.locator('.home:not([data-pending]) #setup').waitFor();
  await page.getByLabel('Shape', { exact: true }).selectOption('rounded');
  await page.locator('header').getByRole('link', { name: 'Async React' }).click();
  await expect(page.locator('.asyncGuide')).toHaveAttribute('data-nkzw-shape', 'rounded');
  await page.locator('header').getByRole('link', { exact: true, name: 'Components' }).click();
  await page.locator('.apolloHeader').getByRole('link', { name: 'Async React' }).click();
  await expect(page).toHaveTitle('Async React · Apollo');
  await page.setViewportSize({ height: 844, width: 390 });
  await page.locator('#taginput').evaluate((node) => node.scrollIntoView());
  const header = await page.locator('.apolloHeader').boundingBox();
  const network = await page.locator('.networkBar').boundingBox();
  expect(header.y).toBe(0);
  expect(network.y).toBeGreaterThanOrEqual(header.height);
  expect(network.y + network.height).toBeLessThanOrEqual(
    (await page.locator('#taginput h2').boundingBox()).y,
  );
  await page.getByRole('button', { exact: true, name: 'Menu' }).click();
  await page.locator('header').getByRole('link', { name: 'Get started' }).click();
  await page.waitForURL('**/#start');
});

test('the network simulator rolls back a switch and lets a failed confirmation retry', async ({
  page,
}) => {
  await page.goto(url + 'async-react');
  await page.locator('#switch pre.highlights').waitFor();
  const toggle = page.getByRole('switch', { name: 'Review requests' });
  const result = page.locator('#switch').getByRole('status');
  await page.getByRole('radio', { name: 'Failure' }).check();
  await toggle.click();
  await expect(toggle).toBeChecked();
  await expect(result).toContainText('Saving');
  await expect(result).toContainText('Rolled back');
  await expect(toggle).not.toBeChecked();
  await page.getByRole('spinbutton', { name: 'Latency' }).press('Home');
  await page.getByRole('button', { name: 'Pause emails' }).click();
  const dialog = page.getByRole('dialog');
  const pause = dialog.getByRole('button', { exact: true, name: 'Pause' });
  await pause.click();
  await expect(dialog.getByRole('status')).toContainText('Couldn’t save');
  await dialog.getByLabel('Response').selectOption('Success');
  await pause.click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('button', { name: 'Resume emails' })).toBeVisible();
});

test('choosing an action updates the code and copies the selected fate example', async ({
  page,
}) => {
  await page.goto(url + 'async-react#choosing-an-action');
  const guide = page.getByRole('region', { name: 'Choosing an action' });
  const example = (name) => guide.getByRole('tabpanel', { name }).locator('pre.highlights');
  await expect(example('Button.tsx')).toContainText('useFateAction');
  const draft = guide.getByRole('radio', { name: /Edit a draft/ });
  await draft.check();
  await expect(guide.locator('pre.highlights')).toContainText('onChange');
  const background = guide.getByRole('radio', { name: /Save in the background/ });
  await background.check();
  await background.press('ArrowDown');
  await expect(guide.getByRole('radio', { name: /Confirm before closing/ })).toBeChecked();
  await guide.getByRole('tab', { name: 'Full example.tsx' }).click();
  await expect(example('Full example.tsx')).toContainText('fate.mutations.counter.increment');
  await guide.getByRole('button', { name: 'Copy code' }).click();
  await page.waitForFunction(() => window.copied?.includes('export function ConfirmIncrement'));
});
