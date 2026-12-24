import { DataGrid } from '@nkzw/design';
import { useState } from 'react';

export function Demo({
  editable,
  label,
  selectable,
}: {
  editable: boolean;
  label: string;
  selectable: boolean;
}) {
  const data = [
    { id: 'a', name: 'Cover.png', size: 320 },
    { id: 'b', name: 'Icon.svg', size: 8 },
    { id: 'c', name: 'Notes.md', size: 42 },
  ];
  const [files, setFiles] = useState(data);
  const [selected, setSelected] = useState<Array<string>>([]);
  return (
    <DataGrid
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
      getId={(item) => item.id}
      items={files}
      label={label}
      onRename={
        editable
          ? (file, name) =>
              setFiles(files.map((item) => (item.id === file.id ? { ...item, name } : item)))
          : undefined
      }
      onSelect={selectable ? setSelected : undefined}
      selected={selected}
      summary={(items) => {
        const rows = items.length && selectable ? items : files;
        return rows.length + ' files · ' + rows.reduce((sum, item) => sum + item.size, 0) + ' KB';
      }}
    />
  );
}
