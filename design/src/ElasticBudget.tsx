import { LockSimpleIcon } from '@phosphor-icons/react/LockSimple';
import { LockSimpleOpenIcon } from '@phosphor-icons/react/LockSimpleOpen';
import { useState, type CSSProperties, type ReactNode } from 'react';
import { allocateBudget, redistribute } from './budget.js';
import { useMessages } from './locale.js';
import { Button } from './react.js';
import { sliderStyle } from './slider.js';
import { clamp, useDragSelection, type Selection, type Point } from './useDragSelection.js';
import '#styles/tokens';
import '#styles/slider';
import '#styles/elastic-budget';

export { allocateBudget } from './budget.js';
export type BudgetItem = {
  color?: string;
  detail?: (amount: number) => ReactNode;
  label: string;
  minimum?: number;
  preview?: (amount: number) => ReactNode;
};
export type ElasticBudgetProps = Selection<ReadonlyArray<number>> & {
  format?: (amount: number) => string;
  items: ReadonlyArray<BudgetItem>;
  label: string;
  summary?: ReactNode;
  variant?: 'sliders' | 'mix';
};
const colors = ['var(--nkzw-accent-fill)', '#a56ce9', '#ef8553', '#34a884'];
const sum = (values: ReadonlyArray<number>) => values.reduce((a, b) => a + b, 0);
export function ElasticBudget(props: ElasticBudgetProps) {
  const m = useMessages();

  const { format = String, items, label, summary, variant = 'sliders' } = props;
  const { drag, locked, pending, range, select, value } = useDragSelection(props);
  const [pins, setPins] = useState<ReadonlyArray<string>>([]);
  const mix = variant === 'mix' && items.length === 3;
  const minimum = items.map((item) => item.minimum ?? 0);
  const total = sum(value);
  const free = value.map((n, i) => n - minimum[i]);
  const remaining = sum(free);
  if (
    items.length < 2 ||
    value.length !== items.length ||
    !Number.isSafeInteger(total) ||
    [...free, ...minimum].some((n) => n < 0 || !Number.isSafeInteger(n))
  ) {
    return null;
  }
  const pinned = items.flatMap(({ label }, i) => (!mix && pins.includes(label) ? [i] : []));
  const available = remaining - sum(pinned.map((i) => free[i]));
  const shares = free.map((n) => (remaining ? n / remaining : 1 / items.length));
  const [a, b, c] = shares;
  const x = 50 * a + 8 * b + 92 * c,
    y = 8 * a + 80 * (b + c);
  const color = (i: number) => items[i].color ?? colors[i % colors.length];
  const addMinimum = (amounts: ReadonlyArray<number>) => amounts.map((n, i) => n + minimum[i]);
  const adjust = (i: number, amount: number) =>
    select(addMinimum(redistribute(free, i, amount, pinned)));
  function steer(point: Point) {
    const top = clamp((80 - 100 * point.y) / 72);
    const right = clamp((100 * point.x - 8 - 42 * top) / 84, 0, 1 - top);
    return addMinimum(allocateBudget(remaining, [top, 1 - top - right, right]));
  }
  return (
    <div
      aria-busy={pending || undefined}
      aria-label={label}
      className="nkzw-elastic-budget"
      role="group"
    >
      <div className="nkzw-allocation-heading">
        {summary ?? (
          <strong>
            {label} · {format(total)}
          </strong>
        )}
        <Button
          disabled={locked}
          onClick={() => {
            setPins([]);
            select(
              addMinimum(
                allocateBudget(
                  remaining,
                  items.map(() => 1),
                ),
              ),
            );
          }}
          variant="quiet"
        >
          {m.balance}
        </Button>
      </div>
      <div aria-hidden className="nkzw-allocation-bar">
        {value.map((n, i) => (
          <span key={items[i].label} style={{ background: color(i), flex: n }} />
        ))}
      </div>
      <div className="nkzw-allocation-work" data-variant={mix ? 'mix' : 'sliders'}>
        {mix && (
          <div className="nkzw-mixer">
            <div aria-hidden className="nkzw-mix-pad" {...drag(steer)}>
              <div
                style={{
                  background:
                    'linear-gradient(' +
                    color(0) +
                    ' 8%,transparent 80%),linear-gradient(90deg,' +
                    color(1) +
                    ' 8%,' +
                    color(2) +
                    ' 92%)',
                }}
              />
              <svg preserveAspectRatio="none" viewBox="0 0 100 100">
                {Array.from({ length: 7 }, (_, i) => (i + 1) / 8).map((k) => (
                  <path
                    d={
                      'M' +
                      (8 + 84 * k) +
                      ' 80 L' +
                      (8 + 42 * k) +
                      ' ' +
                      (80 - 72 * k) +
                      ' H' +
                      (92 - 42 * k) +
                      ' L' +
                      (92 - 84 * k) +
                      ' 80'
                    }
                    fill="none"
                    key={k}
                    opacity=".4"
                    stroke="white"
                    strokeWidth=".25"
                  />
                ))}
                <path
                  d={'M50 8L' + x + ' ' + y + 'L8 80 M' + x + ' ' + y + 'L92 80'}
                  fill="none"
                  stroke="white"
                  strokeDasharray="1 1"
                  strokeWidth=".55"
                />
              </svg>
              <span className="nkzw-round" style={{ left: x + '%', top: y + '%' }} />
            </div>
            {items.map((item, i) => (
              <button
                aria-label={m.favor(item.label, Math.round(shares[i] * 100) + '%')}
                disabled={locked || !remaining}
                key={item.label}
                onClick={() => adjust(i, remaining)}
                type="button"
              >
                <strong>{item.label}</strong> {Math.round(shares[i] * 100)}%
              </button>
            ))}
          </div>
        )}
        <div className="nkzw-allocations">
          {items.map(({ detail, label, preview }, i) => {
            const fixed = pinned.includes(i);
            const max = fixed ? free[i] : available;
            const style = {
              ...sliderStyle(free[i], 0, max),
              '--nkzw-slider-fill': color(i),
            } as CSSProperties;
            return (
              <div className="nkzw-allocation" key={label}>
                {preview && <div className="nkzw-allocation-preview">{preview(value[i])}</div>}
                <div className="nkzw-allocation-data">
                  <div>
                    <strong>{label}</strong>
                    <span>{format(value[i])}</span>
                  </div>
                  <div>
                    <input
                      aria-label={label}
                      aria-valuetext={format(value[i])}
                      className="nkzw-slider"
                      disabled={locked || fixed || !max || pinned.length >= items.length - 1}
                      max={minimum[i] + max}
                      min={minimum[i]}
                      {...range((n) => addMinimum(redistribute(free, i, n - minimum[i], pinned)))}
                      style={style}
                      type="range"
                      value={value[i]}
                    />
                    {!mix && (
                      <Button
                        aria-label={m.lock(label)}
                        aria-pressed={fixed}
                        disabled={locked || (!fixed && pinned.length >= items.length - 1)}
                        icon={fixed ? <LockSimpleIcon weight="fill" /> : <LockSimpleOpenIcon />}
                        iconOnly
                        onClick={() =>
                          setPins(fixed ? pins.filter((p) => p !== label) : [...pins, label])
                        }
                        variant="quiet"
                      />
                    )}
                  </div>
                  {detail && <div>{detail(value[i])}</div>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
