import { useEffect, useId, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { useMessages } from './locale.js';
import type { Alignment } from './props.js';
import '#styles/site';

type SiteProps = {
  brand: ReactNode;
  github?: string;
  navigationLabel?: string;
};

function GitHub({ href }: { href: string }) {
  return <a aria-label="GitHub" className="nkzw-site-github" href={href} />;
}

export type HeaderProps = ComponentProps<'header'> &
  SiteProps & {
    actions?: ReactNode;
    align?: Alignment;
    menuLabel?: string;
  };

export function Header({
  actions,
  align = 'center',
  brand,
  children,
  className,
  github,
  menuLabel: menuLabelProp,
  navigationLabel: navigationLabelProp,
  ...props
}: HeaderProps) {
  const m = useMessages();
  const menuLabel = menuLabelProp === undefined ? m.menu : menuLabelProp;
  const navigationLabel = navigationLabelProp === undefined ? m.main : navigationLabelProp;
  const id = useId();
  const menu = useRef<HTMLButtonElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) {
      return;
    }
    const owner = row.current?.ownerDocument;
    const dismiss = (event: Event) => {
      if (row.current && !event.composedPath().includes(row.current)) {
        setOpen(false);
      }
    };
    owner?.addEventListener('pointerdown', dismiss);
    owner?.addEventListener('focusin', dismiss);
    return () => {
      owner?.removeEventListener('pointerdown', dismiss);
      owner?.removeEventListener('focusin', dismiss);
    };
  }, [open]);

  return (
    <header
      {...props}
      className={className ? 'nkzw-header ' + className : 'nkzw-header'}
      data-nkzw-align={align}
    >
      <div
        className="nkzw-site-row"
        onKeyDown={(event) => {
          if (open && event.key === 'Escape') {
            event.stopPropagation();
            setOpen(false);
            menu.current?.focus();
          }
        }}
        ref={row}
      >
        <div className="nkzw-site-brand">{brand}</div>
        {children && (
          <>
            <button
              aria-controls={id}
              aria-expanded={open}
              aria-label={menuLabel}
              className="nkzw-site-menu"
              onClick={(event) => {
                // WebKit leaves pointer-activated buttons unfocused, outside the Escape handler.
                event.currentTarget.focus({ preventScroll: true });
                setOpen(!open);
              }}
              ref={menu}
              type="button"
            />
            <nav
              aria-label={navigationLabel}
              className="nkzw-site-links"
              id={id}
              onClick={(event) => {
                if ((event.target as Element).closest('a,button')) {
                  setOpen(false);
                }
              }}
            >
              {children}
            </nav>
          </>
        )}
        <div className="nkzw-site-actions">
          {actions}
          {github && <GitHub href={github} />}
        </div>
      </div>
    </header>
  );
}

export type FooterProps = ComponentProps<'footer'> &
  SiteProps & {
    credit?: ReactNode;
    layout?: 'inline' | 'center' | 'columns';
    secondary?: ReactNode;
  };

export function Footer({
  brand,
  children,
  className,
  credit,
  github,
  layout = 'inline',
  navigationLabel: navigationLabelProp,
  secondary,
  ...props
}: FooterProps) {
  const m = useMessages();
  const navigationLabel = navigationLabelProp === undefined ? m.footer : navigationLabelProp;
  return (
    <footer
      {...props}
      className={className ? 'nkzw-footer ' + className : 'nkzw-footer'}
      data-nkzw-layout={layout}
    >
      <div className="nkzw-site-row">
        <div className="nkzw-site-brand">{brand}</div>
        {(children || secondary) && (
          <nav aria-label={navigationLabel} className="nkzw-site-links">
            {children && <div>{children}</div>}
            {secondary && <div>{secondary}</div>}
          </nav>
        )}
        {github && <GitHub href={github} />}
        {credit && <div className="nkzw-site-credit">{credit}</div>}
      </div>
    </footer>
  );
}
