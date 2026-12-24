import { Slider } from '@nkzw/design';
import { useState } from 'react';

export function Demo({
  disabled,
  inline,
  label,
  numberField,
  step,
}: {
  disabled: boolean;
  inline: boolean;
  label: string;
  numberField: boolean;
  step: 4 | 1 | 8;
}) {
  const [value, setValue] = useState(16);
  return (
    <Slider
      disabled={disabled}
      inline={inline}
      label={label}
      max={48}
      min={0}
      numberField={numberField}
      onChange={setValue}
      step={step}
      unit="px"
      value={value}
    />
  );
}
