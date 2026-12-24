import { useEffect, useState, type ReactNode } from 'react';
import type { Accent } from './index.js';

export type ImageAccentOptions = {
  fallback?: Accent;
  strategy?: 'dominant' | 'vibrant' | 'center';
};
export type ImageAccentProps = ImageAccentOptions & {
  children: (accent: Accent) => ReactNode;
  src: string;
};

// Approximate OKLCH hues for Apollo's solid fills. Only the palette name reaches CSS.
const hues: Record<Accent, number> = {
  blue: 258,
  green: 150,
  orange: 52,
  pink: 351,
  purple: 298,
  red: 22,
  teal: 185,
};
const names = Object.keys(hues) as Array<Accent>;
const linear = Array.from({ length: 256 }, (_, i) => {
  const c = i / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
});
function sample(image: HTMLImageElement, strategy: ImageAccentOptions['strategy']) {
  const canvas = document.createElement('canvas');
  const size = 32;
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return;
  }
  ctx.drawImage(image, 0, 0, size, size);
  const pixels =
    strategy === 'center'
      ? ctx.getImageData(12, 12, 8, 8).data
      : ctx.getImageData(0, 0, size, size).data;
  const scores = new Map<Accent, number>();
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] < 128) {
      continue;
    }
    const r = linear[pixels[i]],
      g = linear[pixels[i + 1]],
      b = linear[pixels[i + 2]];
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    const x = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
    const y = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
    const chroma = Math.hypot(x, y);
    if (chroma < 0.025) {
      continue;
    }
    const hue = (Math.atan2(y, x) * 180) / Math.PI;
    const distance = (name: Accent) => Math.abs(((hues[name] - hue + 540) % 360) - 180);
    const name = names.reduce((a, b) => (distance(a) < distance(b) ? a : b));
    scores.set(name, (scores.get(name) ?? 0) + (strategy === 'vibrant' ? chroma ** 4 : 1));
  }
  return [...scores].sort((a, b) => b[1] - a[1])[0]?.[0];
}
export function useImageAccent(
  src: string,
  { fallback = 'blue', strategy = 'dominant' }: ImageAccentOptions = {},
): Accent {
  const [result, setResult] = useState<{ accent?: Accent; src: string; strategy: string }>();
  useEffect(() => {
    if (!src) {
      return;
    }
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      try {
        setResult({ accent: sample(image, strategy), src, strategy });
      } catch {
        /* A restricted canvas keeps the fallback. */
      }
    };
    image.src = src;
    return () => {
      image.onload = null;
    };
  }, [src, strategy]);
  return result?.src === src && result.strategy === strategy
    ? (result.accent ?? fallback)
    : fallback;
}
export function ImageAccent({ children, src, ...options }: ImageAccentProps) {
  return children(useImageAccent(src, options));
}
