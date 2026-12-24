import { expect, test } from 'vite-plus/test';
import { renderDocument } from '../document.js';
import { renderReport } from '../reports.js';

test('unrecognized report themes fail before the document is rendered', () => {
  expect(() =>
    // @ts-expect-error JavaScript callers can supply an invalid theme.
    renderDocument({ body: '', theme: 'wrong', title: 'Test' }),
  ).toThrow('Expected auto, light or dark');
});

test('reports apply the chosen accent at the document root and validate the name', async () => {
  const options = { body: '<main>Results</main>', title: 'Results' };
  expect(await renderReport({ ...options, accent: 'purple' })).toContain(
    '<body data-nkzw="auto" data-nkzw-accent="purple"',
  );
  // @ts-expect-error Only named accents can be inserted into markup.
  expect(() => renderDocument({ ...options, accent: 'invalid' })).toThrow('Unknown Apollo accent');
});

test('reports share one inline corner stylesheet and validate the shape', async () => {
  const options = {
    body: '<div class="nkzw-card"><div data-nkzw-player></div></div>',
    styles: ':root { --nkzw-base-panel-radius: 36px; }',
    title: 'Results',
  };
  const html = await renderReport({ ...options, shape: 'rounded' });
  expect(html).toContain('<body data-nkzw="auto" data-nkzw-shape="rounded"');
  expect(await renderReport({ ...options, shape: 'regular' })).toBe(html);
  expect(html).toContain(options.styles);
  expect(html).not.toContain('@import');
  expect(html.match(/--nkzw-space-16:/g)).toHaveLength(1);
  expect(html.match(/--nkzw-canvas:/g)).toHaveLength(1);
  expect(html.match(/@supports \(corner-shape:/g)).toHaveLength(1);
  // @ts-expect-error Only named shapes can be inserted into markup.
  expect(() => renderDocument({ ...options, shape: 'invalid' })).toThrow('Unknown Apollo shape');
});

test('a static report escapes the title and needs no script', async () => {
  const html = await renderReport({ body: '<main>Results</main>', title: '<test & title>' });
  expect(html).toContain('<title>&lt;test &amp; title></title>');
  expect(html).toContain('<main>Results</main>');
  expect(html).not.toContain('<script');
  expect(html).not.toContain('data:font/');
  expect(html).not.toContain("url('./fonts/");
});

test('a walkthrough on its own loads the controls', async () => {
  const body =
    '<div data-nkzw-steps><p data-nkzw-step="Read">A</p><p data-nkzw-step="Write">B</p></div>';
  expect(await renderReport({ body, title: 'Steps' })).toContain('<script>');
});

const page = (body: string) => renderDocument({ body, title: 'Example' });

test('slider styles are included for ranges, manual steps and players', () => {
  expect(page('<main></main>')).not.toContain('--nkzw-slider-fill');
  expect(page('<input type="range" class="nkzw-slider">')).toContain('--nkzw-slider-fill');
  expect(page('<div data-nkzw-steps></div>')).toContain('--nkzw-slider-fill');
  expect(page('<div data-nkzw-player></div>')).toContain('--nkzw-slider-fill');
});

test('only documents with inline notes include their styles', () => {
  expect(page('<main></main>')).not.toContain('.nkzw-note');
  expect(
    page('<div class="nkzw-note" data-tone="warning" role="note">Review changes</div>'),
  ).toContain('.nkzw-note-title');
});

test('only documents with notifications include their styles', () => {
  expect(renderDocument({ body: '<main></main>', title: 'Report' })).not.toContain(
    '.nkzw-notification',
  );
  expect(
    renderDocument({
      body: '<div class="nkzw-notification" role="status">Updated</div>',
      title: 'Report',
    }),
  ).toContain('.nkzw-notification');
});

test('only a document that uses shimmer embeds its styles', () => {
  expect(renderDocument({ body: '<main></main>', title: 'Report' })).not.toContain(
    '@keyframes nkzw-shimmer',
  );
  expect(
    renderDocument({
      body: '<div class="nkzw-shimmer" data-nkzw-shimmer="pearl" aria-busy="true" inert></div>',
      title: 'Results',
    }),
  ).toContain('@keyframes nkzw-shimmer');
});

test('a static holo title only needs CSS', async () => {
  const html = await renderReport({
    body: '<h1><span class="nkzw-holo" data-nkzw-holo="opal">Title<span aria-hidden="true">Title</span></span></h1>',
    title: 'Title',
  });
  expect(html).toContain('--nkzw-holo-finish');
  expect(html).not.toContain('<script');
  expect(renderDocument({ body: '', title: 'Title' })).not.toContain('--nkzw-holo-finish');
});

test('the same stylesheet is embedded for light and dark documents', () => {
  const document = { body: '<main>Report</main>', title: 'Report' };
  const light = renderDocument({ ...document, theme: 'light' });
  const dark = renderDocument({ ...document, theme: 'dark' });
  expect(light).toContain('data-nkzw="light"');
  expect(light.replace('data-nkzw="light"', 'data-nkzw="dark"')).toBe(dark);
});

test('static reports embed both code palettes and fonts while preserving the source', async () => {
  const html = await renderReport({
    body: '<pre class="sample" id="example"><code class="language-tsx">const view = &lt;Button /&gt;;</code></pre>',
    title: 'Example',
  });
  expect(html.match(/data:font\/woff2;base64,/g)).toHaveLength(2);
  expect(html).toContain('class="highlights sample"');
  expect(html).toContain('id="example"');
  expect(html).toContain('tabindex="0"');
  expect(html).toContain('class="language-tsx"');
  expect(html).toContain('--hls-light-bg:#fffefc');
  expect(html).toContain('--hls-dark-bg:#141414');
  expect(html).toMatch(/<span style="[^"]*--hls-dark:[^"]*--hls-light:[^"]*">const /);
  expect(html).not.toContain('<script');
  expect(html.split('<body')[1].replaceAll(/<[^>]*>/g, '')).toContain(
    'const view = &lt;Button /&gt;;',
  );
});

test('unknown languages stay escaped and hand-formatted blocks are left alone', async () => {
  const original = '<pre><code class="language-ts"><b>Sample</b></code></pre>';
  const html = await renderReport({
    body:
      '<pre data-language="unknown-lang"><code>&lt;script&gt; &amp; text</code></pre>' + original,
    title: 'Fallback',
  });
  expect(html).toContain('<code>&lt;script&gt; &amp; text</code>');
  expect(html).toContain(original);
});

const cardDocument = (body: string) => renderDocument({ body, title: 'Cards' });

test('card and motion styles are included when requested by standalone reports', () => {
  expect(cardDocument('<div>Static</div>')).not.toContain('.nkzw-card-grid');
  expect(cardDocument('<div class="nkzw-card">Sample</div>')).toContain('.nkzw-card-grid');
  expect(cardDocument('<a href="#results" data-nkzw-motion="subtle">Results</a>')).toContain(
    '--nkzw-grow',
  );
});

test('inline code, custom monospace styles and dynamic reports keep both weights', () => {
  for (const body of [
    '<kbd>Enter</kbd>',
    '<code>x</code>',
    '<samp>ok</samp>',
    '<p class="nkzw-mono">x</p>',
    '<script></script>',
  ]) {
    expect(renderDocument({ body, title: 'Example' }).match(/data:font\/woff2/g)).toHaveLength(2);
  }
  expect(
    renderDocument({
      body: '<p>Test</p>',
      styles: 'p{font-family:var(--nkzw-mono)}',
      title: 'Example',
    }),
  ).toContain('data:font/');
});

test('only live markers select offline controls', async () => {
  const body =
    '<!-- <div data-nkzw-exploded-view></div> --><pre>&lt;div data-nkzw-scrubber&gt;</pre><p data-nkzw-linked-exploration-note>Notes</p>';
  expect(await renderReport({ body, title: 'Markup' })).not.toContain('<script>');
  const lens = await renderReport({
    body: '<div data-nkzw-comparison-lens></div>',
    title: 'Compare',
  });
  expect(lens).toContain('.nkzw-comparison-lens');
  expect(lens).not.toContain('.nkzw-exploded-view');
  const script = lens.slice(lens.indexOf('<script>'));
  expect(script).not.toContain('[data-nkzw-search]');
  expect(lens).not.toContain('.nkzw-plot-area');
  expect(script).not.toContain('[data-nkzw-copy]');
});

test('a report with multiple interactive plots shares code and styles', async () => {
  const body =
    '<div data-nkzw-interactive-equation="runs"></div><div data-nkzw-linked-exploration="trace"></div>'.repeat(
      2,
    );
  const html = await renderReport({ body, title: 'Runtime' });
  expect(html.match(/<\/script>/g)).toHaveLength(1);
  expect(html.match(/\.nkzw-plot-area:focus-visible/g)).toHaveLength(1);
  expect(html.match(/--nkzw-space-16:/g)).toHaveLength(1);
  expect(html).toContain('.nkzw-interactive-equation');
  expect(html).toContain('.nkzw-linked-exploration');
  expect(html).toContain('.nkzw-scrubber');
  expect(html).not.toContain('.nkzw-animated-number');
  expect(html).not.toContain('@import');
});

test('offline reports embed only requested interaction entries', async () => {
  const markers = ['direct-manipulation', 'elastic-budget', 'selective-undo', 'shared-framing'];
  for (const marker of markers) {
    const html = await renderReport({
      body: '<div data-nkzw-' + marker + '></div>',
      title: 'Explore',
    });
    expect(html).toContain('.nkzw-' + marker);
    for (const other of markers) {
      if (marker !== other) {
        expect(html).not.toContain('.nkzw-' + other);
      }
    }
  }
});

test('standalone disclosures keep their authored behavior and need no client runtime', async () => {
  const body =
    '<main class="nkzw-page nkzw-report"><details class="nkzw-panel notes" id="source" open><summary lang="en">Read <em>more</em></summary><p>Method</p><details data-caret="end"><summary>Samples</summary>Rows</details></details></main>';
  const html = await renderReport({ body, title: 'Findings' });
  expect(html).toContain('id="source" open="" class="nkzw-disclosure notes"');
  expect(html).toContain('<summary lang="en"><svg');
  expect(html).toContain('Read <em>more</em></summary><div><p>Method</p>');
  expect(html).toContain('data-caret="end"');
  expect(html).toContain('</summary><div>Rows</div></details></div></details>');
  expect(html.match(/<svg /g)).toHaveLength(2);
  expect(html).not.toContain('<script');
  expect(html).not.toContain('data:font/');
});

test('report enhancement preserves existing disclosure markup and examples inside scripts', async () => {
  const script =
    '<script>const example = "<details><summary>Example</summary></details>";</script>';
  const disclosure =
    '<details class="nkzw-disclosure"><summary><svg></svg>Source</summary><div>Text</div></details>';
  const html = await renderReport({
    body: script + disclosure + '<details><summary>Empty</summary></details>',
    title: 'Summary',
  });
  expect(html).toContain(script + disclosure);
  expect(html).toContain('Empty</summary><div></div></details>');
});

test('only editable reports include the editor and share the document styles', async () => {
  const plain = await renderReport({ body: '<div data-nkzw-steps></div>', title: 'Steps' });
  expect(plain).not.toContain('nkzw-markdown-editor');
  const report = await renderReport({
    body: '<div data-nkzw-editor="Notes">Keep **this**</div>',
    title: 'Feedback',
  });
  expect(report).toContain('nkzw-markdown-editor');
  expect(report.match(/--nkzw-space-16:/g)).toHaveLength(1);
  expect(report.match(/@font-face/g)).toHaveLength(2);
});
