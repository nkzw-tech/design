import { Button } from '@nkzw/design';
import { AnimatedNumber } from '@nkzw/design/animated-number';
import { useState } from 'react';
const price = (n: number) => '€' + Math.round(n).toLocaleString('en-US');
export function Demo({
  duration,
  variant,
}: {
  duration: 'auto' | number;
  variant: 'slide' | 'count' | 'fade';
}) {
  const [value, setValue] = useState(960);
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'center' }}>
      <strong
        style={{ fontSize: 36, letterSpacing: '-0.06em', minWidth: '7ch', textAlign: 'center' }}
      >
        <AnimatedNumber
          duration={duration === 'auto' ? undefined : duration}
          format={price}
          value={value}
          variant={variant}
        />
      </strong>
      <Button onClick={() => setValue(value === 960 ? 1440 : 960)}>Change total</Button>
    </div>
  );
}
