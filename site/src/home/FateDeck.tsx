/// <reference types="@nkzw/remdx/client.d.ts" />
import { Button, Dialog } from '@nkzw/design';
import { ArrowLeftIcon } from '@phosphor-icons/react/ArrowLeft';
import { ArrowRightIcon } from '@phosphor-icons/react/ArrowRight';
import { CornersOutIcon } from '@phosphor-icons/react/CornersOut';
import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import slides from './Fate.re.mdx';
import { PostProvider } from './FatePost.js';
import './fate-deck.css';

declare const __SLIDE_TRANSITION__: typeof import('@nkzw/design/remdx').slideTransition;

// ReMDX's full-window Deck owns browser history and keyboard shortcuts.
// Keep the compiled slides, navigation and animations local to this example.
function Stage({ index }: { index: number }) {
  const stage = useRef<HTMLDivElement>(null);
  const previous = useRef(index);
  useLayoutEffect(() => {
    const last = previous.current;
    previous.current = index;
    const frames = stage.current?.children;
    if (!frames || index === last || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const { enter, leave } = __SLIDE_TRANSITION__;
    const incoming = frames[index].animate(
      enter.keyframes[index > last ? 'forward' : 'back'],
      enter.options,
    );
    const outgoing = frames[last].animate(leave.keyframes, leave.options);
    return () => {
      incoming.cancel();
      outgoing.cancel();
    };
  }, [index]);
  return (
    <div className="nkzw-fate-stage" ref={stage}>
      {slides.map(({ Component, data }, i) => (
        <div
          aria-hidden={index !== i}
          className="nkzw-fate-slide"
          data-theme={data.theme}
          inert={index !== i}
          key={data.theme}
        >
          <Component />
        </div>
      ))}
    </div>
  );
}

export default function FateDeck() {
  const [index, setIndex] = useState(0);
  const [expanded, expand] = useState(false);
  const focus = useRef<HTMLButtonElement>(null);
  const last = slides.length - 1;
  function navigate(event: KeyboardEvent) {
    if (event.altKey || event.metaKey || event.ctrlKey) {
      return;
    }
    switch (event.key) {
      case 'ArrowLeft':
        setIndex(Math.max(0, index - 1));
        break;
      case 'ArrowRight':
        setIndex(Math.min(last, index + 1));
        break;
      case 'Home':
        setIndex(0);
        break;
      case 'End':
        setIndex(last);
        break;
      default:
        return;
    }
    event.preventDefault();
  }
  function presentation(presenting: boolean) {
    return (
      <div
        aria-label="fate slides"
        className="nkzw-fate-deck"
        onKeyDown={navigate}
        role="group"
        tabIndex={0}
      >
        <Stage index={index} />
        <div className="nkzw-fate-controls">
          <Button
            aria-disabled={!index}
            icon={<ArrowLeftIcon />}
            iconOnly
            onClick={() => setIndex(Math.max(0, index - 1))}
          >
            Previous slide
          </Button>
          <span aria-atomic="true" aria-live="polite">
            Slide {index + 1} of {slides.length}
          </span>
          <Button
            aria-disabled={index === last}
            icon={<ArrowRightIcon />}
            iconOnly
            onClick={() => setIndex(Math.min(last, index + 1))}
            ref={presenting ? focus : undefined}
          >
            Next slide
          </Button>
          {!presenting && (
            <Button
              className="present"
              icon={<CornersOutIcon />}
              onClick={() => expand(true)}
              variant="quiet"
            >
              Present
            </Button>
          )}
        </div>
      </div>
    );
  }
  return (
    <PostProvider>
      {presentation(false)}
      <Dialog
        className="nkzw-fate-presentation"
        closeLabel="Exit presentation"
        initialFocus={focus}
        onOpenChange={expand}
        open={expanded}
        title="fate"
      >
        {presentation(true)}
      </Dialog>
    </PostProvider>
  );
}
