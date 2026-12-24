import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vite-plus/test';
import { Markdown } from '../Markdown.js';

test('renders fenced source as an Apollo code block with escaped content', () => {
  const html = renderToStaticMarkup(
    <Markdown>{'```tsx title="Title.tsx"\n<Holo>Title</Holo>\n```'}</Markdown>,
  );
  expect(html).toContain('nkzw-code-block');
  expect(html).toContain('Title.tsx');
  expect(html).toContain('Copy code');
  expect(html).toContain('&lt;Holo&gt;Title&lt;/Holo&gt;');
  expect(html).not.toContain('code-header');
});

test('renders structured Markdown and scopes references to the document', () => {
  const source =
    '# Title\n\n###### End\n\n**One**\n*two*\n\n4. First\n\n- [x] Done\n\n| Name | Time |\n|---|---:|\n| Read | 42 |\n\nMore[^1]\n\n[^1]: Details';
  const html = renderToStaticMarkup(
    <>
      <Markdown headingOffset={1}>{source}</Markdown>
      <Markdown>{source}</Markdown>
    </>,
  );
  expect(html).toContain('<h2>Title</h2>');
  expect(html).toContain('<h6>End</h6>');
  expect(html).toContain('<strong>One</strong>\n<em>two</em>');
  expect(html).toContain('<ol start="4">');
  expect(html).toContain('nkzw-checkbox');
  expect(html).toContain('nkzw-table');
  expect(html).toContain('text-align:right');
  const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((match) => match[1]);
  expect(new Set(ids).size).toBe(4);
  for (const id of ids) {
    expect(html).toContain('href="#' + id + '"');
  }
});

test('keeps disclosure content, omits raw markup and filters link destinations', () => {
  const source =
    '<details open>\n<summary>Read more</summary>\n\n**Text**\n\n</details>\n\n<script>alert(1)</script>\n\n[unsafe](javascript:abc) [guide](/guide)';
  const html = renderToStaticMarkup(<Markdown>{source}</Markdown>);
  expect(html).toContain('nkzw-disclosure');
  expect(html).toContain('<strong>Text</strong>');
  expect(html).toContain('href="/guide"');
  expect(html).not.toMatch(/<script|javascript:/);
});

test('renders titled notes with stable semantic tones', () => {
  const markers = [
    ['NOTE', 'Note', 'note'],
    ['TIP', 'Tip', 'note'],
    ['CONTEXT', 'Context', 'neutral'],
    ['NEUTRAL', 'Context', 'neutral'],
    ['SUCCESS', 'Success', 'success'],
    ['WARNING', 'Warning', 'warning'],
    ['CAUTION', 'Caution', 'danger'],
    ['DANGER', 'Danger', 'danger'],
    ['IMPORTANT', 'Important', 'note'],
  ];
  for (const [marker, title, tone] of markers) {
    const html = renderToStaticMarkup(
      <Markdown>{'> [!' + marker + ']\n> Read **this**.'}</Markdown>,
    );
    expect(html).toContain('role="note"');
    expect(html).toContain('data-tone="' + tone + '"');
    expect(html).toContain('class="nkzw-note-title">' + title + '</strong>');
    expect(html).toContain('Read <strong>this</strong>.');
    expect(html).not.toContain('[!');
  }
});

test('keeps structured content inside a callout and leaves other quotes alone', () => {
  const source = [
    '> [!tip]\n>\n> - See [instructions](/guide)\n> - Run the command\n>\n> ```sh\n> vp run build\n> ```',
    '> [!Other]\n> Text',
    '> [!NOTE] on the same line',
    '> A regular quote',
    '```md\n> [!WARNING]\n```',
  ].join('\n\n');
  const html = renderToStaticMarkup(<Markdown>{source}</Markdown>);
  expect(html.match(/role="note"/g)).toHaveLength(1);
  expect(html.match(/<blockquote>/g)).toHaveLength(3);
  expect(html).toContain('<li>See <a href="/guide">instructions</a></li>');
  expect(html).toContain('<code>vp run build</code>');
  expect(html).toContain('[!Other]');
  expect(html).toContain('[!NOTE] on the same line');
  expect(html).toContain('&gt; [!WARNING]');
});
