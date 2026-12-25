import { globSync, readFileSync } from 'node:fs';
import { parseSync, Visitor } from 'vite-plus';
import { test, expect } from 'vite-plus/test';
import { createMessages, templates } from '../messages.js';

test('Apollo labels use the message catalog or caller-supplied props', () => {
  const issues: Array<string> = [];
  const labels = new Set([
    'aria-label',
    'aria-description',
    'title',
    'label',
    'placeholder',
    'alt',
  ]);
  for (const file of globSync('{design,editor}/src/**/*.tsx', { exclude: ['**/__tests__/**'] })) {
    function check(text: string) {
      if (/[a-z]/i.test(text) && text !== 'GitHub' && text !== 'https://') {
        issues.push(file + ': ' + text.trim());
      }
    }
    new Visitor({
      JSXAttribute({ name, value }) {
        if (name.type === 'JSXIdentifier' && labels.has(name.name) && value?.type === 'Literal') {
          check(value.value);
        }
      },
      JSXText({ value }) {
        check(value);
      },
    }).visit(parseSync(file, readFileSync(file, 'utf8')).program);
  }
  expect(issues).toEqual([]);
});
test('message parameters have unique names within each phrase', () => {
  for (const text of Object.values(templates)) {
    const names = text.match(/\{\w+\}/g) ?? [];
    expect(new Set(names).size).toBe(names.length);
  }
});

test('standalone translations can reorder parameters without modifying inserted text', () => {
  const m = createMessages({ itemCount: '{total} Einträge, Auswahl {current}' });
  expect(m.itemCount('{total}', '5')).toBe('5 Einträge, Auswahl {total}');
});
