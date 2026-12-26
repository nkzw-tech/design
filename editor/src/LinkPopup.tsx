import { Popover } from '@base-ui/react/popover';
import { useMessages } from '@nkzw/design/locale';
import { LinkSimpleBreakIcon } from '@phosphor-icons/react/LinkSimpleBreak';
import { useRef, useState } from 'react';
import '#styles/link';

export type LinkTarget = {
  anchor: { contextElement: HTMLElement; getBoundingClientRect: () => DOMRect };
  apply: (url: string | null, label: string) => void;
  container: HTMLElement | null;
  focus: () => void;
  href: string;
};

export function pastedURL(text: string | undefined) {
  const value = text?.trim();
  return value && /^(?:https?:\/\/|mailto:|tel:|www\.)/i.test(value) ? destination(value) : null;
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

export function LinkPopup({ close, target }: { close: () => void; target: LinkTarget }) {
  const m = useMessages();

  const { href } = target;
  const input = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState(href);
  const url = destination(value);
  const invalid = !!value.trim() && !url;
  function finish(restore: boolean) {
    close();
    if (restore) {
      target.focus();
    }
  }
  function apply(next: string | null) {
    target.apply(next, value.trim());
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
