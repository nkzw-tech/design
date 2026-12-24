import { Pagination, Button } from '@nkzw/design';
import { useState } from 'react';

export function Demo({
  disabled,
  label,
  mode,
}: {
  disabled: boolean;
  label: string;
  mode: 'pages' | 'load-more';
}) {
  const [page, setPage] = useState(1);
  const names = ['Studio', 'Atlas', 'Orbit', 'Prism', 'Canvas', 'Library'];
  return (
    <div className="nkzw-stack" style={{ width: '100%' }}>
      <div style={{ height: 96, overflow: 'auto' }}>
        {names.slice(mode === 'pages' ? (page - 1) * 2 : 0, page * 2).map((name) => (
          <div key={name} style={{ borderBottom: '1px solid var(--nkzw-border)', padding: 8 }}>
            {name}
          </div>
        ))}
      </div>
      {mode === 'pages' ? (
        <Pagination disabled={disabled} label={label} onChange={setPage} page={page} pages={3} />
      ) : (
        <div className="nkzw-row nkzw-between">
          <Button action={() => setPage(page + 1)} disabled={disabled || page === 3}>
            Load more
          </Button>
          <output>{page * 2} of 6</output>
        </div>
      )}
    </div>
  );
}
