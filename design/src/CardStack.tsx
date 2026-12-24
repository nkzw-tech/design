import { CaretLeftIcon } from '@phosphor-icons/react/CaretLeft';
import { CaretRightIcon } from '@phosphor-icons/react/CaretRight';
import { useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useSelection, type Action } from './useAction.js';
import '#styles/tokens';
import '#styles/card-stack';

export type CardStackProps<T> = {
  arrangement?: 'fan' | 'deck' | 'row';
  aspectRatio?: number;
  controls?: boolean;
  getLabel: (item: T, index: number) => string;
  items: ReadonlyArray<T>;
  label: string;
  renderItem: (item: T, index: number) => ReactNode;
  rowPreview?: boolean;
  value: number;
} & (
  | { action: Action<number>; onChange?: never }
  | { action?: never; onChange: (index: number) => void }
);

export function CardStack<T>({
  action,
  arrangement = 'fan',
  aspectRatio = 0.82,
  controls = true,
  getLabel,
  items,
  label,
  onChange,
  renderItem,
  rowPreview = true,
  value,
}: CardStackProps<T>) {
  const { pending, select, value: active } = useSelection(value, action, onChange);
  const [preview, setPreview] = useState<number>();
  const drag = useRef<{
    id: number;
    index: number;
    moved: boolean;
    start: number;
    target: number;
    x: number;
  } | null>(null);
  const count = items.length;
  if (!count) {
    return null;
  }
  const clamp = (n: number) => Math.min(count - 1, Math.max(0, Math.round(n)));
  const current = clamp(preview ?? active);
  function choose(i: number) {
    if (!pending && i !== active) {
      select(i);
    }
  }

  const deck = arrangement === 'deck';
  const visible = Math.min(7, count);
  const start = Math.max(0, Math.min(current - 3, count - visible));
  const size = deck
    ? 42
    : arrangement === 'row'
      ? Math.min(36, 84 / visible)
      : Math.min(38, Math.max(25, 85 / visible));
  return (
    <div
      aria-busy={pending || undefined}
      aria-label={label}
      className="nkzw-card-stack"
      data-arrangement={arrangement}
      role="group"
      style={
        { '--nkzw-stack-ratio': aspectRatio, '--nkzw-stack-width': size + 'cqw' } as CSSProperties
      }
    >
      {arrangement === 'row' && rowPreview && (
        <div className="nkzw-stack-preview" inert>
          {renderItem(items[current], current)}
        </div>
      )}
      <div
        aria-label={label}
        aria-valuemax={count}
        aria-valuemin={1}
        aria-valuenow={current + 1}
        aria-valuetext={getLabel(items[current], current)}
        className="nkzw-stack-track"
        data-dragging={preview != null || undefined}
        onKeyDown={(e) => {
          const direction = e.currentTarget.matches(':dir(rtl)') ? -1 : 1;
          const steps = {
            ArrowDown: -1,
            ArrowLeft: -direction,
            ArrowRight: direction,
            ArrowUp: 1,
          };
          if (Object.hasOwn(steps, e.key)) {
            e.preventDefault();
            choose(clamp(current + steps[e.key as keyof typeof steps]));
          } else if (e.key === 'Home' || e.key === 'End') {
            e.preventDefault();
            choose(e.key === 'End' ? count - 1 : 0);
          }
        }}
        onLostPointerCapture={() => {
          drag.current = null;
          setPreview(undefined);
        }}
        onPointerDown={(e) => {
          if (pending || !e.isPrimary || e.button !== 0) {
            return;
          }
          e.currentTarget.setPointerCapture(e.pointerId);
          const target = (e.target as Element).closest<HTMLElement>('[data-nkzw-index]')?.dataset
            .nkzwIndex;
          drag.current = {
            id: e.pointerId,
            index: current,
            moved: false,
            start: current,
            target: target === undefined ? current : Number(target),
            x: e.clientX,
          };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || d.id !== e.pointerId) {
            return;
          }
          const dx = e.clientX - d.x;
          if (!d.moved && Math.abs(dx) < 5) {
            return;
          }
          d.moved = true;
          const interval = Math.max(24, Math.min(85, e.currentTarget.clientWidth / visible));
          const next = clamp(
            d.start - Math.round(dx / interval) * (e.currentTarget.matches(':dir(rtl)') ? -1 : 1),
          );
          d.index = next;
          setPreview(next);
        }}
        onPointerUp={(e) => {
          const d = drag.current;
          if (!d || d.id !== e.pointerId) {
            return;
          }
          choose(clamp(d.moved ? d.index : d.target));
          drag.current = null;
          setPreview(undefined);
        }}
        role="slider"
        tabIndex={0}
      >
        {items.slice(start, start + visible).map((item, i) => {
          const index = start + i;
          const distance = index - current;
          const slot = i - (visible - 1) / 2;
          const fan = arrangement === 'fan';
          const angle =
            distance === 0
              ? 0
              : deck
                ? Math.sign(distance) * Math.min(Math.abs(distance), 3) * 4
                : fan
                  ? slot * 5
                  : 0;
          const spread =
            visible === 1 ? 0 : (fan ? Math.min(65, 90 - size) : 86 - size) / (visible - 1);
          const x = deck
            ? Math.sign(distance) * Math.min(3, Math.abs(distance)) * 5
            : slot * spread;
          const y = distance === 0 ? -52 : deck ? -48 : fan ? -38 + Math.abs(slot) * 2 : -42;
          const scale = distance === 0 ? 1 : deck ? 0.94 : fan ? 0.89 : 0.84;
          // Offsets use the card width, which changes between arrangements.
          // Only spring between positions in the same arrangement.
          return (
            <div
              className="nkzw-stack-item"
              data-nkzw-index={index}
              data-selected={distance === 0 || undefined}
              key={arrangement + index}
              style={
                {
                  // Keep the transform relative to the card so resizing never starts a spring.
                  '--nkzw-stack-x': (x * 100) / size + '%',
                  transform:
                    'translate(calc(-50% + var(--nkzw-stack-direction) * var(--nkzw-stack-x)), ' +
                    y +
                    '%) rotate(calc(var(--nkzw-stack-direction) * ' +
                    angle +
                    'deg)) scale(' +
                    scale +
                    ')',
                  zIndex: visible - Math.abs(distance),
                } as CSSProperties
              }
            >
              <div inert>{renderItem(item, index)}</div>
            </div>
          );
        })}
      </div>
      {controls && (
        <div className="nkzw-stack-nav">
          <button
            aria-label="Previous item"
            disabled={pending || count === 1}
            onClick={() => choose((current + count - 1) % count)}
            type="button"
          >
            <CaretLeftIcon aria-hidden />
          </button>
          <span aria-live="polite">{getLabel(items[current], current)}</span>
          <button
            aria-label="Next item"
            disabled={pending || count === 1}
            onClick={() => choose((current + 1) % count)}
            type="button"
          >
            <CaretRightIcon aria-hidden />
          </button>
        </div>
      )}
    </div>
  );
}
