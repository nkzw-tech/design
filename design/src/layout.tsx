import type { ComponentProps } from 'react';
import '#styles/layout';

export const gaps = [0, 4, 8, 12, 16, 20, 24, 28, 32, 36, 40, 44, 48] as const;
export type Gap = (typeof gaps)[number];

export const spacing = {
  controls: 8,
  features: 24,
  grid: 16,
  label: 4,
  page: 48,
  section: 32,
  stack: 12,
} as const satisfies Record<string, Gap>;

export type GridProps = ComponentProps<'div'> & {
  /** Maximum columns. By default fit as many 240px tracks as the container allows. */
  columns?: 1 | 2 | 3 | 4;
  gap?: Gap;
};

export function Grid({ className, columns, gap, ...props }: GridProps) {
  return (
    <div
      {...props}
      className={className ? 'nkzw-grid ' + className : 'nkzw-grid'}
      data-nkzw-columns={columns}
      data-nkzw-gap={gap}
    />
  );
}

export type PageProps = ComponentProps<'div'> & {
  width?: 'reading' | 'standard' | 'wide';
};

export function Page({ className, width, ...props }: PageProps) {
  return (
    <div
      {...props}
      className={className ? 'nkzw-page ' + className : 'nkzw-page'}
      data-nkzw-width={width}
    />
  );
}
