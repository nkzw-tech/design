import { existsSync, globSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { transformSync } from 'oxc-transform-react';

// Private stylesheet imports resolve to an empty module for Node and type
// checkers. Browser builds resolve the same specifiers to the real CSS.
for (const file of ['dist/styles.js', 'dist/styles.d.ts']) {
  writeFileSync(file, 'export {};\n');
}

// tsrs emits declarations for the package graph. Compile the original sources
// before stripping types or lowering JSX, keeping one module per public import.
for (const file of globSync('**/*.{ts,tsx,js}', {
  cwd: 'src',
  exclude: ['**/*.d.ts', '**/__tests__/**'],
})) {
  const output = join('dist', file.replace(/\.[jt]sx?$/, ''));
  if (!existsSync(output + '.d.ts')) {
    continue;
  }
  const input = join('src', file);
  const result = transformSync(input, readFileSync(input, 'utf8'), {
    reactCompiler: { reportDiagnostics: true },
  });
  if (result.fatal || result.errors.length) {
    throw new Error(
      input + '\n' + result.errors.map((error) => error.codeframe ?? error.message).join('\n'),
    );
  }
  writeFileSync(output + '.js', result.code);
}
