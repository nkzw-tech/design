import { CheckCircleIcon } from '@phosphor-icons/react/CheckCircle';
import { InfoIcon } from '@phosphor-icons/react/Info';
import { NoteIcon } from '@phosphor-icons/react/Note';
import { WarningIcon } from '@phosphor-icons/react/Warning';
import { WarningOctagonIcon } from '@phosphor-icons/react/WarningOctagon';
import type { ComponentProps, ReactNode } from 'react';

const tones = {
  danger: { Icon: WarningOctagonIcon, label: 'Danger' },
  neutral: { Icon: NoteIcon, label: 'Context' },
  note: { Icon: InfoIcon, label: 'Note' },
  success: { Icon: CheckCircleIcon, label: 'Success' },
  warning: { Icon: WarningIcon, label: 'Warning' },
};

export type NoteProps = Omit<ComponentProps<'div'>, 'title'> & {
  children: ReactNode;
  icon?: ReactNode;
  inlineTitle?: boolean;
  title?: ReactNode;
  tone?: 'note' | 'warning' | 'danger' | 'success' | 'neutral';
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
  const { Icon, label } = tones[tone];
  return (
    <div
      aria-label={title ? undefined : label}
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
