const files = [
  {
    a: 4,
    d: 2,
    lines: [
      "import type { Entry } from './types'",
      "+import { rank } from './rank'",
      '',
      '-export function filter(items: Entry[]) {',
      '-  return items.filter(item => !item.archived)',
      "+export function filter(items: Entry[], query = '') {",
      '+  const visible = items.filter(item => !item.archived)',
      '+  return rank(visible, query)',
      '}',
    ],
    name: 'filter.ts',
  },
  {
    a: 4,
    d: 1,
    lines: [
      "import type { Entry } from './types'",
      '',
      'export function rank(items: Entry[], query: string) {',
      '-  return items',
      '+  const term = query.toLowerCase()',
      '+  const exact = items.filter(item => item.name === term)',
      '+  const rest = items.filter(item => item.name !== term)',
      '+  return [...exact, ...rest]',
      '}',
    ],
    name: 'rank.ts',
  },
  {
    a: 2,
    d: 2,
    lines: [
      "import { filter } from './filter'",
      '',
      '-export function Results({ items }) {',
      '+export function Results({ items, query }) {',
      '-  return <List items={items} />',
      '+  return <List items={filter(items, query)} />',
      '}',
    ],
    name: 'Results.tsx',
  },
  {
    a: 4,
    d: 0,
    lines: [
      "import { test, expect } from 'vitest'",
      "import { filter } from './filter'",
      '',
      "+test('puts exact matches first', () => {",
      '+  const entries = [apple, pear, plum]',
      "+  expect(filter(entries, 'pear')[0]).toBe(pear)",
      '+})',
    ],
    name: 'search.test.ts',
  },
];
export const requests = [
  { branch: 'feature/search', files, id: 128, title: 'Rank exact search results first' },
  {
    branch: 'fix/archived',
    files: [
      {
        a: 1,
        d: 1,
        lines: [
          "import type { Entry } from './types'",
          '',
          'export function filter(items: Entry[]) {',
          '-  return items',
          '+  return items.filter(item => !item.archived)',
          '}',
        ],
        name: 'filter.ts',
      },
    ],
    id: 126,
    title: 'Hide archived entries',
  },
  { branch: 'test/ranking', files: [files[3]], id: 121, title: 'Keep search results in order' },
];

export const previewLines = ['function limit() {', '-  return 10', '+  return 25', '}'];
