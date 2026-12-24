import { CheckIcon } from '@phosphor-icons/react/Check';
import { CopyIcon } from '@phosphor-icons/react/Copy';
import { useState } from 'react';
import { Button, StableLabel } from './react.js';
import type { Action } from './useAction.js';
import { useCopiedState } from './useCopiedState.js';
export type CopyButtonProps = {
  action?: Action<string>;
  children?: string;
  className?: string;
  copiedLabel?: string;
  iconOnly?: boolean;
  inline?: boolean;
  text: string;
  variant?: 'with-label' | 'icon-only' | 'quiet';
};

export function CopyButton(props: CopyButtonProps) {
  return <CopyAction key={props.text} {...props} />;
}

function CopyAction({
  action,
  children = 'Copy',
  className,
  copiedLabel = 'Copied',
  iconOnly,
  inline,
  text,
  variant = 'with-label',
}: CopyButtonProps) {
  const [copied, markCopied] = useCopiedState(1800);
  const [manual, setManual] = useState(false);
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
        title={iconOnly || variant === 'icon-only' ? label : undefined}
        variant={variant === 'quiet' ? 'quiet' : 'primary'}
        {...((iconOnly ?? variant === 'icon-only')
          ? { children: label, iconOnly: true }
          : { children: <StableLabel reserve={[children, copiedLabel]}>{label}</StableLabel> })}
      />
      {manual && (
        <textarea
          aria-label="Copy manually"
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
