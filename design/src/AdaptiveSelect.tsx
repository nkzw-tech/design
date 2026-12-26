import { CaretDownIcon } from '@phosphor-icons/react/CaretDown';
import { DotsThreeIcon } from '@phosphor-icons/react/DotsThree';
import { useLayoutEffect, useRef, useState } from 'react';
import { useMessages } from './locale.js';
import { DropdownMenu } from './Overlay.js';
import { SegmentedControl } from './SegmentedControl.js';
import { useSelection, type ChangeHandler } from './useAction.js';

type Overflow = 'promote' | 'order' | 'menu';
type Option<T> = { disabled?: boolean; label: string; value: T };

export type AdaptiveSelectProps<T extends string> = {
  className?: string;
  disabled?: boolean;
  label: string;
  /** Always use a single menu for lists longer than this. */
  maxSegments?: number;
  options: ReadonlyArray<Option<T>>;
  overflow?: Overflow;
  value: T;
  wide?: boolean;
} & ChangeHandler<T>;

// Reserve space for the widest replacement so selecting a hidden item never moves the menu.
function fit(width: number, widths: Array<number>, gap: number, menu: number, overflow: Overflow) {
  const total = widths.reduce((sum, w) => sum + w + gap, -gap);
  if (total <= width) {
    return { count: widths.length, last: 0, menu: 0 };
  }
  if (overflow !== 'menu') {
    let prefix = total;
    let widest = 0;
    for (let i = widths.length - 1; i > 0; i--) {
      prefix -= widths[i] + gap;
      widest = Math.max(widest, widths[i]);
      if (overflow === 'order') {
        const trigger = Math.max(menu, widest + 16);
        if (prefix + gap + trigger <= width) {
          return { count: i, last: 0, menu: trigger };
        }
      } else if (i > 1) {
        const last = Math.max(widths[i - 1], widest);
        if (prefix - widths[i - 1] + last + gap + menu <= width) {
          return { count: i, last, menu };
        }
      }
    }
  }
  return { count: 0, last: 0, menu: 0 };
}

export function AdaptiveSelect<T extends string>({
  action,
  className,
  disabled,
  label,
  maxSegments,
  onChange,
  options,
  overflow = 'promote',
  value,
  wide,
}: AdaptiveSelectProps<T>) {
  const { more } = useMessages();
  const { pending, select, value: current } = useSelection(value, action, onChange);
  const measure = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState({ count: 0, last: 0, menu: 0 });
  const single = maxSegments != null && options.length > maxSegments;
  useLayoutEffect(() => {
    const row = measure.current;
    if (!row) {
      return;
    }
    const rail = row.firstElementChild!;
    const items = Array.from(rail.children);
    const update = () => {
      // CSS pixels stay correct inside scaled previews. Observe labels too for font and locale changes.
      const gap = Number.parseFloat(getComputedStyle(rail).columnGap);
      const widths = items.map((item) => Number.parseFloat(getComputedStyle(item).width));
      const frame =
        Number.parseFloat(getComputedStyle(rail).width) -
        widths.reduce((a, b) => a + b, 0) -
        (widths.length - 1) * gap;
      const menu = widths.pop()!;
      const available = Number.parseFloat(getComputedStyle(row).width);
      const next = fit(available - frame, widths, gap, menu, overflow);
      setLayout((previous) =>
        previous.count === next.count && previous.last === next.last && previous.menu === next.menu
          ? previous
          : next,
      );
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(row);
    observer.observe(rail);
    for (const item of items) {
      observer.observe(item);
    }
    return () => observer.disconnect();
  }, [options.length, overflow, single]);

  const chosen = options.find((option) => option.value === current);
  const count = single ? 0 : Math.min(layout.count, options.length);
  const shown = options.slice(0, count);
  if (count && overflow === 'promote' && chosen && !shown.includes(chosen)) {
    shown[count - 1] = chosen;
  }
  const hidden =
    count === options.length ? [] : options.filter((option) => !shown.includes(option));
  const inMenu = chosen && hidden.includes(chosen);
  const locked = disabled || pending;
  const dots = count > 0 && overflow === 'promote';
  const title = inMenu ? chosen.label : more;
  const menu = hidden.length > 0 && (
    <DropdownMenu
      align="end"
      disabled={locked}
      items={hidden}
      label={label}
      onChange={select}
      trigger={
        <button
          aria-label={label + ', ' + title}
          aria-pressed={count ? !!inMenu : undefined}
          className="nkzw-button nkzw-adaptive-trigger"
          style={count ? { width: layout.menu } : undefined}
          type="button"
        >
          {dots ? (
            <DotsThreeIcon aria-hidden size={18} weight="bold" />
          ) : (
            <>
              <span>{title}</span>
              <CaretDownIcon aria-hidden size={12} weight="bold" />
            </>
          )}
        </button>
      }
      value={current}
    />
  );
  return (
    <div
      aria-busy={pending || undefined}
      aria-disabled={locked || undefined}
      aria-label={label}
      className={className ? 'nkzw-adaptive ' + className : 'nkzw-adaptive'}
      data-wide={wide || undefined}
      role="group"
    >
      {!single && (
        <div aria-hidden className="nkzw-adaptive-measure" inert ref={measure}>
          <div className="nkzw-segments">
            {options.map((option, index) => (
              <span className="nkzw-button" key={index}>
                {option.label}
              </span>
            ))}
            <span className="nkzw-button nkzw-adaptive-trigger">
              {overflow === 'order' ? (
                <>
                  <span>{more}</span>
                  <CaretDownIcon size={12} />
                </>
              ) : (
                <DotsThreeIcon size={18} />
              )}
            </span>
          </div>
        </div>
      )}
      {count ? (
        <div
          className="nkzw-segments nkzw-adaptive-row"
          style={
            layout.last ? ({ '--nkzw-slot': layout.last + 'px' } as React.CSSProperties) : undefined
          }
        >
          <SegmentedControl
            className="nkzw-segments nkzw-adaptive-items"
            disabled={locked}
            itemClassName="nkzw-button"
            label={label}
            onChange={select}
            options={shown}
            value={current}
          />
          {menu}
        </div>
      ) : (
        menu
      )}
    </div>
  );
}
