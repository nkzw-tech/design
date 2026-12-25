import type { ReactNode } from 'react';
import { Button } from './Button.js';
import type { ActionTone } from './props.js';
import type { Action } from './useAction.js';

export type BadgeProps = {
  action?: Action;
  'aria-label'?: string;
  children: ReactNode;
  className?: string;
  title?: string;
  tone?: ActionTone;
  variant?: 'soft' | 'outline';
};

export function Badge({
  action,
  children,
  className,
  tone,
  variant = 'soft',
  ...attributes
}: BadgeProps) {
  const props = {
    ...attributes,
    className: className ? 'nkzw-badge ' + className : 'nkzw-badge',
    'data-tone': tone === 'neutral' ? undefined : tone,
    'data-variant': variant,
  };
  return action ? (
    <Button {...props} action={action}>
      {children}
    </Button>
  ) : (
    <span {...props}>{children}</span>
  );
}
