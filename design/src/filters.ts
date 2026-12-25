export type FilterOptions =
  | { options: ReadonlyArray<string> }
  | { thresholds: ReadonlyArray<number> };
export type FilterField = FilterOptions & { key: string; label: string };
export type FilterToken = { field: string } & (
  | { operator: 'is' | 'is not'; value: string }
  | { operator: '>' | '<' | '='; value: number }
);
export type SearchQuery = { filters: ReadonlyArray<FilterToken>; query: string };

export function matchesFilter(value: string | number, filter: FilterToken) {
  switch (filter.operator) {
    case '>':
      return Number(value) > filter.value;
    case '<':
      return Number(value) < filter.value;
    case '=':
      return Number(value) === filter.value;
    case 'is':
      return String(value) === filter.value;
    case 'is not':
      return String(value) !== filter.value;
  }
}

export function choices(field: FilterField): Array<FilterToken> {
  return 'thresholds' in field
    ? field.thresholds.map((value) => ({ field: field.key, operator: '>', value }))
    : field.options.map((value) => ({ field: field.key, operator: 'is', value }));
}

export function suggest(fields: ReadonlyArray<FilterField>, { filters, query }: SearchQuery) {
  const text = query
    .trim()
    .toLowerCase()
    .replaceAll(/\s*:\s*/g, ' ');
  return fields
    .flatMap((field) => {
      const label = field.label.toLowerCase();
      const term = text.startsWith(label + ' ') ? text.slice(label.length).trim() : text;
      const numeric = term.match(/^([<>=])?\s*(-?\d+(?:[.,]\d+)?)$/);
      if (numeric && 'thresholds' in field) {
        const operator = numeric[1] === '<' || numeric[1] === '=' ? numeric[1] : '>';
        const value = Number(numeric[2].replace(',', '.'));
        return Number.isFinite(value)
          ? [{ field: field.key, operator, value } satisfies FilterToken]
          : [];
      }
      return choices(field).filter(({ value }) =>
        (label + ' ' + value).toLowerCase().includes(text),
      );
    })
    .filter(
      (item) =>
        !filters.some(
          (f) => f.field === item.field && f.operator === item.operator && f.value === item.value,
        ),
    );
}
