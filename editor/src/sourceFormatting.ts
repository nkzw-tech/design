import { markdown } from '@codemirror/lang-markdown';
import { syntaxTree } from '@codemirror/language';
import type { Range } from '@codemirror/state';
import {
  Decoration,
  type DecorationSet,
  type EditorView,
  ViewPlugin,
  type ViewUpdate,
} from '@codemirror/view';
import { GFM } from '@lezer/markdown';

// Use the Markdown parser's delimiter stack so escapes, code spans and nesting still work.
const highlight = { resolve: 'Highlight' };
const language = markdown({
  completeHTMLTags: false,
  extensions: [
    GFM,
    {
      defineNodes: ['Highlight', 'Hashtag'],
      parseInline: [
        {
          name: 'Highlight',
          parse(context, next, pos) {
            if (
              next !== 61 ||
              context.char(pos + 1) !== 61 ||
              context.char(pos + 2) === 61 ||
              context.char(pos - 1) === 61
            ) {
              return -1;
            }
            return context.addDelimiter(
              highlight,
              pos,
              pos + 2,
              /\S/.test(context.slice(pos + 2, pos + 3)),
              /\S/.test(context.slice(pos - 1, pos)),
            );
          },
        },
        {
          name: 'Hashtag',
          parse(context, next, pos) {
            if (next !== 35 || (pos > context.offset && !/\s/.test(context.slice(pos - 1, pos)))) {
              return -1;
            }
            const tag = /^#[\p{L}\p{N}_-]+/u.exec(context.slice(pos, context.end));
            return tag ? context.addElement(context.elt('Hashtag', pos, pos + tag[0].length)) : -1;
          },
        },
      ],
    },
  ],
  pasteURLAsLink: false,
});

const styles = new Map(
  Object.entries({
    Emphasis: 'emphasis',
    Hashtag: 'url',
    Highlight: 'highlight',
    InlineCode: 'code',
    LinkLabel: 'muted',
    LinkMark: 'muted',
    LinkTitle: 'muted',
    SetextHeading1: 'strong',
    SetextHeading2: 'strong',
    Strikethrough: 'strike',
    StrongEmphasis: 'strong',
  }),
);

type Tokenize = typeof import('@nkzw/design/code').highlightCodeTokens;

class SourceFormatting {
  decorations: DecorationSet;
  private tokenize?: Tokenize;
  private fence?: { language: string; source: string; tokens: ReturnType<Tokenize> };
  private loading = false;
  private destroyed = false;

  constructor(view: EditorView) {
    this.decorations = this.format(view);
  }

  update(update: ViewUpdate) {
    if (
      update.docChanged ||
      update.viewportChanged ||
      syntaxTree(update.startState) !== syntaxTree(update.state)
    ) {
      this.decorations = this.format(update.view);
    }
  }

  destroy() {
    this.destroyed = true;
  }

  private loadCode(view: EditorView) {
    if (this.loading) {
      return;
    }
    this.loading = true;
    void import('@nkzw/design/code').then(
      ({ highlightCodeTokens }) => {
        if (!this.destroyed) {
          this.tokenize = highlightCodeTokens;
          this.decorations = this.format(view);
          view.dispatch({});
        }
      },
      () => {
        this.loading = false;
      },
    );
  }

  // Keep a large pasted file editable without tokenizing it on every keystroke.
  private decorateCode(
    view: EditorView,
    decorations: Array<Range<Decoration>>,
    start: number,
    end: number,
    language: string,
  ) {
    if (end - start > 100_000) {
      return;
    }
    if (!this.tokenize) {
      this.loadCode(view);
      return;
    }
    const source = view.state.doc.sliceString(start, end, '\n');
    if (this.fence?.source !== source || this.fence.language !== language) {
      this.fence = { language, source, tokens: this.tokenize(source, language) };
    }
    for (const tokens of this.fence.tokens) {
      for (const token of tokens) {
        const light = token.htmlStyle?.['--hls-light'];
        const dark = token.htmlStyle?.['--hls-dark'];
        const pos = start + token.offset;
        if (pos > view.viewport.to) {
          return;
        }
        if (
          light &&
          dark &&
          token.content.length &&
          pos + token.content.length > view.viewport.from
        ) {
          decorations.push(
            Decoration.mark({
              attributes: { style: '--hls-light:' + light + ';--hls-dark:' + dark },
              class: 'nkzw-md-token',
            }).range(pos, pos + token.content.length),
          );
        }
      }
    }
  }

  private format(view: EditorView) {
    const { state, viewport } = view;
    const { doc } = state;
    const decorations: Array<Range<Decoration>> = [];
    const mark = (from: number, to: number, style: string) => {
      if (to > from) {
        decorations.push(Decoration.mark({ class: 'nkzw-md-' + style }).range(from, to));
      }
    };
    const lineStyle = (pos: number, className: string, style = '') => {
      decorations.push(
        Decoration.line({ attributes: { style }, class: 'nkzw-md-' + className }).range(pos),
      );
    };

    syntaxTree(state).iterate({
      enter: ({ from, name, node, to }) => {
        const style = styles.get(name);
        if (style) {
          mark(from, to, style);
        } else if (name.startsWith('ATXHeading')) {
          const line = doc.lineAt(from);
          const hashes = /^#{1,6}(?: |$)/.exec(line.text)?.[0];
          if (hashes) {
            lineStyle(line.from, 'heading', '--nkzw-md-hang:' + hashes.length + 'ch');
          } else {
            mark(from, to, 'strong');
          }
        } else if (name === 'Link' && doc.sliceString(from, from + 2) === '[^') {
          mark(from + 1, from + 2, 'muted');
        } else if (name === 'Task' && /^\[[xX]\]/.test(doc.sliceString(from, from + 3))) {
          const line = doc.lineAt(from);
          mark(line.from, line.to, 'muted');
          mark(from + 4, line.to, 'strike');
        } else if (name === 'ListMark' || name === 'QuoteMark') {
          const line = doc.lineAt(from);
          const prefix = /^\s*(?:(?:>\s*)+|(?:[-+*]|\d+[.)])\s+(?:\[[ xX]\]\s+)?)/.exec(line.text);
          if (prefix && line.from + prefix[0].length >= to) {
            lineStyle(
              line.from,
              'list',
              '--nkzw-md-indent:' + Math.min(18, prefix[0].length) + 'ch',
            );
          }
        } else if (name === 'URL') {
          mark(from, to, 'url');
          if (node.parent?.name === 'Link' || node.parent?.name === 'Image') {
            mark(from, to, 'muted');
          }
        } else if (name === 'FencedCode' || name === 'CodeBlock') {
          const first = doc.lineAt(from);
          const last = doc.lineAt(to);
          const stop = Math.min(last.number, doc.lineAt(viewport.to).number);
          for (let i = Math.max(first.number, doc.lineAt(viewport.from).number); i <= stop; i++) {
            // Round the actual block edges, even when only part of the block is in view.
            const top = i === first.number ? ' nkzw-md-fence-start' : '';
            const bottom = i === last.number ? ' nkzw-md-fence-end' : '';
            lineStyle(doc.line(i).from, 'fence' + top + bottom);
          }
          if (name === 'FencedCode') {
            mark(from, first.to, 'muted');
            const closed = node.lastChild?.name === 'CodeMark' && first.number !== last.number;
            if (closed) {
              mark(last.from, to, 'muted');
            }
            const lang = node.getChild('CodeInfo');
            const start = first.to + 1;
            const end = closed ? last.from - 1 : to;
            if (lang && start < end) {
              const id = doc.sliceString(lang.from, lang.to).split(/\s/)[0];
              this.decorateCode(view, decorations, start, end, id);
            }
          }
          return false;
        }
      },
      from: viewport.from,
      to: viewport.to,
    });
    return Decoration.set(decorations, true);
  }
}

export const sourceFormatting = [
  language,
  ViewPlugin.fromClass(SourceFormatting, { decorations: (plugin) => plugin.decorations }),
];
