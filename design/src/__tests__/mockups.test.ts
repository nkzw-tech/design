import { expect, test } from 'vite-plus/test';
import { readExport, summarize, validate, type MockupReview } from '../mockup-model.js';

const list = {
  id: 'list',
  options: [
    { id: 'grid', label: 'Grid' },
    { id: 'rows', label: 'Rows' },
  ],
  revision: 'first',
  task: 'Find a result.',
  title: 'Results',
};
const review: MockupReview = {
  decisions: [list, { ...list, id: 'favorites', title: 'Favorites' }],
  id: 'search',
  title: 'Search',
};
const records = {
  'favorites/first': { choice: 'rows' },
  'list/first': { choice: 'rows', note: 'Keep the filters.' },
};

test('a default preview is never a choice', () => {
  const { choices, rows } = summarize(review, {});
  expect(choices.list).toBe('grid');
  expect(rows[0].data.choice).toBeNull();
  expect(rows[0].data.status).toBe('open');
});
test('revision changes only reopen the affected choice and keep its notes', () => {
  const { exportData } = summarize(review, records);
  const changed = { ...review, decisions: [{ ...list, revision: 'second' }, review.decisions[1]] };
  const next = summarize(changed, readExport(changed, structuredClone(exportData)));
  expect(next.rows.map((row) => row.data.status)).toEqual(['updated', 'chosen']);
  expect(next.rows[0].prior).toEqual(records['list/first']);
  expect(next.choices).toEqual({ favorites: 'rows', list: 'grid' });
  expect(next.summary).toContain('Favorites — B · Rows');
  expect(next.exportData.records).toEqual(records);
});
test('a retired option cannot remain approved', () => {
  const { rows } = summarize(review, {
    'favorites/first': { note: 'More contrast', revise: true },
    'list/first': { choice: 'retired' },
  });
  expect(rows.map((row) => row.data.status)).toEqual(['updated', 'revise']);
  expect(rows[0].prior?.choice).toBe('retired');
});
test('catalogs and imports reject ambiguous data', () => {
  expect(() => validate({ ...review, decisions: [list, list] })).toThrow();
  expect(() => validate({ ...review, decisions: [{ ...list, id: 'a/b' }] })).toThrow();
  const { exportData } = summarize(review, records);
  expect(() => readExport({ ...review, id: 'another' }, exportData)).toThrow();
  for (const invalid of [
    null,
    [],
    { list: {} },
    { 'list/first': { note: 2 } },
    { 'list/first': { choice: 'grid', revise: true } },
  ]) {
    expect(() => readExport(review, { ...exportData, records: invalid })).toThrow();
  }
});

test('letters restart for each decision and recommendations never record votes', () => {
  const recommendation = { option: 'rows', reason: 'Compare dates in one column.' };
  const catalog = { ...review, decisions: [{ ...list, recommendation }, review.decisions[1]] };
  validate(catalog);
  const { choices, exportData, summary } = summarize(catalog, {});
  expect(choices.list).toBe('grid');
  expect(exportData.decisions[0]).toMatchObject({
    choice: null,
    letter: null,
    recommendation: { ...recommendation, label: 'Rows', letter: 'B' },
    status: 'open',
  });
  expect(summary).toContain('Results — Open');
  const voted = summarize(catalog, {
    'favorites/first': { choice: 'grid' },
    'list/first': { choice: 'grid' },
  });
  expect(voted.exportData.decisions.map(({ letter }) => letter)).toEqual(['A', 'A']);
  expect(voted.summary).toContain('Results — A · Grid');
  expect(readExport(catalog, voted.exportData)['list/first'].choice).toBe('grid');
  for (const advice of [
    { ...recommendation, option: 'missing' },
    { ...recommendation, reason: ' ' },
  ]) {
    expect(() =>
      validate({ ...review, decisions: [{ ...list, recommendation: advice }] }),
    ).toThrow();
  }
});

test('letters continue past Z without changing the saved option ID', () => {
  const options = Array.from({ length: 27 }, (_, i) => ({ id: 'item-' + i, label: 'Layout ' + i }));
  const { rows } = summarize(
    { ...review, decisions: [{ ...list, options }] },
    { 'list/first': { choice: 'item-26' } },
  );
  expect(rows[0].data).toMatchObject({ choice: 'item-26', letter: 'AA' });
});
