import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { renderReport } from '@nkzw/design/reports';
import remdx from '@nkzw/vite-plugin-remdx';
import { technicalReport } from '../examples/technical.js';
import { bundle } from './bundle.js';

const read = (file) => readFileSync(file, 'utf8');
const fontLicense = new URL('./fonts/OFL.txt', import.meta.resolve('@nkzw/design/tokens.css'));
mkdirSync('dist', { recursive: true });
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

// ReMDX chooses its JSX runtime when the plugin is created, before Vite starts.
process.env.NODE_ENV = 'production';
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
