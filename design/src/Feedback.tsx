import { ImageBrokenIcon } from '@phosphor-icons/react/ImageBroken';
import { useState, type ComponentProps, type ReactNode } from 'react';
import { useMessages } from './locale.js';
import type { FeedbackTone } from './props.js';
import { Button, StableLabel } from './react.js';
import type { Action } from './useAction.js';

export type NoticeProps = {
  action?: Action;
  actionLabel?: string;
  children?: ReactNode;
  reserve?: { messages?: ReadonlyArray<string>; titles?: ReadonlyArray<string> };
  title: string;
  tone?: FeedbackTone;
};

export function Notice({
  action,
  actionLabel,
  children,
  reserve,
  title,
  tone = 'neutral',
}: NoticeProps) {
  const m = useMessages();

  return (
    <div className="nkzw-notice" data-tone={tone}>
      <div aria-atomic="true" role={tone === 'danger' ? 'alert' : 'status'}>
        <strong>
          <StableLabel reserve={reserve?.titles ?? []}>{title}</StableLabel>
        </strong>
        {reserve?.messages && (typeof children === 'string' || children == null) ? (
          <StableLabel reserve={reserve.messages}>{children ?? ''}</StableLabel>
        ) : (
          children
        )}
      </div>
      {(actionLabel || action) && (
        <Button
          action={action}
          disabled={!action}
          style={{ visibility: action ? 'visible' : 'hidden' }}
        >
          {actionLabel ?? m.retry}
        </Button>
      )}
    </div>
  );
}

export type EmptyStateProps = {
  actions?: ReactNode;
  children?: ReactNode;
  icon?: ReactNode;
  title: string;
};
export function EmptyState({ actions, children, icon, title }: EmptyStateProps) {
  return (
    <div className="nkzw-empty">
      {icon && <span aria-hidden>{icon}</span>}
      <strong>{title}</strong>
      {children && <div className="nkzw-hint">{children}</div>}
      {actions}
    </div>
  );
}

export type ProgressProps = { label: string; max?: number; showValue?: boolean; value?: number };
export function Progress({ label, max = 100, showValue = true, value }: ProgressProps) {
  const total = max > 0 ? max : 100;
  const current = value == null ? undefined : Math.min(total, Math.max(0, value));
  return (
    <label className="nkzw-progress">
      <span>{label}</span>
      {showValue && current != null && (
        <span aria-hidden>
          {current} / {total}
        </span>
      )}
      <progress aria-label={label} max={total} value={current} />
    </label>
  );
}

export type ValidationSummaryProps = {
  errors: ReadonlyArray<{ id: string; message: string }>;
  ref?: ComponentProps<'div'>['ref'];
  title?: string;
};
export function ValidationSummary({ errors, ref, title: titleProp }: ValidationSummaryProps) {
  const m = useMessages();
  const title = titleProp === undefined ? m.checkFields : titleProp;
  if (!errors.length) {
    return null;
  }
  return (
    <div className="nkzw-validation" ref={ref} tabIndex={-1}>
      <Notice title={title} tone="danger">
        <ul>
          {errors.map(({ id, message }) => (
            <li key={id}>
              <a
                className="nkzw-link"
                href={'#' + id}
                onClick={(event) => {
                  const field = document.getElementById(id);
                  if (field) {
                    event.preventDefault();
                    field.focus();
                  }
                }}
              >
                {message}
              </a>
            </li>
          ))}
        </ul>
      </Notice>
    </div>
  );
}

export type ImageProps = Omit<ComponentProps<'img'>, 'src' | 'alt'> & {
  alt: string;
  aspectRatio?: number | string;
  caption?: ReactNode;
  fallback?: ReactNode;
  fit?: 'contain' | 'cover';
  /** @deprecated Use aspectRatio. */
  ratio?: string;
  src: string;
};
export function Image({
  alt,
  aspectRatio,
  caption,
  fallback,
  fit = 'cover',
  onError,
  ratio,
  src,
  ...props
}: ImageProps) {
  const m = useMessages();

  const [failed, setFailed] = useState<string>();
  return (
    <figure className="nkzw-image">
      <div style={{ aspectRatio: aspectRatio ?? ratio ?? '16 / 9' }}>
        {!src || failed === src ? (
          <span aria-label={alt || m.imageUnavailable} role="img">
            {fallback ?? <ImageBrokenIcon size={32} weight="duotone" />}
          </span>
        ) : (
          <img
            {...props}
            alt={alt}
            onError={(event) => {
              setFailed(src);
              onError?.(event);
            }}
            src={src}
            style={{ objectFit: fit, ...props.style }}
          />
        )}
      </div>
      {caption && <figcaption className="nkzw-hint">{caption}</figcaption>}
    </figure>
  );
}
