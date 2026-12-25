import { useState, type ReactNode } from 'react';
import type { Accent } from './index.js';
import { InteractivePlot } from './InteractivePlot.js';
import { useMessages } from './locale.js';
import { Button } from './react.js';
import '#styles/linked-exploration';

export type LinkedExplorationProps = {
  children?: (index: number, pin: (index: number) => void) => ReactNode;
  defaultIndex?: number;
  defaultPinned?: boolean;
  labels: ReadonlyArray<string>;
  onChange?: (index: number) => void;
  series: ReadonlyArray<{
    accent?: Accent;
    format?: (value: number) => string;
    name: string;
    values: ReadonlyArray<number>;
  }>;
};

export function LinkedExploration({
  children,
  defaultIndex = 0,
  defaultPinned = false,
  labels,
  onChange,
  series,
}: LinkedExplorationProps) {
  const m = useMessages();

  const [cursor, setCursor] = useState(defaultIndex);
  const [pinned, setPinned] = useState(defaultPinned);
  const clamp = (i: number) => Math.max(0, Math.min(labels.length - 1, Math.round(i)));
  const index = clamp(cursor);
  function move(i: number) {
    const next = clamp(i);
    if (index !== next) {
      setCursor(next);
      onChange?.(next);
    }
  }
  function pin(i: number) {
    setPinned(true);
    move(i);
  }
  function follow() {
    setPinned(false);
  }
  if (labels.length < 2 || !series.length) {
    return null;
  }
  return (
    <div className="nkzw-linked-exploration">
      <div className="nkzw-linked-body">
        <div className="nkzw-linked-graphs">
          {series.map(({ accent, ...plot }) => (
            <div data-nkzw-accent={accent} key={plot.name}>
              <InteractivePlot
                {...plot}
                index={index}
                labels={labels}
                onEscape={follow}
                onHover={pinned ? undefined : move}
                onSelect={pin}
              />
            </div>
          ))}
        </div>
        {children && <div className="nkzw-linked-details">{children(index, pin)}</div>}
      </div>
      <div className="nkzw-linked-controls">
        <strong aria-live={pinned ? 'polite' : 'off'}>{labels[index]}</strong>
        <Button disabled={!pinned} onClick={follow}>
          {m.followPointer}
        </Button>
      </div>
    </div>
  );
}
