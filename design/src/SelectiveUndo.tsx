import { ArrowClockwiseIcon } from '@phosphor-icons/react/ArrowClockwise';
import { ArrowCounterClockwiseIcon } from '@phosphor-icons/react/ArrowCounterClockwise';
import { EyeIcon } from '@phosphor-icons/react/Eye';
import { useState, type ReactNode } from 'react';
import { useMessages } from './locale.js';
import { Button } from './react.js';
import { useSelection } from './useAction.js';
import type { Point, Selection } from './useDragSelection.js';
import '#styles/tokens';
import '#styles/selective-undo';

export type UndoEdit = {
  id: string;
  label: string;
  position?: Point;
  preview?: ReactNode;
  undoLabel: string;
};
export type SelectiveUndoProps = Selection<ReadonlyArray<string>> & {
  children: (undone: ReadonlyArray<string>) => ReactNode;
  edits: ReadonlyArray<UndoEdit>;
  label: string;
  variant?: 'map' | 'stack';
};
export function SelectiveUndo({
  action,
  children,
  disabled,
  edits,
  label,
  onChange,
  value,
  variant = 'map',
}: SelectiveUndoProps) {
  const m = useMessages();

  const { pending, select, value: undone } = useSelection(value, action, onChange);
  const [preview, setPreview] = useState<string>();
  const [compare, setCompare] = useState(false);
  const locked = pending || disabled;
  const ids = edits.map((edit) => edit.id);
  const count = ids.filter((id) => !undone.includes(id)).length;
  const map = variant === 'map' && edits.every((edit) => edit.position);
  const toggle = (id: string) =>
    undone.includes(id) ? undone.filter((v) => v !== id) : [...undone, id];
  const displayed = compare
    ? ids
    : preview && !locked && ids.includes(preview)
      ? toggle(preview)
      : undone;
  const controls = edits.map(({ id, label, position, preview: thumbnail, undoLabel }) => {
    const off = undone.includes(id);
    return (
      <button
        className="nkzw-undo-edit"
        data-undone={off}
        disabled={locked}
        key={id}
        onClick={() => {
          setCompare(false);
          setPreview(undefined);
          select(toggle(id));
        }}
        onPointerEnter={(event) => {
          if (event.pointerType === 'mouse') {
            setPreview(id);
          }
        }}
        onPointerLeave={() => setPreview(undefined)}
        style={
          map && position
            ? { left: position.x * 100 + '%', top: position.y * 100 + '%' }
            : undefined
        }
        type="button"
      >
        {!map && thumbnail && (
          <span aria-hidden className="nkzw-undo-thumbnail">
            {thumbnail}
          </span>
        )}
        <span className="nkzw-undo-label">
          <span aria-hidden={off}>{undoLabel}</span>
          <span aria-hidden={!off}>{label}</span>
        </span>
        {off ? <ArrowClockwiseIcon aria-hidden /> : <ArrowCounterClockwiseIcon aria-hidden />}
      </button>
    );
  });
  return (
    <div
      aria-busy={pending || undefined}
      aria-label={label}
      className="nkzw-selective-undo"
      role="group"
    >
      <div className="nkzw-undo-line">
        <strong>{label}</strong>
        <Button
          aria-pressed={compare}
          disabled={locked}
          icon={<EyeIcon />}
          onClick={() => {
            setCompare(!compare);
            setPreview(undefined);
          }}
        >
          {m.showOriginal}
        </Button>
      </div>
      <div className="nkzw-undo-work" data-variant={map ? 'map' : 'stack'}>
        <div className="nkzw-undo-scene">
          {children(displayed)}
          {map && !compare && controls}
        </div>
        {!map && <div className="nkzw-undo-list">{controls}</div>}
      </div>
      <div className="nkzw-undo-line">
        <span role="status">
          {compare
            ? m.original
            : preview && !locked
              ? m.previewChange
              : m.editsApplied(String(count), String(edits.length))}
        </span>
        <Button
          disabled={locked || (!undone.length && !compare)}
          onClick={() => {
            setCompare(false);
            setPreview(undefined);
            if (undone.length) {
              select([]);
            }
          }}
          variant="quiet"
        >
          {m.restoreEdits}
        </Button>
      </div>
    </div>
  );
}
