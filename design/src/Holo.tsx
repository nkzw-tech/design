import type { PointerEvent } from 'react';

export const holoVariants = [
  'spectrum',
  'opal',
  'prism',
  'aurora',
  'gold-leaf',
  'titanium',
] as const;
export type HoloVariant = (typeof holoVariants)[number];
export type HoloProps = {
  children: string;
  className?: string;
  /** Reveal on interaction, keep the reflection visible, or use a fixed light. */
  mode?: 'hover' | 'always' | 'static';
  variant?: HoloVariant;
};

export function positionLight(node: HTMLElement, x: number, y = 50) {
  node.style.setProperty('--nkzw-holo-x', x + '%');
  node.style.setProperty('--nkzw-holo-y', y + '%');
  node.style.setProperty('--nkzw-holo-angle', 95 + y * 0.45 + 'deg');
}

function track(event: PointerEvent<HTMLSpanElement>) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return;
  }
  const element = event.currentTarget;
  const rect = element.getBoundingClientRect();
  positionLight(
    element,
    (100 * (event.clientX - rect.left)) / rect.width,
    (100 * (event.clientY - rect.top)) / rect.height,
  );
}

function reset(event: PointerEvent<HTMLSpanElement>) {
  const { style } = event.currentTarget;
  style.removeProperty('--nkzw-holo-x');
  style.removeProperty('--nkzw-holo-y');
  style.removeProperty('--nkzw-holo-angle');
}

export function Holo({ children, className, mode = 'hover', variant = 'spectrum' }: HoloProps) {
  const move = mode === 'static' ? undefined : track;
  return (
    <span
      className={className ? 'nkzw-holo ' + className : 'nkzw-holo'}
      data-mode={mode}
      data-nkzw-holo={variant}
      key={mode}
      onPointerDown={move}
      onPointerLeave={reset}
      onPointerMove={move}
    >
      {children}
      <span aria-hidden="true">{children}</span>
    </span>
  );
}
