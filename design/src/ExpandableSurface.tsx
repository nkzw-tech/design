import { ArrowLeftIcon } from '@phosphor-icons/react/ArrowLeft';
import { ArrowUpRightIcon } from '@phosphor-icons/react/ArrowUpRight';
import React, {
  startTransition,
  useLayoutEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useMessages } from './locale.js';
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

// Measure the two frames when navigating, including when the surface starts open
// or the collection has reflowed since the print was selected.
function setOrigin(target: HTMLElement, origin: Element) {
  const frame = target.getBoundingClientRect();
  const art = origin.getBoundingClientRect();
  target.style.setProperty(
    '--nkzw-surface-from',
    [art.top - frame.top, frame.right - art.right, frame.bottom - art.bottom, art.left - frame.left]
      .map((value) => value + 'px')
      .join(' '),
  );
}

export function ExpandableSurface<T extends Item>({
  backLabel: backLabelProp,
  children,
  defaultIndex,
  items,
  renderIndicator,
  variant = 'folio',
}: ExpandableSurfaceProps<T>) {
  const m = useMessages();
  const backLabel = backLabelProp === undefined ? m.collection : backLabelProp;
  const id = useId();
  const [selected, setSelected] = useState(defaultIndex);
  const item = selected === undefined ? undefined : items[selected];
  const panel = useRef<HTMLDivElement>(null);
  const focus = useRef<number | null>(null);
  function navigate(next?: number, cover?: HTMLButtonElement) {
    focus.current = next === undefined ? (selected ?? 0) : 0;
    const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (variant === 'folio' && motion) {
      startTransition(() => setSelected(next));
      return;
    }
    // A shared image snapshot escapes the panel's clipping and covers the controls.
    // Reveal the panorama from the clicked print inside the panel instead.
    const surface = panel.current;
    const print = cover?.querySelector('.nkzw-surface-print');
    if (motion && surface && print) {
      setOrigin(surface, print);
    } else {
      surface?.style.removeProperty('--nkzw-surface-from');
    }
    setSelected(next);
  }
  useLayoutEffect(() => {
    const surface = panel.current;
    if (focus.current === null || !surface) {
      return;
    }
    const button = surface.querySelectorAll<HTMLButtonElement>('button')[focus.current];
    focus.current = null;
    button?.focus({ preventScroll: true });
    const art = button?.querySelector<HTMLElement>('.nkzw-surface-panorama');
    if (art && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setOrigin(art, surface);
      art.dataset.nkzwReturning = '';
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
          {variant === 'panorama' ? (
            <div className="nkzw-surface-panorama">
              <img alt="" className="nkzw-surface-art" src={item.src} />
            </div>
          ) : (
            <Artwork item={item} name={'art-' + id + '-' + selected} />
          )}
          <div className="nkzw-surface-info">{children(item)}</div>
        </div>
      ) : (
        <div className="nkzw-surface-covers">
          {items.map((entry, index) => (
            <button
              key={entry.src}
              onClick={(event) => navigate(index, event.currentTarget)}
              type="button"
            >
              <span>
                {variant === 'panorama' ? (
                  <span className="nkzw-surface-print">
                    <span className="nkzw-surface-panorama">
                      <img alt="" className="nkzw-surface-art" src={entry.src} />
                    </span>
                  </span>
                ) : (
                  <Artwork item={entry} name={'art-' + id + '-' + index} />
                )}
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
