import { cpSync, existsSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

export function createDocs([folder, ...rest]) {
  if (!folder || rest.length) {
    throw new Error('Choose a new directory.');
  }
  const target = resolve(folder);
  if (existsSync(target) && readdirSync(target).length) {
    throw new Error('Choose an empty docs directory.');
  }
  cpSync(new URL('../assets/react/', import.meta.url), target, { recursive: true });
  const manifest = {
    dependencies: {
      '@nkzw/design': 'latest',
      '@phosphor-icons/react': '^2.1.10',
      react: '^19.2.0',
      'react-dom': '^19.2.0',
    },
    devDependencies: { '@types/react': '^19', '@types/react-dom': '^19', 'vite-plus': '^1.12.0' },
    name: 'apollo-docs',
    private: true,
    scripts: { build: 'node build.mjs', dev: 'vp dev --host 127.0.0.1' },
    type: 'module',
  };
  writeFileSync(join(target, 'package.json'), JSON.stringify(manifest, null, 2) + '\n');
  writeFileSync(join(target, '.gitignore'), 'node_modules\n.docs-build\ndist\n');
  console.log(
    'Created ' +
      target +
      '\nEdit docs.config.ts and the pages in docs/, then run pnpm install and pnpm build in that directory.',
  );
}
if (import.meta.main) {
  createDocs(process.argv.slice(2));
}
