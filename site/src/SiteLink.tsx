import { Link, type LinkProps } from '@void/react';
import { useSyncExternalStore } from 'react';

const query = '(prefers-reduced-motion: no-preference)';
function subscribe(refresh: () => void) {
  const motion = matchMedia(query);
  motion.addEventListener('change', refresh);
  return () => motion.removeEventListener('change', refresh);
}

export function SiteLink(props: LinkProps) {
  const animate = useSyncExternalStore(
    subscribe,
    () => matchMedia(query).matches,
    () => false,
  );
  return (
    <Link
      {...props}
      prefetch={props.href.toString().includes('#') ? 'hover' : 'visible'}
      viewTransition={animate}
    />
  );
}
