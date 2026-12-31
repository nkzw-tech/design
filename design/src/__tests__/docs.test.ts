import { expect, test } from 'vite-plus/test';
import { resolveLinks, splitSections } from '../../skills/docs/assets/react/src/pages.js';
import { render } from '../../skills/docs/assets/react/src/render.js';

const files = new Map(render('<head><!--head--></head><!--page-->'));

const resolve = (markdown: string) =>
  resolveLinks(markdown, (slug) => `/help/v2/${slug}/`, '/help/v2');

test('renders every docs page with its own head and working links', () => {
  expect([...files.keys()]).toEqual([
    'index.html',
    'writing/index.html',
    '404.html',
    'index.md',
    'writing.md',
    'llms.txt',
    'llms-full.txt',
  ]);
  const home = files.get('index.html');
  expect(home).toContain('<title>Getting started · My docs</title>');
  expect(home).toContain('href="/writing/#start-with-a-description"');
  expect(files.get('writing/index.html')).toContain('id="start-with-a-description"');
  expect(files.get('404.html')).toContain('<h1>Page not found</h1>');
  expect(files.get('llms.txt')).toContain('(https://example.com/writing.md): Link pages');
  expect(files.get('index.md')).toContain('(https://example.com/writing.md#start-with');
});

test('resolves links outside code and rejects missing pages', () => {
  expect(resolve('[a](./writing.md#b) ![c](/d.png)')).toBe(
    '[a](/help/v2/writing/#b) ![c](/help/v2/d.png)',
  );
  for (const code of [
    '`[a](./missing.md)`',
    '````md\n```\n[a](./missing.md)\n```\n````',
    '~~~md\n[a](./missing.md)\n~~~',
    '```md\n[a](./missing.md)\n`````',
  ]) {
    expect(resolve(code + '\n\n[b](./writing.md)')).toBe(code + '\n\n[b](/help/v2/writing/)');
  }
  expect(resolve('[a][b]\n\n[b]: ./writing.md')).toBe('[a][b]\n\n[b]: /help/v2/writing/');
  expect(resolve('[a](https://example.com/a.md)')).toBe('[a](https://example.com/a.md)');
  for (const page of ['./missing', 'missing', './api.v2', './없는문서', '../README']) {
    expect(() => resolve(`[a](${page}.md)`)).toThrow('Link to unknown page');
  }
});

test('splits a page without losing its Markdown', () => {
  const { intro, sections } = splitSections(`Read the [guide][ref].[^1]

## Setup

A [guide][ref].

~~~md
## An example
[ref]: https://example.com/example
~~~

<details>
<summary>More</summary>

### Inside

</details>

## Setup

## Setup-1

## Root

## !!!

## Use **bold**, \`*.js\` and a [link](https://example.com)

[ref]: https://example.com/guide
[^1]: A footnote.
    With a second line.
`);
  expect(intro).toBe(
    'Read the [guide][ref].[^1]\n\n[ref]: https://example.com/guide\n\n[^1]: A footnote.\n    With a second line.',
  );
  expect(sections.map(({ id }) => id)).toEqual([
    'setup',
    'setup-1',
    'setup-1-1',
    'root-1',
    'section',
    'use-bold-js-and-a-link',
  ]);
  expect(sections.at(-1)?.label).toBe('Use bold, *.js and a link');
  expect(sections[0].body).toContain('## An example\n[ref]: https://example.com/example');
  expect(sections[0].body).toContain('### Inside');
  expect(sections[0].body).toMatch(/\[ref\]: https:\/\/example\.com\/guide$/);
  expect(sections[1].body).toBe('');
});
