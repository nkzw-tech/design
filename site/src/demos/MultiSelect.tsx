import { MultiSelect } from '@nkzw/design';
import { useState } from 'react';

export function Demo({
  clearLabel,
  disabled,
  label,
  searchable,
}: {
  clearLabel: string;
  disabled: boolean;
  label: string;
  searchable: boolean;
}) {
  const options = ['Studio', 'Atlas', 'Orbit'].map((value) => ({ label: value, value }));
  const [selected, setSelected] = useState(['Studio', 'Orbit']);
  return (
    <MultiSelect
      clearLabel={clearLabel}
      disabled={disabled}
      label={label}
      onChange={setSelected}
      options={options}
      searchable={searchable}
      value={selected}
    />
  );
}
