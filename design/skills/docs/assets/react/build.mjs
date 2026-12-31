import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'vite-plus';

const temp = resolve('.docs-build');
try {
  await build({
    build: {
      copyPublicDir: false,
      outDir: temp,
      rolldownOptions: { output: { entryFileNames: 'render.mjs' } },
      ssr: 'src/render.tsx',
    },
    logLevel: 'error',
  });
  // This stops at broken links before anything reaches dist.
  const { render } = await import(pathToFileURL(join(temp, 'render.mjs')).href);
  await build({ logLevel: 'error' });
  const files = render(await readFile('dist/index.html', 'utf8'));
  for (const [name, content] of files) {
    const path = join('dist', name);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, content);
  }
} finally {
  await rm(temp, { force: true, recursive: true });
}
