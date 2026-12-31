import { Markdown } from '@nkzw/design/markdown';
import { Footer, Header } from '@nkzw/design/site';
import { ArrowLeftIcon } from '@phosphor-icons/react/ArrowLeft';
import { ArrowRightIcon } from '@phosphor-icons/react/ArrowRight';
import { site } from '../docs.config.ts';
import Outline from './Outline.tsx';
import { pages } from './pages.ts';
import Sidebar from './Sidebar.tsx';

const home = pages[0].href;

function Article({ index }: { index: number }) {
  const { intro, sections, title } = pages[index];
  const previous = pages[index - 1];
  const next = pages[index + 1];
  return (
    <article>
      <h1>{title}</h1>
      {intro && <Markdown className="docs-intro">{intro}</Markdown>}
      {sections.map(({ body, id, label, level }) => {
        const Heading = level === 2 ? 'h2' : 'h3';
        return (
          <section key={id}>
            <Heading id={id}>
              <a href={'#' + id}>{label}</a>
            </Heading>
            {body && <Markdown>{body}</Markdown>}
          </section>
        );
      })}
      <nav aria-label="More pages" className="docs-pager">
        {previous && (
          <a href={previous.href} rel="prev">
            <ArrowLeftIcon aria-hidden />
            {previous.title}
          </a>
        )}
        {next && (
          <a href={next.href} rel="next">
            {next.title}
            <ArrowRightIcon aria-hidden />
          </a>
        )}
      </nav>
    </article>
  );
}

export default function App({ path }: { path: string }) {
  const index = pages.findIndex(({ href }) => href === path);
  const brand = <a href={home}>{site.title}</a>;
  return (
    <div className="docs-shell">
      <Header brand={brand} github={site.github} />
      <main className="docs">
        <Sidebar path={path} />
        {index === -1 ? (
          <article>
            <h1>Page not found</h1>
            <p className="docs-intro">
              Search the docs or go to <a href={home}>{pages[0].title}</a>.
            </p>
          </article>
        ) : (
          <>
            <Article index={index} />
            <Outline sections={pages[index].sections} />
          </>
        )}
      </main>
      <Footer brand={brand} github={site.github} />
    </div>
  );
}
