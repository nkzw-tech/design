import { FunnelSimpleIcon } from '@phosphor-icons/react/FunnelSimple';
import { useState } from 'react';
import { choices, type FilterField, type FilterToken } from './filters.js';
import { useMessages } from './locale.js';
import { Popover } from './Panels.js';
import { Button } from './react.js';
import { useSelection, type ChangeHandler } from './useAction.js';

export type FilterInputProps = {
  disabled?: boolean;
  field: FilterField;
  iconOnly?: boolean;
  labels?: { any?: string; filter?: (field: string) => string };
  value: FilterToken | null;
} & ChangeHandler<FilterToken | null>;

export function FilterInput({
  action,
  disabled,
  field,
  iconOnly,
  labels,
  onChange,
  value,
}: FilterInputProps) {
  const m = useMessages();

  const [open, setOpen] = useState(false);
  const { pending, select, value: current } = useSelection(value, action, onChange);
  const label = labels?.filter?.(field.label) ?? m.filterBy(field.label);
  const suffix = current
    ? ' · ' + (current.operator === 'is' ? '' : current.operator + ' ') + current.value
    : '';
  return (
    <Popover
      className="nkzw-filter-menu"
      disabled={disabled || pending}
      label={label}
      onOpenChange={setOpen}
      open={open}
      trigger={
        <Button
          aria-busy={pending || undefined}
          aria-label={label + suffix}
          className="nkzw-filter-trigger"
          data-active={current ? true : undefined}
          icon={<FunnelSimpleIcon weight={current ? 'fill' : 'regular'} />}
          iconOnly={!!iconOnly}
          size="small"
          title={label + suffix}
          variant={iconOnly ? 'quiet' : undefined}
        >
          {field.label + suffix}
        </Button>
      }
    >
      <strong>{field.label}</strong>
      {[null, ...choices(field)].map((option) => (
        <Button
          aria-pressed={option?.value === current?.value && option?.operator === current?.operator}
          key={option ? JSON.stringify(option.value) : 'any'}
          onClick={() => {
            select(option);
            setOpen(false);
          }}
          variant="quiet"
        >
          {option
            ? option.operator === '>'
              ? '> ' + option.value
              : option.value
            : (labels?.any ?? m.any)}
        </Button>
      ))}
    </Popover>
  );
}
