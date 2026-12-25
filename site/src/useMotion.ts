import { useSyncExternalStore } from 'react';

const query = '(prefers-reduced-motion: no-preference)';
function subscribe(refresh: () => void) {
  const motion = matchMedia(query);
  motion.addEventListener('change', refresh);
  return () => motion.removeEventListener('change', refresh);
}

export function useMotion() {
  return useSyncExternalStore(
    subscribe,
    () => matchMedia(query).matches,
    () => false,
  );
}
