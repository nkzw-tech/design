import { useLayoutEffect, useRef } from 'react';
import '#styles/animated-number';

export type AnimatedNumberProps = {
  duration?: number;
  format?: (value: number) => string;
  reserve?: number;
  value: number;
  variant?: 'count' | 'slide' | 'fade';
};
const integer = (n: number) => String(Math.round(n));
export function AnimatedNumber({
  duration,
  format = integer,
  reserve,
  value,
  variant = 'count',
}: AnimatedNumberProps) {
  const node = useRef<HTMLSpanElement>(null);
  const shown = useRef(value);
  const formatted = format(value);
  useLayoutEffect(() => {
    const el = node.current;
    const from = shown.current;
    if (!el) {
      return;
    }
    function finish() {
      shown.current = value;
      if (el) {
        el.textContent = formatted;
      }
    }
    if (
      from === value ||
      (duration != null && duration <= 0) ||
      !Number.isFinite(value - from) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      finish();
      return;
    }
    // Read resolved seconds so theme overrides in ms, s and calc() work alike.
    const style = getComputedStyle(el);
    const milliseconds = duration ?? Number.parseFloat(style.animationDuration) * 1000;
    if (!milliseconds) {
      finish();
      return;
    }
    if (variant !== 'count') {
      finish();
      const animation = el.animate?.(
        [
          {
            opacity: 0.32,
            transform:
              variant === 'slide'
                ? 'translateY(' + (value > from ? '.42em' : '-.42em') + ')'
                : 'none',
          },
          { opacity: 1, transform: 'none' },
        ],
        { duration: milliseconds, easing: style.animationTimingFunction },
      );
      return () => animation?.cancel();
    }
    const start = performance.now();
    let id: number;
    function frame(time: number) {
      const progress = Math.max(0, (time - start) / milliseconds);
      if (progress >= 1) {
        finish();
        return;
      }
      shown.current = from + (value - from) * (1 - (1 - progress) ** 3);
      if (el) {
        el.textContent = format(shown.current);
      }
      id = requestAnimationFrame(frame);
    }
    el.textContent = format(from);
    id = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(id);
  }, [duration, value, format, formatted, variant]);
  return (
    <span
      className="nkzw-animated-number"
      data-variant={variant}
      style={{ minInlineSize: reserve ? reserve + 'ch' : undefined }}
    >
      <span className="nkzw-number-text">{formatted}</span>
      <span aria-hidden ref={node}>
        {formatted}
      </span>
    </span>
  );
}
