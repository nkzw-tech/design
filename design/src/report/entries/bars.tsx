import { useState } from 'react';
import { SegmentedControl } from '../../SegmentedControl.js';
import { createReportRoot, messages } from '../root.js';

function ReportBars({ element, table }: { element: Element; table: HTMLTableElement }) {
  const [metric, setMetric] = useState('0');
  const unit = element.getAttribute('data-unit') ?? '';
  const ascending = element.getAttribute('data-order') === 'ascending';
  const headers = Array.from(table.tHead?.rows[0]?.cells ?? []).slice(1);
  const column = Number(metric) + 1;
  const rows = Array.from(table.tBodies[0]?.rows ?? []).map((row) => {
    const raw = row.cells[column]?.textContent.trim();
    return { label: row.cells[0]?.textContent.trim(), raw, value: Number(raw) };
  });
  if (
    !headers.length ||
    !rows.length ||
    rows.some((row) => !row.raw || !Number.isFinite(row.value) || row.value < 0)
  ) {
    return null;
  }
  rows.sort((a, b) => (ascending ? a.value - b.value : b.value - a.value));
  const max = Math.max(...rows.map((row) => row.value));
  return (
    <figure className="nkzw-bars">
      <figcaption className="nkzw-row nkzw-between">
        <strong>{table.caption?.textContent}</strong>
        {headers.length > 1 && (
          <SegmentedControl
            className="nkzw-segments"
            itemClassName="nkzw-button"
            label={messages.metric}
            onChange={setMetric}
            options={headers.map((header, i) => ({ label: header.textContent, value: String(i) }))}
            value={metric}
          />
        )}
      </figcaption>
      <ul aria-label={headers[Number(metric)].textContent}>
        {rows.map(({ label, raw, value }) => (
          <li key={label}>
            <span>{label}</span>
            <span aria-hidden className="nkzw-bar-track">
              <span style={{ width: max ? (100 * value) / max + '%' : '0' }} />
            </span>
            <strong>
              {raw} {unit}
            </strong>
          </li>
        ))}
      </ul>
    </figure>
  );
}

for (const element of document.querySelectorAll('[data-nkzw-bars]')) {
  const table = document.getElementById(element.getAttribute('data-nkzw-bars') ?? '');
  if (table?.localName === 'table') {
    createReportRoot(element).render(
      <ReportBars element={element} table={table as HTMLTableElement} />,
    );
  }
}
