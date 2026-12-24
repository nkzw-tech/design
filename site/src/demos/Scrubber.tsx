import { Scrubber } from '@nkzw/design/scrubber';
import { useState } from 'react';
export function Demo(props: {
  disabled: boolean;
  step: number;
  unit: string;
  variant: 'chip' | 'underline' | 'stepper';
}) {
  const [value, setValue] = useState(24);
  return <Scrubber label="Spacing" max={96} min={0} onChange={setValue} value={value} {...props} />;
}
