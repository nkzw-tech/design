import { Toolbar, Button } from '@nkzw/design';
import { useState } from 'react';

export function Demo({
  align,
  label,
}: {
  align: 'between' | 'start' | 'center' | 'end';
  label: string;
}) {
  const [zoom, setZoom] = useState(100);
  return (
    <Toolbar align={align} label={label}>
      <Button aria-label="Zoom out" disabled={zoom <= 25} onClick={() => setZoom(zoom - 25)}>
        −
      </Button>
      <output>{zoom}%</output>
      <Button aria-label="Zoom in" disabled={zoom >= 200} onClick={() => setZoom(zoom + 25)}>
        +
      </Button>
    </Toolbar>
  );
}
