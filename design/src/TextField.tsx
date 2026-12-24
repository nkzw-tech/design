import { type ComponentProps, useRef } from 'react';
import { type Action, useAction } from './useAction.js';

export type TextFieldProps = ComponentProps<'input'> & { action?: Action<string> };

export function TextField({
  action,
  onBlur,
  onChange,
  onKeyDown,
  readOnly,
  ...props
}: TextFieldProps) {
  const { pending, run } = useAction(action);
  const edited = useRef(false);
  function commit(input: HTMLInputElement) {
    if (!edited.current || input.readOnly || input.disabled || !input.validity.valid) {
      return;
    }
    edited.current = false;
    run(input.value);
  }
  return (
    <input
      {...props}
      aria-busy={pending || undefined}
      onBlur={(event) => {
        onBlur?.(event);
        if (!event.defaultPrevented) {
          commit(event.currentTarget);
        }
      }}
      onChange={(event) => {
        edited.current = true;
        onChange?.(event);
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (
          action &&
          event.key === 'Enter' &&
          !event.nativeEvent.isComposing &&
          !event.defaultPrevented
        ) {
          event.preventDefault();
          commit(event.currentTarget);
        }
      }}
      readOnly={readOnly || pending}
    />
  );
}
