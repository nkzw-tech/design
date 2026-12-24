import { SelectiveUndo } from '@nkzw/design/selective-undo';
import { useState } from 'react';
import { Picture, lake } from '../lake.js';

const changes = [
  { id: 'blue', label: 'Cool colors', position: { x: 0.4, y: 0.14 }, undoLabel: 'Warm colors' },
  { id: 'boat', label: 'Remove boat', position: { x: 0.68, y: 0.84 }, undoLabel: 'Restore boat' },
  { id: 'mist', label: 'Add mist', position: { x: 0.26, y: 0.41 }, undoLabel: 'Clear mist' },
  { id: 'birds', label: 'Add birds', position: { x: 0.76, y: 0.27 }, undoLabel: 'Hide birds' },
];
function retouch(undone: ReadonlyArray<string>) {
  return {
    ...lake,
    birds: !undone.includes('birds'),
    blue: !undone.includes('blue'),
    boat: undone.includes('boat'),
    mist: !undone.includes('mist'),
  };
}
export function Demo({ disabled, variant }: { disabled: boolean; variant: 'map' | 'stack' }) {
  const [value, update] = useState<ReadonlyArray<string>>([]);
  const edits = changes.map((edit) => {
    const next = value.includes(edit.id)
      ? value.filter((id) => id !== edit.id)
      : [...value, edit.id];
    return { ...edit, preview: <Picture art={retouch(next)} width={176} /> };
  });
  return (
    <SelectiveUndo
      disabled={disabled}
      edits={edits}
      label="Retouch"
      onChange={update}
      value={value}
      variant={variant}
    >
      {(undone) => <Picture art={retouch(undone)} />}
    </SelectiveUndo>
  );
}
