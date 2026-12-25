import { CheckIcon } from '@phosphor-icons/react/Check';
import { CopyIcon } from '@phosphor-icons/react/Copy';
import { useState } from 'react';
import { useMessages } from './locale.js';
import { Button, StableLabel, type ButtonProps } from './react.js';
import type { Action } from './useAction.js';
import { useCopiedState } from './useCopiedState.js';
export type CopyButtonProps = {
  action?: Action<string>;
  children?: string;
  className?: string;
  copiedLabel?: string;
  iconOnly?: boolean;
  inline?: boolean;
  size?: ButtonProps['size'];
  text: string;
  /** Prefer iconOnly over the legacy icon-only and with-label variants. */
  variant?: ButtonProps['variant'] | 'with-label' | 'icon-only';
};

export function CopyButton(props: CopyButtonProps) {
  return <CopyAction key={props.text} {...props} />;
}

function CopyAction({
  action,
  children: childrenProp,
  className,
  copiedLabel: copiedLabelProp,
  iconOnly,
  inline,
  size,
  text,
  variant = 'primary',
}: CopyButtonProps) {
  const m = useMessages();
  const children = childrenProp === undefined ? m.copy : childrenProp;
  const copiedLabel = copiedLabelProp === undefined ? m.copied : copiedLabelProp;
  const [copied, markCopied] = useCopiedState(1800);
  const [manual, setManual] = useState(false);
  const hideLabel = iconOnly ?? variant === 'icon-only';
  const label = copied ? copiedLabel : children;
  const control = (
    <>
      <Button
        action={async () => {
          try {
            if (action) {
              await action(text);
            } else {
              await navigator.clipboard.writeText(text);
            }
            setManual(false);
            markCopied();
          } catch {
            setManual(true);
          }
        }}
        aria-live="polite"
        className={className ? 'nkzw-copy ' + className : 'nkzw-copy'}
        data-copied={copied || undefined}
        disabled={!text}
        icon={copied ? <CheckIcon /> : <CopyIcon />}
        onClick={inline ? (event) => event.stopPropagation() : undefined}
        onKeyDown={
          inline
            ? (event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.stopPropagation();
                }
              }
            : undefined
        }
        size={size}
        title={hideLabel ? label : undefined}
        variant={variant === 'quiet' ? 'quiet' : 'primary'}
        {...(hideLabel
          ? { children: label, iconOnly: true }
          : { children: <StableLabel reserve={[children, copiedLabel]}>{label}</StableLabel> })}
      />
      {manual && (
        <textarea
          aria-label={m.copyManually}
          autoFocus
          className="nkzw-input"
          onFocus={(event) => event.target.select()}
          readOnly
          value={text}
        />
      )}
    </>
  );
  return inline ? control : <div className="nkzw-stack">{control}</div>;
}
