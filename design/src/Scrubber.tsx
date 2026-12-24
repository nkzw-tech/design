import { ArrowsHorizontalIcon } from '@phosphor-icons/react/ArrowsHorizontal';
import { useRef, useState } from 'react';
import { NumberInput } from './NumberInput.js';
import { useSelection, type Action } from './useAction.js';
import '#styles/tokens';
import '#styles/scrubber';

export type ScrubberProps = {
  disabled?: boolean;
  label: string;
  max?: number;
  min?: number;
  pixelsPerStep?: number;
  prefix?: string;
  step?: number;
  unit?: string;
  value: number;
  variant?: 'chip' | 'underline' | 'stepper';
} & (
  | { action: Action<number>; onChange?: never }
  | { action?: never; onChange: (value: number) => void }
);

export function Scrubber({
  action,
  disabled,
  label,
  max = 100,
  min = 0,
  onChange,
  pixelsPerStep = 6,
  prefix = '',
  step = 1,
  unit = '',
  value,
  variant = 'chip',
}: ScrubberProps) {
  const { pending, select, value: current } = useSelection(value, action, onChange);
  const drag = useRef<{
    id: number;
    moved: boolean;
    next: number;
    start: number;
    x: number;
  } | null>(null);
  const [preview, setPreview] = useState<number>();
  const [draft, setDraft] = useState<string>();
  const locked = disabled || pending;
  const shown = preview ?? current;

  const invalidated = useRef(false);
  const clamp = (n: number) =>
    Math.max(
      min,
      Math.min(max, Number((min + Math.round((n - min) / step) * step).toPrecision(14))),
    );
  function commit(n: number) {
    const next = clamp(n);
    if (!locked && Number.isFinite(next) && next !== current) {
      select(next);
    }
  }
  function edit() {
    if (locked) {
      return;
    }
    invalidated.current = false;
    setDraft(String(current));
  }
  function finish(input: HTMLInputElement) {
    if (!invalidated.current && input.validity.valid && draft) {
      commit(Number(draft.replace(',', '.')));
    }
    setDraft(undefined);
  }
  const handle = useRef<HTMLSpanElement>(null);
  const text = (n: number) => prefix + n + unit;
  const adjust = (by: number) => (
    <button
      aria-label={(by < 0 ? 'Decrease ' : 'Increase ') + label}
      className="nkzw-adjust"
      disabled={locked || (by < 0 ? shown <= min : shown >= max)}
      onClick={() => commit(shown + by * step)}
      type="button"
    >
      {by < 0 ? '−' : '+'}
    </button>
  );
  return (
    <span
      aria-busy={pending || undefined}
      className="nkzw-scrubber"
      data-disabled={locked || undefined}
      data-variant={variant}
    >
      {variant === 'stepper' && adjust(-1)}
      <span className="nkzw-scrub-area">
        <span aria-hidden className="nkzw-reserve">
          {text(min)}
        </span>
        <span aria-hidden className="nkzw-reserve">
          {text(max)}
        </span>
        <span
          aria-disabled={locked}
          aria-label={label}
          aria-valuemax={max}
          aria-valuemin={min}
          aria-valuenow={shown}
          aria-valuetext={text(shown)}
          className="nkzw-scrub-handle"
          hidden={draft != null}
          onKeyDown={(e) => {
            const amounts = {
              ArrowDown: -1,
              ArrowLeft: -1,
              ArrowRight: 1,
              ArrowUp: 1,
              PageDown: -10,
              PageUp: 10,
            };
            if (locked) {
              return;
            }
            if (Object.hasOwn(amounts, e.key)) {
              e.preventDefault();
              commit(current + amounts[e.key as keyof typeof amounts] * step);
            } else if (e.key === 'Home' || e.key === 'End') {
              e.preventDefault();
              commit(e.key === 'Home' ? min : max);
            } else if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              edit();
            }
          }}
          onLostPointerCapture={() => {
            drag.current = null;
            setPreview(undefined);
          }}
          onPointerDown={(e) => {
            if (locked || !e.isPrimary || e.button !== 0) {
              return;
            }
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = {
              id: e.pointerId,
              moved: false,
              next: current,
              start: current,
              x: e.clientX,
            };
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d || d.id !== e.pointerId || locked) {
              return;
            }
            const diff = e.clientX - d.x;
            if (!d.moved && Math.abs(diff) < 3) {
              return;
            }
            d.moved = true;
            const next = clamp(d.start + Math.round(diff / Math.max(1, pixelsPerStep)) * step);
            if (next === d.next) {
              return;
            }
            d.next = next;
            if (action) {
              setPreview(next);
            } else {
              onChange?.(next);
            }
          }}
          onPointerUp={(e) => {
            const d = drag.current;
            if (!d || d.id !== e.pointerId) {
              return;
            }
            drag.current = null;
            setPreview(undefined);
            if (!d.moved) {
              edit();
            } else if (action) {
              commit(d.next);
            }
          }}
          ref={handle}
          role="spinbutton"
          tabIndex={locked || draft != null ? -1 : 0}
        >
          {variant === 'chip' && <ArrowsHorizontalIcon aria-hidden size="0.9em" />}
          {text(shown)}
        </span>
        {draft != null && (
          <NumberInput
            aria-label={label}
            autoFocus
            decimal
            onBlur={(event) => finish(event.currentTarget)}
            onChange={(e) => setDraft(e.target.value)}
            onFocus={(event) => event.currentTarget.select()}
            onKeyDown={(e) => {
              if (e.key === 'Escape' || e.key === 'Enter') {
                e.preventDefault();
                e.stopPropagation();
                invalidated.current = e.key === 'Escape';
                e.currentTarget.blur();
                requestAnimationFrame(() => handle.current?.focus());
              }
            }}
            signed={min < 0}
            value={draft}
          />
        )}
      </span>
      {variant === 'stepper' && adjust(1)}
    </span>
  );
}
