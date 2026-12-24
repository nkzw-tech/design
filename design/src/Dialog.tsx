import { Dialog as Base } from '@base-ui/react/dialog';
import { XIcon } from '@phosphor-icons/react/X';
import type { CSSProperties, ReactNode, RefObject } from 'react';
import { Button } from './react.js';
import { type Action, useAction } from './useAction.js';
import { usePortal } from './usePortal.js';

export type ModalProps = {
  className?: string;
  closeLabel?: string;
  onOpenChange: (open: boolean) => void;
  open: boolean;
  style?: CSSProperties;
  title: ReactNode;
};

export function Modal({
  busy,
  children,
  className,
  closeLabel = 'Close',
  compact,
  headerActions,
  initialFocus,
  onOpenChange,
  open,
  side,
  size = 'default',
  style,
  title,
}: ModalProps & {
  busy?: boolean;
  children: ReactNode;
  compact?: boolean;
  headerActions?: ReactNode;
  initialFocus?: RefObject<HTMLElement | null>;
  side?: 'left' | 'right';
  size?: DialogProps['size'];
}) {
  const { container, trigger } = usePortal();
  return (
    <Base.Root
      onOpenChange={(next, details) => {
        if (busy && !next) {
          details.cancel();
        } else {
          onOpenChange(next);
        }
      }}
      open={open}
    >
      <span hidden ref={trigger} />
      <Base.Portal className="nkzw-portal" container={container}>
        <Base.Backdrop className="nkzw-backdrop" />
        <Base.Popup
          aria-busy={busy || undefined}
          aria-modal="true"
          className={className ? `nkzw-dialog ${className}` : 'nkzw-dialog'}
          data-side={side}
          data-size={size}
          initialFocus={initialFocus}
          style={style}
        >
          <div className={compact ? 'nkzw-hidden-heading' : 'nkzw-dialog-header'}>
            <Base.Title>{title}</Base.Title>
            {headerActions && <div className="nkzw-row">{headerActions}</div>}
            <Base.Close
              aria-label={closeLabel}
              className="nkzw-button"
              data-variant="quiet"
              disabled={busy}
            >
              <XIcon aria-hidden size={16} />
            </Base.Close>
          </div>
          {children}
        </Base.Popup>
      </Base.Portal>
    </Base.Root>
  );
}

export type DialogProps = ModalProps & {
  busy?: boolean;
  children?: ReactNode;
  description?: ReactNode;
  headerActions?: ReactNode;
  initialFocus?: RefObject<HTMLElement | null>;
  size?: 'small' | 'default' | 'wide';
} & (
    | {
        action: Action;
        cancelLabel?: string;
        confirmLabel: string;
        footer?: never;
        tone?: 'success' | 'danger';
      }
    | {
        action?: never;
        cancelLabel?: never;
        confirmLabel?: never;
        footer?: ReactNode;
        tone?: never;
      }
  );

export function Dialog({
  action,
  busy,
  cancelLabel = 'Cancel',
  children,
  confirmLabel,
  description,
  footer,
  tone,
  ...modal
}: DialogProps) {
  const { pending, run } = useAction<void>(async () => {
    await action?.();
    modal.onOpenChange(false);
  });
  const locked = busy || pending;
  return (
    <Modal {...modal} busy={locked}>
      <div className="nkzw-dialog-content" inert={locked}>
        {description && <Base.Description>{description}</Base.Description>}
        {children}
      </div>
      {(action || footer) && (
        <div className="nkzw-dialog-footer" inert={busy}>
          {action ? (
            <>
              <Base.Close className="nkzw-button" disabled={locked}>
                {cancelLabel}
              </Base.Close>
              <Button disabled={locked} onClick={() => run()} tone={tone} variant="primary">
                {confirmLabel}
              </Button>
            </>
          ) : (
            footer
          )}
        </div>
      )}
    </Modal>
  );
}
