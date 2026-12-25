import { useId, useState, type PointerEvent } from 'react';
import { useLocale } from './locale.js';
import '#styles/tokens';
import '#styles/interactive-plot';

type PlotProps = {
  axis?: string;
  commitOnRelease?: boolean;
  disabled?: boolean;
  format?: (value: number) => string;
  index: number;
  labels: ReadonlyArray<string>;
  name: string;
  onEscape?: () => void;
  onHover?: (index: number) => void;
  onSelect: (index: number) => void;
  readout?: boolean;
  target?: number;
  values: ReadonlyArray<number>;
};

export function InteractivePlot({
  axis,
  commitOnRelease,
  disabled,
  format: formatProp,
  index,
  labels,
  name,
  onEscape,
  onHover,
  onSelect,
  readout,
  target,
  values,
}: PlotProps) {
  const { locale, messages } = useLocale();
  const format =
    formatProp ?? new Intl.NumberFormat(locale, { maximumSignificantDigits: 12 }).format;
  const gradient = useId();
  const [preview, setPreview] = useState<number>();
  const last = values.length - 1;
  if (last < 1 || labels.length !== values.length || !values.every(Number.isFinite)) {
    return null;
  }
  const clamp = (n: number) => Math.min(last, Math.max(0, Math.round(n)));
  const current = clamp(preview ?? index);
  const drag = commitOnRelease ? setPreview : onSelect;
  const x = (i: number) => (100 * i) / last;
  const min = values.reduce((a, b) => Math.min(a, b), Math.min(0, target ?? 0));
  const max = values.reduce((a, b) => Math.max(a, b), Math.max(0, target ?? 0));
  const y = (n: number) => 100 - (96 * (n - min)) / (max - min || 1);
  const path = values.map((n, i) => x(i) + ',' + y(n)).join(' ');
  const left = x(current) + '%';
  const top = y(values[current]) + '%';
  const point = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return clamp(((event.clientX - rect.left) * last) / rect.width);
  };
  const value = format(values[current]);
  const ticks = Math.min(last, 4);
  return (
    <div className="nkzw-interactive-plot">
      <div className="nkzw-plot-reading">
        <span>{name}</span>
        <strong>{readout ? format(max) : value}</strong>
      </div>
      <div
        aria-disabled={disabled}
        aria-label={axis ?? name}
        aria-valuemax={last}
        aria-valuemin={0}
        aria-valuenow={current}
        aria-valuetext={labels[current] + ', ' + value}
        className="nkzw-plot-area"
        onKeyDown={(event) => {
          if (disabled) {
            return;
          }
          if (event.key === 'Escape') {
            onEscape?.();
            return;
          }
          const keys = {
            ArrowDown: current - 1,
            ArrowLeft: current - 1,
            ArrowRight: current + 1,
            ArrowUp: current + 1,
            End: last,
            Home: 0,
          };
          if (Object.hasOwn(keys, event.key)) {
            event.preventDefault();
            onSelect(clamp(keys[event.key as keyof typeof keys]));
          }
        }}
        onLostPointerCapture={() => setPreview(undefined)}
        onPointerDown={(event) => {
          if (disabled || !event.isPrimary || event.button !== 0) {
            return;
          }
          event.currentTarget.setPointerCapture(event.pointerId);
          drag(point(event));
        }}
        onPointerMove={(event) => {
          if (disabled || !event.isPrimary) {
            return;
          }
          if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            drag(point(event));
          } else if (event.pointerType !== 'touch') {
            onHover?.(point(event));
          }
        }}
        onPointerUp={(event) => {
          if (
            commitOnRelease &&
            !disabled &&
            event.currentTarget.hasPointerCapture(event.pointerId)
          ) {
            const next = point(event);
            setPreview(undefined);
            if (next !== index) {
              onSelect(next);
            }
          }
        }}
        role="slider"
        tabIndex={disabled ? -1 : 0}
      >
        <svg aria-hidden preserveAspectRatio="none" viewBox="0 0 100 100">
          <defs>
            <linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1">
              <stop stopColor="currentColor" stopOpacity=".28" />
              <stop offset="1" stopColor="currentColor" stopOpacity=".02" />
            </linearGradient>
          </defs>
          <polygon fill={'url(#' + gradient + ')'} points={'0,100 ' + path + ' 100,100'} />
          <polyline
            fill="none"
            points={path}
            stroke="currentColor"
            strokeLinejoin="round"
            strokeWidth={2.5}
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {target !== undefined && (
          <span className="nkzw-plot-goal" style={{ top: y(target) + '%' }}>
            <span style={current > last * 0.5 ? { left: 0, right: 'auto' } : undefined}>
              {messages.target(format(target))}
            </span>
          </span>
        )}
        <span className="nkzw-trace-line" style={{ left }} />
        <span className="nkzw-plot-handle nkzw-round" style={{ left, top }} />
        {readout && (
          <span
            className="nkzw-plot-readout"
            style={{
              left: 'clamp(40px,' + left + ',100% - 40px)',
              top,
              translate: y(values[current]) < 30 ? '-50% 18px' : '-50% calc(-100% - 16px)',
            }}
          >
            {value}
          </span>
        )}
      </div>
      <div className="nkzw-plot-ticks">
        {Array.from({ length: ticks + 1 }, (_, i) => {
          const k = Math.round((i * last) / ticks);
          return (
            <span
              key={k}
              style={{
                left: x(k) + '%',
                translate: (i === 0 ? 0 : i === ticks ? -100 : -50) + '%',
              }}
            >
              {labels[k]}
            </span>
          );
        })}
      </div>
      {axis && <div className="nkzw-plot-axis">{axis}</div>}
    </div>
  );
}
