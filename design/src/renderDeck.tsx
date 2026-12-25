import { slidesToComponent } from '@nkzw/remdx';
import { useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { Themes, slideTransition } from './deckTheme.js';
import { useMessages } from './locale.js';
import { Select } from './Select.js';

export type Appearance = 'auto' | 'light' | 'dark';
export type DeckOptions = {
  appearance?: Appearance;
  appearancePicker?: boolean;
};

function AppearancePicker({ initial }: { initial: Appearance }) {
  const m = useMessages();

  const [appearance, setAppearance] = useState(initial);
  return (
    <aside className="nkzw-deck-appearance" data-nkzw={appearance}>
      <Select
        aria-label={m.appearance}
        onChange={(value) => {
          if (value === 'auto' || value === 'light' || value === 'dark') {
            document.documentElement.dataset.nkzwRemdx = value;
            setAppearance(value);
          }
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.currentTarget.blur();
          }
        }}
        value={appearance}
      >
        <option value="auto">{m.system}</option>
        <option value="light">{m.light}</option>
        <option value="dark">{m.dark}</option>
      </Select>
    </aside>
  );
}

const roots = new WeakMap<HTMLElement, Root>();

export async function render(
  element: HTMLElement | null,
  slides: Parameters<typeof slidesToComponent>[0],
  { appearance = 'auto', appearancePicker = true }: DeckOptions = {},
) {
  if (!element) {
    throw new Error('Missing ReMDX mount element.');
  }
  document.documentElement.dataset.nkzwRemdx = appearance;
  const deck = await slidesToComponent(
    slides.then((module) => ({
      ...module,
      default: module.default.map((slide) => ({
        ...slide,
        data: { ...slide.data, transition: slide.data.transition ?? 'reveal' },
      })),
      Themes: { ...Themes, ...module.Themes },
      Transitions: { reveal: slideTransition, ...module.Transitions },
    })),
  );
  let root = roots.get(element);
  if (!root) {
    root = createRoot(element);
    roots.set(element, root);
  }
  element.setAttribute('data-nkzw-deck', '');
  root.render(
    <>
      {deck}
      {appearancePicker && <AppearancePicker initial={appearance} key={appearance} />}
    </>,
  );
}
