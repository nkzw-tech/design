import { DataTable, Disclosure } from '@nkzw/design';
import { Histogram } from '@nkzw/design/charts';

export function Demo({
  bins,
  dataTable,
  title,
  unit,
}: {
  bins: 12 | 6 | 8 | 16;
  dataTable: 'none' | 'disclosure' | 'inline';
  title: string;
  unit: string;
}) {
  const values = [
    2, 4, 5, 5, 5, 6, 6, 7, 7, 7, 8, 8, 8, 8, 8, 9, 9, 9, 9, 10, 11, 12, 15, 17, 20, 24,
  ];
  const table = (
    <DataTable
      columns={['Sample', unit]}
      download={title + '.csv'}
      label={title}
      rows={values.map((value, i) => [i + 1, value])}
    />
  );
  return (
    <div className="nkzw-stack" style={{ width: '100%' }}>
      <Histogram bins={bins} title={title} unit={unit} values={values} />

      {dataTable === 'disclosure' ? (
        <Disclosure title="View data">{table}</Disclosure>
      ) : dataTable === 'inline' ? (
        table
      ) : null}
    </div>
  );
}
