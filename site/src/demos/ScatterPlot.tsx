import { DataTable, Disclosure } from '@nkzw/design';
import { ScatterPlot } from '@nkzw/design/charts';

export function Demo({
  dataTable,
  limit,
  title,
  unit,
}: {
  dataTable: 'none' | 'disclosure' | 'inline';
  limit: 64 | 96 | 48 | 80;
  title: string;
  unit: string;
}) {
  const points = [
    { label: 'Batch of 8', x: 87, y: 28 },
    { label: 'Batch of 16', x: 69, y: 35 },
    { label: 'Batch of 32', x: 52, y: 47 },
    { label: 'Batch of 64', x: 37, y: 58 },
    { label: 'Batch of 128', x: 29, y: 82 },
    { label: 'Batch of 256', x: 25, y: 98 },
  ];
  const table = (
    <DataTable
      columns={['Batch', 'Time (ms)', unit]}
      download={title + '.csv'}
      label={title}
      rows={points.map((p) => [p.label, p.x, p.y])}
    />
  );
  return (
    <div className="nkzw-stack" style={{ width: '100%' }}>
      <ScatterPlot limit={limit} points={points} title={title} unit={unit} xUnit="ms" />

      {dataTable === 'disclosure' ? (
        <Disclosure title="View data">{table}</Disclosure>
      ) : dataTable === 'inline' ? (
        table
      ) : null}
    </div>
  );
}
