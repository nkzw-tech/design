import { useOptimistic, useRef, useTransition } from 'react';

export type Action<T = void> = (value: T) => void | Promise<void>;

// Synchronous updates and transition actions are mutually exclusive.
export type ChangeHandler<T> =
  | { action: Action<T>; onChange?: never }
  | { action?: never; onChange: (value: T) => void };

export function useAction<T>(action?: Action<T>) {
  const [pending, startTransition] = useTransition();
  const running = useRef(false);
  function run(value: T) {
    if (!action || running.current || pending) {
      return;
    }
    startTransition(() => {
      const result = action(value);
      if (result && typeof result.then === 'function') {
        running.current = true;
        return Promise.resolve(result).finally(() => {
          running.current = false;
        });
      }
    });
  }
  return { pending, run };
}

// The parent owns the committed value. React rolls back an uncommitted selection.
export function useSelection<T>(value: T, action?: Action<T>, change?: (next: T) => void) {
  const [optimistic, setOptimistic] = useOptimistic(value);
  const { pending, run } = useAction<T>((next) => {
    setOptimistic(() => next);
    return action?.(next);
  });
  return { pending, select: action ? run : change!, value: optimistic };
}
