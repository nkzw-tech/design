import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { expect } from 'playwright/test';
import { fixture, test } from './fixtures.js';

test('local reviews save a portable export and reject stale edits', async ({
  button,
  page,
  request,
}, info) => {
  const output = await fixture('scripts/mockup-fixture.tsx');
  const html = info.outputPath('book review.html');
  const decisions = info.outputPath('book review.decisions.json');
  const script = output.find((item) => item.type === 'chunk').code;
  const css = output.find((item) => item.fileName.endsWith('.css')).source;
  writeFileSync(
    html,
    `<!doctype html><html lang="en"><style>${css}</style><body><div id="root"></div><script>${script.replaceAll('</script', String.raw`<\/script`)}</script></body></html>`,
  );
  const read = () => (existsSync(decisions) ? JSON.parse(readFileSync(decisions, 'utf8')) : null);
  const child = spawn(process.execPath, [resolve('design/scripts/cli.js'), 'mockup', html], {
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const lines = createInterface({ input: child.stdout });
  try {
    const [first] = await Promise.race([once(lines, 'line'), once(child, 'exit')]);
    expect(first).toMatch(/^Review http:\/\/127\.0\.0\.1:/);
    const url = new URL(first.slice('Review '.length));
    const endpoint = new URL('/_nkzw/decisions', url).href;
    const initial = await request.get(endpoint);
    expect(await initial.json()).toBeNull();
    expect((await request.get(new URL('/book%20review.html', url).href)).status()).toBe(404);
    await page.goto(url.href);
    await button('Open A · Rows').first().click();
    await page.getByRole('textbox', { name: 'Notes on search' }).fill('Keep the filters.');
    await button('Choose A · Rows').click();
    await expect.poll(() => read()?.decisions[0].choice).toBe('rows');
    const saved = read();
    expect(saved).toMatchObject({
      decisions: [
        {
          choice: 'rows',
          label: 'Rows',
          letter: 'A',
          note: 'Keep the filters.',
          recommendation: { option: 'cards' },
          revision: 'first',
          status: 'chosen',
        },
        { choice: null, status: 'open' },
      ],
      records: { 'Search/first': { choice: 'rows', note: 'Keep the filters.' } },
      review: 'results',
      schema: 1,
    });
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await button('Clear A · Rows').waitFor();
    await expect(page.getByRole('textbox', { name: 'Notes on search' })).toHaveText(
      'Keep the filters.',
    );
    const put = (origin, etag, data) =>
      request.put(endpoint, { data, headers: { 'If-Match': etag, Origin: origin } });
    const etag = (await request.get(endpoint)).headers().etag;
    expect((await put(url.origin, initial.headers().etag, saved)).status()).toBe(412);
    expect((await put('https://example.org', etag, saved)).status()).toBe(403);
    expect((await put(url.origin, etag, { ...saved, records: { bad: {} } })).status()).toBe(400);
    expect(read()).toEqual(saved);

    // Rebuilding in place preserves the note but reopens a revised decision.
    writeFileSync(
      html,
      readFileSync(html, 'utf8').replace('<body>', '<body data-revision="second">'),
    );
    await page.reload();
    await expect.poll(() => read().decisions[0].revision).toBe('second');
    expect(read().decisions[0]).toMatchObject({ choice: null, status: 'updated' });
    expect(read().records).toEqual(saved.records);
  } finally {
    lines.close();
    child.kill();
  }
});
