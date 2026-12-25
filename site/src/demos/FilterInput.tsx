import { FilterInput, type FilterToken } from '@nkzw/design';
import { useState } from 'react';
export function Demo({
  disabled,
  iconOnly,
  label,
}: {
  disabled: boolean;
  iconOnly: boolean;
  label: string;
}) {
  const [value, setValue] = useState<FilterToken | null>(null);
  return (
    <FilterInput
      disabled={disabled}
      field={{ key: 'status', label, options: ['Open', 'Draft', 'Merged'] }}
      iconOnly={iconOnly}
      onChange={setValue}
      value={value}
    />
  );
}
