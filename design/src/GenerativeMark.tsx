import { useMemo } from 'react';

export type GenerativeMarkProps = {
  color?: string;
  label?: string;
  seed: string;
  size?: number;
  variant?: 'engraved' | 'orbit' | 'petals';
};

function drawing(seed: string, variant: GenerativeMarkProps['variant']) {
  let hash = 5381;
  for (const letter of seed) {
    hash = (Math.imul(hash, 33) ^ letter.charCodeAt(0)) >>> 0;
  }
  const petals = 5 + (hash % 7);
  const phase = hash % 360;
  const twist = 10 + ((hash >>> 8) % 34);
  const count = variant === 'orbit' ? petals * 3 : petals;
  const layers =
    variant === 'engraved'
      ? Array.from({ length: 22 }, (_, i) => {
          const t = i / 21;
          const points = Array.from({ length: 240 }, (_, j) => {
            const a = (j * Math.PI) / 120;
            const r =
              74 +
              12 * Math.cos(petals * a + t * 5 + phase) +
              9 * Math.cos((petals + 2) * a - t * 6 + twist) -
              t * 39;
            return (r * Math.cos(a)).toFixed(1) + ',' + (r * Math.sin(a)).toFixed(1);
          });
          return <polygon key={i} points={points.join(' ')} />;
        })
      : Array.from({ length: count }, (_, i) => (
          <g key={i} transform={'rotate(' + (360 * i) / count + ')'}>
            {variant === 'orbit' ? (
              <ellipse
                cy="-28"
                rx={10 + twist * 0.35}
                ry="65"
                transform={'rotate(' + twist + ' 0 -28)'}
              />
            ) : (
              Array.from({ length: 7 }, (_, j) => (
                <ellipse
                  cy="-48"
                  key={j}
                  rx={32 - j * 4}
                  ry={44 - j * 3}
                  transform={'rotate(' + (j - 3) * twist * 0.18 + ' 0 -48)'}
                />
              ))
            )}
          </g>
        ));
  return <g transform={'rotate(' + phase + ')'}>{layers}</g>;
}
export function GenerativeMark({
  color = 'currentColor',
  label,
  seed,
  size = 128,
  variant = 'engraved',
}: GenerativeMarkProps) {
  const paths = useMemo(() => drawing(seed, variant), [seed, variant]);
  return (
    <svg
      aria-hidden={!label}
      aria-label={label}
      fill="none"
      height={size}
      role={label ? 'img' : undefined}
      stroke={color}
      strokeWidth={variant === 'orbit' ? 1.35 : 0.94}
      viewBox="-100 -100 200 200"
      width={size}
    >
      {paths}
    </svg>
  );
}
