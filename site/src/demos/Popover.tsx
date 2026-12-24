import { Popover, Checkbox } from '@nkzw/design';
import { useState } from 'react';

export function Demo({
  align,
  disabled,
  label,
  side,
  title,
}: {
  align: 'start' | 'center' | 'end';
  disabled: boolean;
  label: string;
  side: 'bottom' | 'top' | 'left' | 'right';
  title: string;
}) {
  const [mine, setMine] = useState(false);
  const [archived, setArchived] = useState(false);
  return (
    <Popover align={align} disabled={disabled} label={label} side={side} title={title}>
      <Checkbox checked={mine} label="Owned by me" onChange={setMine} />
      <Checkbox checked={archived} label="Include archived" onChange={setArchived} />
    </Popover>
  );
}
