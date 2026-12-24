import { ArrowsHorizontalIcon } from '@phosphor-icons/react/ArrowsHorizontal';
import type { ReactNode } from 'react';
import { clamp, useDragSelection, type Point, type Selection } from './useDragSelection.js';
import '#styles/tokens';
import '#styles/direct-manipulation';

export type DirectManipulationProps = Selection<number> & {
  children: (value: number) => ReactNode;
  format?: (value: number) => string;
  label: string;
  max?: number;
  min?: number;
  position?: (value: number) => Point;
  step?: number;
  thumbnail?: (value: number) => ReactNode;
  variant?: 'handle' | 'filmstrip';
};

export function DirectManipulation(props: DirectManipulationProps) {
  const {
    children,
    format = String,
    label,
    max = 100,
    min = 0,
    position,
    step = 1,
    thumbnail,
    variant = 'handle',
  } = props;
  const { drag, locked, pending, select, value } = useDragSelection(props);
  const range = max - min;
  if (!(range > 0 && step > 0 && [value, min, max, step].every(Number.isFinite))) {
    return null;
  }
  const snap = (v: number) =>
    v >= max
      ? max
      : clamp(Number((min + Math.round((v - min) / step) * step).toPrecision(14)), min, max);
  const at = snap(value);
  const progress = (at - min) / range;
  const fromX = ({ x }: Point) => snap(min + x * range);
  const point = (n: number) => position?.(n) ?? { x: 0.08 + (0.84 * (n - min)) / range, y: 0.5 };
  const handle = point(at);
  const film = variant === 'filmstrip';
  const segments = Math.min(80, Math.ceil(range / step));
  const path = Array.from({ length: segments + 1 }, (_, i) =>
    point(snap(min + (range * i) / segments)),
  );
  // Project onto the nearest segment so a curved or vertical path works as well as a horizontal one.
  function project({ x, y }: Point) {
    let best = Infinity;
    let next = at;
    for (let i = 0; i < segments; i++) {
      const a = path[i],
        b = path[i + 1];
      const dx = b.x - a.x,
        dy = b.y - a.y;
      const t = clamp(((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1));
      const distance = (a.x + t * dx - x) ** 2 + (a.y + t * dy - y) ** 2;
      if (distance < best) {
        best = distance;
        next = snap(min + (range * (i + t)) / segments);
      }
    }
    return next;
  }
  const slider = {
    'aria-disabled': locked,
    'aria-label': label,
    'aria-valuemax': max,
    'aria-valuemin': min,
    'aria-valuenow': at,
    'aria-valuetext': format(at),
    onKeyDown(event: React.KeyboardEvent) {
      const d = step * (event.shiftKey ? 10 : 1);
      const keys = {
        ArrowDown: at - d,
        ArrowLeft: at - d,
        ArrowRight: at + d,
        ArrowUp: at + d,
        End: max,
        Home: min,
        PageDown: at - 10 * step,
        PageUp: at + 10 * step,
      };
      if (Object.hasOwn(keys, event.key)) {
        event.preventDefault();
        select(snap(keys[event.key as keyof typeof keys]));
      }
    },
    role: 'slider',
    tabIndex: locked ? -1 : 0,
  };
  const ticks = Math.min(4, segments);
  const frames = Math.min(8, segments + 1);
  return (
    <div aria-busy={pending || undefined} className="nkzw-direct-manipulation">
      <div className="nkzw-direct-scene" {...(film ? {} : { ...slider, ...drag(project) })}>
        {children(at)}
        {!film && (
          <>
            <svg
              aria-hidden
              className="nkzw-direct-path"
              preserveAspectRatio="none"
              viewBox="0 0 100 100"
            >
              <polyline
                fill="none"
                points={path.map((p) => p.x * 100 + ',' + p.y * 100).join(' ')}
                stroke="white"
                strokeDasharray=".64 1.2"
                strokeWidth=".32"
              />
            </svg>
            <span
              aria-hidden
              className="nkzw-direct-handle nkzw-round"
              style={{ left: 100 * handle.x + '%', top: 100 * handle.y + '%' }}
            >
              <ArrowsHorizontalIcon weight="bold" />
            </span>
          </>
        )}
      </div>
      <div
        className="nkzw-direct-track"
        data-variant={variant}
        {...(film ? slider : { 'aria-hidden': true })}
        {...drag(fromX)}
      >
        {film
          ? Array.from({ length: frames }, (_, i) => (
              <div aria-hidden key={i}>
                {(thumbnail ?? children)(snap(min + (i * range) / (frames - 1)))}
              </div>
            ))
          : Array.from({ length: 81 }, (_, i) => <i data-major={i % 10 === 0} key={i} />)}
        <span style={{ left: progress * 100 + '%' }} />
      </div>
      <div className="nkzw-direct-ticks">
        {Array.from({ length: ticks + 1 }, (_, i) => {
          const tick = snap(min + (range * i) / ticks);
          return (
            <button disabled={locked} key={i} onClick={() => select(tick)} type="button">
              {format(tick)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
