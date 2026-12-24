import { useState, useEffect, type CSSProperties, type ReactNode } from 'react';
import '#styles/tokens';
import '#styles/image-atmosphere';

export type ImageAtmosphereProps = {
  children: ReactNode | ((colors: ReadonlyArray<string>) => ReactNode);
  src: string;
  variant?: 'wash' | 'light';
};

function inks(image: HTMLImageElement) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 40;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return [];
  }
  ctx.drawImage(image, 0, 0, 40, 40);
  const px = ctx.getImageData(0, 0, 40, 40).data;
  const colors = new Map<number, Array<number>>();
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] < 128) {
      continue;
    }
    const key = (px[i] >> 5) * 64 + (px[i + 1] >> 5) * 8 + (px[i + 2] >> 5);
    const bucket = colors.get(key) ?? [0, 0, 0, 0];
    for (let j = 0; j < 3; j++) {
      bucket[j] += px[i + j];
    }
    bucket[3]++;
    colors.set(key, bucket);
  }
  const sorted = [...colors.values()]
    .sort((a, b) => b[3] - a[3])
    .map(([r, g, b, n]) => [r / n, g / n, b / n]);
  const picked: Array<Array<number>> = [];
  for (const c of sorted) {
    if (picked.every((v) => Math.hypot(...v.map((x, i) => x - c[i])) > 88)) {
      picked.push(c);
    }
    if (picked.length === 4) {
      break;
    }
  }
  if (!picked.length) {
    return [];
  }
  while (picked.length < 4) {
    picked.push(sorted[picked.length] ?? sorted[0]);
  }
  return picked.map((c) => 'rgb(' + c.map(Math.round).join(' ') + ')');
}

export function ImageAtmosphere({ children, src, variant = 'wash' }: ImageAtmosphereProps) {
  const [result, setResult] = useState<{ colors: ReadonlyArray<string>; src: string }>();
  useEffect(() => {
    if (!src) {
      return;
    }
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      try {
        setResult({ colors: inks(image), src });
      } catch {
        // Canvas access may be restricted. Keep the neutral background.
      }
    };
    image.src = src;
    return () => {
      image.onload = null;
    };
  }, [src]);
  const colors = result?.src === src ? result.colors : [];
  return (
    <div
      className="nkzw-image-atmosphere"
      data-air={variant}
      data-nkzw={variant === 'light' ? 'dark' : undefined}
      style={
        {
          '--nkzw-ink-a': colors[0],
          '--nkzw-ink-b': colors[1],
          '--nkzw-ink-c': colors[2],
          '--nkzw-ink-d': colors[3],
        } as CSSProperties
      }
    >
      {variant === 'light' && src && <img alt="" className="nkzw-bleed" src={src} />}
      {typeof children === 'function' ? children(colors) : children}
    </div>
  );
}
