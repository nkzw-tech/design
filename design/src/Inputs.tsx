import { FileIcon } from '@phosphor-icons/react/File';
import { XIcon } from '@phosphor-icons/react/X';
import { useImperativeHandle, useRef, useState, useId, type ReactNode, type Ref } from 'react';
import { Checkbox, Fieldset, Field } from './Forms.js';
import { useMessages, useLocale } from './locale.js';
import { Button, NumberInput } from './react.js';
import { SearchInput } from './SearchInput.js';
import { sliderStyle } from './slider.js';
import { type ChangeHandler, useSelection } from './useAction.js';

type Change<T> = { value: T } & ChangeHandler<T>;
type Choice = { description?: ReactNode; disabled?: boolean; label: string; value: string };
type Choices = { disabled?: boolean; label: string; name?: string; options: ReadonlyArray<Choice> };
export type RadioGroupProps = Choices & Change<string>;
export function RadioGroup({
  action,
  disabled,
  label,
  name,
  onChange,
  options,
  value,
}: RadioGroupProps) {
  const id = useId();
  const selection = useSelection(value, action, onChange);
  return (
    <Fieldset
      aria-busy={selection.pending || undefined}
      className="nkzw-choices"
      disabled={disabled || selection.pending}
      legend={label}
    >
      {options.map((item) => (
        <label className="nkzw-radio" key={item.value}>
          <input
            checked={selection.value === item.value}
            disabled={item.disabled}
            name={name ?? id}
            onChange={() => selection.select(item.value)}
            type="radio"
            value={item.value}
          />
          <span>
            {item.label}
            {item.description && <span className="nkzw-hint">{item.description}</span>}
          </span>
        </label>
      ))}
    </Fieldset>
  );
}
export type MultiSelectProps = Choices &
  Change<Array<string>> & { clearLabel?: string; searchable?: boolean };
export function MultiSelect({
  action,
  clearLabel: clearLabelProp,
  disabled,
  label,
  name,
  onChange,
  options,
  searchable = false,
  value,
}: MultiSelectProps) {
  const m = useMessages();
  const clearLabel = clearLabelProp === undefined ? m.clearSelection : clearLabelProp;
  const [query, setQuery] = useState('');
  const { pending, select, value: selected } = useSelection(value, action, onChange);
  const visible = options.filter(
    (item) => !searchable || item.label.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const locked = selected.filter((id) =>
    options.some((option) => option.value === id && option.disabled),
  );
  return (
    <Fieldset
      aria-busy={pending || undefined}
      className="nkzw-choices"
      disabled={disabled || pending}
      legend={label}
    >
      {searchable && (
        <SearchField label={m.filter(label.toLowerCase())} onChange={setQuery} value={query} />
      )}
      <div className="nkzw-options">
        {visible.map((item) => (
          <Checkbox
            checked={selected.includes(item.value)}
            disabled={item.disabled}
            key={item.value}
            label={item.label}
            onChange={(checked) =>
              select(checked ? [...selected, item.value] : selected.filter((v) => v !== item.value))
            }
          />
        ))}
        {!visible.length && (
          <span className="nkzw-hint" role="status">
            {m.noMatches}
          </span>
        )}
      </div>
      {name && selected.map((id) => <input key={id} name={name} type="hidden" value={id} />)}
      <Button disabled={locked.length === selected.length} onClick={() => select(locked)}>
        {clearLabel}
      </Button>
    </Fieldset>
  );
}

export type SearchFieldProps = {
  'aria-controls'?: string;
  autoFocus?: boolean;
  className?: string;
  clearLabel?: string;
  disabled?: boolean;
  icon?: boolean;
  id?: string;
  label: string;
  onChange: (text: string) => void;
  onKeyDown?: React.KeyboardEventHandler<HTMLInputElement>;
  placeholder?: string;
  ref?: Ref<HTMLInputElement>;
  value: string;
};
export function SearchField({
  'aria-controls': controls,
  autoFocus,
  className,
  clearLabel,
  disabled,
  icon,
  id,
  label,
  onChange,
  onKeyDown,
  placeholder = label,
  ref,
  value,
}: SearchFieldProps) {
  const input = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => input.current!, []);
  const clear = () => {
    onChange('');
    input.current?.focus();
  };
  return (
    <SearchInput
      clearLabel={clearLabel}
      icon={icon}
      onClear={!disabled && value ? clear : undefined}
    >
      <input
        aria-controls={controls}
        aria-label={label}
        autoComplete="off"
        autoFocus={autoFocus}
        className={
          className
            ? `nkzw-input nkzw-field nkzw-field-outline ${className}`
            : 'nkzw-input nkzw-field nkzw-field-outline'
        }
        disabled={disabled}
        id={id}
        onChange={(e) => onChange(e.currentTarget.value)}
        onKeyDown={(e) => {
          onKeyDown?.(e);
          if (!e.defaultPrevented && e.key === 'Escape' && value && !e.nativeEvent.isComposing) {
            e.preventDefault();
            e.stopPropagation();
            clear();
          }
        }}
        placeholder={placeholder}
        ref={input}
        type="search"
        value={value}
      />
    </SearchInput>
  );
}

export type RangeProps = {
  disabled?: boolean;
  inline?: boolean;
  label: string;
  max?: number;
  min?: number;
  onChange: (value: number) => void;
  step?: number;
  unit?: string;
  value: number;
};
function fractionDigits(value: number) {
  const [mantissa, exponent = '0'] = String(value).split('e');
  return Math.max(0, (mantissa.split('.')[1]?.length ?? 0) - Number(exponent));
}

function snap(value: number, min: number, max: number, step: number) {
  const last = Math.floor(Number(((max - min) / step).toPrecision(14)));
  const index = Math.max(
    0,
    Math.min(last, Math.round(Number(((value - min) / step).toPrecision(14)))),
  );
  return Number((min + index * step).toPrecision(14));
}

export function SliderControl({
  children,
  disabled,
  inline,
  label,
  max = 100,
  min = 0,
  numberField,
  onChange,
  step = 1,
  unit = '',
  value,
}: RangeProps & { children?: ReactNode; numberField?: boolean }) {
  const m = useMessages();

  const [draft, setDraft] = useState<string | null>(null);
  const id = useId();
  const props = { disabled, max, min, step };
  const range = (
    <input
      {...props}
      aria-label={inline ? label : undefined}
      aria-valuetext={value + unit}
      className="nkzw-slider"
      id={id}
      onChange={(e) => {
        setDraft(null);
        onChange(e.currentTarget.valueAsNumber);
      }}
      style={sliderStyle(value, min, max)}
      type="range"
      value={value}
    />
  );
  if (inline) {
    return range;
  }
  const precision = Math.max(fractionDigits(min), fractionDigits(step));
  const columns =
    Math.max(String(Math.trunc(min)).length, String(Math.trunc(max)).length, min < 0 ? 2 : 1) +
    (precision ? precision + 1 : 0);
  function update(input: HTMLInputElement, commit: boolean) {
    const text = input.value;
    if (!commit && text.length > columns) {
      return;
    }
    setDraft(commit ? null : text);
    if (!text || !input.validity.valid || step <= 0) {
      return;
    }
    const number = Number(text.replace(',', '.'));
    const next = snap(number, min, max, step);
    if (Number.isFinite(number) && (commit || number === next) && next !== value) {
      onChange(next);
    }
  }
  return (
    <div className="nkzw-slider-control">
      <div className="nkzw-slider-heading">
        <label htmlFor={id}>{label}</label>
        {numberField ? (
          <span className="nkzw-slider-value">
            <NumberInput
              aria-description={m.range(String(min), max + unit, String(step))}
              aria-label={m.valueLabel(label)}
              decimal={precision > 0}
              disabled={disabled}
              onBlur={(event) => update(event.currentTarget, true)}
              onChange={(event) => update(event.currentTarget, false)}
              onFocus={(event) => event.currentTarget.select()}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  event.currentTarget.blur();
                }
              }}
              signed={min < 0}
              size={Math.max(2, columns)}
              value={draft ?? value}
            />
            {unit}
          </span>
        ) : (
          (children ?? (
            <output htmlFor={id}>
              {value}
              {unit}
            </output>
          ))
        )}
      </div>
      {range}
    </div>
  );
}

export type DatePickerProps = {
  disabled?: boolean;
  end?: string;
  endLabel?: string;
  label: string;
  max?: string;
  min?: string;
  onChange: (value: string) => void;
  onEndChange?: (value: string) => void;
  value: string;
};
export function DatePicker({
  end,
  endLabel: endLabelProp,
  label,
  onChange,
  onEndChange,
  value,
  ...props
}: DatePickerProps) {
  const m = useMessages();
  const endLabel = endLabelProp === undefined ? m.endDate : endLabelProp;
  const error = end && value && end < value ? m.endBeforeStart : undefined;
  return (
    <div className="nkzw-dates nkzw-stack">
      <Field label={label}>
        {(attrs) => (
          <input
            {...attrs}
            {...props}
            className="nkzw-input"
            onChange={(e) => onChange(e.currentTarget.value)}
            type="date"
            value={value}
          />
        )}
      </Field>
      {onEndChange && (
        <Field error={error} label={endLabel}>
          {(attrs) => (
            <input
              {...attrs}
              {...props}
              className="nkzw-input"
              min={value && (!props.min || value > props.min) ? value : props.min}
              onChange={(e) => onEndChange(e.currentTarget.value)}
              type="date"
              value={end ?? ''}
            />
          )}
        </Field>
      )}
    </div>
  );
}
function size(bytes: number, locale: string) {
  const unit = bytes >= 1_000_000 ? 'megabyte' : bytes >= 1000 ? 'kilobyte' : 'byte';
  const scale = unit === 'megabyte' ? 1_000_000 : unit === 'kilobyte' ? 1000 : 1;
  return new Intl.NumberFormat(locale, {
    maximumFractionDigits: 1,
    style: 'unit',
    unit,
    unitDisplay: unit === 'byte' ? 'long' : 'short',
  }).format(bytes / scale);
}

export type FileUploadProps = Change<File | null> & {
  accept?: string;
  chooseLabel?: string;
  disabled?: boolean;
  label: string;
  removeLabel?: string;
  replaceLabel?: string;
};
export function FileUpload({
  accept,
  action,
  chooseLabel: chooseLabelProp,
  disabled,
  label,
  onChange,
  removeLabel: removeLabelProp,
  replaceLabel: replaceLabelProp,
  value,
}: FileUploadProps) {
  const { locale, messages: m } = useLocale();
  const chooseLabel = chooseLabelProp === undefined ? m.chooseFile : chooseLabelProp;
  const removeLabel = removeLabelProp === undefined ? m.removeFile : removeLabelProp;
  const replaceLabel = replaceLabelProp === undefined ? m.replaceFile : replaceLabelProp;
  const { pending, select: setFile, value: file } = useSelection(value, action, onChange);
  const inactive = disabled || pending;

  const [dragging, setDragging] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  return (
    <div
      aria-busy={pending || undefined}
      className="nkzw-file-picker"
      data-dragging={dragging || undefined}
      onDragLeave={(event) => {
        if (!(
          event.relatedTarget &&
          'nodeType' in event.relatedTarget &&
          event.currentTarget.contains(event.relatedTarget as Node)
        )) {
          setDragging(false);
        }
      }}
      onDragOver={(event) => {
        event.preventDefault();
        if (!inactive && event.dataTransfer.types.includes('Files')) {
          event.dataTransfer.dropEffect = 'copy';
          setDragging(true);
        }
      }}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        const dropped = event.dataTransfer.files[0];
        if (dropped && !inactive) {
          if (picker.current) {
            picker.current.value = '';
          }
          setFile(dropped);
        }
      }}
    >
      <span className="nkzw-file-icon">
        {file ? (
          <FileIcon aria-hidden size={26} weight="duotone" />
        ) : (
          <svg aria-hidden height="26" viewBox="0 0 26 26" width="26">
            <rect fill="currentColor" height="18" opacity="0.2" rx="2" width="18" x="4" y="3" />
            <path
              d="M4 15v6h18v-6M9 10l4-4 4 4M13 6v11"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.65"
            />
          </svg>
        )}
      </span>
      <div className="nkzw-file-info" role="status">
        <strong title={file?.name}>{file?.name ?? label}</strong>
        {file && <span className="nkzw-hint">{size(file.size, locale)}</span>}
      </div>
      <label className="nkzw-button nkzw-file-trigger">
        {file ? replaceLabel : chooseLabel}
        <input
          accept={accept}
          aria-label={file ? replaceLabel : chooseLabel}
          disabled={inactive}
          onChange={(event) => {
            const next = event.currentTarget.files?.[0];
            if (next) {
              setFile(next);
            }
            event.currentTarget.value = '';
          }}
          ref={picker}
          type="file"
        />
      </label>
      {file && (
        <Button
          aria-label={removeLabel}
          className="nkzw-file-remove"
          disabled={inactive}
          icon={<XIcon />}
          iconOnly
          onClick={() => {
            if (picker.current) {
              picker.current.value = '';
              picker.current.focus();
            }
            setFile(null);
          }}
          variant="quiet"
        />
      )}
    </div>
  );
}
