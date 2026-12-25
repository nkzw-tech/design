import { CheckCircleIcon } from '@phosphor-icons/react/CheckCircle';
import { InfoIcon } from '@phosphor-icons/react/Info';
import { NoteIcon } from '@phosphor-icons/react/Note';
import { WarningIcon } from '@phosphor-icons/react/Warning';
import { WarningOctagonIcon } from '@phosphor-icons/react/WarningOctagon';
import type { ComponentProps, ReactNode } from 'react';
import { useMessages } from './locale.js';
import type { FeedbackTone } from './props.js';

const tones: Record<
  FeedbackTone,
  { Icon: typeof InfoIcon; label: 'danger' | 'context' | 'note' | 'success' | 'warning' }
> = {
  danger: { Icon: WarningOctagonIcon, label: 'danger' },
  neutral: { Icon: NoteIcon, label: 'context' },
  note: { Icon: InfoIcon, label: 'note' },
  success: { Icon: CheckCircleIcon, label: 'success' },
  warning: { Icon: WarningIcon, label: 'warning' },
};

export type NoteProps = Omit<ComponentProps<'div'>, 'title'> & {
  children: ReactNode;
  icon?: ReactNode;
  inlineTitle?: boolean;
  title?: ReactNode;
  tone?: FeedbackTone;
  variant?: 'tint' | 'rule' | 'border';
};

export function Note({
  children,
  className,
  icon,
  inlineTitle,
  title,
  tone = 'note',
  variant = 'tint',
  ...props
}: NoteProps) {
  const m = useMessages();

  const { Icon, label } = tones[tone];
  return (
    <div
      aria-label={title ? undefined : m[label]}
      className={className ? 'nkzw-note ' + className : 'nkzw-note'}
      data-tone={tone}
      data-variant={variant}
      role="note"
      {...props}
    >
      <span aria-hidden="true" className="nkzw-note-icon">
        {icon ?? <Icon weight="fill" />}
      </span>
      <div className="nkzw-note-content">
        {title ? (
          <strong className="nkzw-note-title" data-inline={inlineTitle || undefined}>
            {title}
          </strong>
        ) : null}
        {children}
      </div>
    </div>
  );
}
