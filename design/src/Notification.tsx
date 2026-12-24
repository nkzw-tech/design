import { XIcon } from '@phosphor-icons/react/X';
import type { ReactNode } from 'react';
import { Button } from './react.js';
import type { Action } from './useAction.js';

export type NotificationProps = {
  children: ReactNode;
  className?: string;
  dismissLabel?: string;
  onDismiss?: () => void;
  role?: 'status' | 'alert';
  tone?: 'neutral' | 'success';
} & ({ action: Action; actionLabel: string } | { action?: never; actionLabel?: never });

export function Notification({
  action,
  actionLabel,
  children,
  className,
  dismissLabel = 'Dismiss notification',
  onDismiss,
  role = 'status',
  tone = 'neutral',
}: NotificationProps) {
  return (
    <div
      className={className ? 'nkzw-notification ' + className : 'nkzw-notification'}
      data-tone={tone}
    >
      <span role={role}>{children}</span>
      {action && (
        <Button action={action} className="nkzw-notification-action" variant="quiet">
          {actionLabel}
        </Button>
      )}
      {onDismiss && (
        <Button
          aria-label={dismissLabel}
          className="nkzw-notification-dismiss"
          icon={<XIcon weight="bold" />}
          iconOnly
          onClick={onDismiss}
          variant="quiet"
        />
      )}
    </div>
  );
}
