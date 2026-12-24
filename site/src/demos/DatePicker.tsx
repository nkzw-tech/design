import { DatePicker } from '@nkzw/design';
import { useState } from 'react';

export function Demo({
  disabled,
  label,
  range,
}: {
  disabled: boolean;
  label: string;
  range: boolean;
}) {
  const [from, setFrom] = useState('2026-04-12');
  const [until, setUntil] = useState('2026-04-19');
  return (
    <DatePicker
      disabled={disabled}
      end={until}
      label={label}
      onChange={setFrom}
      onEndChange={range ? setUntil : undefined}
      value={from}
    />
  );
}
