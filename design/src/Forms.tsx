import { useId, useRef, type ComponentProps, type CSSProperties, type ReactNode } from 'react';
import type { Shape } from './index.js';
import type { FieldVariant } from './props.js';
import { type Action, type ChangeHandler, useSelection, useAction } from './useAction.js';

export type FieldProps = {
  children: (control: {
    'aria-describedby'?: string;
    'aria-invalid'?: true;
    id: string;
  }) => ReactNode;
  description?: ReactNode;
  error?: ReactNode;
  id?: string;
  label: ReactNode;
  labelAlign?: 'border' | 'text';
  layout?: 'inline' | 'stacked';
};

export function Field({
  children,
  description,
  error,
  id,
  label,
  labelAlign,
  layout = 'stacked',
}: FieldProps) {
  const generated = useId();
  const control = id ?? generated;
  const hint = description && control + '-hint';
  const invalid = error && control + '-error';
  return (
    <div className="nkzw-form-field" data-label-align={labelAlign} data-layout={layout}>
      <label htmlFor={control}>{label}</label>
      {children({
        'aria-describedby': [hint, invalid].filter(Boolean).join(' ') || undefined,
        'aria-invalid': error ? true : undefined,
        id: control,
      })}
      {description && (
        <div className="nkzw-hint" id={control + '-hint'}>
          {description}
        </div>
      )}
      {error && (
        <div className="nkzw-error" id={control + '-error'} role="alert">
          {error}
        </div>
      )}
    </div>
  );
}

export type FieldsetProps = ComponentProps<'fieldset'> & {
  labelAlign?: FieldProps['labelAlign'];
  legend: ReactNode;
};
export function Fieldset({ children, className, labelAlign, legend, ...props }: FieldsetProps) {
  return (
    <fieldset
      {...props}
      className={className ? 'nkzw-fieldset ' + className : 'nkzw-fieldset'}
      data-label-align={labelAlign}
    >
      <legend>{legend}</legend>
      <div className="nkzw-stack">{children}</div>
    </fieldset>
  );
}

type CheckProps = Omit<
  ComponentProps<'input'>,
  'checked' | 'defaultChecked' | 'type' | 'onChange' | 'role' | 'children'
> & {
  checked: boolean;
  label: ReactNode;
} & ({ action?: never; disabled: true; onChange?: never } | ChangeHandler<boolean>);

function CheckControl({
  action,
  checked,
  disabled,
  label,
  onChange,
  toggle,
  ...props
}: CheckProps & { toggle?: boolean }) {
  const { pending, select, value } = useSelection(checked, action, onChange);
  return (
    <label className={toggle ? 'nkzw-switch' : 'nkzw-checkbox'}>
      <input
        {...props}
        aria-busy={pending || undefined}
        checked={value}
        disabled={disabled || pending}
        onChange={(event) => select(event.currentTarget.checked)}
        role={toggle ? 'switch' : undefined}
        type="checkbox"
      />
      <span>{label}</span>
    </label>
  );
}
export type SwitchProps = CheckProps & {
  /** Override the surrounding corner preset for the track and thumb. */
  shape?: Shape;
};
export function Switch({ shape, ...props }: SwitchProps) {
  return <CheckControl data-nkzw-shape={shape} {...props} toggle />;
}
export type CheckboxProps = CheckProps;
export function Checkbox(props: CheckboxProps) {
  return <CheckControl {...props} />;
}

export type TextareaProps = ComponentProps<'textarea'> & {
  action?: Action<string>;
  autoGrow?: boolean;
  variant?: FieldVariant;
};
export function Textarea({
  action,
  autoGrow = true,
  className,
  onBlur,
  onChange,
  readOnly,
  rows = 4,
  style,
  variant = 'outline',
  ...props
}: TextareaProps) {
  const { pending, run } = useAction(action);
  const edited = useRef(false);
  return (
    <textarea
      {...props}
      aria-busy={pending || undefined}
      className={['nkzw-input nkzw-textarea', 'nkzw-field-' + variant, className]
        .filter(Boolean)
        .join(' ')}
      data-auto-grow={autoGrow || undefined}
      onBlur={(event) => {
        onBlur?.(event);
        const input = event.currentTarget;
        if (
          edited.current &&
          !event.defaultPrevented &&
          !input.disabled &&
          !input.readOnly &&
          input.validity.valid
        ) {
          edited.current = false;
          run(input.value);
        }
      }}
      onChange={(event) => {
        edited.current = true;
        onChange?.(event);
      }}
      readOnly={readOnly || pending}
      rows={rows}
      style={autoGrow ? ({ '--nkzw-textarea-rows': rows, ...style } as CSSProperties) : style}
    />
  );
}
