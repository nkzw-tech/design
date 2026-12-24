import { useId, type ReactNode } from 'react';
import { type Action, useSelection } from './useAction.js';
export type SegmentedControlProps<T extends string> = {
  className?: string;
  disabled?: boolean;
  itemClassName?: string;
  label: string;
  name?: string;
  options: ReadonlyArray<{ ariaLabel?: string; disabled?: boolean; label: ReactNode; value: T }>;
  value: T;
} & ({ action: Action<T>; onChange?: never } | { action?: never; onChange: (value: T) => void });

export function SegmentedControl<T extends string>({
  action,
  className,
  disabled,
  itemClassName,
  label,
  name,
  onChange,
  options,
  value,
}: SegmentedControlProps<T>) {
  const id = useId();
  const { pending, select, value: current } = useSelection(value, action, onChange);
  return (
    <div
      aria-busy={pending || undefined}
      aria-label={label}
      className={className}
      role="radiogroup"
    >
      {options.map((option) => (
        <label className={itemClassName} key={option.value}>
          <input
            aria-label={option.ariaLabel}
            checked={option.value === current}
            disabled={disabled || option.disabled || pending}
            name={name ?? id}
            onChange={() => select(option.value)}
            type="radio"
            value={option.value}
          />
          {option.label}
        </label>
      ))}
    </div>
  );
}
