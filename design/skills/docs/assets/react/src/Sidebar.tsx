import { SearchField, useSearch } from '@nkzw/design';
import { CaretDownIcon } from '@phosphor-icons/react/CaretDown';
import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { chapters } from '../docs.config.ts';
import { pages } from './pages.ts';

const entries = pages.flatMap(({ description, href, intro, sections, title }) => [
  { body: description + ' ' + intro, href, label: title, title },
  ...sections.map(({ body, id, label }) => ({ body, href: href + '#' + id, label, title })),
]);
type Entry = (typeof entries)[number];
const searchOptions = {
  getKeywords: (entry: Entry) => [entry.title, entry.body],
  getLabel: (entry: Entry) => entry.label,
};

export default function Sidebar({ path }: { path: string }) {
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const nav = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const { query, results, setQuery } = useSearch(entries, searchOptions);

  useEffect(() => {
    nav.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
  }, []);

  useEffect(() => {
    function focusSearch(event: KeyboardEvent) {
      if (
        event.key.toLowerCase() === 'k' &&
        (event.metaKey || event.ctrlKey) &&
        !event.altKey &&
        !event.shiftKey &&
        !event.defaultPrevented
      ) {
        event.preventDefault();
        flushSync(() => setOpen(true));
        input.current?.focus();
      }
    }
    window.addEventListener('keydown', focusSearch);
    return () => window.removeEventListener('keydown', focusSearch);
  }, []);

  return (
    <div className="docs-sidebar">
      <button
        aria-controls="docs-navigation"
        aria-expanded={open}
        className="docs-menu"
        onClick={() => setOpen(!open)}
        ref={toggle}
        type="button"
      >
        Menu <CaretDownIcon aria-hidden size={15} />
      </button>
      <nav
        aria-label="Docs"
        id="docs-navigation"
        onClick={(event) => {
          if ((event.target as Element).closest('a')) {
            setOpen(false);
            setQuery('');
          }
        }}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing) {
            return;
          }
          if (event.key === 'Escape') {
            if (query) {
              setQuery('');
              input.current?.focus();
            } else {
              setOpen(false);
              toggle.current?.focus();
            }
          } else if (event.key === 'Enter' && event.target === input.current && query.trim()) {
            event.currentTarget.querySelector<HTMLAnchorElement>('.docs-results a')?.click();
          }
        }}
        ref={nav}
      >
        <SearchField label="Search the docs" onChange={setQuery} ref={input} value={query} />
        {query.trim() ? (
          <div className="docs-results">
            {results.map(({ href, label, title }) => (
              <a href={href} key={href}>
                {label !== title && <small>{title}</small>}
                {label}
              </a>
            ))}
            {!results.length && <p role="status">No pages match “{query.trim()}”.</p>}
          </div>
        ) : (
          chapters.map(({ name, slugs }) => (
            <section key={name}>
              <h2>{name}</h2>
              {pages
                .filter(({ slug }) => slugs.includes(slug))
                .map(({ href, title }) => (
                  <a aria-current={href === path ? 'page' : undefined} href={href} key={href}>
                    {title}
                  </a>
                ))}
            </section>
          ))
        )}
      </nav>
    </div>
  );
}
