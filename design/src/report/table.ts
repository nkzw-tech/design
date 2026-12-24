import { accents } from '../accents.js';

export function samples(id?: string) {
  const source = document.getElementById(id ?? '');
  if (source?.localName !== 'table') {
    return;
  }
  const table = source as HTMLTableElement;
  const headers = Array.from(table.tHead?.rows[0]?.cells ?? []);
  const rows = Array.from(table.tBodies).flatMap((body) => Array.from(body.rows));
  if (
    headers.length < 2 ||
    rows.length < 2 ||
    rows.some((row) => row.cells.length !== headers.length)
  ) {
    return;
  }
  const labels = rows.map((row) => row.cells[0].textContent.trim());
  const series = headers.slice(1).map((header, column) => {
    const unit = header.dataset.unit;
    const values = rows.map((row) => {
      const raw = row.cells[column + 1].textContent.trim();
      return raw ? Number(raw) : Number.NaN;
    });
    return {
      accent:
        accents.find((name) => name === header.dataset.nkzwAccent) ??
        (column ? accents[column % accents.length] : undefined),
      format: (value: number) => String(value) + (unit ? (unit === '%' ? '' : ' ') + unit : ''),
      name: header.dataset.label || header.textContent.trim(),
      values,
    };
  });
  if (
    labels.some((label) => !label) ||
    series.some(({ values }) => !values.every(Number.isFinite))
  ) {
    return;
  }
  return { axis: headers[0].textContent.trim(), labels, series };
}
