import { ArrowDownIcon } from '@phosphor-icons/react/ArrowDown';
import { ArrowUpIcon } from '@phosphor-icons/react/ArrowUp';
import { DotsSixVerticalIcon } from '@phosphor-icons/react/DotsSixVertical';
import { useRef, useState } from 'react';
import { useMessages } from './locale.js';
import { Popover } from './Panels.js';
import { Button } from './react.js';

export function reordered<T>(items: ReadonlyArray<T>, from: number, to: number) {
  const next = items.slice();
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

export function useReorder<T>(items: ReadonlyArray<T>, move: (from: number, to: number) => void) {
  const m = useMessages();

  const drag = useRef<{ started: boolean; to: number; y: number } | null>(null);
  const [target, setTarget] = useState<{ from: number; to: number } | null>(null);
  const [menu, setMenu] = useState<number>();
  const [message, say] = useState('');
  function cancel() {
    drag.current = null;
    setTarget(null);
  }
  function handle(index: number, name: string, tabIndex?: number, disabled = false) {
    const label = m.move(name);
    function commit(to: number) {
      setMenu(undefined);
      cancel();
      if (index !== to && to >= 0 && to < items.length) {
        move(index, to);
        say(name + ' · ' + (to + 1) + ' / ' + items.length);
      }
    }
    return (
      <Popover
        disabled={disabled}
        label={label}
        onOpenChange={(open) => {
          if (!drag.current?.started) {
            setMenu(open ? index : undefined);
          }
        }}
        open={menu === index}
        trigger={
          <button
            aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown"
            aria-label={label}
            className="nkzw-grid-grip"
            onClickCapture={(event) => {
              if (event.detail > 0 && Math.abs(event.clientY - startY.current) >= 4) {
                event.preventDefault();
                event.stopPropagation();
              }
            }}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                cancel();
                return;
              }
              if (event.altKey && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
                event.preventDefault();
                event.stopPropagation();
                commit(index + (event.key === 'ArrowUp' ? -1 : 1));
              }
            }}
            onPointerCancel={cancel}
            onPointerDown={(event) => {
              if (event.button !== 0 || !event.isPrimary) {
                return;
              }
              drag.current = { started: false, to: index, y: event.clientY };
              event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onPointerDownCapture={(event) => {
              startY.current = event.clientY;
            }}
            onPointerMove={(event) => {
              const current = drag.current;
              if (
                !current ||
                !event.currentTarget.hasPointerCapture(event.pointerId) ||
                (!current.started && Math.abs(current.y - event.clientY) < 4)
              ) {
                return;
              }
              current.started = true;
              const parent = event.currentTarget.closest('[data-nkzw-reorder]')!;
              const rows = Array.from(parent.querySelectorAll(':scope > [data-nkzw-movable]'));
              const to = rows.findIndex(
                (row) => event.clientY < row.getBoundingClientRect().bottom,
              );
              current.to = to < 0 ? items.length - 1 : to;
              setTarget({ from: index, to: current.to });
            }}
            onPointerUp={(event) => {
              const current = drag.current;
              if (current?.started) {
                event.preventDefault();
                commit(current.to);
              } else {
                cancel();
              }
            }}
            tabIndex={tabIndex}
            type="button"
          >
            <DotsSixVerticalIcon aria-hidden size={20} weight="bold" />
          </button>
        }
      >
        <div className="nkzw-row">
          <Button disabled={index === 0} icon={<ArrowUpIcon />} onClick={() => commit(index - 1)}>
            {m.moveUp}
          </Button>
          <Button
            disabled={index === items.length - 1}
            icon={<ArrowDownIcon />}
            onClick={() => commit(index + 1)}
          >
            {m.moveDown}
          </Button>
        </div>
      </Popover>
    );
  }
  const startY = useRef(0);
  function marker(index: number) {
    return target?.from === index
      ? 'moving'
      : target?.to === index
        ? target.from > index
          ? 'before'
          : 'after'
        : undefined;
  }
  return {
    handle,
    live: (
      <span aria-live="polite" className="nkzw-grid-live">
        {message}
      </span>
    ),
    marker,
  };
}
