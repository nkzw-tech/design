import { DataTable, Disclosure } from '@nkzw/design';
import { ChangeChart } from '@nkzw/design/charts';

export function Demo({
  dataTable,
  lowerIsBetter,
  title,
  unit,
}: {
  dataTable: 'none' | 'disclosure' | 'inline';
  lowerIsBetter: boolean;
  title: string;
  unit: string;
}) {
  const items = [
    { after: 24, before: 32, label: 'Parse' },
    { after: 44, before: 40, label: 'Render' },
    { after: 17, before: 20, label: 'Write' },
  ];
  const table = (
    <DataTable
      columns={['Stage', 'Before (' + unit + ')', 'After (' + unit + ')']}
      download={title + '.csv'}
      label={title}
      rows={items.map((item) => [item.label, item.before, item.after])}
    />
  );
  return (
    <div className="nkzw-stack" style={{ width: '100%' }}>
      <ChangeChart items={items} lowerIsBetter={lowerIsBetter} title={title} unit={unit} />

      {dataTable === 'disclosure' ? (
        <Disclosure title="View data">{table}</Disclosure>
      ) : dataTable === 'inline' ? (
        table
      ) : null}
    </div>
  );
}
