import { Menu } from '@base-ui/react/menu';
import { Tooltip as BaseTooltip } from '@base-ui/react/tooltip';
import { CaretDownIcon } from '@phosphor-icons/react/CaretDown';
import { CheckIcon } from '@phosphor-icons/react/Check';
import { Fragment, useId, useRef, type ReactElement, type ReactNode } from 'react';
import type { Alignment, OverlaySide } from './props.js';
import { type Action, useAction } from './useAction.js';
import { usePortal } from './usePortal.js';
export type TooltipProps = {
  align?: Alignment;
  children: ReactElement;
  className?: string;
  content: ReactNode;
  delay?: number;
  description?: ReactNode;
  disabled?: boolean;
  shortcut?: string;
  side?: OverlaySide;
};
export function Tooltip({
  align = 'center',
  children,
  className,
  content,
  delay = 400,
  description,
  disabled,
  shortcut,
  side = 'top',
}: TooltipProps) {
  const { container, trigger } = usePortal();
  const id = useId();
  const label = (
    <>
      {content}
      {shortcut && <kbd>{shortcut}</kbd>}
    </>
  );
  return (
    <BaseTooltip.Root disabled={disabled}>
      <BaseTooltip.Trigger
        aria-describedby={disabled ? undefined : id}
        delay={delay}
        ref={trigger}
        render={children}
      />
      <BaseTooltip.Portal className="nkzw-portal" container={container} keepMounted={!disabled}>
        <BaseTooltip.Positioner
          align={align}
          className="nkzw-positioner"
          side={side}
          sideOffset={7}
        >
          <BaseTooltip.Popup
            className={
              className ? `nkzw-popup nkzw-tooltip ${className}` : 'nkzw-popup nkzw-tooltip'
            }
            id={id}
            role="tooltip"
          >
            {description ? (
              <>
                <strong>{label}</strong>
                {description}
              </>
            ) : (
              label
            )}
          </BaseTooltip.Popup>
        </BaseTooltip.Positioner>
      </BaseTooltip.Portal>
    </BaseTooltip.Root>
  );
}

type MenuOptions = {
  align?: Alignment;
  className?: string;
  disabled?: boolean;
  label: string;
  side?: OverlaySide;
  trigger?: ReactElement;
};
export type DropdownMenuProps<T extends string> = MenuOptions & {
  items: ReadonlyArray<{
    disabled?: boolean;
    /** Add an icon when it helps identify an action or scan a long menu. */
    icon?: ReactNode;
    label: string;
    separatorBefore?: boolean;
    shortcut?: string;
    title?: string;
    tone?: 'danger';
    value: T;
  }>;
} & (
    | { action: Action<T>; onChange?: never; value?: T }
    | { action?: never; onChange: (value: T) => void; value: T }
  );

type ControlledMenuProps = MenuOptions & {
  children: ReactNode;
  onOpenChange: (open: boolean) => void;
  open: boolean;
};

type ContextMenuProps = Omit<MenuOptions, 'trigger' | 'disabled'> & {
  /** A point or trigger bounds in viewport coordinates. */
  anchor: DOMRectReadOnly;
  busy?: boolean;
  children: ReactNode;
  onClose: () => void;
};

type MenuItemProps = {
  'aria-describedby'?: string;
  children: ReactNode;
  className?: string;
  disabled?: boolean;
  href?: string;
  onClick: () => void;
  rel?: string;
  target?: string;
};

function DropdownMenuItem({ className, disabled, href, rel, target, ...props }: MenuItemProps) {
  const style = className ? `nkzw-menu-item ${className}` : 'nkzw-menu-item';
  return href && !disabled ? (
    <Menu.LinkItem {...props} className={style} href={href} rel={rel} target={target} />
  ) : (
    <Menu.Item
      {...props}
      className={style}
      closeOnClick={false}
      disabled={disabled}
      nativeButton
      render={<button type="button" />}
    />
  );
}

function DropdownMenuRoot<T extends string>(
  props: DropdownMenuProps<T> | ContextMenuProps | ControlledMenuProps,
) {
  const { align = 'start', className, label, side = 'bottom' } = props;
  const { container, trigger } = usePortal();
  const popupRef = useRef<HTMLDivElement>(null);
  const context = 'anchor' in props ? props : undefined;
  const menu = 'items' in props ? props : undefined;
  const controlled = 'open' in props ? props : undefined;
  const button = controlled ?? menu;
  const { pending, run } = useAction(menu?.action);
  const popup =
    'children' in props ? (
      props.children
    ) : menu?.value !== undefined ? (
      <Menu.RadioGroup onValueChange={menu.onChange ?? run} value={menu.value}>
        {menu.items.map((item) => (
          <Menu.RadioItem
            className="nkzw-menu-item"
            closeOnClick
            disabled={item.disabled}
            key={item.value}
            label={item.label}
            nativeButton
            render={<button type="button" />}
            title={item.title}
            value={item.value}
          >
            {item.icon}
            {item.label}
            <Menu.RadioItemIndicator className="nkzw-menu-check">
              <CheckIcon aria-hidden size={14} weight="bold" />
            </Menu.RadioItemIndicator>
          </Menu.RadioItem>
        ))}
      </Menu.RadioGroup>
    ) : (
      menu?.items.map((item) => (
        <Fragment key={item.value}>
          {item.separatorBefore && <Menu.Separator className="nkzw-menu-separator" />}
          <Menu.Item
            className="nkzw-menu-item"
            data-tone={item.tone}
            disabled={item.disabled}
            label={item.label}
            nativeButton
            onClick={() => run(item.value)}
            render={<button type="button" />}
            title={item.title}
          >
            {item.icon}
            {item.label}
            {item.shortcut && <kbd>{item.shortcut}</kbd>}
          </Menu.Item>
        </Fragment>
      ))
    );
  return (
    <Menu.Root
      modal={false}
      onOpenChange={(next, details) => {
        controlled?.onOpenChange(next);
        if (!next && context) {
          if (context.busy) {
            details.cancel();
          } else {
            context.onClose();
          }
        }
      }}
      onOpenChangeComplete={(open) => {
        if (!open) {
          return;
        }
        const popup = popupRef.current;
        const checked = popup?.querySelector<HTMLElement>(
          '[role="menuitemradio"][aria-checked="true"]:not([aria-disabled="true"])',
        );
        const first = popup?.querySelector<HTMLElement>(
          '[role^="menuitem"]:not([aria-disabled="true"])',
        );
        (checked ?? first)?.focus({ preventScroll: true });
      }}
      open={context ? true : controlled?.open}
    >
      {button ? (
        <Menu.Trigger
          aria-busy={pending || undefined}
          className={button.trigger ? undefined : 'nkzw-button'}
          disabled={button.disabled || pending}
          ref={trigger}
          render={button.trigger}
        >
          {button.trigger ? undefined : (
            <>
              {label}
              <CaretDownIcon aria-hidden size={12} weight="bold" />
            </>
          )}
        </Menu.Trigger>
      ) : (
        <span hidden ref={trigger} />
      )}
      <Menu.Portal className="nkzw-portal" container={container}>
        <Menu.Positioner
          align={align}
          anchor={context ? { getBoundingClientRect: () => context.anchor } : undefined}
          className="nkzw-positioner"
          collisionPadding={8}
          positionMethod="fixed"
          side={side}
          sideOffset={6}
        >
          <Menu.Popup
            aria-busy={context?.busy || undefined}
            aria-label={label}
            className={className ? `nkzw-popup nkzw-menu ${className}` : 'nkzw-popup nkzw-menu'}
            inert={context?.busy}
            ref={popupRef}
          >
            {popup}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

export const DropdownMenu = Object.assign(DropdownMenuRoot, { Item: DropdownMenuItem });
