import { useSyncExternalStore } from 'react';

const memory = new Map<string, string>();
const changed = 'apollo-preference-change';
function subscribe(refresh: () => void) {
  window.addEventListener('storage', refresh);
  window.addEventListener('pageshow', refresh);
  window.addEventListener(changed, refresh);
  return () => {
    window.removeEventListener('storage', refresh);
    window.removeEventListener('pageshow', refresh);
    window.removeEventListener(changed, refresh);
  };
}

// Keep SSR and hydration on the same defaults. Read saved values immediately on client navigation.
export function useStoredValue(key: string) {
  const value = useSyncExternalStore(
    subscribe,
    () => {
      if (memory.has(key)) {
        return memory.get(key) ?? null;
      }
      try {
        return localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    () => null,
  );
  function save(next: string) {
    try {
      localStorage.setItem(key, next);
      memory.delete(key);
    } catch {
      memory.set(key, next);
    }
    window.dispatchEvent(new Event(changed));
  }
  return [value, save] as const;
}
