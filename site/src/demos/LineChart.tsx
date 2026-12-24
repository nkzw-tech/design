import { DataTable, Disclosure } from '@nkzw/design';
import { LineChart } from '@nkzw/design/charts';

export function Demo({
  compare,
  dataTable,
  title,
  unit,
}: {
  compare: boolean;
  dataTable: 'none' | 'disclosure' | 'inline';
  title: string;
  unit: string;
}) {
  const series = [
    { name: 'Current', values: [6, 12, 16, 15, 21, 17, 18, 13] },
    ...(compare ? [{ name: 'Previous', values: [7, 14, 18, 21, 23, 19, 25, 22] }] : []),
  ];
  const labels = ['Start', '1 s', '2 s', '3 s', '4 s', '5 s', '6 s', '7 s'];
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
      <LineChart labels={labels} limit={20} series={series} title={title} unit={unit} />

      {dataTable === 'disclosure' ? (
        <Disclosure title="View data">{table}</Disclosure>
      ) : dataTable === 'inline' ? (
        table
      ) : null}
    </div>
  );
}
