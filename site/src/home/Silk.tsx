import { useId } from 'react';
const silk = Array.from({ length: 144 }, (_, i) => {
  const t = i / 143;
  return (
    'M-130 ' +
    (390 + 34 * t) +
    ' C180 ' +
    (605 - 365 * t) +
    ' ' +
    (390 + 225 * t) +
    ' ' +
    (-220 + 800 * t) +
    ' 775 ' +
    (175 + 140 * t) +
    ' S1210 ' +
    (360 - 590 * t) +
    ' 1450 ' +
    (156 - 240 * t)
  );
});
const light = Array.from({ length: 84 }, (_, i) => {
  const t = i / 83;
  return (
    'M140 ' +
    (430 + t * 120) +
    ' C550 ' +
    (445 - 240 * t) +
    ' ' +
    (655 - 60 * t) +
    ' ' +
    (40 + 290 * t) +
    ' 930 ' +
    (142 + 90 * t) +
    ' S1260 ' +
    (134 - 440 * t) +
    ' 1410 ' +
    (80 - 360 * t)
  );
});
export function Silk() {
  const id = useId();
  return (
    <svg aria-hidden className="silk" fill="none" preserveAspectRatio="none" viewBox="0 0 1240 510">
      <defs>
        <linearGradient id={id} x1="0%" x2="100%" y1="0%" y2="0%">
          {[
            '#307df9',
            '#555cff',
            '#4eacff',
            '#8167ff',
            '#dc68fc',
            '#ffc0a3',
            '#cb7cff',
            '#605ff8',
            '#59d4fd',
            '#5167f4',
          ].map((color, i) => (
            <stop key={color} offset={i / 9} stopColor={color} />
          ))}
        </linearGradient>
        <linearGradient id={id + 'l'}>
          <stop stopColor="#97c5ff" />
          <stop offset=".5" stopColor="#c8eaff" />
          <stop offset=".7" stopColor="#fff7ec" />
          <stop offset="1" stopColor="#cdaeff" />
        </linearGradient>
      </defs>
      <g stroke={'url(#' + id + ')'}>
        {silk.map((d, i) => (
          <path
            d={d}
            key={i}
            opacity={(0.37 + 0.54 * Math.pow(Math.cos(i / 28), 4)).toFixed(4)}
            strokeWidth={i % 5 ? 1.25 : 0.75}
          />
        ))}
      </g>
      <g stroke={'url(#' + id + 'l)'}>
        {light.map((d, i) => (
          <path d={d} key={i} opacity={(0.12 + 0.22 * Math.pow(Math.sin(i / 18), 4)).toFixed(4)} />
        ))}
      </g>
    </svg>
  );
}
