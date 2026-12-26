import { Button, matchesQuery as matches, SearchField } from '@nkzw/design';
import { ListIcon } from '@phosphor-icons/react/List';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { groups } from './catalog.js';

const sections = groups.map(({ Icon, items, title }) => {
  const links: Array<{ name: string; pageTitle?: string; slug: string; title: string }> = items.map(
    ({ name, sidebarTitle, slug, title }) => ({
      name,
      pageTitle: title,
      slug,
      title: sidebarTitle,
    }),
  );
  if (title === 'Text & code') {
    links.unshift({ name: 'Typography font code', slug: 'text', title: 'Text styles' });
  }
  if (title === 'Effects') {
    links.unshift({
      name: 'Animation easing duration transitions',
      slug: 'motion',
      title: 'Motion',
    });
  }
  return { Icon, items: links, title };
});

function searchSections(filter: string) {
  function rank(item: (typeof sections)[number]['items'][number]) {
    const names = [item.name.toLowerCase(), item.title.toLowerCase(), item.slug];
    if (names.includes(filter)) {
      return 3;
    }
    if (item.pageTitle && item.pageTitle !== item.title) {
      names.push(item.pageTitle.toLowerCase());
    }
    if (item.name === 'MarkdownEditor') {
      names.push('rich text editor', 'markdown source');
    }
    if (names.some((name) => name.includes(filter))) {
      return 2;
    }
    return names.some((name) => matches(name, filter)) ? 1 : 0;
  }

  // Use fuzzy matches only when no component or family matches directly.
  const ranked = sections.map(({ Icon, items, title }) => ({
    familyMatch: title.toLowerCase().includes(filter),
    Icon,
    items: items.map((item) => ({ ...item, score: rank(item) })),
    title,
  }));
  const minimum = ranked.some(
    ({ familyMatch, items }) => familyMatch || items.some((item) => item.score >= 2),
  )
    ? 2
    : 1;
  return ranked
    .flatMap(({ familyMatch, Icon, items, title }) => {
      const links = items.filter((item) => item.score >= minimum).sort((a, b) => b.score - a.score);
      if (!links.length && !familyMatch) {
        return [];
      }
      return [{ Icon, items: links.length ? links : items, score: links[0]?.score ?? 2, title }];
    })
    .sort((a, b) => b.score - a.score);
}

export function Sidebar({ route }: { route: string }) {
  const [expanded, setExpanded] = useState(false);
  const [{ match, query }, setSearch] = useState({ match: 0, query: '' });
  const input = useRef<HTMLInputElement>(null);
  const nav = useRef<HTMLElement>(null);
  const active =
    sections.find((group) => group.items.some((item) => item.slug === route))?.title ??
    sections[0].title;
  const [selected, setSelected] = useState(active);
  const [lastRoute, setLastRoute] = useState(route);
  if (route !== lastRoute) {
    setLastRoute(route);
    setSelected(active);
  }
  const filter = query.trim().toLowerCase();
  const results = filter ? searchSections(filter) : sections;
  const current = filter ? results[match] : sections.find((section) => section.title === selected);

  function setQuery(value: string) {
    setSearch({ match: 0, query: value });
  }

  function selectFamily(index: number) {
    if (filter) {
      setSearch({ match: index, query });
    } else {
      setSelected(sections[index].title);
    }
  }

  useEffect(() => {
    const list = nav.current!;
    if (filter) {
      for (const column of list.children) {
        column.scrollTop = 0;
      }
      return;
    }
    // Reveal deep links in each column without moving the document.
    for (const item of list.querySelectorAll<HTMLElement>('[aria-pressed=true], [aria-current]')) {
      const column = item.parentElement!;
      if (
        item.offsetTop < column.scrollTop ||
        item.offsetTop + item.offsetHeight > column.scrollTop + column.clientHeight
      ) {
        column.scrollTop = item.offsetTop - (column.clientHeight - item.offsetHeight) / 2;
      }
    }
  }, [route, filter, expanded]);

  useEffect(() => {
    // Give focused editors and opt-in demo shortcuts the first chance to handle the key.
    function find(event: globalThis.KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.isComposing ||
        event.altKey ||
        event.shiftKey ||
        !(event.metaKey || event.ctrlKey) ||
        event.key.toLowerCase() !== 'k' ||
        document.querySelector('dialog[open], [role="dialog"][aria-modal="true"], .nkzw-dialog')
      ) {
        return;
      }
      event.preventDefault();
      const field = input.current;
      field?.focus({ preventScroll: true });
      field?.select();
      field?.scrollIntoView({ block: 'nearest' });
    }
    window.addEventListener('keydown', find);
    return () => window.removeEventListener('keydown', find);
  }, []);

  function clear() {
    setQuery('');
    input.current?.focus();
  }

  function handleKey(event: KeyboardEvent<HTMLElement>) {
    if (event.nativeEvent.isComposing || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      if (query) {
        clear();
      } else {
        (document.activeElement as HTMLElement | null)?.blur();
      }
      return;
    }
    const target = event.target as HTMLElement;
    const list = nav.current!;
    const group = target.closest('.catalog-groups button');
    if (event.key === 'Enter' && target === input.current) {
      event.preventDefault();
      list.querySelector('a')?.click();
      return;
    }
    if (event.key === 'ArrowRight' && group) {
      event.preventDefault();
      list.querySelector('a')?.focus();
      return;
    }
    if (event.key === 'ArrowLeft' && target.matches('a')) {
      event.preventDefault();
      list.querySelector<HTMLElement>('[aria-pressed=true]')?.focus();
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const items = Array.from(list.querySelectorAll<HTMLElement>(group ? 'button' : 'a'));
      const index = items.indexOf(target);
      const next =
        event.key === 'ArrowDown' ? index + 1 : index === -1 ? items.length - 1 : index - 1;
      const item = items[next];
      if (group && item) {
        selectFamily(next);
      }
      (item ?? input.current)?.focus();
    }
  }

  return (
    <aside
      aria-label="Component guide"
      data-expanded={expanded || !!filter || undefined}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setExpanded(false);
        }
      }}
    >
      <div className="find">
        <div className="nkzw-search" onFocus={() => setExpanded(true)} onKeyDown={handleKey}>
          <SearchField
            aria-controls="component-links"
            label="Find a component"
            onChange={setQuery}
            ref={input}
            value={query}
          />
        </div>
        <Button
          aria-controls="component-links"
          aria-expanded={expanded || !!filter}
          aria-label="Browse components"
          icon={<ListIcon />}
          iconOnly
          onClick={() => {
            setExpanded(!expanded);
            setQuery('');
          }}
          onMouseDown={(event) => event.currentTarget.focus({ preventScroll: true })}
          variant="quiet"
        />
      </div>
      <nav
        aria-label="Components"
        className="catalog-nav"
        id="component-links"
        onKeyDown={handleKey}
        ref={nav}
      >
        <div aria-label="Component families" className="catalog-groups" role="group">
          {results.map(({ Icon, title }, index) => (
            <button
              aria-controls="family-links"
              aria-pressed={title === current?.title}
              key={title}
              onClick={() => selectFamily(index)}
              onMouseDown={(event) => event.currentTarget.focus({ preventScroll: true })}
              tabIndex={title === current?.title ? 0 : -1}
              type="button"
            >
              <Icon aria-hidden size={17} />
              {title}
            </button>
          ))}
        </div>
        <div
          aria-label={current?.title ?? 'Components'}
          className="catalog-links"
          id="family-links"
          key={current?.title}
          role="group"
        >
          {current ? (
            current.items.map((item) => (
              <a
                aria-current={route === item.slug ? 'page' : undefined}
                href={'#' + item.slug}
                key={item.slug}
                onClick={(event) => {
                  if (event.metaKey || event.ctrlKey || event.shiftKey) {
                    return;
                  }
                  setSelected(current.title);
                  setQuery('');
                  setExpanded(false);
                  input.current?.blur();
                  if (event.detail === 0) {
                    requestAnimationFrame(() =>
                      document.getElementById('content')?.focus({ preventScroll: true }),
                    );
                  } else {
                    event.currentTarget.blur();
                  }
                }}
                onMouseDown={(event) => {
                  // Safari blurs the family button before activating a link, closing the mobile list.
                  if (event.button === 0) {
                    event.preventDefault();
                  }
                }}
              >
                {item.title}
              </a>
            ))
          ) : (
            <p role="status">No matching components</p>
          )}
        </div>
      </nav>
    </aside>
  );
}
