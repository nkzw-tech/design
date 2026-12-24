import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import { build } from 'vite-plus';

const require = createRequire(import.meta.url);
export async function buildMockups(input, output, title = 'Design review') {
  const result = await build({
    build: {
      lib: {
        cssFileName: 'mockups',
        entry: resolve(input),
        fileName: 'mockups',
        formats: ['iife'],
        name: 'Mockup',
      },
      write: false,
    },
    configFile: false,
    define: { 'process.env.NODE_ENV': '"production"' },
    logLevel: 'error',
    plugins: [
      react({ compiler: { logDiagnostics: true }, exclude: [/\/node_modules\//, /\/dist\//] }),
      {
        name: 'review-dependencies',
        resolveId(id) {
          if (
            /^(@nkzw\/design(?:-editor)?|react|react-dom|@phosphor-icons\/react)(\/|$)/.test(id)
          ) {
            return require.resolve(id);
          }
        },
      },
    ],
  });
  const { output: files } = Array.isArray(result) ? result[0] : result;
  const css = files.find((file) => file.fileName.endsWith('.css')).source;
  const script = files
    .find((file) => file.type === 'chunk')
    .code.replaceAll('</script', String.raw`<\/script`);
  const license =
    readFileSync(
      new URL('../node_modules/@fontsource-variable/inter/LICENSE', import.meta.url),
      'utf8',
    ) +
    readFileSync(
      new URL('./fonts/OFL.txt', import.meta.resolve('@nkzw/design/tokens.css')),
      'utf8',
    );
  writeFileSync(
    output,
    `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title.replaceAll('&', '&amp;').replaceAll('<', '&lt;')}</title><style>/*! ${license} */body{margin:0}${css.replaceAll('</style', String.raw`<\/style`)}</style><body><div id="root"></div><script>${script}</script></body></html>`,
  );
}
