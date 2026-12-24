import BaseTypeahead, {
  type TypeaheadControls,
  type TypeaheadDataSourceEntry,
  type TypeaheadProps as BaseProps,
} from '@nkzw/typeahead';
import { useCallback, useRef, type Ref } from 'react';
import { SearchInput } from './SearchInput.js';
import { type Action, useAction } from './useAction.js';

function forwardControls(ref: Ref<TypeaheadControls> | undefined, value: TypeaheadControls | null) {
  if (typeof ref === 'function') {
    return ref(value);
  }
  if (ref) {
    ref.current = value;
  }
}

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
  controlsRef,
  inputProps,
  onSelect,
  readOnly,
  renderInput,
  variant = 'with-icon',
  ...props
}: TypeaheadProps<T>) {
  const { pending, run } = useAction(action);
  const controls = useRef<TypeaheadControls>(null);
  const setControls = useCallback(
    (value: TypeaheadControls | null) => {
      controls.current = value;
      return forwardControls(controlsRef, value);
    },
    [controlsRef],
  );
  function clear() {
    controls.current?.focus();
    controls.current?.clear();
  }
  return (
    <div className={'nkzw-search nkzw-search-' + variant}>
      <BaseTypeahead
        {...props}
        controlsRef={clearable ? setControls : controlsRef}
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
            : (input) => (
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
