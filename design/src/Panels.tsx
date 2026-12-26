import { Popover as BasePopover } from '@base-ui/react/popover';
import { CaretDownIcon } from '@phosphor-icons/react/CaretDown';
import { XIcon } from '@phosphor-icons/react/X';
import { useId, useState, type ReactElement, type ReactNode } from 'react';
import { Dialog, Modal, type ModalProps } from './Dialog.js';
import { SearchField } from './Inputs.js';
import { useMessages } from './locale.js';
import { DropdownMenu, type DropdownMenuProps } from './Overlay.js';
import type { Alignment, OverlaySide } from './props.js';
import { Button } from './react.js';
import type { Action } from './useAction.js';
import { usePortal } from './usePortal.js';

export type PopoverProps = {
  align?: Alignment;
  anchor?: DOMRectReadOnly;
  children: ReactNode;
  className?: string;
  disabled?: boolean;
  icon?: ReactNode;
  label: string;
  onOpenChange?: (open: boolean) => void;
  open?: boolean;
  side?: OverlaySide;
  title?: string;
  trigger?: ReactElement;
};
export function Popover({
  align = 'start',
  anchor,
  children,
  className,
  disabled,
  icon,
  label,
  onOpenChange,
  open,
  side = 'bottom',
  title,
  trigger: customTrigger,
}: PopoverProps) {
  const { container, trigger } = usePortal();
  return (
    <BasePopover.Root onOpenChange={onOpenChange} open={open}>
      {anchor ? (
        <span hidden ref={trigger} />
      ) : (
        <BasePopover.Trigger
          className={customTrigger ? undefined : 'nkzw-button'}
          disabled={disabled}
          ref={trigger}
          render={customTrigger}
        >
          {customTrigger ? undefined : (
            <>
              {icon}
              {label}
            </>
          )}
        </BasePopover.Trigger>
      )}
      <BasePopover.Portal className="nkzw-portal" container={container}>
        <BasePopover.Positioner
          align={align}
          anchor={anchor ? { getBoundingClientRect: () => anchor } : undefined}
          className="nkzw-positioner"
          collisionPadding={12}
          positionMethod="fixed"
          side={side}
          sideOffset={6}
        >
          <BasePopover.Popup
            aria-label={title ? undefined : label}
            className={className ? `nkzw-popover ${className}` : 'nkzw-popover'}
            initialFocus={anchor ? false : undefined}
          >
            {!anchor && <BasePopover.Arrow />}
            {title && <BasePopover.Title>{title}</BasePopover.Title>}
            {children}
          </BasePopover.Popup>
        </BasePopover.Positioner>
      </BasePopover.Portal>
    </BasePopover.Root>
  );
}

export type SideSheetProps = ModalProps & {
  busy?: boolean;
  children: ReactNode;
  headerActions?: ReactNode;
  mode?: 'overlay' | 'docked';
  side?: 'left' | 'right';
};
export function SideSheet({
  children,
  mode = 'overlay',
  side = 'right',
  ...props
}: SideSheetProps) {
  const m = useMessages();

  const titleId = useId();
  if (mode === 'overlay') {
    return (
      <Modal {...props} side={side}>
        <div className="nkzw-sheet-content">{children}</div>
      </Modal>
    );
  }
  return props.open ? (
    <aside
      aria-busy={props.busy || undefined}
      aria-labelledby={titleId}
      className={props.className ? `nkzw-docked ${props.className}` : 'nkzw-docked'}
      data-side={side}
      style={props.style}
    >
      <header className="nkzw-row nkzw-between">
        <strong id={titleId}>{props.title}</strong>
        <div className="nkzw-row">
          {props.headerActions}
          <Button
            aria-label={props.closeLabel ?? m.close}
            disabled={props.busy}
            icon={<XIcon />}
            iconOnly
            onClick={() => props.onOpenChange(false)}
            variant="quiet"
          />
        </div>
      </header>
      {children}
    </aside>
  ) : null;
}

export type KeyboardShortcutsProps = {
  items: ReadonlyArray<{ keys: string; label: string }>;
  label?: string;
  searchable?: boolean;
  title?: string;
};
export function KeyboardShortcuts({
  items,
  label: labelProp,
  searchable = true,
  title: titleProp,
}: KeyboardShortcutsProps) {
  const m = useMessages();
  const label = labelProp === undefined ? m.shortcuts : labelProp;
  const title = titleProp === undefined ? m.keyboardShortcuts : titleProp;
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const visible = items.filter(
    (item) =>
      !searchable ||
      (item.label + ' ' + item.keys).toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <>
      <Button onClick={() => setOpen(true)}>{label}</Button>
      <Dialog
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) {
            setQuery('');
          }
        }}
        open={open}
        size="small"
        title={title}
      >
        <div className="nkzw-shortcuts nkzw-stack">
          {searchable && <SearchField label={m.findShortcut} onChange={setQuery} value={query} />}
          <div>
            {visible.map((item) => (
              <div className="nkzw-row nkzw-between" key={item.label}>
                {item.label}
                <kbd>{item.keys}</kbd>
              </div>
            ))}
            {!visible.length && <span role="status">{m.noShortcuts}</span>}
          </div>
        </div>
      </Dialog>
    </>
  );
}

export type ToolbarProps = {
  align?: Alignment | 'between';
  children: ReactNode;
  label: string;
};
export function Toolbar({ align = 'start', children, label }: ToolbarProps) {
  return (
    <div aria-label={label} className="nkzw-toolbar nkzw-row" data-align={align} role="group">
      {children}
    </div>
  );
}
export type SplitButtonProps<T extends string> = Omit<
  DropdownMenuProps<T>,
  'label' | 'action' | 'onChange'
> & {
  action: Action;
  label: string;
  menuLabel: string;
  onSelect: Action<T>;
};
export function SplitButton<T extends string>({
  action,
  label,
  menuLabel,
  onSelect,
  trigger,
  ...menu
}: SplitButtonProps<T>) {
  return (
    <div className="nkzw-split">
      <Button action={action} disabled={menu.disabled}>
        {label}
      </Button>
      <DropdownMenu
        {...menu}
        action={onSelect}
        label={menuLabel}
        trigger={
          trigger ?? (
            <Button aria-label={menuLabel} icon={<CaretDownIcon weight="bold" />} iconOnly />
          )
        }
      />
    </div>
  );
}
