import { useLayoutEffect, useRef, useState } from 'react';
import { fitPath, pathColumns, splitPath, type Shortening } from './fitPath.js';
import { useMessages } from './locale.js';
import { useCopiedState } from './useCopiedState.js';
import '#styles/tokens';
import '#styles/path';

export type PathProps = {
  abbreviateHome?: boolean;
  className?: string;
  copyValue?: string;
  /** Set to false inside a button or label so the parent owns keyboard focus. */
  focusable?: boolean;
  /** Size to the unshortened display path, up to the available width. */
  inline?: boolean;
  path: string;
  reveal?: 'inline' | 'above';
  shortening?: Shortening;
};

export function Path({
  abbreviateHome = true,
  className,
  path,
  copyValue = path,
  focusable = true,
  inline = false,
  reveal = 'inline',
  shortening = 'parent-first',
}: PathProps) {
  const m = useMessages();
  const [feedback, showFeedback] = useCopiedState(1600);
  const [copyResult, setCopyResult] = useState<{ message: string; value: string } | null>(null);
  const message = feedback && copyResult?.value === copyValue ? copyResult.message : null;
  const row = useRef<HTMLSpanElement>(null);
  const gauge = useRef<HTMLSpanElement>(null);
  const [columns, setColumns] = useState(40);
  const [active, setActive] = useState<{
    index: number;
    mode: 'hover' | 'tap' | 'keyboard';
  } | null>(null);

  useLayoutEffect(() => {
    const box = row.current;
    const unit = gauge.current;
    if (!box || !unit) {
      return;
    }
    const measure = () => {
      const ch = unit.getBoundingClientRect().width;
      if (ch) {
        setColumns(Math.max(1, Math.floor(box.getBoundingClientRect().width / ch)));
      }
    };
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    observer.observe(unit);
    measure();
    return () => observer.disconnect();
  }, []);

  const { parts, tail } = splitPath(path, abbreviateHome);
  const index = active?.index ?? -1;
  const visible = fitPath(
    parts,
    columns - tail.length,
    shortening,
    reveal === 'inline' ? index : -1,
  );
  const last = visible.length - 1;
  const current = visible[index];
  const collapsed = visible.length === 1 && visible.length < parts.length;
  const peek = current && (collapsed || reveal === 'above' || current.name !== current.text);
  const center = peek
    ? visible
        .slice(0, index)
        .reduce(
          (sum, part) => sum + part.separator.length + part.width,
          current.separator.length + current.width / 2,
        )
    : 0;
  const keys = {
    ArrowLeft: Math.max(0, index - 1),
    ArrowRight: Math.min(last, index + 1),
    End: last,
    Home: 0,
  };
  return (
    <span
      aria-label={path}
      className={className ? 'nkzw-path ' + className : 'nkzw-path'}
      data-nkzw-inline={inline || undefined}
      data-nkzw-revealing={active ? true : undefined}
      dir="ltr"
      onBlur={() => setActive(null)}
      onContextMenu={async (event) => {
        if (!copyValue || !navigator.clipboard?.writeText || event.shiftKey) {
          return;
        }
        event.preventDefault();
        event.stopPropagation();
        try {
          await navigator.clipboard.writeText(copyValue);
          setCopyResult({ message: m.copied, value: copyValue });
        } catch {
          setCopyResult({ message: m.copyManually, value: copyValue });
        }
        showFeedback();
      }}
      onCopy={(event) => {
        event.preventDefault();
        event.clipboardData.setData('text/plain', copyValue);
      }}
      onFocus={(event) => {
        if (focusable && event.currentTarget.matches(':focus-visible')) {
          setActive({ index: last > 0 && visible[0].name === '~' ? 1 : 0, mode: 'keyboard' });
        }
      }}
      onKeyDown={(event) => {
        if (!focusable) {
          return;
        }
        if (event.key === 'Escape' && active) {
          setActive(null);
        } else if (
          event.key === 'Home' ||
          event.key === 'End' ||
          event.key === 'ArrowLeft' ||
          event.key === 'ArrowRight'
        ) {
          setActive({ index: keys[event.key], mode: 'keyboard' });
        } else {
          return;
        }
        event.stopPropagation();
        event.preventDefault();
      }}
      onPointerLeave={() => {
        if (active?.mode === 'hover') {
          setActive(null);
        }
      }}
      ref={row}
      role="group"
      style={inline ? { width: pathColumns(parts) + tail.length + 'ch' } : undefined}
      tabIndex={focusable && last >= 0 ? 0 : undefined}
    >
      <span aria-hidden className="nkzw-path-unit" ref={gauge} />
      <span aria-hidden className="nkzw-path-line">
        {visible.map(({ name, separator, text, width }, i) => (
          <span
            className="nkzw-path-part"
            data-nkzw-active={index === i || undefined}
            key={i}
            onPointerMove={(event) => {
              // Layout changes alone must never activate a neighboring directory.
              if (event.pointerType === 'mouse' && (i !== index || active?.mode !== 'hover')) {
                setActive({ index: i, mode: 'hover' });
              }
            }}
            onPointerUp={(event) => {
              if (focusable && event.pointerType !== 'mouse') {
                row.current?.focus({ preventScroll: true });
                setActive(active?.mode === 'tap' && i === index ? null : { index: i, mode: 'tap' });
              }
            }}
          >
            {separator}
            <span className="nkzw-path-name" style={{ width: width + 'ch' }}>
              {i === last || shortening === 'middle-ellipsis' ? text : name}
            </span>
          </span>
        ))}
        {tail}
      </span>
      {message ? (
        <span aria-hidden className="nkzw-path-peek">
          {message}
        </span>
      ) : (
        peek && (
          <span
            aria-hidden
            className="nkzw-path-peek"
            style={{
              left: collapsed
                ? 0
                : `clamp(0px, ${center - current.name.length / 2}ch - var(--nkzw-space-8), 100% - ${current.name.length}ch - var(--nkzw-space-16) - 2px)`,
            }}
          >
            {collapsed ? path : current.name}
          </span>
        )
      )}
      <span aria-live="polite" className="nkzw-path-announcement">
        {message ?? (active?.mode === 'keyboard' && current ? current.name : '')}
      </span>
    </span>
  );
}
