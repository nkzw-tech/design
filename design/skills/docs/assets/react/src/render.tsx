import { renderToString } from 'react-dom/server';
import { chapters, site } from '../docs.config.ts';
import App from './App.tsx';
import { pages, parsePage, resolveLinks, siteUrl } from './pages.ts';

const escape = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');

type File = [name: string, content: string];

const toMarkdown = (slug: string) => `${siteUrl}/${slug}.md`;

function llms(): Array<File> {
  const index = ['# ' + site.title, '> ' + site.description];
  const files: Array<File> = [];
  for (const { name, slugs } of chapters) {
    const links = slugs.map((slug) => {
      const { description, markdown, title } = parsePage(slug);
      files.push([slug + '.md', `# ${title}\n\n${resolveLinks(markdown, toMarkdown, siteUrl)}\n`]);
      return `- [${title}](${toMarkdown(slug)}): ${description}`;
    });
    index.push('## ' + name, links.join('\n'));
  }
  const full = files.map(([, content]) => content).join('\n');
  return [...files, ['llms.txt', index.join('\n\n') + '\n'], ['llms-full.txt', full]];
}

export function render(template: string): Array<File> {
  const document = (href: string, head: string) =>
    template
      .replace('<!--head-->', () => head)
      .replace('<!--page-->', () => renderToString(<App path={href} />));
  const html = pages.map(({ description, href, slug, title }): File => {
    const heading = escape(title);
    const summary = escape(description);
    const url = escape(new URL(href, siteUrl).href);
    return [
      slug === pages[0].slug ? 'index.html' : slug + '/index.html',
      document(
        href,
        `<title>${heading} · ${escape(site.title)}</title>
    <link rel="canonical" href="${url}" />
    <meta name="description" content="${summary}" />
    <meta property="og:title" content="${heading}" />
    <meta property="og:description" content="${summary}" />
    <meta property="og:url" content="${url}" />`,
      ),
    ];
  });
  const missing = document('', `<title>Page not found · ${escape(site.title)}</title>`);
  return [...html, ['404.html', missing], ...llms()];
}
