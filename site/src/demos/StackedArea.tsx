import { DataTable, Disclosure } from '@nkzw/design';
import { StackedArea } from '@nkzw/design/charts';

export function Demo({
  dataTable,
  detail,
  title,
  unit,
}: {
  dataTable: 'none' | 'disclosure' | 'inline';
  detail: boolean;
  title: string;
  unit: string;
}) {
  const series = [
    { name: 'Heap', values: [6, 14, 15, 9, 16, 28, 21] },
    { name: 'Cache', values: [0, 2, 4, 8, 10, 13, 15] },
    ...(detail ? [{ name: 'Other', values: [2, 1, 3, 5, 6, 5, 4] }] : []),
  ];
  const labels = ['Start', '1 s', '2 s', '3 s', '4 s', '5 s', '6 s'];
  const table = (
    <DataTable
      columns={['Time', ...series.map((s) => s.name + ' (' + unit + ')')]}
      download={title + '.csv'}
      label={title}
      rows={labels.map((label, index) => [label, ...series.map((s) => s.values[index])])}
    />
  );
  return (
    <div className="nkzw-stack" style={{ width: '100%' }}>
      <StackedArea labels={labels} series={series} title={title} unit={unit} />

      {dataTable === 'disclosure' ? (
        <Disclosure title="View data">{table}</Disclosure>
      ) : dataTable === 'inline' ? (
        table
      ) : null}
    </div>
  );
}
