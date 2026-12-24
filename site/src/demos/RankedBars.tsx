import { DataTable, Disclosure } from '@nkzw/design';
import { RankedBars } from '@nkzw/design/charts';

export function Demo({
  dataTable,
  descending,
  title,
  unit,
}: {
  dataTable: 'none' | 'disclosure' | 'inline';
  descending: boolean;
  title: string;
  unit: string;
}) {
  const items = [
    { label: 'Inline', value: 47 },
    { label: 'Worker', value: 35 },
    { label: 'Cached', value: 14 },
    { label: 'Stream', value: 23 },
  ];
  const table = (
    <DataTable
      columns={['Method', unit]}
      download={title + '.csv'}
      label={title}
      rows={items
        .toSorted((a, b) => (descending ? -1 : 1) * (a.value - b.value))
        .map((item) => [item.label, item.value])}
    />
  );
  return (
    <div className="nkzw-stack" style={{ width: '100%' }}>
      <RankedBars descending={descending} items={items} title={title} unit={unit} />

      {dataTable === 'disclosure' ? (
        <Disclosure title="View data">{table}</Disclosure>
      ) : dataTable === 'inline' ? (
        table
      ) : null}
    </div>
  );
}
