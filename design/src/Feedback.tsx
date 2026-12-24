import { ImageBrokenIcon } from '@phosphor-icons/react/ImageBroken';
import { useState, type ComponentProps, type ReactNode } from 'react';
import { Button, StableLabel } from './react.js';
import type { Action } from './useAction.js';

export type NoticeProps = {
  action?: Action;
  actionLabel?: string;
  children?: ReactNode;
  reserve?: { messages?: ReadonlyArray<string>; titles?: ReadonlyArray<string> };
  title: string;
  tone?: 'neutral' | 'success' | 'danger';
};

export function Notice({
  action,
  actionLabel,
  children,
  reserve,
  title,
  tone = 'neutral',
}: NoticeProps) {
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
          {actionLabel ?? 'Retry'}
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
export function ValidationSummary({
  errors,
  ref,
  title = 'Check these fields',
}: ValidationSummaryProps) {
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
  caption?: ReactNode;
  fallback?: ReactNode;
  fit?: 'contain' | 'cover';
  ratio?: string;
  src: string;
};
export function Image({
  alt,
  caption,
  fallback,
  fit = 'cover',
  onError,
  ratio = '16 / 9',
  src,
  ...props
}: ImageProps) {
  const [failed, setFailed] = useState<string>();
  return (
    <figure className="nkzw-image">
      <div style={{ aspectRatio: ratio }}>
        {!src || failed === src ? (
          <span aria-label={alt || 'Image unavailable'} role="img">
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
