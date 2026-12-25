import { useRef, useState, type ComponentProps, type ReactElement } from 'react';
import { useFormStatus } from 'react-dom';
import { type Action, useAction } from './useAction.js';

export type ButtonProps = ComponentProps<'button'> & {
  action?: Action;
  iconPosition?: 'start' | 'end';
} & (
    | { icon?: ReactElement; iconOnly?: false }
    | ({ icon: ReactElement; iconOnly: boolean } & (
        | { children: string }
        | { 'aria-label': string }
      ))
  ) &
  (
    | { fixedWidth?: number; pendingLabel?: never }
    | { children: string; fixedWidth: number; pendingLabel: string }
  );

export function Button({
  action,
  children,
  disabled,
  fixedWidth,
  icon,
  iconOnly,
  iconPosition = 'start',
  onClick,
  pendingLabel,
  style,
  ...props
}: ButtonProps) {
  const { pending: running, run } = useAction(action);
  const { pending: submitting } = useFormStatus();
  const pending = running || (props.type === 'submit' && submitting);
  // JavaScript callers get the same safe default as TypeScript callers.
  const fixed = fixedWidth != null && Number.isFinite(fixedWidth) && fixedWidth > 0;
  const canSwap = fixed && typeof children === 'string' && typeof pendingLabel === 'string';
  const labels = useRef<HTMLSpanElement>(null);
  const [fits, setFits] = useState(false);
  const showPending = pending && fits;
  const glyph = icon && (
    <span aria-hidden="true" className="nkzw-button-icon">
      {icon}
    </span>
  );
  const hideLabel = iconOnly && !!glyph;
  return (
    <button
      type="button"
      {...props}
      aria-busy={pending || props['aria-busy']}
      aria-label={
        props['aria-label'] ?? (hideLabel && typeof children === 'string' ? children : undefined)
      }
      data-icon={glyph && !hideLabel ? iconPosition : undefined}
      data-icon-only={hideLabel || undefined}
      disabled={disabled || pending}
      onClick={(event) => {
        onClick?.(event);
        if (action && !event.defaultPrevented) {
          event.preventDefault();
          const node = labels.current;
          if (node) {
            setFits(node.clientWidth > 0 && node.scrollWidth <= node.clientWidth);
          }
          run();
        }
      }}
      style={
        fixed
          ? {
              ...style,
              boxSizing: 'border-box',
              flex: 'none',
              maxWidth: fixedWidth,
              minWidth: fixedWidth,
              width: fixedWidth,
            }
          : style
      }
    >
      {iconPosition === 'start' && glyph}
      {hideLabel ? null : canSwap ? (
        <span
          ref={labels}
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1fr)',
            minWidth: 0,
            overflow: 'hidden',
            whiteSpace: 'nowrap',
            width: '100%',
          }}
        >
          <span style={{ gridArea: '1 / 1', visibility: showPending ? 'hidden' : 'visible' }}>
            {children}
          </span>
          <span style={{ gridArea: '1 / 1', visibility: showPending ? 'visible' : 'hidden' }}>
            {pendingLabel}
          </span>
        </span>
      ) : (
        children
      )}
      {iconPosition === 'end' && glyph}
    </button>
  );
}
