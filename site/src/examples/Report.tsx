import { Button, DataTable, Disclosure, Shimmer, Slider } from '@nkzw/design';
import { RankedBars } from '@nkzw/design/charts';
import { LinkedExploration } from '@nkzw/design/linked-exploration';
import { Scrubber } from '@nkzw/design/scrubber';
import { ArrowCounterClockwiseIcon } from '@phosphor-icons/react/ArrowCounterClockwise';
import { PauseIcon } from '@phosphor-icons/react/Pause';
import { PlayIcon } from '@phosphor-icons/react/Play';
import { useState } from 'react';
import { usePlayback } from './usePlayback.js';
import './report.css';

// Medians from the native streaming prototype in fate 3.3.1, measured from the fallback.
const runs = [
  { delay: 900, first: 302, json: 906, last: 904 },
  { delay: 90, first: 302, json: 302, last: 302 },
];
const ms = (value: number) => value + ' ms';

function timings(delay: number) {
  const run = runs.find((row) => row.delay === delay);
  if (run) {
    return { ...run, measured: true };
  }
  return simulate(delay);
}
function simulate(delay: number) {
  // Illustrative model only. Hold the first render fixed and ignore transport overhead.
  const finish = Math.max(delay, runs[0].first);
  return { first: runs[0].first, json: finish, last: finish, measured: false };
}

function Dashboard({
  first,
  last,
  time,
  title,
}: {
  first: number;
  last: number;
  time: number;
  title: string;
}) {
  const ready = time >= first;
  const complete = time >= last;
  return (
    <section aria-label={title} className="musicPanel">
      <header>
        <strong>{title}</strong>
        <span>{ms(first)}</span>
      </header>
      <div className="musicGrid">
        <Shimmer className="album" loading={!ready}>
          <div className="sleeve" />
          <div>
            <strong>High tide</strong>
            <span>Harbor lights</span>
          </div>
        </Shimmer>
        <Shimmer loading={!ready}>
          <span>Listeners</span>
          <strong>14,285</strong>
        </Shimmer>
        <Shimmer loading={!ready}>
          <span>Saves</span>
          <strong>1,328</strong>
        </Shimmer>
        <Shimmer className="history" loading={!complete}>
          <span>Daily plays</span>
          <div aria-hidden>
            {[
              25, 31, 18, 39, 46, 34, 43, 68, 51, 46, 60, 73, 62, 86, 97, 74, 66, 78, 92, 83, 100,
            ].map((height, index) => (
              <i key={index} style={{ height: height + '%' }} />
            ))}
          </div>
        </Shimmer>
      </div>
    </section>
  );
}

const delays = Array.from({ length: 40 }, (_, i) => (i + 1) * 50);
const model = delays.map(simulate);
function Explore() {
  return (
    <div className="traceModel">
      <p>
        Pin a simulated delay to compare when the first three panels appear and when the last one
        arrives.
      </p>
      <LinkedExploration
        defaultIndex={23}
        labels={delays.map((delay) => ms(delay) + ' delay')}
        series={[
          { format: ms, name: 'One JSON response', values: model.map((item) => item.json) },
          {
            accent: 'teal',
            format: ms,
            name: 'First streamed panels',
            values: model.map((item) => item.first),
          },
        ]}
      >
        {(index, pin) => (
          <div className="traceReadout">
            <strong>{ms(model[index].json - model[index].first)}</strong>
            <span>Head start</span>
            <p>All four panels finish at {ms(model[index].last)} in both versions.</p>
            <Button onClick={() => pin(5)}>Try a 300 ms delay</Button>
          </div>
        )}
      </LinkedExploration>
      <p>
        This model holds the first render at 302 ms and ignores network overhead. React can group
        updates differently on another device.
      </p>
    </div>
  );
}

export default function Report() {
  const [delay, setDelay] = useState(900);
  const { first, json, last, measured } = timings(delay);
  const duration = Math.max(json, last);
  const { playing, replay, seek, time, toggle } = usePlayback(duration, (first + json) / 2, 0.5);
  function change(value: number) {
    setDelay(value);
    seek(null);
  }
  return (
    <article className="streamReport">
      <header>
        <h2>
          Three panels appeared <em>604 ms earlier</em> with streaming
        </h2>
        <p>
          Stream independent reads in fate when a slow panel holds up the page. Keep one JSON
          response when the panels share a lookup or need to appear together.
        </p>
      </header>
      <div className="streamLab">
        <div className="streamLine">
          <span>
            Delay the play history by{' '}
            <Scrubber
              label="History delay"
              max={2000}
              min={50}
              onChange={change}
              pixelsPerStep={2}
              step={10}
              unit=" ms"
              value={delay}
            />
            .
          </span>
          <div>
            <Button aria-pressed={delay === 90} onClick={() => change(90)}>
              90 ms
            </Button>
            <Button aria-pressed={delay === 900} onClick={() => change(900)}>
              900 ms
            </Button>
          </div>
        </div>
        <div className="musicPair">
          <Dashboard first={json} last={json} time={time} title="JSON" />
          <Dashboard first={first} last={last} time={time} title="Streaming" />
        </div>
        <div className="streamPlayer">
          <Button
            aria-label={playing ? 'Pause comparison' : 'Play comparison'}
            icon={playing ? <PauseIcon weight="fill" /> : <PlayIcon weight="fill" />}
            iconOnly
            onClick={toggle}
          />
          <Button
            aria-label="Replay comparison"
            icon={<ArrowCounterClockwiseIcon />}
            iconOnly
            onClick={replay}
          />
          <Slider
            inline
            label="Elapsed time"
            max={duration}
            min={0}
            onChange={seek}
            step={1}
            unit=" ms"
            value={time}
          />
          <output aria-live="off">{ms(time)}</output>
        </div>
        <p>
          {measured ? 'Measured replay' : 'Simulation'} at half speed ·{' '}
          {json === first
            ? 'Both pages appear together.'
            : 'The first three panels appear ' + ms(json - first) + ' earlier.'}
        </p>
      </div>
      <Disclosure title="When does streaming help?">
        <Explore />
      </Disclosure>
      <section className="streamEvidence">
        <RankedBars
          items={[
            { label: 'Streaming', value: runs[0].first },
            { label: 'JSON', value: runs[0].json },
          ]}
          title="Time to show three panels with a 900 ms delay"
          unit="ms"
        />
        <Disclosure title="Measurements and method">
          <div className="traceModel">
            <p>
              The fate 3.3.1 native HTTP prototype made one POST for four independent reads. Times
              are medians of five local Chromium runs per mode with production React 19.3.1,
              measured from the fallback to the visible DOM update.
            </p>
            <DataTable
              columns={['Delay', 'Response', 'First three', 'All four']}
              download="fate-streaming.csv"
              label="Measured render times"
              rows={runs.flatMap((run) => [
                [ms(run.delay), 'Streaming', ms(run.first), ms(run.last)],
                [ms(run.delay), 'JSON', ms(run.json), ms(run.json)],
              ])}
            />
            <p>
              The music dashboard replays those timings. The full page took about as long either
              way. A shared lookup or a buffering proxy can eliminate the benefit.
            </p>
          </div>
        </Disclosure>
      </section>
    </article>
  );
}
