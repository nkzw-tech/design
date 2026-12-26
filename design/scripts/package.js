import { cpSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { build } from 'vite-plus';
import { DisclosureCaret } from '../dist/DisclosureCaret.js';

// Give the installed skill the same three source files shown on the public report page.
for (const file of ['Report.tsx', 'report.css', 'usePlayback.ts']) {
  cpSync('../site/src/examples/' + file, 'skills/report/assets/streaming/' + file);
}

for (const file of readdirSync('src')) {
  if (file.endsWith('.css') || file === 'nakazawa.svg' || file === 'fonts' || file === 'themes') {
    cpSync('src/' + file, 'dist/' + file, { recursive: true });
  }
}
// Keep the standalone report CLI usable when React and React DOM are absent.
const caret = (position) => renderToStaticMarkup(createElement(DisclosureCaret, { position }));
writeFileSync(
  'dist/disclosure-carets.json',
  JSON.stringify({ end: caret('end'), start: caret('start') }),
);

// Distinct entries let the generator include a single React runtime and only
// the controls a report uses, without installing a bundler in the host app.
const entries = Object.fromEntries(
  readdirSync('src/report/entries')
    .filter((file) => file.endsWith('.tsx'))
    .map((file) => [file.replace('.tsx', ''), 'src/report/entries/' + file]),
);
const result = await build({
  build: {
    cssCodeSplit: true,
    lib: { entry: entries, formats: ['cjs'] },
    license: { fileName: 'THIRD_PARTY_NOTICES.md' },
    rollupOptions: { output: { chunkFileNames: '[name]-[hash].js', entryFileNames: '[name].js' } },
    write: false,
  },
  configFile: false,
  define: { 'process.env.NODE_ENV': '"production"' },
  logLevel: 'error',
  // Give the prebuilt editor and the report controls the same React context.
  plugins: [
    {
      enforce: 'pre',
      load(id) {
        if (id === '\0document-styles') {
          return 'export {};';
        }
      },
      name: 'report-styles',
      resolveId(id) {
        // The document already includes tokens, control styles and the range style.
        if (id === '#styles/tokens' || id === '#styles/slider' || id === '#styles/style') {
          return '\0document-styles';
        }
      },
    },
    react({ compiler: { panicThreshold: 'all_errors' } }),
  ],
  resolve: {
    alias: {
      '@nkzw/design/emoji': resolve('src/emoji.tsx'),
      '@nkzw/design/locale': resolve('src/locale.tsx'),
    },
  },
});
const { output } = Array.isArray(result) ? result[0] : result;
// Keep the notices with the controls when a report is shared as one HTML file.
const notices = output.find((item) => item.fileName === 'THIRD_PARTY_NOTICES.md').source;
writeFileSync('dist/THIRD_PARTY_NOTICES.md', notices);
const chunks = {};
const styles = {};
const controls = {};
for (const item of output) {
  if (item.type === 'chunk') {
    if (item.isEntry) {
      controls[item.name] = item.fileName;
    }
    chunks[item.fileName] = {
      code: item.code,
      imports: item.imports,
      styles: [...item.viteMetadata.importedCss],
    };
  } else if (item.fileName.endsWith('.css')) {
    styles[item.fileName] = item.source;
  }
}
controls.steps = controls.player;
writeFileSync('dist/controls.json', JSON.stringify({ chunks, controls, notices, styles }));
