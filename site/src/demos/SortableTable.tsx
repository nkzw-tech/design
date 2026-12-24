import { SortableTable } from '@nkzw/design';

export function Demo({
  descending,
  label,
  sort,
}: {
  descending: boolean;
  label: string;
  sort: 'name' | 'size';
}) {
  const data = [
    { id: 'a', name: 'Cover.png', size: 320 },
    { id: 'b', name: 'Icon.svg', size: 8 },
    { id: 'c', name: 'Notes.md', size: 42 },
  ];
  return (
    <SortableTable
      columns={[
        { key: 'name', label: 'Name', value: (item) => item.name },
        {
          align: 'end',
          key: 'size',
          label: 'Size',
          render: (item) => item.size + ' KB',
          value: (item) => item.size,
        },
      ]}
      defaultSort={sort}
      descending={descending}
      getId={(item) => item.id}
      items={data}
      key={sort + descending}
      label={label}
    />
  );
}
