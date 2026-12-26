import { Tabs as BaseTabs } from '@base-ui/react/tabs';
import { CaretRightIcon } from '@phosphor-icons/react/CaretRight';
import { useState, type ComponentProps, type ReactNode } from 'react';
import { DisclosureCaret } from './DisclosureCaret.js';
import { useMessages } from './locale.js';
import { Button } from './react.js';
import { Scrubber } from './Scrubber.js';
import { type Action, type ChangeHandler, useSelection } from './useAction.js';

type TabItem<T extends string> = {
  ariaLabel?: string;
  disabled?: boolean;
  label: ReactNode;
  title?: string;
  value: T;
};

type TabLayout = {
  /** @deprecated Use wide={false} for narrow tabs. */
  narrow?: boolean;
  variant?: 'segmented' | 'underline';
  wide?: boolean;
};

export type TabListProps<T extends string> = TabLayout & {
  className?: string;
  items: ReadonlyArray<TabItem<T>>;
  label: string;
  onChange: (value: T) => void;
  onReselect?: (value: T) => void;
  value: T;
};

function TabRoot<T extends string>({
  children,
  className,
  items,
  label,
  narrow,
  onChange,
  onReselect,
  pending,
  value,
  variant = 'segmented',
  wide = !narrow,
}: TabListProps<T> & { children?: ReactNode; pending?: boolean }) {
  return (
    <BaseTabs.Root
      aria-busy={pending || undefined}
      className={className}
      data-nkzw-tab-list={children ? undefined : wide ? 'wide' : 'compact'}
      onValueChange={(next) => {
        const selected = items.find((item) => item.value === next);
        if (selected) {
          onChange(selected.value);
        }
      }}
      value={value}
    >
      <BaseTabs.List
        activateOnFocus
        aria-label={label}
        className={
          variant === 'segmented'
            ? !wide && !children
              ? 'nkzw-segments'
              : 'nkzw-segments nkzw-segments-wide'
            : 'nkzw-tab-strip'
        }
        data-narrow={!wide || undefined}
      >
        {items.map((item) => (
          <BaseTabs.Tab
            aria-label={item.ariaLabel}
            className={variant === 'segmented' ? 'nkzw-button' : undefined}
            disabled={item.disabled || (pending && item.value !== value)}
            key={item.value}
            onClick={onReselect && item.value === value ? () => onReselect(item.value) : undefined}
            title={item.title}
            value={item.value}
          >
            {item.label}
          </BaseTabs.Tab>
        ))}
      </BaseTabs.List>
      {children}
    </BaseTabs.Root>
  );
}

/** Controlled tab strip for content rendered elsewhere in the app. */
export function TabList<T extends string>(props: TabListProps<T>) {
  return <TabRoot {...props} />;
}

export type TabsProps = TabLayout & {
  items: ReadonlyArray<TabItem<string> & { content: ReactNode }>;
  label: string;
  value?: string;
} & (
    | { action: Action<string>; onChange?: never }
    | { action?: never; onChange?: (value: string) => void }
  );
export function Tabs({
  action,
  items,
  label,
  narrow,
  onChange,
  value,
  variant = 'segmented',
  wide = !narrow,
}: TabsProps) {
  const [current, setCurrent] = useState(() => items.find((item) => !item.disabled)?.value ?? '');
  function commit(next: string) {
    if (value === undefined) {
      setCurrent(next);
    }
    onChange?.(next);
  }
  const {
    pending,
    select,
    value: active,
  } = useSelection(
    value ?? current,
    action &&
      (async (next) => {
        await action(next);
        commit(next);
      }),
    commit,
  );
  return (
    <TabRoot
      className="nkzw-tabs"
      items={items}
      label={label}
      onChange={select}
      pending={pending}
      value={active}
      variant={variant}
      wide={wide}
    >
      <div className="nkzw-tab-panels">
        {items.map((item) => (
          <BaseTabs.Panel keepMounted key={item.value} value={item.value}>
            {item.content}
          </BaseTabs.Panel>
        ))}
      </div>
    </TabRoot>
  );
}

export type BreadcrumbsProps = {
  items: ReadonlyArray<{ href?: string; label: string }>;
  label?: string;
};
export function Breadcrumbs({ items, label: labelProp }: BreadcrumbsProps) {
  const m = useMessages();
  const label = labelProp === undefined ? m.breadcrumbs : labelProp;
  return (
    <nav aria-label={label} className="nkzw-crumbs">
      <ol>
        {items.map(({ href, label: text }, index) => (
          <li key={index}>
            {index > 0 && <CaretRightIcon aria-hidden size={13} />}
            {index === items.length - 1 ? (
              <span aria-current="page">{text}</span>
            ) : href ? (
              <a className="nkzw-link" href={href}>
                {text}
              </a>
            ) : (
              text
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export type DisclosureProps = Omit<ComponentProps<'details'>, 'title'> & {
  caret?: 'start' | 'end';
  children: ReactNode;
  defaultOpen?: boolean;
  detail?: ReactNode;
  title: ReactNode;
};
export function Disclosure({
  caret = 'start',
  children,
  className,
  defaultOpen,
  detail,
  open = defaultOpen,
  title,
  ...props
}: DisclosureProps) {
  return (
    <details
      {...props}
      className={className ? 'nkzw-disclosure ' + className : 'nkzw-disclosure'}
      data-caret={caret}
      open={open}
    >
      <summary>
        <DisclosureCaret position={caret} />
        {title}
        {detail != null && <small>{detail}</small>}
      </summary>
      <div>{children}</div>
    </details>
  );
}

export type PageHeaderProps = {
  actions?: ReactNode;
  as?: 'h1' | 'h2' | 'h3';
  count?: number;
  description?: ReactNode;
  divider?: boolean;
  icon?: ReactNode;
  title: string;
};
export function PageHeader({
  actions,
  as: Heading = 'h1',
  count,
  description,
  divider = true,
  icon,
  title,
}: PageHeaderProps) {
  return (
    <div className="nkzw-page-header" data-divider={divider || undefined}>
      <div>
        {icon && <span aria-hidden>{icon}</span>}
        <div>
          <Heading>
            {title}
            {count != null && <span> {count}</span>}
          </Heading>
          {description && <div className="nkzw-hint">{description}</div>}
        </div>
      </div>
      {actions && <div className="nkzw-row">{actions}</div>}
    </div>
  );
}

export type PaginationProps = {
  disabled?: boolean;
  label?: string;
  page: number;
  pages: number;
  scrubbable?: boolean;
} & (
  | { action?: never; href: (page: number) => string; onChange?: never }
  | ({ href?: never } & ChangeHandler<number>)
);
export function Pagination({
  action,
  disabled,
  href,
  label: labelProp,
  onChange,
  page,
  pages,
  scrubbable = true,
}: PaginationProps) {
  const m = useMessages();
  const label = labelProp === undefined ? m.pages : labelProp;
  const canScrub = scrubbable && pages > 1;
  const { pending, select, value: current } = useSelection(page, action, onChange);
  // A drag can preview many pages, but should only request the final destination.
  const scrub = href
    ? { action: (next: number) => window.location.assign(href(next)) }
    : action
      ? { action: select }
      : { onChange: select };
  const link = (next: number, title: string) => {
    const off = disabled || pending || next < 1 || next > pages;
    return href && !off ? (
      <a className="nkzw-button" href={href(next)}>
        {title}
      </a>
    ) : (
      <Button disabled={off} onClick={() => select(next)}>
        {title}
      </Button>
    );
  };
  return (
    <nav aria-busy={pending || undefined} aria-label={label} className="nkzw-pagination">
      {link(page - 1, m.previous)}
      <span aria-live="polite" className="nkzw-page-count">
        {canScrub ? (
          <Scrubber
            {...scrub}
            disabled={disabled || pending}
            label={m.currentPage}
            max={pages}
            min={1}
            value={current}
            variant="underline"
          />
        ) : (
          current
        )}
        {canScrub ? '/ ' : ' / '}
        {pages}
      </span>
      {link(page + 1, m.next)}
    </nav>
  );
}
