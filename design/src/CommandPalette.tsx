import { Autocomplete } from '@base-ui/react/autocomplete';
import { MagnifyingGlassIcon } from '@phosphor-icons/react/MagnifyingGlass';
import { useEffect, useRef } from 'react';
import { Modal, type ModalProps } from './Dialog.js';
import { useMessages } from './locale.js';
import { matches } from './matches.js';
import { useAction, type Action } from './useAction.js';

export type Command<T extends string> = {
  description?: string;
  keywords?: string;
  label: string;
  shortcut?: string;
  value: T;
};
export type CommandPaletteProps<T extends string> = Omit<ModalProps, 'title'> & {
  action: Action<T>;
  commands: ReadonlyArray<Command<T>>;
  empty?: string;
  placeholder?: string;
  /** Register Cmd+K and Ctrl+K while the palette is mounted. */
  shortcut?: boolean;
  title?: string;
};

function match(command: Command<string>, query: string) {
  return matches(command.label + ' ' + (command.keywords ?? ''), query);
}

export function CommandPalette<T extends string>({
  action,
  commands,
  empty: emptyProp,
  onOpenChange,
  open,
  placeholder: placeholderProp,
  shortcut = false,
  title: titleProp,
  ...props
}: CommandPaletteProps<T>) {
  const m = useMessages();
  const empty = emptyProp === undefined ? m.noCommands : emptyProp;
  const placeholder = placeholderProp === undefined ? m.findCommand : placeholderProp;
  const title = titleProp === undefined ? m.commands : titleProp;
  const input = useRef<HTMLInputElement>(null);
  const { pending, run } = useAction(action);
  useEffect(() => {
    if (!shortcut) {
      return;
    }
    function handle(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.isComposing ||
        event.shiftKey ||
        event.altKey ||
        !(event.metaKey || event.ctrlKey) ||
        event.key.toLowerCase() !== 'k'
      ) {
        return;
      }
      if (
        !open &&
        document.querySelector('dialog[open], [role="dialog"][aria-modal="true"], .nkzw-dialog')
      ) {
        return;
      }
      event.preventDefault();
      if (!event.repeat && !pending) {
        onOpenChange(!open);
      }
    }
    document.addEventListener('keydown', handle);
    return () => document.removeEventListener('keydown', handle);
  }, [shortcut, open, onOpenChange, pending]);
  return (
    <Modal
      {...props}
      compact
      initialFocus={input}
      onOpenChange={onOpenChange}
      open={open}
      title={title}
    >
      <Autocomplete.Root
        autoHighlight="always"
        filter={match}
        inline
        items={commands}
        itemToStringValue={(item) => item.label}
        open
      >
        <div className="nkzw-command-search">
          <MagnifyingGlassIcon aria-hidden size={18} />
          <Autocomplete.Input
            aria-label={title}
            placeholder={placeholder}
            ref={input}
            spellCheck={false}
          />
        </div>
        <Autocomplete.Empty className="nkzw-command-empty">{empty}</Autocomplete.Empty>
        <Autocomplete.List className="nkzw-command-list">
          {(item: Command<T>) => (
            <Autocomplete.Item
              key={item.value}
              onClick={() => {
                onOpenChange(false);
                run(item.value);
              }}
              value={item}
            >
              <span>
                {item.label}
                {item.description && <small>{item.description}</small>}
              </span>
              {item.shortcut && <kbd>{item.shortcut}</kbd>}
            </Autocomplete.Item>
          )}
        </Autocomplete.List>
      </Autocomplete.Root>
    </Modal>
  );
}
