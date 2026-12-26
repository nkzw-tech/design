import { CardStack } from '@nkzw/design/card-stack';
import { useState } from 'react';
import { prints } from '../prints.js';

export function Demo({
  arrangement,
  controls,
  initialIndex = 3,
  rowPreview,
}: {
  arrangement: 'fan' | 'deck' | 'row';
  controls: boolean;
  initialIndex?: number;
  rowPreview?: boolean;
}) {
  const [index, setIndex] = useState(initialIndex);
  return (
    <CardStack
      arrangement={arrangement}
      controls={controls}
      getLabel={(print) => print.title}
      items={prints}
      label="Landscape prints"
      onChange={setIndex}
      renderItem={(print) => (
        <img
          alt=""
          src={print.src}
          style={{
            background: '#fffbef',
            boxShadow: '0 1px 3px #27150330, 0 6px 14px #27150324',
            boxSizing: 'border-box',
            display: 'block',
            height: '100%',
            objectFit: 'cover',
            padding: '5% 5% 10%',
            width: '100%',
          }}
        />
      )}
      rowPreview={rowPreview}
      value={index}
    />
  );
}
