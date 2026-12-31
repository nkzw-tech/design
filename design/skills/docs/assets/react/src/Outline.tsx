import { TableOfContents } from '@nkzw/design';
import { useEffect, useState } from 'react';
import type { Page } from './pages.ts';

export default function Outline({ sections }: Pick<Page, 'sections'>) {
  const [active, setActive] = useState('');
  useEffect(() => {
    function update() {
      const headings = sections.map(({ id }) => document.getElementById(id));
      const bottom =
        window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1;
      const current = bottom
        ? headings.at(-1)
        : headings.findLast((heading) => heading && heading.getBoundingClientRect().top <= 64);
      setActive(current?.id ?? '');
    }
    update();
    window.addEventListener('scroll', update);
    return () => window.removeEventListener('scroll', update);
  }, [sections]);
  return (
    <aside className="docs-outline">
      {sections.length > 0 && (
        <>
          <h2>On this page</h2>
          <TableOfContents
            items={sections}
            label="On this page"
            onChange={(id) => {
              window.location.hash = id;
            }}
            persistent
            value={active}
          />
        </>
      )}
    </aside>
  );
}
