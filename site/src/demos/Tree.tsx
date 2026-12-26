import { Tree } from '@nkzw/design';
import { useState } from 'react';

export function Demo({
  counts,
  expanded,
  rootLabel,
  selectBranches,
}: {
  counts: boolean;
  expanded: boolean;
  rootLabel: string;
  selectBranches?: boolean;
}) {
  const [folder, setFolder] = useState('root');
  return (
    <Tree
      defaultExpanded={expanded ? ['root', 'assets'] : []}
      items={[
        {
          children: [
            {
              children: [{ id: 'icons', label: 'Icons' }],
              detail: counts ? 5 : null,
              id: 'assets',
              label: 'Assets',
            },
            { detail: counts ? 3 : null, id: 'source', label: 'Source' },
          ],
          detail: counts ? 8 : null,
          id: 'root',
          label: rootLabel,
        },
      ]}
      key={String(expanded)}
      label="Folders"
      onChange={setFolder}
      selectBranches={selectBranches}
      value={folder}
    />
  );
}
