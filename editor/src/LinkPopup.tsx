import { Popover } from '@base-ui/react/popover';
import { useMessages } from '@nkzw/design/locale';
import { LinkSimpleBreakIcon } from '@phosphor-icons/react/LinkSimpleBreak';
import { getMarkRange, posToDOMRect, type Editor } from '@tiptap/core';
import { useRef, useState } from 'react';

export function linkTarget(editor: Editor) {
  const { doc, selection } = editor.state;
  const { $from } = selection;
  const existing = getMarkRange($from, editor.schema.marks.link);
  const range = existing && existing.to >= selection.to ? existing : selection;
  const { from, to } = range;
  const link =
    existing === range ? doc.nodeAt(from)?.marks.find((mark) => mark.type.name === 'link') : null;
  const element = editor.view.dom;
  return {
    anchor: {
      contextElement: element,
      getBoundingClientRect: () =>
        editor.isDestroyed ? element.getBoundingClientRect() : posToDOMRect(editor.view, from, to),
    },
    container: element.closest<HTMLElement>(
      'dialog, [data-nkzw], [data-nkzw-accent], [data-nkzw-shape]',
    ),
    doc,
    editor,
    href: String(link?.attrs.href ?? ''),
    range: { from, to },
  };
}

function destination(value: string) {
  const text = value.trim();
  if (!text || /[\s\\]/.test(text)) {
    return null;
  }
  if (/^(?:#|\/|\.\.?\/)/.test(text)) {
    return text;
  }
  const explicit = /^[a-z][a-z\d+.-]*:/i.test(text);
  const url = URL.parse(explicit ? text : 'https://' + text);
  if (!url || !['http:', 'https:', 'mailto:', 'tel:'].includes(url.protocol)) {
    return null;
  }
  if (!explicit && !url.hostname.includes('.')) {
    return null;
  }
  return explicit ? text : 'https://' + text;
}

export function LinkPopup({
  close,
  target,
}: {
  close: () => void;
  target: ReturnType<typeof linkTarget>;
}) {
  const m = useMessages();

  const { editor, href, range } = target;
  const input = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState(href);
  const url = destination(value);
  const invalid = !!value.trim() && !url;
  function finish(restore: boolean) {
    close();
    if (restore && !editor.isDestroyed) {
      editor.view.focus();
    }
  }
  function apply(next: string | null) {
    if (editor.isDestroyed || !editor.isEditable || target.doc !== editor.state.doc) {
      close();
      return;
    }
    const chain = editor.chain().setTextSelection(range);
    if (!next) {
      chain.unsetLink();
    } else if (range.from === range.to) {
      chain.insertContent({
        marks: [{ attrs: { href: next }, type: 'link' }],
        text: value.trim(),
        type: 'text',
      });
    } else {
      chain.setLink({ href: next }).setTextSelection(range.to);
    }
    chain.unsetMark('link').run();
    finish(true);
  }
  return (
    <Popover.Root
      onOpenChange={(open, event) => {
        if (!open) {
          finish(event.reason === 'escape-key');
        }
      }}
      open
    >
      <Popover.Portal className="nkzw-portal" container={target.container}>
        <Popover.Positioner
          align="start"
          anchor={target.anchor}
          className="nkzw-positioner"
          collisionPadding={8}
          positionMethod="fixed"
          sideOffset={8}
        >
          <Popover.Popup
            aria-label={href ? m.editLink : m.addLink}
            className="nkzw-popup nkzw-link-popup"
            finalFocus={false}
            initialFocus={input}
          >
            <input
              aria-invalid={invalid || undefined}
              aria-label={m.linkURL}
              autoComplete="off"
              className="nkzw-input nkzw-field nkzw-field-outline"
              inputMode="url"
              onChange={(e) => setValue(e.currentTarget.value)}
              onFocus={(e) => e.currentTarget.select()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  if (url) {
                    apply(url);
                  }
                }
              }}
              placeholder="https://"
              ref={input}
              spellCheck={false}
              type="text"
              value={value}
            />
            {href && (
              <button
                aria-label={m.removeLink}
                className="nkzw-button"
                data-icon-only
                data-variant="quiet"
                onClick={() => apply(null)}
                title={m.removeLink}
                type="button"
              >
                <LinkSimpleBreakIcon size={18} />
              </button>
            )}
            <button
              className="nkzw-button"
              disabled={!url}
              onClick={() => {
                if (url) {
                  apply(url);
                }
              }}
              type="button"
            >
              {href ? m.apply : m.addLink}
            </button>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
