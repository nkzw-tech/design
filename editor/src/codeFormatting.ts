import type { Range } from '@codemirror/state';
import { Decoration, ViewPlugin, type EditorView, type ViewUpdate } from '@codemirror/view';

export type Tokenize = typeof import('@nkzw/design/code').highlightCodeTokens;

export function decorateTokens(
  view: EditorView,
  decorations: Array<Range<Decoration>>,
  start: number,
  lines: ReturnType<Tokenize>,
) {
  for (const line of lines) {
    for (const token of line) {
      const from = start + token.offset;
      if (from > view.viewport.to) {
        return;
      }
      const to = from + token.content.length;
      if (to <= view.viewport.from || from === to) {
        continue;
      }
      const light = token.htmlStyle?.['--hls-light'];
      const dark = token.htmlStyle?.['--hls-dark'];
      if (light && dark) {
        decorations.push(
          Decoration.mark({
            attributes: { style: '--hls-light:' + light + ';--hls-dark:' + dark },
            class: 'nkzw-md-token',
          }).range(from, to),
        );
      }
    }
  }
}

// Keep CodeMirror's incremental language support for editing, but let Apollo's
// existing highlighter classify tokens exactly as it does for Markdown fences.
export function codeFormatting(filename: string) {
  const language = filename.split('/').at(-1)?.split('.').at(-1)?.toLowerCase();
  if (!language || language === 'txt' || language === 'text') {
    return [];
  }
  return ViewPlugin.define(
    (view) => {
      let tokenize: Tokenize | undefined;
      let destroyed = false;
      let cached: { doc: EditorView['state']['doc']; tokens: ReturnType<Tokenize> } | undefined;
      const format = () => {
        const {
          state: { doc },
          viewport,
        } = view;
        if (!tokenize) {
          return Decoration.none;
        }
        // Bound the work for large files, keeping context before the first visible line.
        const start =
          doc.length <= 100_000 ? 0 : doc.lineAt(Math.max(0, viewport.from - 16_000)).from;
        const end = doc.length <= 100_000 ? doc.length : doc.lineAt(viewport.to).to;
        if (end - start > 100_000) {
          return Decoration.none;
        }
        const ranges: Array<Range<Decoration>> = [];
        if (doc.length <= 100_000) {
          if (cached?.doc !== doc) {
            cached = { doc, tokens: tokenize(doc.toString(), language) };
          }
          decorateTokens(view, ranges, 0, cached.tokens);
        } else {
          cached = undefined;
          decorateTokens(
            view,
            ranges,
            start,
            tokenize(doc.sliceString(start, end, '\n'), language),
          );
        }
        return Decoration.set(ranges);
      };
      const plugin = {
        decorations: Decoration.none,
        destroy() {
          destroyed = true;
        },
        update(update: ViewUpdate) {
          if (update.docChanged || update.viewportChanged) {
            this.decorations = format();
          }
        },
      };
      void import('@nkzw/design/code').then(
        ({ highlightCodeTokens }) => {
          if (!destroyed) {
            tokenize = highlightCodeTokens;
            plugin.decorations = format();
            view.dispatch({});
          }
        },
        () => {
          /* The document stays editable while offline. */
        },
      );
      return plugin;
    },
    { decorations: (plugin) => plugin.decorations },
  );
}
