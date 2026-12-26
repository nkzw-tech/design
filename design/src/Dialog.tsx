import { Dialog as Base } from '@base-ui/react/dialog';
import { XIcon } from '@phosphor-icons/react/X';
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from 'react';
import { useMessages } from './locale.js';
import type { ActionTone } from './props.js';
import { Button } from './react.js';
import { useAction } from './useAction.js';
import { usePortal } from './usePortal.js';

// Base UI knows about React descendants, but sibling portals can stack too.
// Keep the top backdrop through the popup's exit, until its ref detaches.
const stacks = new WeakMap<Element, Array<HTMLElement>>();

function trackBackdrop(backdrop: HTMLDivElement | null) {
  const portal = backdrop?.parentElement;
  // Without a theme root, Base UI can put a nested portal inside its parent portal.
  const container = portal?.parentElement?.closest(':not(.nkzw-portal)');
  if (!portal || !container) {
    return;
  }

  const stack = stacks.get(container) ?? [];
  stacks.set(container, stack);
  const update = () => {
    stack.forEach((entry, index) => {
      const depth = stack.length - index - 1;
      entry.dataset.nkzwStack = depth ? 'covered' : stack.length > 1 ? 'top' : 'single';
      entry.style.setProperty('--nkzw-dialog-depth', String(depth));
    });
  };
  stack.push(portal);
  update();
  return () => {
    stack.splice(stack.indexOf(portal), 1);
    update();
  };
}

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
  closeLabel: closeLabelProp,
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
  const m = useMessages();
  const closeLabel = closeLabelProp === undefined ? m.close : closeLabelProp;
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
        <Base.Backdrop className="nkzw-backdrop" forceRender ref={trackBackdrop} />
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
        /** Return false to keep the dialog open for recovery. */
        action: () => void | boolean | Promise<void | boolean>;
        cancelLabel?: string;
        confirmLabel: string;
        footer?: never;
        tone?: ActionTone;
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
  cancelLabel: cancelLabelProp,
  children,
  confirmLabel,
  description,
  footer,
  onOpenChange,
  open,
  tone,
  ...modal
}: DialogProps) {
  const m = useMessages();
  const cancelLabel = cancelLabelProp === undefined ? m.cancel : cancelLabelProp;
  const [confirmation, confirm] = useState(0);
  const handled = useRef(0);
  const { pending, run } = useAction<void>(async () => {
    if ((await action?.()) !== false) {
      confirm((count) => count + 1);
    }
  });
  const locked = busy || pending;
  // A queued action can return void and set busy in the same transition.
  // Wait for the parent's committed state before requesting dismissal.
  useEffect(() => {
    if (confirmation !== handled.current && (!open || !locked)) {
      handled.current = confirmation;
      if (open) {
        onOpenChange(false);
      }
    }
  }, [confirmation, locked, onOpenChange, open]);
  return (
    <Modal {...modal} busy={locked} onOpenChange={onOpenChange} open={open}>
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
