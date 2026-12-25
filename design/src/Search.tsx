import { Combobox } from '@base-ui/react/combobox';
import { MagnifyingGlassIcon } from '@phosphor-icons/react/MagnifyingGlass';
import { XIcon } from '@phosphor-icons/react/X';
import { useRef, useState } from 'react';
import { suggest, type FilterField, type FilterToken, type SearchQuery } from './filters.js';
import { useMessages } from './locale.js';
import { Popover } from './Panels.js';
import { Button, NumberInput } from './react.js';
import { Select } from './Select.js';
import { usePortal } from './usePortal.js';

export type SearchProps = {
  /** Apply token edits immediately or wait for Done. */
  applyOn?: 'change' | 'done';
  disabled?: boolean;
  fields: ReadonlyArray<FilterField>;
  label: string;
  labels?: {
    clear?: string;
    done?: string;
    edit?: (filter: string) => string;
    is?: string;
    isNot?: string;
    operator?: string;
    remove?: (filter: string) => string;
  };
  onChange: (value: SearchQuery) => void;
  placeholder?: string;
  value: SearchQuery;
};

function TokenEditor({
  applyOn,
  close,
  field,
  labels,
  save,
  token,
}: {
  applyOn: NonNullable<SearchProps['applyOn']>;
  close: () => void;
  field: FilterField;
  labels: SearchProps['labels'];
  save: (token: FilterToken) => void;
  token: FilterToken;
}) {
  const m = useMessages();

  const [draft, setDraft] = useState({
    operator: token.operator as string,
    value: String(token.value),
  });
  const { operator, value } = draft;
  const numeric = 'thresholds' in field;
  function parse({ operator, value }: typeof draft): FilterToken | null {
    if (numeric) {
      const number = Number(value.replace(',', '.'));
      return value.trim() && Number.isFinite(number)
        ? {
            field: field.key,
            operator: operator === '<' || operator === '=' ? operator : '>',
            value: number,
          }
        : null;
    }
    return { field: field.key, operator: operator === 'is not' ? 'is not' : 'is', value };
  }
  function apply(next: FilterToken | null) {
    if (next && (next.operator !== token.operator || next.value !== token.value)) {
      save(next);
    }
  }
  function update(next: typeof draft) {
    setDraft(next);
    if (applyOn === 'change') {
      apply(parse(next));
    }
  }
  const current = parse(draft);
  function commit() {
    if (current) {
      if (applyOn === 'done') {
        apply(current);
      }
      close();
    }
  }
  return (
    <div
      className="nkzw-filter-editor"
      onKeyDown={(e) => {
        if (
          e.key === 'Enter' &&
          (e.target as Element).tagName === 'INPUT' &&
          !e.nativeEvent.isComposing
        ) {
          e.preventDefault();
          commit();
        }
      }}
    >
      <span>{field.label}</span>
      <Select
        aria-label={labels?.operator ?? m.operator}
        onChange={(operator) => update({ operator, value })}
        value={operator}
      >
        {numeric ? (
          ['>', '<', '='].map((op) => <option key={op}>{op}</option>)
        ) : (
          <>
            <option value="is">{labels?.is ?? m.is}</option>
            <option value="is not">{labels?.isNot ?? m.isNot}</option>
          </>
        )}
      </Select>
      {numeric ? (
        <NumberInput
          aria-label={field.label}
          decimal
          onChange={(e) => update({ operator, value: e.currentTarget.value })}
          signed
          size={Math.max(3, ...field.thresholds.map((n) => String(n).length))}
          value={value}
        />
      ) : (
        <Select
          aria-label={field.label}
          onChange={(value) => update({ operator, value })}
          value={value}
        >
          {field.options.map((v) => (
            <option key={v}>{v}</option>
          ))}
        </Select>
      )}
      <Button disabled={!current} onClick={commit}>
        {labels?.done ?? m.done}
      </Button>
    </div>
  );
}

export function Search({
  applyOn = 'change',
  disabled,
  fields,
  label,
  labels,
  onChange,
  placeholder,
  value,
}: SearchProps) {
  const m = useMessages();

  const { filters, query } = value;
  const anchor = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const { container, trigger } = usePortal();
  const [editor, setEditor] = useState<{ field: string | null; session: number }>({
    field: null,
    session: 0,
  });
  // A closing popover can still be mounted when the next edit starts.
  function edit(field: string | null) {
    setEditor(({ session }) => ({ field, session: field === null ? session : session + 1 }));
  }
  const [open, setOpen] = useState(false);
  const options = suggest(fields, value);
  function parts(token: FilterToken) {
    const field = fields.find((f) => f.key === token.field);
    const op =
      token.operator === 'is'
        ? (labels?.is ?? m.is)
        : token.operator === 'is not'
          ? (labels?.isNot ?? m.isNot)
          : token.operator;
    return [field?.label ?? token.field, op + ' ' + token.value];
  }
  function tokenLabel(token: FilterToken) {
    const [label, condition] = parts(token);
    return (
      <span>
        {label} <strong>{condition}</strong>
      </span>
    );
  }
  function remove(i: number) {
    onChange({ filters: filters.filter((_, index) => index !== i), query });
    input.current?.focus();
  }
  return (
    <div className="nkzw-search-root" ref={trigger}>
      <Combobox.Root<FilterToken>
        autoHighlight
        disabled={disabled}
        filter={null}
        inputValue={query}
        items={options}
        itemToStringLabel={(token) => parts(token).join(' ')}
        onInputValueChange={(q, event) => {
          // Base UI also sends input-clear when the suggestions close without a selection.
          // Only edits, the clear button and choosing a token should change the query.
          if (event.reason === 'input-change') {
            onChange({ ...value, query: q });
          }
        }}
        onOpenChange={setOpen}
        onValueChange={(option) => {
          if (option) {
            onChange({
              filters: [...filters.filter((f) => f.field !== option.field), option],
              query: '',
            });
          }
        }}
        open={open && options.length > 0}
        value={null}
      >
        <div
          className="nkzw-input nkzw-search-field"
          data-disabled={disabled || undefined}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              input.current?.focus();
            }
          }}
          ref={anchor}
        >
          <MagnifyingGlassIcon aria-hidden size={18} />
          {filters.map((token, i) => {
            const text = parts(token).join(' ');
            const field = fields.find((f) => f.key === token.field);
            return (
              <span className="nkzw-filter-token" key={token.field}>
                {field ? (
                  <Popover
                    disabled={disabled}
                    label={text}
                    onOpenChange={(open) => edit(open ? token.field : null)}
                    open={editor.field === token.field}
                    trigger={
                      <Button
                        aria-label={labels?.edit?.(text) ?? m.edit(text)}
                        className="nkzw-filter-edit"
                        size="small"
                        variant="quiet"
                      >
                        {tokenLabel(token)}
                      </Button>
                    }
                  >
                    <TokenEditor
                      applyOn={applyOn}
                      close={() => edit(null)}
                      field={field}
                      key={editor.session}
                      labels={labels}
                      save={(next) => onChange({ filters: filters.with(i, next), query })}
                      token={token}
                    />
                  </Popover>
                ) : (
                  text
                )}
                <Button
                  disabled={disabled}
                  icon={<XIcon />}
                  iconOnly
                  onClick={() => remove(i)}
                  size="small"
                  variant="quiet"
                >
                  {labels?.remove?.(text) ?? m.remove(text)}
                </Button>
              </span>
            );
          })}
          <Combobox.Input
            aria-label={label}
            onKeyDown={(e) => {
              if (e.key === 'Backspace' && !query && filters.length && !e.nativeEvent.isComposing) {
                remove(filters.length - 1);
              }
            }}
            placeholder={placeholder ?? label}
            ref={input}
          />
          {(query || filters.length > 0) && (
            <Button
              disabled={disabled}
              icon={<XIcon />}
              iconOnly
              onClick={() => {
                setOpen(false);
                onChange({ filters: [], query: '' });
                input.current?.focus();
              }}
              size="small"
              variant="quiet"
            >
              {labels?.clear ?? m.clearSearch}
            </Button>
          )}
        </div>
        <Combobox.Portal className="nkzw-portal" container={container}>
          <Combobox.Positioner
            align="start"
            anchor={anchor}
            className="nkzw-positioner"
            collisionPadding={12}
            positionMethod="fixed"
            sideOffset={6}
          >
            <Combobox.Popup className="nkzw-popup nkzw-search-results">
              <Combobox.List>
                {(option: FilterToken) => (
                  <Combobox.Item key={JSON.stringify(option)} value={option}>
                    {tokenLabel(option)}
                  </Combobox.Item>
                )}
              </Combobox.List>
            </Combobox.Popup>
          </Combobox.Positioner>
        </Combobox.Portal>
      </Combobox.Root>
    </div>
  );
}
