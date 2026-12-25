import { globSync, readFileSync } from 'node:fs';
import { expect, test } from 'vite-plus/test';

test('fixed gaps in component styles use the spacing tokens', () => {
  const literals: Array<string> = [];
  for (const path of globSync('{design,editor}/src/**/*.css')) {
    const css = readFileSync(path, 'utf8');
    // Keep fluid, text-relative and zero gaps, and literal fallbacks inside var().
    for (const [line, value] of css.split('\n').entries()) {
      if (/^\s*(?:row-|column-)?gap:\s*(?:0\s+)?[\d.]+px\b/.test(value)) {
        literals.push(`${path}:${line + 1} ${value.trim()}`);
      }
    }
  }
  expect(literals).toEqual([]);
});
