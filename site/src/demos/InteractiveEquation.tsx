import { Button, Disclosure } from '@nkzw/design';
import { InteractiveEquation } from '@nkzw/design/interactive-equation';
import { Scrubber } from '@nkzw/design/scrubber';
import { ArrowCounterClockwiseIcon } from '@phosphor-icons/react/ArrowCounterClockwise';
import { useState } from 'react';

const labels = Array.from({ length: 16 }, (_, i) => String(i + 1));
const format = (value: number) => value.toFixed(1) + ' s';
export function Demo({ target, variant }: { target: number; variant: 'inline' | 'curve' }) {
  const [copies, setCopies] = useState(240);
  const [workers, setWorkers] = useState(4);
  const values = labels.map((label) => 2 + (copies * 0.4) / Number(label) + 0.18 * Number(label));
  const seconds = values[workers - 1];
  const cost = '€' + (seconds * workers * 0.00095).toFixed(3);
  const prints = (
    <Scrubber
      label="Prints"
      max={600}
      min={60}
      onChange={setCopies}
      step={10}
      value={copies}
      variant="underline"
    />
  );
  const count = (
    <Scrubber
      label="Workers"
      max={16}
      min={1}
      onChange={setWorkers}
      pixelsPerStep={18}
      value={workers}
      variant="underline"
    />
  );
  return (
    <div style={{ display: 'grid', gap: 16, width: '100%' }}>
      <div className="nkzw-row nkzw-between">
        <strong style={{ fontSize: 18, letterSpacing: '-.04em' }}>Export estimate</strong>
        <Button
          icon={<ArrowCounterClockwiseIcon />}
          onClick={() => {
            setWorkers(4);
            setCopies(240);
          }}
          variant="quiet"
        >
          Reset
        </Button>
      </div>
      <InteractiveEquation
        axis="Workers"
        format={format}
        index={workers - 1}
        labels={labels}
        name="Export time"
        onChange={(i) => setWorkers(i + 1)}
        target={target}
        values={values}
        variant={variant}
      >
        {variant === 'inline' ? (
          <>
            Exporting {prints} prints with {count} {workers === 1 ? 'worker' : 'workers'} takes{' '}
            <b>{format(seconds)}</b> and costs <b>{cost}</b>.
          </>
        ) : (
          [
            ['Prints', prints],
            ['Workers', count],
            ['Time', format(seconds)],
            ['Cost', cost],
          ].map(([label, value]) => (
            <div key={String(label)} style={{ display: 'grid', justifyItems: 'start' }}>
              <span style={{ color: 'var(--nkzw-muted)', fontSize: 13 }}>{label}</span>
              {value}
            </div>
          ))
        )}
      </InteractiveEquation>
      <Disclosure title="How the estimate works">
        <p>
          The simulation allows 100 ms per layer for four layers per print, 2 s for setup and 180 ms
          per worker for coordination.
        </p>
        <p>Each worker costs €0.00095 per second.</p>
      </Disclosure>
    </div>
  );
}
