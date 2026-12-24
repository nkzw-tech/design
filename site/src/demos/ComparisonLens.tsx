import { ComparisonLens } from '@nkzw/design/comparison-lens';
import { prints } from '../prints.js';
export function Demo(props: { size: number; variant: 'circle' | 'squircle' | 'split' }) {
  const src = prints[3].src;
  return (
    <ComparisonLens
      after={<img alt="" src={src} />}
      before={<img alt="" src={src} style={{ filter: 'grayscale(1)' }} />}
      label="Reveal Blue hour in color"
      {...props}
    />
  );
}
