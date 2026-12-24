import { useRef, useState, type ReactNode, type CSSProperties } from 'react';
import '#styles/tokens';
import '#styles/comparison-lens';

export type ComparisonLensProps = {
  after: ReactNode;
  aspectRatio?: number;
  before: ReactNode;
  label: string;
  size?: number;
  variant?: 'circle' | 'squircle' | 'split';
};
const clamp = (n: number) => Math.min(100, Math.max(0, n));
export function ComparisonLens({
  after,
  aspectRatio = 1.5,
  before,
  label,
  size = 40,
  variant = 'circle',
}: ComparisonLensProps) {
  const [{ x, y }, setPoint] = useState({ x: 50, y: 50 });
  const [full, setFull] = useState(false);
  const drag = useRef<{ moved: boolean; x: number; y: number } | null>(null);
  const split = variant === 'split';

  return (
    <button
      aria-description="Move the pointer or use arrow keys to compare, and press Enter to toggle the full image."
      aria-label={label}
      aria-pressed={full}
      className="nkzw-comparison-lens"
      data-variant={variant}
      onClick={(event) => {
        if (event.detail === 0 || !drag.current?.moved) {
          setFull(!full);
        }
        drag.current = null;
      }}
      onKeyDown={(e) => {
        const directions = {
          ArrowDown: [0, 1],
          ArrowLeft: [-1, 0],
          ArrowRight: [1, 0],
          ArrowUp: [0, -1],
        };
        if (!Object.hasOwn(directions, e.key)) {
          return;
        }
        e.preventDefault();
        setFull(false);
        const [dx, dy] = directions[e.key as keyof typeof directions];
        const step = e.shiftKey ? 1 : 5;
        setPoint({ x: clamp(x + (split ? dx + dy : dx) * step), y: clamp(y + dy * step) });
      }}
      onPointerDown={(event) => {
        drag.current = { moved: false, x: event.clientX, y: event.clientY };
      }}
      onPointerMove={(e) => {
        if (full || (e.pointerType === 'touch' && !e.buttons)) {
          return;
        }
        const start = drag.current;
        if (start && e.buttons && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 4) {
          start.moved = true;
        }
        const rect = e.currentTarget.getBoundingClientRect();
        setPoint({
          x: clamp(((e.clientX - rect.x) * 100) / rect.width),
          y: clamp(((e.clientY - rect.y) * 100) / rect.height),
        });
      }}
      style={
        {
          '--nkzw-lens-size': Math.max(1, size) + 'cqw',
          '--nkzw-lens-x': x + '%',
          '--nkzw-lens-y': y + '%',
          aspectRatio,
        } as CSSProperties
      }
      type="button"
    >
      <span className="nkzw-lens-frame" inert>
        {before}
      </span>
      <span className="nkzw-lens-mask" inert>
        <span className="nkzw-lens-frame">{after}</span>
      </span>
    </button>
  );
}
