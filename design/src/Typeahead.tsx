import type { TypeaheadDataSourceEntry, TypeaheadProps as BaseProps } from '@nkzw/typeahead';
import { SearchInput } from './SearchInput.js';
import { TypeaheadInput } from './TypeaheadInput.js';
import { type Action, useAction } from './useAction.js';

export type TypeaheadProps<T> = BaseProps<T> & {
  action?: Action<TypeaheadDataSourceEntry<T>>;
  clearable?: boolean;
  clearLabel?: string;
  variant?: 'plain' | 'with-icon' | 'filled';
};

export function Typeahead<T>({
  action,
  clearable = false,
  clearLabel,
  inputProps,
  onSelect,
  readOnly,
  renderInput,
  variant = 'with-icon',
  ...props
}: TypeaheadProps<T>) {
  const { pending, run } = useAction(action);
  return (
    <div className={'nkzw-search nkzw-search-' + variant}>
      <TypeaheadInput
        {...props}
        inputProps={{ ...inputProps, 'aria-busy': pending || undefined }}
        onSelect={(entry) => {
          const next = onSelect?.(entry);
          run(entry);
          return next;
        }}
        readOnly={readOnly || pending}
        renderInput={
          variant === 'plain' && !clearable
            ? renderInput
            : (input, clear) => (
                <SearchInput
                  clearLabel={clearLabel}
                  icon={variant !== 'plain'}
                  onClear={
                    clearable && input.value && !input.disabled && !input.readOnly
                      ? clear
                      : undefined
                  }
                >
                  {renderInput ? renderInput(input) : <input {...input} />}
                </SearchInput>
              )
        }
      />
    </div>
  );
}
