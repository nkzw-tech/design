import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { transformSync } from 'oxc-transform-react';

// The site runs fbtee before React, so React never sees namespaced JSX like <fbt:param>.
const siteRequire = createRequire(new URL('../site/package.json', import.meta.url));
const workspaces = process.argv.slice(2);
assert.ok(workspaces.length);

// Vite logs diagnostics but doesn't expose per-function outcomes. Check the
// original sources, including components that only ship in the offline bundles.
for (const workspace of workspaces) {
  const translations =
    workspace === 'site' ? siteRequire('@nkzw/vite-plugin-fbtee').fbtee().transform : null;
  let compiled = 0;
  const files = globSync(workspace + '/{src,examples}/**/*.{js,jsx,ts,tsx}', {
    exclude: ['**/__tests__/**', '**/*.d.ts'],
  });
  for (const file of files) {
    const input = readFileSync(file, 'utf8');
    const source = translations?.handler(input, file)?.code ?? input;
    const result = transformSync(file, source, {
      reactCompiler: {
        environment: {
          validateExhaustiveEffectDependencies: 'missing-only',
          validateNoImpureFunctionsInRender: true,
          validateNoSetStateInEffects: true,
          validateNoVoidUseMemo: true,
          validatePreserveExistingMemoizationGuarantees: true,
          validateRefAccessDuringRender: true,
          validateStaticComponents: true,
        },
        reportCompilationOutcomes: true,
        reportDiagnostics: true,
      },
    });
    assert.equal(
      result.fatal,
      false,
      file + ': ' + result.errors.map((error) => error.message).join('\n'),
    );
    for (const error of result.errors) {
      assert.fail(file + ': ' + (error.codeframe ?? error.message));
    }
    for (const { kind, reason, start } of result.compilationOutcomes) {
      const line = source.slice(0, start).split('\n').length;
      assert.equal(kind, 'compiled', file + ':' + line + ' ' + (reason ?? kind));
      compiled++;
    }
  }
  assert.ok(compiled > 0, 'No React functions found in ' + workspace);
  console.log(workspace, compiled, 'React functions compiled');
}
