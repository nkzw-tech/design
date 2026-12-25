import type { TypeaheadProps } from '@nkzw/typeahead';
import { useRef } from 'react';
import { TypeaheadInput } from './TypeaheadInput.js';
import { type Action, useSelection } from './useAction.js';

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
  tags: ReadonlyArray<T>;
  toValue?: (tag: T) => string;
} & (
    | { action: Action<ReadonlyArray<T>>; setTags?: never }
    | { action?: never; setTags: (tags: ReadonlyArray<T>) => void }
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
  readOnly,
  removeLabel = defaultRemoveLabel,
  setTags,
  stringify = String,
  tags: committed,
  toValue = stringify,
  ...props
}: TagInputProps<T>) {
  const input = useRef<HTMLInputElement>(null);
  const { pending, select, value: tags } = useSelection(committed, action, setTags);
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
                disabled={disabled || pending}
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
        readOnly={readOnly || pending}
      />
    </div>
  );
}
