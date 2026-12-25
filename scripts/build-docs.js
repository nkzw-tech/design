import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite-plus';

const root = 'design/docs/';
const read = (path) => readFileSync(path, 'utf8');
const write = (path, content) => writeFileSync(root + path, content.trim() + '\n');
const version = JSON.parse(read('design/package.json')).version;
// Use Vite's module loader for the same raw examples and assets as the site.
const server = await createServer({
  appType: 'custom',
  configFile: false,
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, watch: null, ws: false },
});
try {
  const { groups } = await server.ssrLoadModule('/site/src/catalog.tsx');
  const { exampleFiles } = await server.ssrLoadModule('/site/src/Usage.tsx');
  const { reference } = await server.ssrLoadModule('/site/src/reference.ts');
  rmSync(root, { force: true, recursive: true });
  mkdirSync(root + 'components', { recursive: true });
  copyFileSync('dist/library.html', root + 'library.html');
  write(
    'guide.md',
    read('docs/guide.md')
      .replaceAll('](../design/skills/', '](../skills/')
      .replaceAll('](../README.md#get-started)', '](../README.md)')
      .replaceAll(
        /\]\(\.\.\/(editor|examples)\//g,
        '](https://github.com/nkzw-tech/design/blob/main/$1/',
      ),
  );
  copyFileSync('docs/localization.md', root + 'localization.md');
  const index = [
    '# Apollo ' + version,
    'Read the [guide](guide.md) for setup and conventions, see [localization](localization.md) or open the [interactive component library](library.html) offline.',
  ];
  for (const { items, title } of groups) {
    index.push('## ' + title);
    const links = [];
    for (const { initial, name, slug } of items) {
      const names = name === 'MarkdownEditor' ? [name, 'MarkdownSource'] : [name];
      for (const entry of names) {
        const path = 'components/' + entry + '.md';
        links.push('- [' + entry + '](' + path + ')');
        const values = entry === 'MarkdownSource' ? { ...initial, view: 'Markdown' } : initial;
        const files = exampleFiles({
          accent: 'blue',
          density: 'default',
          name,
          shape: 'default',
          values,
        });
        const lines = [
          '# ' + entry,
          '[Try ' + entry + '](https://design.nakazawa.tech/components#' + slug + ')',
          '## Examples',
        ];
        for (const file of files) {
          lines.push('### ' + file.name, '````tsx\n' + file.code.trim() + '\n````');
        }
        lines.push(
          '## API',
          reference[entry]
            .map(
              ([prop, type, description]) =>
                '- `' + prop + '` (' + '`' + type + '`' + ') ' + description,
            )
            .join('\n'),
        );
        write(path, lines.join('\n\n'));
      }
    }
    index.push(links.join('\n'));
  }
  write('index.md', index.join('\n\n'));
} finally {
  await server.close();
}
