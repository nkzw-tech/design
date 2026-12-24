import { useRef, useState, type ChangeEvent, type PointerEvent } from 'react';
import { useSelection, type Action } from './useAction.js';

export type Selection<T> = { disabled?: boolean; value: T } & (
  | { action: Action<T>; onChange?: never }
  | { action?: never; onChange: (next: T) => void }
);
export type Point = { x: number; y: number };
export const clamp = (n: number, min = 0, max = 1) => Math.max(min, Math.min(max, n));

// A synchronous owner sees each sample. An action only receives the final value.
export function useDragSelection<T>({ action, disabled, onChange, value }: Selection<T>) {
  const selection = useSelection(value, action, onChange);
  const [preview, setPreview] = useState<T>();
  const active = useRef<{ id: number; next: T } | null>(null);
  const locked = !!disabled || selection.pending;
  function select(next: T) {
    if (!locked) {
      selection.select(next);
    }
  }
  function finish(event: PointerEvent<HTMLElement>) {
    if (active.current?.id !== event.pointerId) {
      return;
    }
    const { next } = active.current;
    active.current = null;
    setPreview(undefined);
    if (action && event.type === 'pointerup' && next !== value) {
      select(next);
    }
  }
  // Native range inputs retain their own keyboard and pointer geometry.
  function range(read: (amount: number) => T) {
    return {
      onChange(event: ChangeEvent<HTMLInputElement>) {
        const next = read(event.target.valueAsNumber);
        if (action && active.current) {
          active.current.next = next;
          setPreview(() => next);
        } else {
          select(next);
        }
      },
      onLostPointerCapture: finish,
      onPointerCancel: finish,
      onPointerDown(event: PointerEvent<HTMLInputElement>) {
        if (action && !locked && event.isPrimary && event.button === 0 && !active.current) {
          // WebKit needs native pointer capture for range inputs.
          active.current = { id: event.pointerId, next: value };
        }
      },
      onPointerUp: finish,
    };
  }
  function drag(read: (point: Point) => T) {
    function sample(event: PointerEvent<HTMLElement>) {
      const { height, left, top, width } = event.currentTarget.getBoundingClientRect();
      const next = read({
        x: clamp((event.clientX - left) / width),
        y: clamp((event.clientY - top) / height),
      });
      active.current = { id: event.pointerId, next };
      if (action) {
        setPreview(() => next);
      } else {
        select(next);
      }
    }
    return {
      onLostPointerCapture: finish,
      onPointerCancel: finish,
      onPointerDown(event: PointerEvent<HTMLElement>) {
        if (locked || !event.isPrimary || event.button !== 0 || active.current) {
          return;
        }
        event.currentTarget.setPointerCapture(event.pointerId);
        event.currentTarget.focus({ preventScroll: true });
        sample(event);
      },
      onPointerMove(event: PointerEvent<HTMLElement>) {
        if (!locked && active.current?.id === event.pointerId) {
          sample(event);
        }
      },
      onPointerUp: finish,
    };
  }
  return {
    drag,
    locked,
    pending: selection.pending,
    range,
    select,
    value: preview ?? selection.value,
  };
}
