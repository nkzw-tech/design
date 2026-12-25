import type { ComponentProps, ReactNode } from 'react';
import { useMessages } from './locale.js';
import { type ChangeHandler, useAction } from './useAction.js';

export type SettingsProps<T extends string> = Pick<ComponentProps<'div'>, 'inert' | 'onBlur'> & {
  actions?: ReactNode;
  children: ReactNode;
  /** Use null for a detail view that supplies its own heading and actions. */
  heading?: ReactNode;
  label?: string;
  sections: ReadonlyArray<{ icon?: ReactNode; label: string; value: T }>;
  value: T;
} & ChangeHandler<T>;

export function Settings<T extends string>({
  action,
  actions,
  children,
  heading,
  inert,
  label: labelProp,
  onBlur,
  onChange,
  sections,
  value,
}: SettingsProps<T>) {
  const m = useMessages();
  const label = labelProp === undefined ? m.settings : labelProp;
  const { pending, run } = useAction(action);
  return (
    <div aria-busy={pending || undefined} className="nkzw-settings" inert={inert} onBlur={onBlur}>
      <nav aria-label={label}>
        {sections.map((section) => (
          <button
            aria-current={section.value === value ? 'page' : undefined}
            className="nkzw-button"
            data-variant="quiet"
            disabled={pending}
            key={section.value}
            onClick={() => {
              if (section.value !== value) {
                if (onChange) {
                  onChange(section.value);
                } else {
                  run(section.value);
                }
              }
            }}
            type="button"
          >
            {section.icon}
            {section.label}
          </button>
        ))}
      </nav>
      <section className="nkzw-stack" key={value}>
        {heading !== null && (
          <div className="nkzw-row nkzw-between">
            <h2 className="nkzw-heading">
              {heading ?? sections.find((item) => item.value === value)?.label}
            </h2>
            {actions}
          </div>
        )}
        {children}
      </section>
    </div>
  );
}
