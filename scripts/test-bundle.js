import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { build } from 'vite-plus';

// Check the same public boundaries used by a consuming app.
async function checkExports(folder) {
  const root = new URL('../' + folder + '/', import.meta.url);
  const manifest = JSON.parse(await readFile(new URL('package.json', root), 'utf8'));
  for (const [subpath, entry] of Object.entries(manifest.exports)) {
    const specifier = manifest.name + subpath.slice(1);
    assert.ok(!subpath.includes('*'), specifier);
    const css = subpath.endsWith('.css');
    const target = entry.default;
    assert.match(target, /^\.\/dist\//);
    const url = new URL(target, root);
    assert.equal(import.meta.resolve(specifier), url.href);
    await access(url);
    assert.equal(entry.types, css ? './dist/styles.d.ts' : target.replace(/\.js$/, '.d.ts'));
    await access(new URL(entry.types, root));
  }
  for (const path of ['/src/index.tsx', '/dist/index.js']) {
    assert.throws(() => import.meta.resolve(manifest.name + path), {
      code: 'ERR_PACKAGE_PATH_NOT_EXPORTED',
    });
  }
  return manifest;
}

const manifest = await checkExports('design');
await checkExports('editor');

// Consumers get memoization even when their app doesn't use React Compiler.
for (const module of [
  'design/dist/useAction.js',
  'design/dist/TagInput.js',
  'editor/dist/index.js',
  'editor/dist/source.js',
]) {
  assert.match(await readFile(module, 'utf8'), /react\/compiler-runtime/, module);
}

// Compare the published entry points with React supplied by the host.
async function measure(from, name) {
  const input = fileURLToPath(new URL('./consumer.js', import.meta.url));
  const result = await build({
    build: {
      assetsInlineLimit: 0,
      rollupOptions: { external: [/^react($|\/)/], input },
      write: false,
    },
    configFile: false,
    logLevel: 'error',
    plugins: [
      {
        load(id) {
          if (id === input) {
            return `import { ${name} } from '${from}'; globalThis.control = ${name};`;
          }
        },
        name: 'bundle-check',
        resolveId(id) {
          if (id === input) {
            return id;
          }
        },
      },
    ],
  });
  const { output } = Array.isArray(result) ? result[0] : result;
  const chunks = output.filter((item) => item.type === 'chunk');
  const js = chunks.map((chunk) => chunk.code).join('');
  const css = output
    .filter((item) => item.fileName.endsWith('.css'))
    .map((item) => item.source)
    .join('');
  const modules = chunks.flatMap((chunk) => Object.keys(chunk.modules));
  const deferred = chunks.filter((chunk) => chunk.isDynamicEntry);
  console.log(
    from,
    name,
    gzipSync(js).length,
    'B JS,',
    ...(deferred.length
      ? [gzipSync(deferred.map((chunk) => chunk.code).join('')).length, 'B in dynamic entries,']
      : []),
    css ? gzipSync(css).length : 0,
    'B CSS (gzip)',
  );
  return { css, deferred, js, modules };
}

const direct = await measure('@nkzw/design/tag-input', 'TagInput');
const unstyled = await measure('@nkzw/design/unstyled', 'TagInput');
const themed = await measure('@nkzw/design', 'TagInput');
const deck = await measure('@nkzw/design/remdx', 'Themes');
assert.match(deck.css, /--sc-line-highlight-color/);
assert.match(deck.css, /Fira Code/);
assert.ok(!deck.modules.some((file) => /react-dom|@nkzw\/remdx\/|renderDeck\.js/.test(file)));
const layout = await measure('@nkzw/design/layout', 'Grid');
assert.match(layout.css, /nkzw-grid/);
assert.doesNotMatch(layout.css, /font-face|nkzw-panel|nkzw-card|color-scheme|nkzw-button/);
assert.ok(
  !layout.modules.some((file) => /@base-ui|@nkzw\/typeahead|@phosphor-icons|@pierre/.test(file)),
);
const cards = await measure('@nkzw/design/cards', 'Card');
assert.match(cards.css, /nkzw-card-grid/);
assert.doesNotMatch(
  cards.css,
  /nkzw-card-(excerpt|meta|category)|nkzw-post-|data-surface=.outline/,
);
for (const file of ['cards.js', 'cards.d.ts', 'index.d.ts']) {
  const source = await readFile(new URL('../design/dist/' + file, import.meta.url), 'utf8');
  assert.doesNotMatch(source, /PostPreview|PostCard/);
}
const box = await measure('@nkzw/design', 'Box');
assert.match(box.css, /nkzw-panel/);
assert.match(box.css, /--nkzw-space-16:16px/);

assert.ok(
  !cards.modules.some((file) =>
    /@base-ui|@nkzw\/typeahead|@phosphor-icons|@pierre|@paper-design/.test(file),
  ),
);
const switchControl = await measure('@nkzw/design', 'Switch');
const dialog = await measure('@nkzw/design', 'Dialog');
assert.ok(!dialog.modules.some((file) => /@base-ui\/react\/(autocomplete|combobox)\//.test(file)));
const note = await measure('@nkzw/design', 'Note');
assert.match(note.css, /nkzw-note-title/);
assert.ok(!note.modules.some((file) => /@base-ui|@pierre|parse5/.test(file)));
const notification = await measure('@nkzw/design', 'Notification');
assert.match(notification.css, /nkzw-notification/);
assert.ok(!notification.modules.some((file) => /@base-ui|@pierre/.test(file)));
const palette = await measure('@nkzw/design', 'CommandPalette');
assert.match(palette.css, /nkzw-command-list/);
assert.ok(
  !palette.modules.some((file) => file.includes('@nkzw/typeahead/') && !file.endsWith('.css')),
);
const plainButton = await measure('@nkzw/design/unstyled', 'Button');
assert.equal(plainButton.css, '');
const button = await measure('@nkzw/design', 'Button');
assert.match(button.css, /\.nkzw-button/);
const chart = await measure('@nkzw/design/charts', 'LineChart');
assert.match(chart.css, /\.nkzw-chart/);
assert.doesNotMatch(chart.css, /\.nkzw-disclosure|\.nkzw-data-table/);
assert.ok(!chart.modules.some((file) => /@base-ui|@pierre|Collections\.js/.test(file)));
const block = await measure('@nkzw/design/code-block', 'CodeBlock');
assert.match(block.css, /\.nkzw-code-block/);
const markdown = await measure('@nkzw/design/markdown', 'Markdown');
assert.match(markdown.css, /\.nkzw-markdown/);
for (const sample of [block, markdown]) {
  assert.ok(
    sample.deferred.some((chunk) =>
      Object.keys(chunk.modules).some((file) => file.endsWith('/highlights.wasm.mjs')),
    ),
  );
}
assert.ok(markdown.modules.some((file) => file.includes('@pierre/words/')));
for (const sample of [block, button, themed]) {
  assert.ok(
    !sample.modules.some((file) => file.includes('@pierre/words/') || file.includes('parse5/')),
  );
}
assert.ok(!button.modules.some((file) => /charts\.js|CodeBlock\.js|@pierre/.test(file)));
const shimmer = await measure('@nkzw/design', 'Shimmer');
assert.match(shimmer.css, /nkzw-shimmer/);
const holo = await measure('@nkzw/design', 'Holo');
assert.match(holo.css, /nkzw-holo/);
const standaloneHolo = await measure('@nkzw/design/holo', 'Holo');
assert.match(standaloneHolo.css, /nkzw-holo/);
assert.match(standaloneHolo.css, /--nkzw-duration-normal:(?:140ms|\.14s)/);
assert.doesNotMatch(standaloneHolo.css, /font-face|nkzw-dialog|nkzw-button|nkzw-input/);
assert.ok(!button.modules.some((file) => /Holo\.js|Shimmer\.js/.test(file)));
for (const sample of [shimmer, holo, layout, cards, button]) {
  assert.ok(!sample.modules.some((file) => file.includes('@nkzw/stack/')));
}
assert.equal(direct.css, '');
assert.equal(unstyled.css, '');
assert.equal(unstyled.js, direct.js);
assert.match(themed.css, /nkzw-tags-color/);
for (const sample of [unstyled, direct, themed, button, switchControl]) {
  assert.ok(!sample.modules.some((file) => file.includes('@base-ui/')));
}
for (const sample of [unstyled, direct, themed]) {
  assert.ok(sample.modules.some((file) => file.includes('@nkzw/typeahead/')));
  assert.ok(
    !sample.modules.some((file) =>
      /Avatar\.js|CopyButton\.js|SegmentedControl\.js|@phosphor-icons|@pierre|parse5/.test(file),
    ),
  );
}
assert.ok(
  !button.modules.some((file) => file.includes('@nkzw/typeahead/') && !file.endsWith('.css')),
);

const picker = await measure('@nkzw/design/emoji', 'EmojiPicker');
assert.match(picker.css, /nkzw-emoji-picker/);
assert.ok(picker.modules.some((file) => file.includes('/gemoji/')));
for (const consumer of [picker, unstyled, direct, themed, button, palette, cards, layout, deck]) {
  assert.ok(
    !consumer.modules.some((file) =>
      /@tiptap|prosemirror-|mdast-util-|design-editor|@codemirror/.test(file),
    ),
  );
  if (consumer !== picker) {
    assert.ok(!consumer.modules.some((file) => file.includes('/gemoji/')));
    assert.doesNotMatch(consumer.css, /nkzw-emoji-picker|nkzw-markdown-editor/);
  }
}
assert.ok(
  !Object.keys({
    ...manifest.dependencies,
    ...Object.fromEntries(
      Object.entries(manifest.peerDependencies).filter(
        ([name]) => !manifest.peerDependenciesMeta[name]?.optional,
      ),
    ),
    ...manifest.optionalDependencies,
  }).some((name) => name.startsWith('@tiptap/') || name === '@nkzw/design-editor'),
);

const optional = {
  AnimatedNumber: 'animated-number',
  CardStack: 'card-stack',
  ComparisonLens: 'comparison-lens',
  DirectManipulation: 'direct-manipulation',
  ElasticBudget: 'elastic-budget',
  ExpandableSurface: 'expandable-surface',
  ExplodedView: 'exploded-view',
  GenerativeMark: 'generative-mark',
  ImageAccent: 'image-accent',
  ImageAtmosphere: 'image-atmosphere',
  InteractiveEquation: 'interactive-equation',
  LinkedExploration: 'linked-exploration',
  Path: 'path',
  Scrubber: 'scrubber',
  SelectiveUndo: 'selective-undo',
  SharedFraming: 'shared-framing',
};
for (const [name, path] of Object.entries(optional)) {
  const sample = await measure('@nkzw/design/' + path, name);
  assert.ok(
    !sample.modules.some((file) =>
      /@base-ui|@pierre|site\/src\/prints|design\/dist\/index\.js/.test(file),
    ),
  );
  for (const consumer of [unstyled, themed, button, cards]) {
    assert.ok(!consumer.modules.some((file) => file.endsWith('/' + name + '.js')));
    assert.ok(!consumer.css.includes('.nkzw-' + path));
  }
  for (const other of Object.keys(optional)) {
    if (other !== name) {
      assert.ok(!sample.modules.some((file) => file.endsWith('/' + other + '.js')));
    }
  }
}
