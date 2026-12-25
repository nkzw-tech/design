import { LightbulbIcon } from '@phosphor-icons/react/Lightbulb';
import { createHtmlRenderer } from '@pierre/words/html';
import { parseFragment, type DefaultTreeAdapterTypes } from 'parse5';
import { createElement, useId, type ReactNode } from 'react';
import { CodeBlock } from './CodeBlock.js';
import { Checkbox } from './Forms.js';
import { useMessages, type DesignMessages } from './locale.js';
import { Disclosure } from './Navigation.js';
import { Note, type NoteProps } from './Note.js';
import '#styles/note';
import '#styles/components';
import '#styles/markdown';

type Element = DefaultTreeAdapterTypes.Element;
type Node = DefaultTreeAdapterTypes.ChildNode;

export type MarkdownProps = {
  children: string;
  className?: string;
  /** Move headings down when embedding a document under an existing title. */
  headingOffset?: 0 | 1 | 2 | 3 | 4 | 5;
  ligatures?: boolean;
};

function attr(el: Element, name: string) {
  return el.attrs.find((item) => item.name === name)?.value;
}

function text(node: Node): string {
  return 'value' in node
    ? node.value
    : 'childNodes' in node
      ? node.childNodes.map(text).join('')
      : '';
}

const callouts = {
  CAUTION: ['danger', 'caution'],
  CONTEXT: ['neutral', 'context'],
  DANGER: ['danger', 'danger'],
  IMPORTANT: ['note', 'important'],
  NEUTRAL: ['neutral', 'context'],
  NOTE: ['note', 'note'],
  SUCCESS: ['success', 'success'],
  TIP: ['note', 'tip'],
  WARNING: ['warning', 'warning'],
} as const satisfies Record<string, readonly [NoteProps['tone'], string]>;

// Only consume a marker on the first line of a quote. Keep the parsed body
// intact so links, lists, code fences and nested quotes render as usual.
function callout(nodes: Array<Node>) {
  const paragraph = nodes.find((child) => 'tagName' in child);
  if (paragraph?.tagName !== 'p') {
    return;
  }
  const [first, ...rest] = paragraph.childNodes;
  if (!first || !('value' in first)) {
    return;
  }
  const match = /^\[!([a-z]+)\][ \t]*(\n|$)/i.exec(first.value);
  const name = match?.[1].toUpperCase();
  if (!match || !name || !Object.hasOwn(callouts, name)) {
    return;
  }
  if (!match[2] && rest.length) {
    if (rest[0].nodeName !== 'br') {
      return;
    }
    rest.shift();
  }
  const value = first.value.slice(match[0].length);
  if (value) {
    rest.unshift({ ...first, value });
  }
  const body = nodes.slice(nodes.indexOf(paragraph) + 1);
  if (rest.length) {
    body.unshift({ ...paragraph, childNodes: rest });
  }
  const [tone, title] = callouts[name as keyof typeof callouts];
  return { body, title, tone };
}

// Words filters URLs and raw HTML. Convert its output to React on both server and
// client so controls hydrate normally, without mounting separate React roots.
function render(messages: DesignMessages, nodes: Array<Node>, offset: number): ReactNode {
  return nodes.map((node, key) => {
    if ('value' in node) {
      return node.value;
    }
    if (!('tagName' in node)) {
      return null;
    }
    const { childNodes, tagName: tag } = node;
    if (tag === 'blockquote') {
      const note = callout(childNodes);
      if (note) {
        return (
          <Note
            icon={note.title === 'tip' ? <LightbulbIcon weight="fill" /> : undefined}
            key={key}
            title={messages[note.title]}
            tone={note.tone}
          >
            {render(messages, note.body, offset)}
          </Note>
        );
      }
    }
    if (attr(node, 'data-markdown') === 'code-block') {
      const pre = childNodes.find((item) => item.nodeName === 'pre');
      const meta = attr(node, 'data-meta');
      const title = meta?.match(/(?:^|\s)title=(?:"([^"]+)"|'([^']+)'|(\S+))/);
      return (
        <CodeBlock
          code={pre ? text(pre).replace(/\n$/, '') : ''}
          key={key}
          language={attr(node, 'data-language')?.toLowerCase() ?? 'text'}
          name={title?.[1] ?? title?.[2] ?? title?.[3]}
        />
      );
    }
    if (tag === 'details') {
      const summary = childNodes.find((item) => item.nodeName === 'summary');
      if (summary && 'childNodes' in summary) {
        return (
          <Disclosure
            defaultOpen={attr(node, 'open') !== undefined}
            key={key}
            title={render(messages, summary.childNodes, offset)}
          >
            {render(
              messages,
              childNodes.filter((item) => item !== summary),
              offset,
            )}
          </Disclosure>
        );
      }
    }
    const first = childNodes[0];
    if ((tag === 'li' || tag === 'p') && first && 'tagName' in first && first.tagName === 'input') {
      const next = childNodes.findIndex((item) => ['ol', 'ul', 'p'].includes(item.nodeName));
      const end = next < 0 ? childNodes.length : next;
      return createElement(
        tag,
        { className: 'nkzw-markdown-task', key },
        <Checkbox
          checked={attr(first, 'checked') !== undefined}
          disabled
          label={render(messages, childNodes.slice(1, end), offset)}
        />,
        render(messages, childNodes.slice(end), offset),
      );
    }
    // Words separates table rows and cells with newlines, which React cannot hydrate inside tables.
    const children = render(
      messages,
      tag === 'table' || tag === 'thead' || tag === 'tbody' || tag === 'tr'
        ? childNodes.filter((child) => 'tagName' in child)
        : childNodes,
      offset,
    );
    switch (tag) {
      case 'a': {
        const href = attr(node, 'href');
        return href ? (
          <a
            aria-label={attr(node, 'aria-label')}
            href={href}
            id={attr(node, 'id')}
            key={key}
            title={attr(node, 'title')}
          >
            {children}
          </a>
        ) : (
          children
        );
      }
      case 'img':
        return (
          <img
            alt={attr(node, 'alt') ?? ''}
            key={key}
            loading="lazy"
            src={attr(node, 'src')}
            title={attr(node, 'title')}
          />
        );
      case 'br':
      case 'hr':
        return createElement(tag, { key });
      case 'table':
        return (
          <div className="nkzw-table nkzw-data-table" key={key}>
            <div tabIndex={0}>
              <table>{children}</table>
            </div>
          </div>
        );
      case 'th':
      case 'td': {
        const align = attr(node, 'style')?.split(':')[1];
        return createElement(
          tag,
          {
            key,
            scope: tag === 'th' ? 'col' : undefined,
            style: {
              textAlign:
                align === 'right' || align === 'center' || align === 'left' ? align : undefined,
            },
          },
          children,
        );
      }
      case 'ol':
        return (
          <ol
            key={key}
            start={attr(node, 'start') === undefined ? undefined : Number(attr(node, 'start'))}
          >
            {children}
          </ol>
        );
      case 'li':
      case 'sup':
        return createElement(tag, { id: attr(node, 'id'), key }, children);
      case 'section':
        return (
          <section className="nkzw-footnotes" key={key}>
            {children}
          </section>
        );
      case 'strong':
      case 'em':
      case 'code':
      case 'del':
      case 'blockquote':
      case 'p':
      case 'ul':
      case 'thead':
      case 'tbody':
      case 'tr':
        return createElement(tag, { key }, children);
      default:
        return /^h[1-6]$/.test(tag)
          ? createElement('h' + Math.min(6, Number(tag[1]) + offset), { key }, children)
          : children;
    }
  });
}

function documentNodes(source: string, id: string) {
  const renderer = createHtmlRenderer({
    allowedHtml: { details: ['open'], summary: [] },
    controls: false,
    idPrefix: id + '-',
    lineNumbers: false,
  });
  try {
    return parseFragment(renderer.render(source, false).html).childNodes;
  } finally {
    renderer.dispose();
  }
}

export function Markdown({ children, className, headingOffset = 0, ligatures }: MarkdownProps) {
  const messages = useMessages();
  const id = useId();
  return (
    <div
      className={className ? 'nkzw-markdown ' + className : 'nkzw-markdown'}
      data-nkzw-ligatures={ligatures}
    >
      {render(messages, documentNodes(children, id), headingOffset)}
    </div>
  );
}
