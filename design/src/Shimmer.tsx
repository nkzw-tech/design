import type { CSSProperties, ReactNode } from 'react';

export const shimmerVariants = ['silver', 'pearl', 'pulse'] as const;
export type ShimmerVariant = (typeof shimmerVariants)[number];
export type ShimmerProps = {
  as?: 'div' | 'span';
  children: ReactNode;
  className?: string;
  loading?: boolean;
  style?: CSSProperties;
  variant?: ShimmerVariant;
};

export function Shimmer({
  as: Element = 'div',
  children,
  className,
  loading = true,
  style,
  variant = 'silver',
}: ShimmerProps) {
  return (
    <Element
      aria-busy={loading || undefined}
      className={className ? 'nkzw-shimmer ' + className : 'nkzw-shimmer'}
      data-nkzw-shimmer={variant}
      inert={loading}
      style={style}
    >
      {children}
    </Element>
  );
}
