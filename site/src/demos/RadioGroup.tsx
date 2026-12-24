import { RadioGroup } from '@nkzw/design';
import { useState } from 'react';

export function Demo({
  descriptions,
  disabled,
  label,
}: {
  descriptions: boolean;
  disabled: boolean;
  label: string;
}) {
  const options = [
    { label: 'Everyone', value: 'all' },
    { label: 'Team', value: 'team' },
    { label: 'Only me', value: 'me' },
  ];
  const [value, setValue] = useState('team');
  return (
    <RadioGroup
      disabled={disabled}
      label={label}
      onChange={setValue}
      options={options.map((item, i) => ({
        ...item,
        description: descriptions
          ? ['Anyone with the link', 'Workspace members', 'Private'][i]
          : undefined,
      }))}
      value={value}
    />
  );
}
