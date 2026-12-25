import { globSync, readFileSync } from 'node:fs';
import { expect, test } from 'vite-plus/test';

test('design system names use the full nkzw prefix in source, examples and skills', () => {
  const files = globSync('**/*.{css,html,js,jsx,md,mdx,mjs,ts,tsx}', {
    exclude: ['**/node_modules/**', 'coverage/**', 'design/docs/**', '**/dist/**'],
  });
  const violations: Array<string> = [];
  for (const file of files) {
    const lines = readFileSync(file, 'utf8').split('\n');
    for (const [index, line] of lines.entries()) {
      // Include selectors inside regex literals as well as camel-cased dataset keys.
      if (/\bnk(?=[A-Z_-]|\b)/.test(line.replaceAll(/\\b(?=\w+-)/g, ' '))) {
        violations.push(`${file}:${index + 1}`);
      }
    }
  }
  expect(violations).toEqual([]);
});
