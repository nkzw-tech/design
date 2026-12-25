import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import { bundle } from './bundle.js';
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
