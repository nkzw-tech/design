import { Toolbar, Button } from '@nkzw/design';
import { useState } from 'react';

export function Demo({ align }: { align: 'between' | 'start' | 'center' | 'end' }) {
  const [zoom, setZoom] = useState(100);
  return (
    <Toolbar align={align} label="Zoom controls">
      <Button aria-label="Zoom out" disabled={zoom <= 25} onClick={() => setZoom(zoom - 25)}>
        −
      </Button>
      <output style={{ fontVariantNumeric: 'tabular-nums', minWidth: '5ch', textAlign: 'center' }}>
        {zoom}%
      </output>
      <Button aria-label="Zoom in" disabled={zoom >= 200} onClick={() => setZoom(zoom + 25)}>
        +
      </Button>
    </Toolbar>
  );
}
