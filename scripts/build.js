import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { renderReport } from '@nkzw/design/reports';
import remdx from '@nkzw/vite-plugin-remdx';
import react from '@vitejs/plugin-react';
import { build } from 'vite-plus';
import { technicalReport } from '../examples/technical.js';

async function bundle(entry, name, plugins = []) {
  const result = await build({
    build: {
      lib: { entry, formats: ['iife'], name },
      write: false,
    },
    configFile: false,
    define: { 'process.env.NODE_ENV': '"production"' },
    logLevel: 'error',
    plugins,
  });
  const { output } = Array.isArray(result) ? result[0] : result;
  const css = output.find((file) => file.fileName.endsWith('.css')).source;
  const script = output
    .find((file) => file.type === 'chunk')
    .code.replaceAll('</script', String.raw`<\/script`);
  return { css, script };
}

const read = (file) => readFileSync(file, 'utf8');
mkdirSync('dist', { recursive: true });
const fontLicense = new URL('./fonts/OFL.txt', import.meta.resolve('@nkzw/design/tokens.css'));
const licenses = ['node_modules/@fontsource-variable/inter/LICENSE', fontLicense]
  .map(read)
  .join('\n');
const site = await bundle('site/src/offline.tsx', 'Library', [
  react({ compiler: { panicThreshold: 'all_errors' }, exclude: [/\/node_modules\//, /\/dist\//] }),
]);
const offline = read('site/examples/offline.html').replace(
  '<script type="module" src="/src/offline.tsx"></script>',
  () => `<style>/*! ${licenses} */${site.css}</style><script>${site.script}</script>`,
);
writeFileSync('dist/library.html', offline);
for (const file of ['starter', 'report']) {
  writeFileSync(
    'dist/' + file + '.html',
    await renderReport({ body: read('examples/' + file + '.html'), title: 'Response times' }),
  );
}
writeFileSync(
  'dist/technical.html',
  await renderReport({ body: technicalReport, title: 'Filtering selected tags' }),
);

const deck = await bundle('examples/deck.js', 'Deck', [remdx()]);
mkdirSync('dist/slides', { recursive: true });
writeFileSync(
  'dist/slides/index.html',
  `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Filtering selected tags</title>
<style>/*! ${read(fontLicense)} */${deck.css}</style>
</head>
<body><div id="app"></div><script>${deck.script}</script></body>
</html>`,
);
