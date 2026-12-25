import type { TypeaheadDataSourceEntry, TypeaheadProps as BaseProps } from '@nkzw/typeahead';
import type { FieldVariant } from './props.js';
import { SearchInput } from './SearchInput.js';
import { TypeaheadInput } from './TypeaheadInput.js';
import { type Action, useAction } from './useAction.js';

export type TypeaheadProps<T> = BaseProps<T> & {
  action?: Action<TypeaheadDataSourceEntry<T>>;
  clearable?: boolean;
  clearLabel?: string;
  icon?: boolean;
  /** Prefer the icon prop over the legacy plain and with-icon variants. */
  variant?: FieldVariant | 'plain' | 'with-icon';
};

export function Typeahead<T>({
  action,
  clearable = false,
  clearLabel,
  icon,
  inputProps,
  onSelect,
  readOnly,
  renderInput,
  variant = 'outline',
  ...props
}: TypeaheadProps<T>) {
  const { pending, run } = useAction(action);
  const showIcon = icon ?? variant !== 'plain';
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
          !showIcon && !clearable && renderInput
            ? renderInput
            : (input, clear) => (
                <SearchInput
                  clearLabel={clearLabel}
                  icon={showIcon}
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
