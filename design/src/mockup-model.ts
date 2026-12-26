import type { ReactNode } from 'react';
import { templates } from './messages.js';

export type MockupOption = { description?: string; id: string; label: string };
export type MockupDecision = {
  icon?: ReactNode;
  id: string;
  options: ReadonlyArray<MockupOption>;
  recommendation?: { option: string; reason: string };
  revision: string;
  task: string;
  title: string;
};
export type MockupReview = { decisions: ReadonlyArray<MockupDecision>; id: string; title: string };
export type Entry = { choice?: string; note?: string; revise?: boolean };
export type Records = Record<string, Entry>;

const identifier = /^[a-zA-Z0-9_-]+$/;
function valid(value: unknown): value is string {
  return typeof value === 'string' && identifier.test(value);
}
function checkIds(items: ReadonlyArray<{ id: string }>) {
  if (
    !items.length ||
    items.some((item) => !valid(item.id)) ||
    new Set(items.map((item) => item.id)).size !== items.length
  ) {
    throw Error('Provide a nonempty list with unique mockup IDs.');
  }
}
export function validate(review: MockupReview) {
  checkIds([review]);
  checkIds(review.decisions);
  for (const decision of review.decisions) {
    if (!valid(decision.revision)) {
      throw Error('Use a stable revision ID for ' + decision.title);
    }
    checkIds(decision.options);
    const { recommendation } = decision;
    if (
      recommendation !== undefined &&
      (!decision.options.some((item) => item.id === recommendation.option) ||
        !recommendation.reason?.trim())
    ) {
      throw Error('Recommend an existing option and give a reason for ' + decision.title);
    }
  }
}

export function parseRecords(raw: unknown) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw Error();
  }
  const records: Array<[string, Entry]> = [];
  for (const [key, item] of Object.entries(raw)) {
    const parts = key.split('/');
    if (
      parts.length !== 2 ||
      !parts.every(valid) ||
      !item ||
      typeof item !== 'object' ||
      Array.isArray(item)
    ) {
      throw Error();
    }
    const { choice, note, revise } = item;
    if (
      (choice !== undefined && !valid(choice)) ||
      (note !== undefined && typeof note !== 'string') ||
      (revise !== undefined && typeof revise !== 'boolean') ||
      (choice && revise)
    ) {
      throw Error();
    }
    if (choice || note || revise) {
      records.push([key, { choice, note, revise }]);
    }
  }
  return Object.fromEntries(records);
}

export function readExport(review: MockupReview, raw: unknown) {
  if (
    !raw ||
    typeof raw !== 'object' ||
    !('schema' in raw) ||
    raw.schema !== 1 ||
    !('review' in raw) ||
    raw.review !== review.id ||
    !('records' in raw)
  ) {
    throw Error();
  }
  return parseRecords(raw.records);
}

// Letters describe the current presentation. Saved reviews always use semantic IDs.
function withLetter(option: MockupOption, index: number) {
  let letter = '';
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) {
    letter = String.fromCharCode(65 + ((n - 1) % 26)) + letter;
  }
  return { ...option, letter, name: letter + ' · ' + option.label };
}

export function summarize(
  review: MockupReview,
  records: Records,
  m: Record<'changesRequested' | 'updated' | 'open', string> = templates,
) {
  const rows = review.decisions.map((source) => {
    const options = source.options.map(withLetter);
    const decision = { ...source, options };
    const { id, recommendation, revision, title } = decision;
    const recommended = options.find((item) => item.id === recommendation?.option);
    const key = id + '/' + revision;
    const entry = records[key] ?? {};
    const selected = options.find((option) => option.id === entry.choice);
    const previous = Object.keys(records)
      .reverse()
      .find((name) => name.startsWith(id + '/') && name !== key);
    const prior = entry.choice && !selected ? entry : previous ? records[previous] : undefined;
    const status = entry.revise ? 'revise' : selected ? 'chosen' : prior ? 'updated' : 'open';
    const state =
      selected?.name ?? (entry.revise ? m.changesRequested : prior ? m.updated : m.open);
    return {
      data: {
        choice: selected?.id ?? null,
        id,
        label: selected?.label ?? null,
        letter: selected?.letter ?? null,
        note: entry.note ?? '',
        recommendation:
          recommended && recommendation
            ? { ...recommendation, label: recommended.label, letter: recommended.letter }
            : null,
        revision,
        status,
        title,
      },
      decision,
      entry,
      key,
      prior,
      selected,
      state,
    };
  });
  const choices: Record<string, string> = Object.fromEntries(
    rows.map(({ decision, selected }) => [decision.id, (selected ?? decision.options[0]).id]),
  );
  const summary = [
    review.title,
    ...rows.map(
      ({ data, decision, state }) =>
        decision.title + ' — ' + state + (data.note ? '\n' + data.note : ''),
    ),
  ].join('\n\n');
  return {
    choices,
    exportData: { decisions: rows.map((row) => row.data), records, review: review.id, schema: 1 },
    rows,
    summary,
  };
}
