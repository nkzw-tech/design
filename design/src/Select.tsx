import { CaretDownIcon } from '@phosphor-icons/react/CaretDown';
import type { ComponentProps } from 'react';
import type { FieldVariant } from './props.js';
import { type ChangeHandler, useSelection } from './useAction.js';

export type SelectProps = Omit<
  ComponentProps<'select'>,
  'multiple' | 'onChange' | 'value' | 'defaultValue' | 'size'
> & {
  rootClassName?: string;
  value: string;
  variant?: FieldVariant;
} & ChangeHandler<string>;

export function Select({
  action,
  disabled,
  onChange,
  rootClassName,
  value,
  variant = 'outline',
  ...props
}: SelectProps) {
  const { pending, select, value: current } = useSelection(value, action, onChange);
  return (
    <span
      className={rootClassName ? 'nkzw-select ' + rootClassName : 'nkzw-select'}
      data-variant={variant}
    >
      <select
        {...props}
        aria-busy={pending || undefined}
        disabled={disabled || pending}
        onChange={(event) => select(event.currentTarget.value)}
        value={current}
      />
      <CaretDownIcon aria-hidden size={12} weight="bold" />
    </span>
  );
}
