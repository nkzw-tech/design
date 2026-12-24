import { Button, matchesQuery as matches, SearchField } from '@nkzw/design';
import { ArrowsInLineVerticalIcon } from '@phosphor-icons/react/ArrowsInLineVertical';
import { ArrowsOutLineVerticalIcon } from '@phosphor-icons/react/ArrowsOutLineVertical';
import { CardsIcon } from '@phosphor-icons/react/Cards';
import { CaretRightIcon } from '@phosphor-icons/react/CaretRight';
import { ChartLineIcon } from '@phosphor-icons/react/ChartLine';
import { ChatCircleIcon } from '@phosphor-icons/react/ChatCircle';
import { CompassIcon } from '@phosphor-icons/react/Compass';
import { CursorClickIcon } from '@phosphor-icons/react/CursorClick';
import { ImagesIcon } from '@phosphor-icons/react/Images';
import { LayoutIcon } from '@phosphor-icons/react/Layout';
import { NotePencilIcon } from '@phosphor-icons/react/NotePencil';
import { ShapesIcon } from '@phosphor-icons/react/Shapes';
import { SlidersHorizontalIcon } from '@phosphor-icons/react/SlidersHorizontal';
import { TableIcon } from '@phosphor-icons/react/Table';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { groups } from './catalog.js';

const icons = {
  'App controls': SlidersHorizontalIcon,
  Buttons: CursorClickIcon,
  Cards: CardsIcon,
  Charts: ChartLineIcon,
  Data: TableIcon,
  Details: ShapesIcon,
  Feedback: ChatCircleIcon,
  Forms: NotePencilIcon,
  Images: ImagesIcon,
  Layout: LayoutIcon,
  Navigation: CompassIcon,
};
const textStyles = { name: 'Typography font code', slug: 'text', title: 'Text styles' };
const motion = { name: 'Animation easing duration transitions', slug: 'motion', title: 'Motion' };
const sections = groups.map(({ items, title }) => {
  const links = items.map(({ name, slug, title }) => ({ name, slug, title }));
  return {
    Icon: icons[title as keyof typeof icons] ?? LayoutIcon,
    items: title === 'Layout' ? [...links, textStyles, motion] : links,
    title,
  };
});

export function Sidebar({ route }: { route: string }) {
  const [expanded, setExpanded] = useState(false);
  const [query, setQuery] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const nav = useRef<HTMLElement>(null);
  const active =
    sections.find((group) => group.items.some((item) => item.slug === route))?.title ??
    sections[0].title;
  const [open, setOpen] = useState([active]);
  const [lastRoute, setLastRoute] = useState(route);
  if (route !== lastRoute) {
    setLastRoute(route);
    if (!open.includes(active)) {
      setOpen([active]);
    }
  }
  const allOpen = open.length === sections.length;
  const action = allOpen ? 'Collapse all sections' : 'Expand all sections';
  const filter = query.trim().toLowerCase();
  // Enter opens the first result. Prefer exact names, then substrings, then fuzzy matches.
  function rank(item: (typeof sections)[number]['items'][number]) {
    const names = [item.name.toLowerCase(), item.title.toLowerCase(), item.slug];
    if (names.includes(filter)) {
      return 3;
    }
    if (item.name === 'MarkdownEditor') {
      names.push('rich text editor', 'markdown source');
    }
    if (names.some((name) => name.includes(filter))) {
      return 2;
    }
    return names.some((name) => matches(name, filter)) ? 1 : 0;
  }
  const results = filter
    ? sections
        .flatMap(({ Icon, items, title }) => {
          const groupMatch = title.toLowerCase().includes(filter);
          const filtered = items
            .map((item) => ({ ...item, score: rank(item) }))
            .filter(({ score }) => groupMatch || score > 0)
            .sort((a, b) => b.score - a.score);
          if (!filtered.length) {
            return [];
          }
          const score = Math.max(groupMatch ? 2 : 0, filtered[0].score);
          return [{ Icon, items: filtered, score, title }];
        })
        .sort((a, b) => b.score - a.score)
    : sections;

  useEffect(() => {
    const parent = nav.current!;
    if (filter || route === 'components') {
      parent.scrollTop = 0;
      return;
    }
    const current = parent.querySelector<HTMLElement>('[aria-current]');
    if (
      current &&
      !current.hidden &&
      (current.offsetTop < parent.scrollTop ||
        current.offsetTop + current.clientHeight > parent.scrollTop + parent.clientHeight)
    ) {
      parent.scrollTop = Math.max(
        current.parentElement!.offsetTop,
        current.offsetTop + current.offsetHeight - parent.clientHeight + 12,
      );
    }
  }, [route, filter]);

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
    if ((event.target as HTMLElement).tagName === 'BUTTON') {
      return;
    }
    if (event.key === 'Enter' && event.target === input.current) {
      event.preventDefault();
      nav.current?.querySelector<HTMLAnchorElement>('a:not([hidden])')?.click();
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const links = Array.from(nav.current!.querySelectorAll<HTMLAnchorElement>('a:not([hidden])'));
      const index = links.findIndex((link) => link.matches(':focus'));
      const next =
        event.key === 'ArrowDown' ? index + 1 : index === -1 ? links.length - 1 : index - 1;
      const firstSection = nav.current?.querySelector('button');
      (links[next] ?? (!links.length ? firstSection : input.current))?.focus();
    }
  }

  return (
    <aside
      aria-label="Component guide"
      data-expanded={expanded || !!query || undefined}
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
          aria-label={action}
          disabled={!!filter}
          icon={allOpen ? <ArrowsInLineVerticalIcon /> : <ArrowsOutLineVerticalIcon />}
          iconOnly
          onClick={() => {
            setOpen(allOpen ? [] : sections.map(({ title }) => title));
            setExpanded(true);
          }}
          title={action}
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
        {results.map(({ Icon, items, title }) => {
          const visible = !!filter || open.includes(title);
          return (
            <div key={title}>
              <h2>
                {filter ? (
                  title
                ) : (
                  <button
                    aria-expanded={visible}
                    onClick={() =>
                      setOpen(visible ? open.filter((item) => item !== title) : [...open, title])
                    }
                    onMouseDown={(event) => {
                      if (document.activeElement === input.current) {
                        event.preventDefault();
                      }
                    }}
                    type="button"
                  >
                    <Icon aria-hidden size={17} />
                    {title}
                    <CaretRightIcon aria-hidden size={13} weight="bold" />
                  </button>
                )}
              </h2>
              {items.map((item) => (
                <a
                  aria-current={route === item.slug ? 'page' : undefined}
                  hidden={!visible}
                  href={'#' + item.slug}
                  key={item.slug}
                  onClick={(event) => {
                    if (event.metaKey || event.ctrlKey || event.shiftKey) {
                      return;
                    }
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
                    // Keep the list open until the click, even on browsers that don't focus links.
                    if (document.activeElement === input.current) {
                      event.preventDefault();
                    }
                  }}
                >
                  {item.title}
                </a>
              ))}
            </div>
          );
        })}
        {!results.length && <p role="status">No matching components</p>}
      </nav>
    </aside>
  );
}
