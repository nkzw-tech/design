import { Button, DataGrid } from '@nkzw/design';
import { useState } from 'react';

export function Demo({
  customizeColumns,
  details,
  draggable,
  editable,
  filterPlacement,
  label,
  selectable,
}: {
  customizeColumns: boolean;
  details: boolean;
  draggable: boolean;
  editable: boolean;
  filterPlacement: 'toolbar' | 'header' | 'none';
  label: string;
  selectable: boolean;
}) {
  const data = [
    { author: 'Mina', id: 'a', name: 'Cover.png', size: 320 },
    { author: 'Jules', id: 'b', name: 'Icon.svg', size: 8 },
    { author: 'Mina', id: 'c', name: 'Notes.md', size: 42 },
  ];
  const [files, setFiles] = useState(data);
  const [approved, setApproved] = useState<Array<string>>([]);
  const [selected, setSelected] = useState<Array<string>>([]);
  return (
    <DataGrid
      columns={[
        { key: 'name', label: 'Name', value: (item) => item.name },
        {
          filter: filterPlacement === 'none' ? undefined : { options: ['Mina', 'Jules'] },
          key: 'author',
          label: 'Author',
          value: (item) => item.author,
        },
        {
          align: 'end',
          filter: filterPlacement === 'none' ? undefined : { thresholds: [10, 50, 100] },
          key: 'size',
          label: 'Size',
          render: (item) => item.size + ' KB',
          value: (item) => item.size,
        },
      ]}
      customizeColumns={customizeColumns}
      filterPlacement={filterPlacement === 'none' ? undefined : filterPlacement}
      getId={(item) => item.id}
      items={files}
      label={label}
      onRename={
        editable
          ? (file, name) =>
              setFiles(files.map((item) => (item.id === file.id ? { ...item, name } : item)))
          : undefined
      }
      onReorder={draggable ? setFiles : undefined}
      onSelect={selectable ? setSelected : undefined}
      renderDetail={
        details
          ? (file) => (
              <div className="nkzw-row nkzw-between">
                <strong>{file.name}</strong>
                <Button
                  onClick={() =>
                    setApproved(
                      approved.includes(file.id)
                        ? approved.filter((id) => id !== file.id)
                        : [...approved, file.id],
                    )
                  }
                  tone={approved.includes(file.id) ? 'neutral' : 'success'}
                >
                  {approved.includes(file.id) ? 'Undo approval' : 'Approve'}
                </Button>
              </div>
            )
          : undefined
      }
      selected={selected}
      summary={(items, visible) => {
        const rows = items.length && selectable ? items : visible;
        return rows.length + ' files · ' + rows.reduce((sum, item) => sum + item.size, 0) + ' KB';
      }}
    />
  );
}
