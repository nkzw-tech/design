import { Link, type LinkProps } from '@void/react';
import { useMotion } from './useMotion.js';

export function SiteLink(props: LinkProps) {
  const animate = useMotion();
  return (
    <Link
      {...props}
      prefetch={props.href.toString().includes('#') ? 'hover' : 'visible'}
      viewTransition={animate}
    />
  );
}
