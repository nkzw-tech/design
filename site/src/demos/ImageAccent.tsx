import { Button } from '@nkzw/design';
import { ImageAccent } from '@nkzw/design/image-accent';
import { useState } from 'react';
import { prints } from '../prints.js';
export function Demo({
  initialIndex = 1,
  strategy,
}: {
  initialIndex?: number;
  strategy: 'dominant' | 'vibrant' | 'center';
}) {
  const [index, setIndex] = useState(initialIndex);
  const print = prints[index];
  return (
    <ImageAccent src={print.src} strategy={strategy}>
      {(accent) => (
        <div
          data-nkzw-accent={accent}
          style={{
            background: 'var(--nkzw-selected)',
            borderRadius: 'var(--nkzw-panel-radius)',
            display: 'grid',
            gap: 12,
            justifyItems: 'center',
            maxWidth: '100%',
            padding: 16,
            width: 180,
          }}
        >
          <img alt={print.title} height={120} src={print.src} width={100} />
          <strong style={{ color: 'var(--nkzw-accent)' }}>{accent}</strong>
          <Button onClick={() => setIndex((index + 1) % prints.length)}>Next print</Button>
        </div>
      )}
    </ImageAccent>
  );
}
