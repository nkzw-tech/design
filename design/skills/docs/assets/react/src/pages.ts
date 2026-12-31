import { chapters, site } from '../docs.config.ts';

const files = import.meta.glob<string>('../docs/*.md', {
  eager: true,
  import: 'default',
  query: '?raw',
});
const slugs = chapters.flatMap((chapter) => chapter.slugs);

export const siteUrl = site.url.replace(/\/$/, '');
const base = new URL(siteUrl).pathname.replace(/\/$/, '');
const pageHref = (slug: string) => base + (slug === slugs[0] ? '/' : `/${slug}/`);

type Groups = Record<string, string | undefined>;

// A code block closes with a fence of the same character that is at least as long.
const codeBlock = String.raw`^[ \t>]*(?<fence>(?<mark>[\`~])\k<mark>{2,})(?!\k<mark>)[^]*?(?:^[ \t>]*\k<fence>\k<mark>*[ \t]*$|$(?![^]))`;

const plainText = (markdown: string) =>
  markdown
    .replaceAll(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replaceAll(/`([^`]+)`|\*+/g, (_, code = '') => code)
    .trim();

export function parsePage(slug: string) {
  const source = files[`../docs/${slug}.md`] ?? '';
  const match = /^---\r?\ndescription: (['"]?)(.+)\1\r?\n---\s+# (.+)\r?\n/.exec(source);
  if (!match) {
    throw new Error(`Start docs/${slug}.md with a description and a title.`);
  }
  const [header, , description, title] = match;
  return { description, markdown: source.slice(header.length).trim(), title: plainText(title) };
}

export function resolveLinks(
  markdown: string,
  toPage: (slug: string) => string,
  root: string,
): string {
  return markdown.replaceAll(
    new RegExp(
      codeBlock +
        String.raw`|\`[^\`\n]+\`|(?<start>\]\(|^\[[^\]\n]+\]:[ \t]+)(?:(?:\.\/)?(?<slug>[^\s#/:)][^\s#:)]*)\.md(?=[\s#)]|$)|\/)`,
      'gm',
    ),
    (match, ...args) => {
      const { slug, start }: Groups = args.at(-1);
      if (!start) {
        return match;
      }
      if (slug && !slugs.includes(slug)) {
        throw new Error(`Link to unknown page ${slug}.md`);
      }
      return start + (slug ? toPage(slug) : root + '/');
    },
  );
}

export function splitSections(source: string) {
  const definitions: Array<[label: string, definition: string]> = [];
  const markdown = source.replaceAll(
    new RegExp(codeBlock + String.raw`|^(?<label>\[[^\]\n]+\]):.*(?:\n+[ \t]+\S.*)*`, 'gm'),
    (match, ...args) => {
      const { label }: Groups = args.at(-1);
      if (!label) {
        return match;
      }
      definitions.push([label.toLowerCase(), match]);
      return '';
    },
  );
  const complete = (start: number, end?: number) => {
    const body = markdown.slice(start, end).trim();
    const text = body.toLowerCase();
    const used = definitions.filter(([label]) => text.includes(label));
    return [body, ...used.map(([, definition]) => definition)].join('\n\n');
  };
  const headings = [
    ...markdown.matchAll(
      new RegExp(
        codeBlock + String.raw`|^<details[^]*?^<\/details>|^(?<marks>#{2,3}) (?<title>.+)$`,
        'gm',
      ),
    ),
  ].filter((match) => match.groups?.title);
  const ids = new Set(['root', 'docs-navigation']);
  const sections = headings.map((heading, index) => {
    const { marks, title } = heading.groups!;
    const label = plainText(title);
    const name =
      label
        .toLowerCase()
        .replaceAll(/[^\p{L}\p{M}\p{N}_ -]/gu, '')
        .replaceAll(' ', '-') || 'section';
    let id = name;
    for (let count = 1; ids.has(id); count++) {
      id = name + '-' + count;
    }
    ids.add(id);
    return {
      body: complete(heading.index + heading[0].length, headings[index + 1]?.index),
      id,
      label,
      level: marks.length,
    };
  });
  return { intro: complete(0, headings[0]?.index), sections };
}

export const pages = slugs.map((slug) => {
  const { description, markdown, title } = parsePage(slug);
  return {
    description,
    href: pageHref(slug),
    slug,
    title,
    ...splitSections(resolveLinks(markdown, pageHref, base)),
  };
});

export type Page = (typeof pages)[number];
