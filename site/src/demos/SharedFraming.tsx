import { SharedFraming, type Frame } from '@nkzw/design/shared-framing';
import { useState } from 'react';
import { Picture, lake, sun } from '../lake.js';

const [x, y] = sun(lake.time);
const subjects = [
  { height: 0.17, id: 'peak', label: 'Peak', width: 0.1, x: 0.23, y: 0.19 },
  { height: 0.144, id: 'sun', label: 'Sun', width: 0.092, x, y },
  { height: 0.18, id: 'boat', label: 'Boat', width: 0.104, x: 0.695, y: 0.67 },
  { height: 0.1, id: 'birds', label: 'Birds', width: 0.136, x: 0.777, y: 0.17 },
];
export function Demo({
  disabled,
  portrait,
  variant,
}: {
  disabled: boolean;
  portrait: number;
  variant: 'focus' | 'pins';
}) {
  const [frame, setFrame] = useState<Frame>({ x: 0.5, y: 0.5 });
  return (
    <SharedFraming
      aspectRatio={1.6}
      disabled={disabled}
      formats={[
        { aspectRatio: 1.6, label: 'Desktop' },
        { aspectRatio: 1, label: 'Square' },
        { aspectRatio: portrait, label: 'Phone' },
      ]}
      label="Frame the set"
      onChange={setFrame}
      subjects={subjects}
      value={frame}
      variant={variant}
    >
      <Picture art={lake} width={960} />
    </SharedFraming>
  );
}
