import { DataGrid, EmptyState, Search, type SearchQuery } from '@nkzw/design';
import { MagnifyingGlassMinusIcon } from '@phosphor-icons/react/MagnifyingGlassMinus';
import { useState } from 'react';

const changes = [
  { author: 'Mina', lines: 71, status: 'Open', title: 'Align toolbar icons' },
  { author: 'Mina', lines: 133, status: 'Open', title: 'Keep filters on reload' },
  { author: 'Jules', lines: 113, status: 'Open', title: 'Restore keyboard focus' },
  { author: 'Mina', lines: 96, status: 'Open', title: 'Pin recent searches' },
  { author: 'Mina', lines: 164, status: 'Draft', title: 'Reduce chart redraws' },
];
export function Demo({
  applyOn,
  disabled,
  initialFilter,
  label,
}: {
  applyOn: 'change' | 'done';
  disabled: boolean;
  initialFilter: 'status' | 'lines';
  label: string;
}) {
  const [search, setSearch] = useState<SearchQuery>({
    filters:
      initialFilter === 'status'
        ? [{ field: 'status', operator: 'is', value: 'Open' }]
        : [{ field: 'lines', operator: '>', value: 100 }],
    query: '',
  });
  return (
    <div className="nkzw-stack">
      <Search
        applyOn={applyOn}
        disabled={disabled}
        fields={[
          { key: 'author', label: 'Author', options: ['Mina', 'Jules'] },
          { key: 'status', label: 'Status', options: ['Open', 'Draft'] },
          { key: 'lines', label: 'Lines', thresholds: [50, 80, 100] },
        ]}
        label={label}
        onChange={setSearch}
        value={search}
      />
      <DataGrid
        columns={[
          { key: 'title', label: 'Change', value: (row) => row.title },
          { key: 'author', label: 'Author', value: (row) => row.author },
          { key: 'status', label: 'Status', value: (row) => row.status },
          { align: 'end', key: 'lines', label: 'Lines', value: (row) => row.lines },
        ]}
        empty={
          <EmptyState
            icon={<MagnifyingGlassMinusIcon size={28} weight="duotone" />}
            title="No matching changes"
          />
        }
        getId={(row) => row.title}
        items={changes}
        label="Pull requests"
        search={search}
      />
    </div>
  );
}
