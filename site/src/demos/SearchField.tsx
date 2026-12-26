import { SearchField } from '@nkzw/design';
import { useState } from 'react';

export function Demo({
  disabled,
  icon,
  label,
  people = false,
}: {
  disabled: boolean;
  icon: boolean;
  label: string;
  people?: boolean;
}) {
  const [query, setQuery] = useState('');
  const matches = (
    people ? ['Mina Park', 'Alex Ito', 'Hana Lee'] : ['Apollo', 'Studio', 'Atlas']
  ).filter((name) => name.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <div className="nkzw-stack" style={{ width: '100%' }}>
      <SearchField
        disabled={disabled}
        icon={icon}
        label={label}
        onChange={setQuery}
        value={query}
      />
      <div style={{ height: 116, overflow: 'auto' }}>
        {matches.map((name) => (
          <div
            key={name}
            style={{ borderBottom: '1px solid var(--nkzw-border)', padding: '8px 12px' }}
          >
            {name}
          </div>
        ))}
        {!matches.length && (
          <span className="nkzw-hint" role="status">
            {people ? 'No matching reviewers' : 'No matching projects'}
          </span>
        )}
      </div>
    </div>
  );
}
