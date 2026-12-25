import { XIcon } from '@phosphor-icons/react/X';
import type { ReactNode } from 'react';
import { useMessages } from './locale.js';
import type { FeedbackTone } from './props.js';
import { Button } from './react.js';
import type { Action } from './useAction.js';

export type NotificationProps = {
  children: ReactNode;
  className?: string;
  dismissLabel?: string;
  onDismiss?: () => void;
  role?: 'status' | 'alert';
  tone?: FeedbackTone;
} & ({ action: Action; actionLabel: string } | { action?: never; actionLabel?: never });

export function Notification({
  action,
  actionLabel,
  children,
  className,
  dismissLabel: dismissLabelProp,
  onDismiss,
  role,
  tone = 'neutral',
}: NotificationProps) {
  const m = useMessages();
  const dismissLabel = dismissLabelProp === undefined ? m.dismissNotification : dismissLabelProp;
  return (
    <div
      className={className ? 'nkzw-notification ' + className : 'nkzw-notification'}
      data-tone={tone}
    >
      <span role={role ?? (tone === 'danger' ? 'alert' : 'status')}>{children}</span>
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
