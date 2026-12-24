import { LinkedExploration } from '@nkzw/design/linked-exploration';

const stages = [
  { end: 9, name: 'Decode images', start: 0 },
  { end: 25, name: 'Render layers', start: 10 },
  { end: 34, name: 'Composite layers', start: 26 },
  { end: 44, name: 'Encode WebP', start: 35 },
  { end: 48, name: 'Write files', start: 45 },
];
function signal(i: number) {
  const bump = Math.exp(-(((i - 30) / 1.8) ** 2));
  const workers = 4;
  const mem =
    110 +
    (100 +
      Math.min(i, 16) * 17 +
      Math.sin(i * 0.55) * 39 +
      Math.sin(i * 1.9) * 13 +
      640 * bump -
      (i > 34 ? (i - 34) * 26 : 0));
  const cpu =
    44 +
    Math.min(29, workers * 6) +
    Math.sin(i * 1.34) * 7 +
    Math.sin(i * 0.56) * 11 -
    46 * bump -
    (i < 10 ? 18 : 0) -
    (i > 42 ? (i - 42) * 6 : 0);
  return [Math.round(mem), Math.max(3, Math.min(100, Math.round(cpu)))];
}

const samples = Array.from({ length: 49 }, (_, i) => signal(i));
const labels = samples.map((_, i) => ((26.72 * i) / 48).toFixed(1) + ' s');
const memory = samples.map((sample) => sample[0]);
export function Demo({
  defaultPinned,
  operations,
}: {
  defaultPinned: boolean;
  operations: boolean;
}) {
  return (
    <div style={{ display: 'grid', gap: 20, width: '100%' }}>
      <strong style={{ fontSize: 18, letterSpacing: '-.035em' }}>Simulated export</strong>
      <LinkedExploration
        defaultIndex={defaultPinned ? 30 : 18}
        defaultPinned={defaultPinned}
        key={String(defaultPinned)}
        labels={labels}
        series={[
          { format: (n) => n + ' MB', name: 'Memory', values: memory },
          {
            accent: 'purple',
            format: (n) => n + '%',
            name: 'CPU',
            values: samples.map((sample) => sample[1]),
          },
        ]}
      >
        {operations
          ? (index, pin) => (
              <div style={{ display: 'grid', gap: 4 }}>
                {stages.map(({ end, name, start }) => {
                  const peak = memory.indexOf(Math.max(...memory.slice(start, end + 1)), start);
                  const active = index >= start && index <= end;
                  return (
                    <button
                      aria-pressed={active}
                      key={name}
                      onClick={() => pin(peak)}
                      style={{
                        alignItems: 'center',
                        background: active ? 'var(--nkzw-selected)' : 'transparent',
                        border: 'none',
                        borderRadius: 'var(--nkzw-radius)',
                        color: active ? 'var(--nkzw-accent)' : 'inherit',
                        cursor: 'pointer',
                        display: 'flex',
                        flexWrap: 'wrap',
                        font: 'inherit',
                        fontSize: 13,
                        gap: 4,
                        justifyContent: 'space-between',
                        padding: '8px 12px',
                        textAlign: 'start',
                      }}
                      type="button"
                    >
                      <strong>{name}</strong>
                      <span style={{ fontSize: 12 }}>
                        {labels[start]} – {labels[Math.min(48, end + 1)]}
                      </span>
                    </button>
                  );
                })}
              </div>
            )
          : undefined}
      </LinkedExploration>
    </div>
  );
}
