import type { CSSProperties } from 'react';

export function sliderStyle(value: number, min: number, max: number): CSSProperties {
  const position = max > min ? (value - min) / (max - min) : 0;
  return { '--nkzw-slider-position': Math.min(1, Math.max(0, position)) } as CSSProperties;
}
