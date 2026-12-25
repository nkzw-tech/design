import { Popover } from '@base-ui/react/popover';
import { SmileyIcon } from '@phosphor-icons/react/Smiley';
import { nameToEmoji } from 'gemoji';
import { useId, useMemo, useRef, useState } from 'react';
import { useMessages } from './locale.js';
import { Button } from './react.js';
import { SearchInput } from './SearchInput.js';
import { useAction, type Action } from './useAction.js';
import { usePortal } from './usePortal.js';
import '#styles/style';
import '#styles/emoji';

export type EmojiSet = Readonly<Record<string, string | { src: string }>>;

// Image-only aliases stay as shortcodes when copied or serialized.
const images = [
  'accessibility',
  'atom',
  'basecamp',
  'basecampy',
  'bowtie',
  'copilot',
  'dependabot',
  'electron',
  'feelsgood',
  'finnadie',
  'fishsticks',
  'goberserk',
  'godmode',
  'hurtrealbad',
  'neckbeard',
  'octocat',
  'rage1',
  'rage2',
  'rage3',
  'rage4',
  'shipit',
  'suspect',
  'trollface',
];
export const githubEmoji = {
  ...nameToEmoji,
  ...Object.fromEntries(
    images.map((name) => [
      name,
      { src: 'https://github.githubassets.com/images/icons/emoji/' + name + '.png?v8' },
    ]),
  ),
} satisfies EmojiSet;
const common = ['+1', '-1', 'smile', 'tada', 'heart', 'rocket', 'eyes', 'thinking'];

export function emojiNames(emoji: EmojiSet, search: string, limit = 8) {
  const query = search.trim().toLowerCase().replaceAll(/^:|:$/g, '').replaceAll(' ', '_');
  const names = Object.keys(emoji);
  if (!query) {
    const first = common.filter((name) => Object.hasOwn(emoji, name));
    return [...first, ...names.filter((name) => !first.includes(name))].slice(0, limit);
  }
  const matching = names.filter((name) => name.includes(query));
  const score = (name: string) => (name === query ? 0 : name.startsWith(query) ? 1 : 2);
  return matching.sort((a, b) => score(a) - score(b) || a.localeCompare(b)).slice(0, limit);
}

export function emojiValue(emoji: EmojiSet, name: string) {
  return Object.hasOwn(emoji, name) && typeof emoji[name] === 'string'
    ? emoji[name]
    : ':' + name + ':';
}

export type EmojiPickerProps = {
  action: Action<string>;
  disabled?: boolean;
  emoji?: EmojiSet;
  iconOnly?: boolean;
  label?: string;
};

export function EmojiPicker({
  action,
  disabled,
  emoji = githubEmoji,
  iconOnly = true,
  label: labelProp,
}: EmojiPickerProps) {
  const m = useMessages();
  const label = labelProp === undefined ? m.insertEmoji : labelProp;
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const { pending, run } = useAction(action);
  const { container, trigger } = usePortal();
  const names = useMemo(() => (open ? emojiNames(emoji, query, 64) : []), [emoji, open, query]);
  const active = Math.min(names.length - 1, index);
  function pick(name: string) {
    setOpen(false);
    run(emojiValue(emoji, name));
  }
  function search(value: string) {
    setQuery(value);
    setIndex(0);
  }
  function move(next: number) {
    if (!names.length) {
      return;
    }
    const i = (next + names.length) % names.length;
    setIndex(i);
    document.getElementById(id + '-' + i)?.scrollIntoView({ block: 'nearest' });
  }
  return (
    <Popover.Root
      onOpenChange={(next) => {
        if (next) {
          search('');
        }
        setOpen(next);
      }}
      open={open}
    >
      <Popover.Trigger
        disabled={disabled || pending}
        ref={trigger}
        render={
          <Button
            aria-busy={pending || undefined}
            aria-label={label}
            icon={<SmileyIcon />}
            iconOnly={iconOnly}
            variant={iconOnly ? 'quiet' : undefined}
          >
            {label}
          </Button>
        }
      />
      <Popover.Portal className="nkzw-portal" container={container}>
        <Popover.Positioner align="start" className="nkzw-positioner" sideOffset={6}>
          <Popover.Popup
            aria-label={label}
            className="nkzw-popup nkzw-emoji-picker"
            initialFocus={input}
          >
            <SearchInput
              onClear={
                query
                  ? () => {
                      search('');
                      input.current?.focus();
                    }
                  : undefined
              }
            >
              <input
                aria-activedescendant={active < 0 ? undefined : id + '-' + active}
                aria-autocomplete="list"
                aria-controls={id}
                aria-expanded
                aria-label={m.findEmoji}
                autoComplete="off"
                className="nkzw-input nkzw-field nkzw-field-outline"
                onChange={(e) => search(e.target.value)}
                onKeyDown={(e) => {
                  if (e.nativeEvent.isComposing) {
                    return;
                  }
                  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                    e.preventDefault();
                    move(active + (e.key === 'ArrowDown' ? 1 : -1));
                  } else if (e.key === 'Enter' && active >= 0) {
                    e.preventDefault();
                    pick(names[active]);
                  } else if (e.key === 'Escape' && query) {
                    e.preventDefault();
                    e.stopPropagation();
                    search('');
                  }
                }}
                placeholder={m.findEmoji}
                ref={input}
                role="combobox"
                value={query}
              />
            </SearchInput>
            <div
              aria-label={m.emoji}
              className="nkzw-emoji-options"
              id={id}
              key={query}
              role="listbox"
            >
              {names.map((name, i) => {
                const item = emoji[name];
                return (
                  <div
                    aria-selected={active === i}
                    id={id + '-' + i}
                    key={name}
                    onClick={() => pick(name)}
                    onMouseDown={(e) => e.preventDefault()}
                    onPointerMove={() => setIndex(i)}
                    role="option"
                  >
                    <span aria-hidden>
                      {typeof item === 'string' ? item : <img alt="" src={item.src} />}
                    </span>
                    :{name}:
                  </div>
                );
              })}
            </div>
            {open && !names.length && <div role="status">{m.noEmoji}</div>}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
