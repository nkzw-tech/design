import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useMessages, useLocale } from './locale.js';
import '#styles/tokens';
import '#styles/charts';

export type ChartProps = { title: string; unit?: string };
export type Series = { color?: string; name: string; values: ReadonlyArray<number> };
export type SeriesProps = ChartProps & {
  labels: ReadonlyArray<string>;
  limit?: number;
  series: ReadonlyArray<Series>;
};
export type RankedBarsProps = ChartProps & {
  descending?: boolean;
  items: ReadonlyArray<{ label: string; value: number }>;
};
export type HistogramProps = ChartProps & { bins?: number; values: ReadonlyArray<number> };
export type ChangeChartProps = ChartProps & {
  items: ReadonlyArray<{ after: number; before: number; label: string }>;
  lowerIsBetter?: boolean;
};
export type ScatterPlotProps = ChartProps & {
  limit?: number;
  points: ReadonlyArray<{ label: string; x: number; y: number }>;
  xUnit: string;
};

function useFormat() {
  const { locale } = useLocale();
  return new Intl.NumberFormat(locale, { maximumSignificantDigits: 5 }).format;
}
const colors = [
  'var(--nkzw-accent)',
  'light-dark(#a45719,#ffb56e)',
  'light-dark(#7043b9,#c8aaff)',
  'var(--nkzw-success)',
];
const ink = (series: Series, i: number) => series.color ?? colors[i % colors.length];
function Frame({
  children,
  empty,
  title,
  unit,
}: ChartProps & { children: ReactNode; empty: boolean }) {
  const m = useMessages();

  return (
    <figure className="nkzw-chart">
      <figcaption>
        <strong>{title}</strong>
        {unit && <span>{unit}</span>}
      </figcaption>
      {empty ? <span>{m.noData}</span> : children}
    </figure>
  );
}
export function RankedBars({ descending = false, items, ...props }: RankedBarsProps) {
  const fmt = useFormat();
  const sorted = items.toSorted((a, b) => (descending ? -1 : 1) * (a.value - b.value));
  const min = Math.min(0, ...sorted.map((item) => item.value)),
    max = Math.max(0, ...sorted.map((item) => item.value));
  const width = (value: number) => (100 * value) / (max - min || 1) + '%';
  return (
    <Frame {...props} empty={!sorted.length}>
      <div className="nkzw-ranks">
        {sorted.map(({ label, value }, i) => (
          <div key={label}>
            <div>
              {label}
              <b>
                {fmt(value)} {props.unit}
              </b>
            </div>
            <div className="nkzw-rank-track">
              <span
                style={{
                  marginLeft: width(Math.min(0, value) - min),
                  opacity: i ? 0.52 : 1,
                  width: width(Math.abs(value)),
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </Frame>
  );
}
export function ChangeChart({ items, lowerIsBetter = true, ...props }: ChangeChartProps) {
  const fmt = useFormat();
  const { locale } = useLocale();
  const percent = new Intl.NumberFormat(locale, {
    maximumSignificantDigits: 5,
    signDisplay: 'exceptZero',
    style: 'percent',
  });
  const rows = items.map(({ after, before, label }) => ({
    after,
    before,
    delta: before === 0 ? null : (100 * (after - before)) / Math.abs(before),
    label,
  }));
  const bound = Math.max(1, ...rows.map((row) => Math.abs(row.delta ?? 0)));
  return (
    <Frame {...props} empty={!rows.length}>
      <div className="nkzw-ranks">
        {rows.map(({ after, before, delta, label }) => {
          const good = delta !== null && (lowerIsBetter ? delta < 0 : delta > 0);
          const width = (50 * Math.abs(delta ?? 0)) / bound;
          return (
            <div key={label}>
              <div>
                {label}{' '}
                <span>
                  {fmt(before)} → {fmt(after)}
                </span>
                <b>{delta === null ? '—' : percent.format(delta / 100)}</b>
              </div>
              <div className="nkzw-rank-track nkzw-change">
                <span
                  style={{
                    background: good ? 'var(--nkzw-success)' : 'var(--nkzw-danger)',
                    marginLeft: ((delta ?? 0) < 0 ? 50 - width : 50) + '%',
                    width: width + '%',
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </Frame>
  );
}

const top = 16,
  bottom = 162;
type Point = { text: string; x: number; y: number };
// Keep ticks on simple intervals and histogram counts on whole numbers.
function axis(min: number, max: number, counts: boolean) {
  const target = (max - min || 1) / 4;
  const power = 10 ** Math.floor(Math.log10(target));
  const ratio = target / power;
  const interval =
    power *
    [1, 2, 2.5, 5, 10].reduce((best, n) =>
      Math.abs(n - ratio) < Math.abs(best - ratio) ? n : best,
    );
  const step = counts ? Math.max(1, Math.round(interval)) : interval;
  const first = Math.floor(min / step);
  const last = max === min ? 1 : Math.ceil(max / step);
  const ticks = Array.from({ length: last - first + 1 }, (_, i) => (first + i) * step);
  return { ceiling: last * step, floor: first * step, ticks };
}

function Plot({
  counts = false,
  draw,
  end,
  label,
  limit,
  max,
  min = 0,
  start,
}: {
  counts?: boolean;
  draw: (width: number, y: (v: number) => number) => { content: ReactNode; points: Array<Point> };
  end: string;
  label: string;
  limit?: number;
  max: number;
  min?: number;
  start: string;
}) {
  const fmt = useFormat();
  const m = useMessages();

  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(320);
  const [index, setIndex] = useState<number>();
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) =>
      setWidth(Math.max(180, Math.round(entry.contentRect.width))),
    );
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, []);
  const { ceiling, floor, ticks } = axis(
    Math.min(0, min, limit ?? 0),
    Math.max(0, max, limit ?? 0),
    counts,
  );
  const left = Math.min(width * 0.35, Math.max(...ticks.map((v) => fmt(v).length)) * 7 + 12);
  const w = width - left - 10;
  const y = (v: number) => bottom - ((bottom - top) * (v - floor)) / (ceiling - floor);
  const { content, points } = draw(w, y);
  const active = index === undefined ? undefined : points[Math.min(index, points.length - 1)];
  return (
    <div className="nkzw-plot" ref={ref}>
      <svg
        aria-label={label}
        onBlur={() => setIndex(undefined)}
        onFocus={() => setIndex(0)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            e.preventDefault();
            setIndex(
              Math.min(
                points.length - 1,
                Math.max(0, (index ?? 0) + (e.key === 'ArrowLeft' ? -1 : 1)),
              ),
            );
          }
          if (e.key === 'Escape') {
            setIndex(undefined);
          }
        }}
        onPointerLeave={() => setIndex(undefined)}
        onPointerMove={(e) => {
          const box = e.currentTarget.getBoundingClientRect();
          const x = ((e.clientX - box.left) * width) / box.width - left;
          const py = ((e.clientY - box.top) * 190) / box.height;
          let best = Infinity,
            nearest = 0;
          points.forEach((p, i) => {
            const distance = Math.hypot(p.x - x, p.y - py);
            if (distance < best) {
              best = distance;
              nearest = i;
            }
          });
          setIndex(nearest);
        }}
        role="img"
        tabIndex={0}
        viewBox={'0 0 ' + width + ' 190'}
        width="100%"
      >
        <g transform={'translate(' + left + ' 0)'}>
          {ticks.map((v) => (
            <g key={v}>
              <text textAnchor="end" x={-7} y={y(v) + 4}>
                {fmt(v)}
              </text>
              <path d={'M0 ' + y(v) + 'h' + w} stroke="var(--nkzw-border)" />
            </g>
          ))}
          {content}
          {limit != null && (
            <g>
              <path
                d={'M0 ' + y(limit) + 'h' + w}
                stroke="var(--nkzw-danger)"
                strokeDasharray="4 3"
              />
              <text className="nkzw-budget" textAnchor="end" x={w} y={y(limit) - 5}>
                {m.limit(fmt(limit))}
              </text>
            </g>
          )}
          <text y={182}>{start}</text>
          <text textAnchor="end" x={w} y={182}>
            {end}
          </text>
          {active && (
            <circle
              cx={active.x}
              cy={active.y}
              fill="var(--nkzw-text)"
              r={5}
              stroke="var(--nkzw-surface)"
              strokeWidth={2}
            />
          )}
        </g>
      </svg>
      <output>{active?.text}</output>
    </div>
  );
}
function Trend({ labels, limit, series, stacked, ...props }: SeriesProps & { stacked: boolean }) {
  const fmt = useFormat();
  const count = series.length ? Math.min(labels.length, ...series.map((s) => s.values.length)) : 0;
  const names = labels.slice(0, count);
  const totals = names.map(() => 0);
  const bounds = { max: 0, min: 0 };
  const points = series.map((s) =>
    names.map((_, i) => {
      const value = s.values[i],
        base = stacked ? totals[i] : 0;
      totals[i] = base + value;
      bounds.min = Math.min(bounds.min, totals[i]);
      bounds.max = Math.max(bounds.max, totals[i]);
      return { base, total: base + value, value };
    }),
  );

  return (
    <Frame {...props} empty={!count}>
      <div className="nkzw-legend">
        {series.map((s, i) => (
          <span key={s.name} style={{ borderColor: ink(s, i) }}>
            {s.name} <b>{fmt(s.values[count - 1] ?? 0)}</b>
          </span>
        ))}
      </div>
      <Plot
        draw={(w, y) => {
          const x = (i: number) => (count === 1 ? w / 2 : (i * w) / (count - 1));
          const all: Array<Point> = [];
          const content = points.map((line, k) => {
            const seriesColor = ink(series[k], k);
            const path = line
              .map(({ total, value }, i) => {
                all.push({
                  text:
                    names[i] + ' · ' + series[k].name + ' ' + fmt(value) + ' ' + (props.unit ?? ''),
                  x: x(i),
                  y: y(total),
                });
                return x(i) + ',' + y(total);
              })
              .join(' ');
            const reverse = line
              .map(({ base }, i) => x(i) + ',' + y(base))
              .reverse()
              .join(' ');
            return (
              <g key={k}>
                {stacked && (
                  <polygon fill={seriesColor} opacity={0.54} points={path + ' ' + reverse} />
                )}
                <polyline
                  fill="none"
                  points={path}
                  stroke={seriesColor}
                  strokeLinejoin="round"
                  strokeWidth={2.25}
                />
                {count > 0 && (
                  <circle
                    cx={x(count - 1)}
                    cy={y(line[count - 1].total)}
                    fill={seriesColor}
                    r={3}
                  />
                )}
              </g>
            );
          });
          return { content, points: all };
        }}
        end={names[count - 1]}
        label={props.title}
        limit={limit}
        max={bounds.max}
        min={bounds.min}
        start={names[0]}
      />
    </Frame>
  );
}
export function LineChart(props: SeriesProps) {
  return <Trend {...props} stacked={false} />;
}
export function StackedArea(props: SeriesProps) {
  return <Trend {...props} stacked />;
}

export function Histogram({ bins = 8, values, ...props }: HistogramProps) {
  const fmt = useFormat();
  const m = useMessages();

  const samples = values.filter(Number.isFinite);
  const min = samples.reduce((a, b) => Math.min(a, b), Infinity);
  const max = samples.reduce((a, b) => Math.max(a, b), -Infinity);
  const count = min === max ? 1 : Math.max(1, Math.min(100, Math.round(bins)));
  const step = (max - min || 1) / count;
  const buckets = Array.from({ length: count }, () => 0);
  for (const value of samples) {
    buckets[Math.min(count - 1, Math.floor((value - min) / step))]++;
  }
  const range = (i: number) => fmt(min + i * step) + '–' + fmt(min + (i + 1) * step);
  return (
    <Frame {...props} empty={!samples.length}>
      <Plot
        counts
        draw={(w, y) => {
          const size = w / count,
            peak = Math.max(...buckets);
          return {
            content: buckets.map((n, i) => (
              <rect
                fill="var(--nkzw-accent)"
                height={bottom - y(n)}
                key={i}
                opacity={n === peak ? 1 : 0.54}
                width={Math.max(1, size - 1)}
                x={i * size}
                y={y(n)}
              />
            )),
            points: buckets.map((n, i) => ({
              text: range(i) + ' ' + (props.unit ?? '') + ' · ' + m.samples(fmt(n)),
              x: (i + 0.5) * size,
              y: y(n),
            })),
          };
        }}
        end={fmt(min + count * step)}
        label={props.title}
        max={Math.max(...buckets)}
        start={fmt(min)}
      />
    </Frame>
  );
}
export function ScatterPlot({ limit, points, xUnit, ...props }: ScatterPlotProps) {
  const fmt = useFormat();
  let minX = 0,
    maxX = 0,
    minY = 0,
    maxY = 0;
  for (const { x, y } of points) {
    minX = Math.min(x, minX);
    maxX = Math.max(x, maxX);
    minY = Math.min(y, minY);
    maxY = Math.max(y, maxY);
  }
  if (minX === maxX) {
    maxX = 1;
  }
  return (
    <Frame {...props} empty={!points.length}>
      <Plot
        draw={(w, y) => {
          const positions = points.map((p) => ({
            text:
              p.label +
              ' · ' +
              fmt(p.x) +
              ' ' +
              xUnit +
              ' / ' +
              fmt(p.y) +
              ' ' +
              (props.unit ?? ''),
            x: (w * (p.x - minX)) / (maxX - minX),
            y: y(p.y),
          }));
          return {
            content: positions.map((p, i) => (
              <circle
                cx={p.x}
                cy={p.y}
                fill={
                  limit != null && points[i].y > limit ? 'var(--nkzw-danger)' : 'var(--nkzw-accent)'
                }
                key={i}
                r={5}
                stroke="var(--nkzw-surface)"
                strokeWidth={1.5}
              />
            )),
            points: positions,
          };
        }}
        end={fmt(maxX) + ' ' + xUnit}
        label={props.title}
        limit={limit}
        max={maxY}
        min={minY}
        start={fmt(minX) + ' ' + xUnit}
      />
    </Frame>
  );
}
