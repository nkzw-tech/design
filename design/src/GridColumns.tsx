import { ColumnsIcon } from '@phosphor-icons/react/Columns';
import { MinusIcon } from '@phosphor-icons/react/Minus';
import { PlusIcon } from '@phosphor-icons/react/Plus';
import { useRef } from 'react';
import { Checkbox } from './Forms.js';
import { useMessages } from './locale.js';
import { Popover } from './Panels.js';
import { Button } from './react.js';
import { reordered, useReorder } from './Reorder.js';

export function ColumnWidth({
  label,
  setWidth,
  width,
}: {
  label: string;
  setWidth: (width: number) => void;
  width: number;
}) {
  const start = useRef(0);
  return (
    <span
      aria-label={label}
      aria-orientation="vertical"
      aria-valuemax={640}
      aria-valuemin={120}
      aria-valuenow={width}
      className="nkzw-grid-resize"
      onKeyDown={(event) => {
        if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
          event.preventDefault();
          event.stopPropagation();
          setWidth(width + (event.key === 'ArrowRight' ? 16 : -16));
        }
      }}
      onPointerDown={(event) => {
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        start.current = event.clientX - width;
      }}
      onPointerMove={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
          setWidth(event.clientX - start.current);
        }
      }}
      role="separator"
      tabIndex={0}
    />
  );
}

export function GridColumns({
  columns,
  hidden,
  onChange,
  onReset,
  onToggle,
  setWidth,
  width,
}: {
  columns: ReadonlyArray<{ key: string; label: string }>;
  hidden: ReadonlyArray<string>;
  onChange: (keys: Array<string>) => void;
  onReset: () => void;
  onToggle: (key: string, show: boolean) => void;
  setWidth: (width: number) => void;
  width: number;
}) {
  const m = useMessages();

  const fields = columns.slice(1);
  const moves = useReorder(fields, (from, to) =>
    onChange(reordered(fields, from, to).map((f) => f.key)),
  );
  return (
    <Popover align="end" icon={<ColumnsIcon />} label={m.columns}>
      <div className="nkzw-grid-columns nkzw-stack" data-nkzw-reorder="">
        <div className="nkzw-row nkzw-between">
          <strong>{m.columns}</strong>
          <Button onClick={onReset} size="small" variant="quiet">
            {m.reset}
          </Button>
        </div>
        {fields.map((field, index) => (
          <div
            className="nkzw-row"
            data-move={moves.marker(index)}
            data-nkzw-movable=""
            key={field.key}
          >
            {fields.length > 1 && moves.handle(index, field.label)}
            <Checkbox
              checked={!hidden.includes(field.key)}
              label={field.label}
              onChange={(checked) => onToggle(field.key, checked)}
            />
          </div>
        ))}
        {moves.live}
        <div className="nkzw-row nkzw-between">
          {m.columnWidth(columns[0].label)}
          <div className="nkzw-row">
            <Button
              disabled={width <= 120}
              icon={<MinusIcon />}
              iconOnly
              onClick={() => setWidth(width - 16)}
              size="small"
            >
              {m.narrower}
            </Button>
            {width}
            <Button
              disabled={width >= 640}
              icon={<PlusIcon />}
              iconOnly
              onClick={() => setWidth(width + 16)}
              size="small"
            >
              {m.wider}
            </Button>
          </div>
        </div>
      </div>
    </Popover>
  );
}
