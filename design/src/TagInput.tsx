import type { TypeaheadProps } from '@nkzw/typeahead';
import { startTransition, useActionState, useOptimistic, useRef } from 'react';
import { TypeaheadInput } from './TypeaheadInput.js';
import type { ChangeHandler } from './useAction.js';

export type TagInputProps<T> = Pick<
  TypeaheadProps<T>,
  | 'createEntry'
  | 'dataSource'
  | 'disabled'
  | 'emptyResult'
  | 'emptySuggestions'
  | 'id'
  | 'inputProps'
  | 'placeholder'
  | 'readOnly'
  | 'renderItem'
> & {
  className?: string;
  label: string;
  removeLabel?: (label: string) => string;
  stringify?: (tag: T) => string;
  toValue?: (tag: T) => string;
} & (
    | { tags?: never; value: ReadonlyArray<T> }
    | {
        /** @deprecated Use value. */
        tags: ReadonlyArray<T>;
        value?: never;
      }
  ) &
  (
    | (ChangeHandler<ReadonlyArray<T>> & { setTags?: never })
    | {
        action?: never;
        onChange?: never;
        /** @deprecated Use onChange. */
        setTags: (tags: ReadonlyArray<T>) => void;
      }
  );

function defaultRemoveLabel(tag: string) {
  return 'Remove ' + tag;
}

export function TagInput<T>({
  action,
  className,
  disabled,
  inputProps,
  label,
  onChange,
  readOnly,
  removeLabel = defaultRemoveLabel,
  setTags,
  stringify = String,
  tags: legacyTags,
  toValue = stringify,
  value,
  ...props
}: TagInputProps<T>) {
  const input = useRef<HTMLInputElement>(null);
  const [tags, preview] = useOptimistic(value ?? legacyTags);
  // Keep editing the optimistic list while React saves each full selection in order.
  const [, save, pending] = useActionState<void, ReadonlyArray<T>>(
    (_, next) => action?.(next),
    undefined,
  );
  function select(next: ReadonlyArray<T>) {
    if (action) {
      startTransition(() => {
        preview(next);
        save(next);
      });
    } else {
      (onChange ?? setTags)(next);
    }
  }
  const keys = tags.map((tag) => toValue(tag));
  const selected = new Set(keys);
  function remove(index: number) {
    if (!disabled && !readOnly && index >= 0) {
      select(tags.filter((_, i) => i !== index));
      input.current?.focus();
    }
  }
  return (
    <div
      aria-busy={pending || undefined}
      className={className}
      data-disabled={disabled || undefined}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          input.current?.focus();
        }
      }}
    >
      {tags.map((tag, index) => {
        const key = keys[index];
        const text = stringify === toValue ? key : stringify(tag);
        return (
          <span data-tag="" key={key}>
            {text}
            {!readOnly && (
              <button
                aria-label={removeLabel(text)}
                disabled={disabled}
                onClick={() => remove(index)}
                type="button"
              >
                ×
              </button>
            )}
          </span>
        );
      })}
      <TypeaheadInput
        {...props}
        clearOnSelect
        disabled={disabled}
        ignoreList={selected}
        inputProps={{ 'aria-label': label, ...inputProps }}
        inputRef={input}
        onBackspace={() => remove(tags.length - 1)}
        onSelect={({ data }) => {
          if (!selected.has(toValue(data))) {
            select([...tags, data]);
          }
        }}
        readOnly={readOnly}
      />
    </div>
  );
}
