import type { ReactNode } from 'react';
import { InteractivePlot } from './InteractivePlot.js';
import { useSelection, type Action } from './useAction.js';
import '#styles/interactive-equation';

export type InteractiveEquationProps = {
  axis: string;
  children?: ReactNode;
  format?: (value: number) => string;
  index: number;
  labels: ReadonlyArray<string>;
  name: string;
  target?: number;
  values: ReadonlyArray<number>;
  variant?: 'inline' | 'curve';
} & (
  | { action: Action<number>; onChange?: never }
  | { action?: never; onChange: (index: number) => void }
);

export function InteractiveEquation({
  action,
  children,
  index,
  onChange,
  variant = 'inline',
  ...props
}: InteractiveEquationProps) {
  const selection = useSelection(index, action, onChange);
  return (
    <div
      aria-busy={selection.pending || undefined}
      className="nkzw-interactive-equation"
      data-variant={variant}
    >
      {children && <div className="nkzw-equation-inputs">{children}</div>}
      <InteractivePlot
        {...props}
        commitOnRelease={!!action}
        disabled={selection.pending}
        index={selection.value}
        onSelect={selection.select}
        readout
      />
    </div>
  );
}
