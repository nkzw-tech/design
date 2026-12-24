import { useCallback, useRef } from 'react';
// Keep the portal inside the trigger's theme, including nested palettes and font overrides.
export function usePortal() {
  const container = useRef<HTMLElement | null>(null);
  const trigger = useCallback((node: HTMLElement | null) => {
    container.current =
      node?.closest<HTMLElement>('[data-nkzw], [data-nkzw-accent], [data-nkzw-shape]') ?? null;
  }, []);
  return { container, trigger };
}
