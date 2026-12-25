import { ArrowsOutCardinalIcon } from '@phosphor-icons/react/ArrowsOutCardinal';
import { CheckIcon } from '@phosphor-icons/react/Check';
import type { ReactNode } from 'react';
import {
  type Frame,
  type FrameSubject,
  type FrameFormat,
  frameBounds,
  fitSubjects,
  containsSubject,
} from './framing.js';
import { useMessages } from './locale.js';
import { Button } from './react.js';
import { clamp, useDragSelection, type Selection, type Point } from './useDragSelection.js';
import '#styles/tokens';
import '#styles/shared-framing';

export {
  type Frame,
  type FrameFormat,
  type FrameSubject,
  frameBounds,
  fitSubjects,
  containsSubject,
} from './framing.js';
export type SharedFramingProps = Selection<Frame> & {
  aspectRatio: number;
  children: ReactNode;
  formats: ReadonlyArray<FrameFormat>;
  label: string;
  subjects?: ReadonlyArray<FrameSubject>;
  variant?: 'focus' | 'pins';
};
const percent = (v: number) => 100 * v + '%';
export function SharedFraming(props: SharedFramingProps) {
  const m = useMessages();

  const { aspectRatio, children, formats, label, subjects = [], variant = 'focus' } = props;
  const { drag, locked, pending, select, value } = useDragSelection(props);
  if (
    !formats.length ||
    !(aspectRatio > 0 && Number.isFinite(aspectRatio)) ||
    formats.some((f) => !(f.aspectRatio > 0 && Number.isFinite(f.aspectRatio)))
  ) {
    return null;
  }
  const pins = variant === 'pins' && subjects.length > 0;
  const selected = subjects.filter((s) => value.pins?.includes(s.id));
  const crops = formats.map((f) => ({ ...f, ...frameBounds(aspectRatio, f.aspectRatio, value) }));
  const visible = subjects.filter((s) => crops.every((c) => containsSubject(c, s)));
  const conflict = pins && selected.some((s) => !visible.includes(s));
  const width = Math.min(...crops.map((c) => c.width)),
    height = Math.min(...crops.map((c) => c.height));
  const focus = ({ x, y }: Point) => ({
    x: clamp(x, width / 2, 1 - width / 2),
    y: clamp(y, height / 2, 1 - height / 2),
  });
  const { x, y } = focus(value);
  const vertical = width === 1;
  function key(event: React.KeyboardEvent) {
    const step = event.shiftKey ? 0.1 : 0.01;
    const keys = {
      ArrowDown: { x, y: y + step },
      ArrowLeft: { x: x - step, y },
      ArrowRight: { x: x + step, y },
      ArrowUp: { x, y: y - step },
      End: { x: 1, y: 1 },
      Home: { x: 0, y: 0 },
    };
    if (Object.hasOwn(keys, event.key)) {
      event.preventDefault();
      select(focus(keys[event.key as keyof typeof keys]));
    }
  }
  return (
    <div
      aria-busy={pending || undefined}
      aria-label={label}
      className="nkzw-shared-framing"
      role="group"
    >
      <div className="nkzw-frame-heading">
        <strong>{label}</strong>
        <Button disabled={locked} onClick={() => select({ x: 0.5, y: 0.5 })} variant="quiet">
          {m.recenter}
        </Button>
      </div>
      <div className="nkzw-frame-work">
        <div
          className="nkzw-frame-source"
          style={{ aspectRatio }}
          {...(pins
            ? {}
            : {
                'aria-disabled': locked,
                'aria-label': m.focus(label),
                'aria-orientation': vertical ? ('vertical' as const) : ('horizontal' as const),
                'aria-valuemax': 100,
                'aria-valuemin': 0,
                'aria-valuenow': Math.round((vertical ? y : x) * 100),
                'aria-valuetext': m.focusPosition(
                  String(Math.round(100 * x)),
                  String(Math.round(100 * y)),
                ),
                onKeyDown: key,
                role: 'slider',
                tabIndex: locked ? -1 : 0,
                ...drag(focus),
              })}
        >
          {children}
          {pins ? (
            subjects.map((s) => {
              const on = selected.includes(s);
              return (
                <button
                  aria-pressed={on}
                  disabled={locked}
                  key={s.id}
                  onClick={() =>
                    select(fitSubjects(on ? selected.filter((p) => p !== s) : [...selected, s]))
                  }
                  style={{ left: percent(s.x), top: percent(s.y) }}
                  type="button"
                >
                  <CheckIcon aria-hidden weight="bold" />
                  {s.label}
                </button>
              );
            })
          ) : (
            <>
              {crops.map((c) =>
                c.width === 1 && c.height === 1 ? null : (
                  <span
                    className="nkzw-frame-safe"
                    key={c.label}
                    style={{
                      height: percent(c.height),
                      left: percent(c.x),
                      top: percent(c.y),
                      width: percent(c.width),
                    }}
                  />
                ),
              )}
              <span
                className="nkzw-frame-anchor nkzw-round"
                style={{ left: percent(x), top: percent(y) }}
              >
                <ArrowsOutCardinalIcon weight="bold" />
              </span>
            </>
          )}
        </div>
        <div className="nkzw-frame-crops">
          {crops.map((c) => (
            <div key={c.label} style={{ flex: c.aspectRatio }}>
              <div className="nkzw-frame-cut" style={{ aspectRatio: c.aspectRatio }}>
                <div
                  aria-hidden
                  style={{
                    height: percent(1 / c.height),
                    left: percent(-c.x / c.width),
                    top: percent(-c.y / c.height),
                    width: percent(1 / c.width),
                  }}
                >
                  {children}
                </div>
              </div>
              {c.label}
            </div>
          ))}
        </div>
      </div>
      {subjects.length > 0 && (
        <div className="nkzw-frame-result" data-conflict={conflict} role="status">
          {conflict
            ? m.subjectsDoNotFit
            : visible.length
              ? m.inEveryCrop(visible.map((p) => p.label).join(', '))
              : m.noSubject}
        </div>
      )}
    </div>
  );
}
