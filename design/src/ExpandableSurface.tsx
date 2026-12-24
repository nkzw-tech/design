import { ArrowLeftIcon } from '@phosphor-icons/react/ArrowLeft';
import { ArrowUpRightIcon } from '@phosphor-icons/react/ArrowUpRight';
import React, { startTransition, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Button } from './react.js';
import '#styles/tokens';
import '#styles/expandable-surface';

type Item = { src: string; title: string };
export type ExpandableSurfaceProps<T extends Item> = {
  backLabel?: string;
  children: (item: T) => ReactNode;
  defaultIndex?: number;
  items: ReadonlyArray<T>;
  renderIndicator?: (item: T) => ReactNode;
  variant?: 'folio' | 'panorama';
};

// Older React peers still get the same in-place navigation and focus behavior.
const Transition = React.ViewTransition;
function Artwork({ item, name }: { item: Item; name: string }) {
  const image = <img alt="" className="nkzw-surface-art" src={item.src} />;
  return Transition ? (
    <Transition default="none" name={name} share="nkzw-surface-open">
      {image}
    </Transition>
  ) : (
    image
  );
}

export function ExpandableSurface<T extends Item>({
  backLabel = 'Collection',
  children,
  defaultIndex,
  items,
  renderIndicator,
  variant = 'folio',
}: ExpandableSurfaceProps<T>) {
  const id = useId();
  const [selected, setSelected] = useState(defaultIndex);
  const item = selected === undefined ? undefined : items[selected];
  const panel = useRef<HTMLDivElement>(null);
  const focus = useRef<number | null>(null);
  function navigate(next?: number) {
    focus.current = next === undefined ? (selected ?? 0) : 0;
    if (!Transition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setSelected(next);
    } else {
      startTransition(() => setSelected(next));
    }
  }
  useEffect(() => {
    if (focus.current !== null) {
      const buttons = panel.current?.querySelectorAll<HTMLButtonElement>('button');
      buttons?.[focus.current]?.focus({ preventScroll: true });
      focus.current = null;
    }
  }, [selected, focus, panel]);
  return (
    <div
      className="nkzw-expandable-surface"
      onKeyDown={(event) => {
        if (
          event.key === 'Escape' &&
          item &&
          !event.defaultPrevented &&
          !event.currentTarget.closest('[inert], [aria-hidden="true"]') &&
          event.currentTarget.contains(event.target as Node)
        ) {
          event.preventDefault();
          navigate();
        }
      }}
      ref={panel}
    >
      {item ? (
        <div className="nkzw-surface-detail" data-layout={variant}>
          <Button icon={<ArrowLeftIcon />} onClick={() => navigate()}>
            {backLabel}
          </Button>
          <Artwork item={item} name={'art-' + id + '-' + selected} />
          <div className="nkzw-surface-info">{children(item)}</div>
        </div>
      ) : (
        <div className="nkzw-surface-covers">
          {items.map((entry, index) => (
            <button key={entry.src} onClick={() => navigate(index)} type="button">
              <span>
                <Artwork item={entry} name={'art-' + id + '-' + index} />
              </span>
              <strong>
                {entry.title}
                {renderIndicator?.(entry) ?? <ArrowUpRightIcon aria-hidden />}
              </strong>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
