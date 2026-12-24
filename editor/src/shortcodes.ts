import { emojiNames, emojiValue, type EmojiSet } from '@nkzw/design/emoji';
import { Extension, InputRule, type JSONContent } from '@tiptap/core';
import { Fragment, type Node, type ResolvedPos } from '@tiptap/pm/model';
import { Plugin } from '@tiptap/pm/state';
import { Decoration, DecorationSet, type EditorView } from '@tiptap/pm/view';

const shortcode = /:([a-z0-9_+-]+):/g;
export const inProse = (position: ResolvedPos) =>
  !position.parent.type.spec.code &&
  !position.marks().some((mark) => mark.type.spec.code || mark.type.name === 'link');

let menuId = 0;
export function emojiTools(emoji: EmojiSet) {
  const imageFor = (name: string) => {
    const value = Object.hasOwn(emoji, name) ? emoji[name] : null;
    if (!value || typeof value === 'string') {
      return;
    }
    const url = URL.parse(value.src, 'https://example.invalid');
    if (!url || !['http:', 'https:', 'blob:', 'data:'].includes(url.protocol)) {
      return;
    }
    return 'url(' + JSON.stringify(value.src) + ')';
  };
  const emojiFor = (name: string) =>
    Object.hasOwn(emoji, name) && typeof emoji[name] === 'string' ? emoji[name] : null;
  const expandShortcodes = (text: string) =>
    text.replaceAll(shortcode, (match, name) => emojiFor(name) ?? match);

  function expandDraft(node: JSONContent): JSONContent {
    if (
      node.type === 'codeBlock' ||
      node.marks?.some(({ type }) => type === 'code' || type === 'link')
    ) {
      return node;
    }
    if (node.text) {
      return { ...node, text: expandShortcodes(node.text) };
    }
    return node.content ? { ...node, content: node.content.map(expandDraft) } : node;
  }

  // Expand pasted shortcodes only inside prose, after Markdown has been parsed.
  function expandEmoji(content: Fragment): Fragment {
    return Fragment.fromArray(
      content.content.map((node) => {
        if (
          node.type.spec.code ||
          node.marks.some((mark) => mark.type.spec.code || mark.type.name === 'link')
        ) {
          return node;
        }
        if (node.text) {
          const next = expandShortcodes(node.text);
          return next === node.text ? node : node.type.schema.text(next, node.marks);
        }
        return node.copy(expandEmoji(node.content));
      }),
    );
  }

  // Leave keyboard focus in the editor, including inside native dialogs.
  function emojiMenu(view: EditorView) {
    const menu = document.createElement('div');
    menu.className = 'nkzw-emoji-options nkzw-emoji-completion';
    menu.id = 'nkzw-emoji-' + ++menuId;
    menu.popover = 'manual';
    menu.setAttribute('role', 'listbox');
    menu.setAttribute('aria-label', 'Emoji');
    let start = 0;
    let index = 0;
    let options: Array<string> = [];
    const close = () => {
      // React may have detached the dialog before ProseMirror destroys its view.
      if (!menu.parentNode) {
        return;
      }
      menu.remove();
      view.dom.removeAttribute('aria-controls');
      view.dom.removeAttribute('aria-activedescendant');
      window.removeEventListener('keydown', key, true);
      window.removeEventListener('resize', position);
      document.removeEventListener('scroll', position, true);
    };
    const highlight = (next: number) => {
      index = (next + options.length) % options.length;
      for (const [i, row] of Array.from(menu.children).entries()) {
        row.setAttribute('aria-selected', String(i === index));
      }
      const active = menu.children[index];
      view.dom.setAttribute('aria-activedescendant', active.id);
      active.scrollIntoView?.({ block: 'nearest' });
    };
    const choose = () => {
      const name = options[index];
      close();
      view.dispatch(
        view.state.tr
          .insertText(emojiValue(emoji, name), start, view.state.selection.from)
          .scrollIntoView(),
      );
    };
    function key(event: KeyboardEvent) {
      if (
        event.isComposing ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        event.shiftKey ||
        !view.hasFocus()
      ) {
        return;
      }
      switch (event.key) {
        case 'ArrowUp':
          highlight(index - 1);
          break;
        case 'ArrowDown':
          highlight(index + 1);
          break;
        case 'Escape':
          close();
          break;
        case 'Enter':
        case 'Tab':
          choose();
          break;
        default:
          return;
      }
      event.preventDefault();
      event.stopPropagation();
    }
    function position(event?: Event) {
      if (!menu.isConnected || event?.target === menu) {
        return;
      }
      const caret =
        typeof Range.prototype.getClientRects === 'function'
          ? view.coordsAtPos(view.state.selection.from)
          : view.dom.getBoundingClientRect();
      const below = window.innerHeight - caret.bottom - 10;
      const above = caret.top - 10;
      const flip = below < menu.scrollHeight && above > below;
      menu.style.maxHeight = Math.max(0, flip ? above : below) + 'px';
      menu.style.left =
        Math.max(6, Math.min(caret.left, window.innerWidth - menu.offsetWidth - 6)) + 'px';
      menu.style.top = (flip ? caret.top - menu.offsetHeight - 4 : caret.bottom + 4) + 'px';
    }
    function update() {
      const { $from, empty } = view.state.selection;
      if (!view.editable || !empty || !view.hasFocus() || view.composing || !inProse($from)) {
        return close();
      }
      const before = $from.parent.textBetween(
        Math.max(0, $from.parentOffset - 70),
        $from.parentOffset,
        '\n',
        '\uFFFC',
      );
      const match = /(?:^|[\s([{])(:[a-zA-Z0-9_+-]*)$/.exec(before);
      if (!match) {
        return close();
      }
      start = $from.pos - match[1].length;
      options = emojiNames(emoji, match[1].slice(1).toLowerCase());
      if (!options.length) {
        return close();
      }
      menu.replaceChildren(
        ...options.map((name, i) => {
          const row = document.createElement('div');
          row.id = menu.id + '-' + i;
          row.setAttribute('role', 'option');
          const icon = document.createElement('span');
          icon.setAttribute('aria-hidden', 'true');
          const image = imageFor(name);
          if (image) {
            icon.style.backgroundImage = image;
          } else {
            icon.textContent = emojiValue(emoji, name);
          }
          row.append(icon, ':' + name + ':');
          row.onpointermove = () => {
            if (i !== index) {
              highlight(i);
            }
          };
          row.onmousedown = (e) => {
            e.preventDefault();
          };
          row.onclick = (e) => {
            e.preventDefault();
            if (e.button === 0) {
              highlight(i);
              choose();
            }
          };
          return row;
        }),
      );
      if (!menu.isConnected) {
        (
          view.dom.closest('.nkzw-markdown-editor') ??
          view.dom.closest('[data-nkzw]') ??
          document.body
        ).append(menu);
        menu.showPopover?.();
        view.dom.setAttribute('aria-controls', menu.id);
        window.addEventListener('keydown', key, true);
        window.addEventListener('resize', position);
        document.addEventListener('scroll', position, true);
      }
      position();
      highlight(0);
    }
    view.dom.addEventListener('blur', close);
    return {
      destroy() {
        close();
        view.dom.removeEventListener('blur', close);
      },
      update(next: EditorView, prior: typeof view.state) {
        if (next.state.doc !== prior.doc || !next.state.selection.eq(prior.selection)) {
          update();
        } else if (!next.editable) {
          close();
        }
      },
    };
  }

  const extension = Extension.create({
    addInputRules() {
      return [
        new InputRule({
          find: /:([a-z0-9_+-]+):$/,
          handler: ({ match, range, state }) => {
            const emoji = emojiFor(match[1]);
            const link = state.schema.marks.link;
            if (
              !emoji ||
              !inProse(state.doc.resolve(range.from)) ||
              (link && state.doc.rangeHasMark(range.from, range.to, link))
            ) {
              return null;
            }
            state.tr.insertText(emoji, range.from, range.to);
          },
        }),
      ];
    },
    addProseMirrorPlugins() {
      // ProseMirror reuses immutable documents on selection changes.
      const cache = new WeakMap<Node, DecorationSet>();
      const hasImages = Object.values(emoji).some((value) => typeof value !== 'string');
      return [
        new Plugin({
          props: {
            decorations({ doc }) {
              if (!hasImages) {
                return DecorationSet.empty;
              }
              const previous = cache.get(doc);
              if (previous) {
                return previous;
              }
              const icons: Array<Decoration> = [];
              doc.descendants((node, pos) => {
                if (node.type.spec.code) {
                  return false;
                }
                if (
                  !node.text ||
                  node.marks.some((mark) => mark.type.spec.code || mark.type.name === 'link')
                ) {
                  return;
                }
                for (const match of node.text.matchAll(shortcode)) {
                  const image = imageFor(match[1]);
                  if (image) {
                    const from = pos + match.index;
                    icons.push(
                      Decoration.inline(from, from + match[0].length, {
                        class: 'nkzw-emoji-image',
                        style: 'background-image:' + image,
                        title: match[0],
                      }),
                    );
                  }
                }
              });
              const result = DecorationSet.create(doc, icons);
              cache.set(doc, result);
              return result;
            },
          },
          view: emojiMenu,
        }),
      ];
    },
    name: 'emojiShortcodes',
  });

  return { expandDraft, expandEmoji, extension };
}
