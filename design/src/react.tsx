import type { CSSProperties } from 'react';
import { Button as BaseButton, type ButtonProps as BaseButtonProps } from './Button.js';
import type { CardMotion } from './cards.js';
import {
  NumberInput as BaseNumberInput,
  type NumberInputProps as BaseNumberInputProps,
} from './NumberInput.js';
import type { ActionTone, ControlSize, FieldVariant } from './props.js';
import type { ShimmerVariant } from './Shimmer.js';
export type ButtonProps = BaseButtonProps & {
  appearance?: 'flat' | 'raised' | 'tinted';
  motion?: CardMotion;
  shimmer?: boolean | ShimmerVariant;
  size?: ControlSize;
  tone?: ActionTone;
  variant?: 'primary' | 'quiet';
};

export function Button({
  appearance = 'flat',
  className,
  motion,
  shimmer,
  size,
  tone,
  variant,
  ...props
}: ButtonProps) {
  return (
    <BaseButton
      className={className ? `nkzw-button ${className}` : 'nkzw-button'}
      data-appearance={appearance}
      data-nkzw-motion={motion}
      data-nkzw-shimmer={shimmer === true ? 'silver' : shimmer || undefined}
      data-size={size}
      data-tone={tone === 'neutral' ? undefined : tone}
      data-variant={variant}
      {...props}
    />
  );
}

export function StableLabel({
  children,
  reserve,
}: {
  children: string;
  reserve: ReadonlyArray<string>;
}) {
  return (
    <span className="nkzw-stable-label">
      {reserve.map((label, i) => (
        <span aria-hidden="true" key={i}>
          {label}
        </span>
      ))}
      <span>{children}</span>
    </span>
  );
}

export type NumberInputProps = BaseNumberInputProps & { variant?: FieldVariant };

export function NumberInput({
  className,
  size,
  style,
  variant = 'outline',
  ...props
}: NumberInputProps) {
  const classes = 'nkzw-input nkzw-field nkzw-field-' + variant + ' nkzw-number';
  return (
    <BaseNumberInput
      {...props}
      className={className ? classes + ' ' + className : classes}
      size={size}
      style={size ? ({ '--nkzw-number-width': size + 'ch', ...style } as CSSProperties) : style}
    />
  );
}
