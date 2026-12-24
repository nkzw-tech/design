import { ArrowCounterClockwiseIcon } from '@phosphor-icons/react/ArrowCounterClockwise';
import { ArrowLeftIcon } from '@phosphor-icons/react/ArrowLeft';
import { ArrowRightIcon } from '@phosphor-icons/react/ArrowRight';
import { PauseIcon } from '@phosphor-icons/react/Pause';
import { PlayIcon } from '@phosphor-icons/react/Play';
import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Button, StableLabel } from '../../react.js';
import { sliderStyle } from '../../slider.js';

function ReportPlayer({
  playback,
  steps,
}: {
  playback: boolean;
  steps: ReadonlyArray<HTMLElement>;
}) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const last = steps.length - 1;
  const label = steps[index].dataset.nkzwStep;
  function seek(next: number) {
    setPlaying(false);
    setIndex(next);
  }
  const advance = useCallback(() => {
    const next = index === last ? 0 : index + 1;
    setIndex(next);
    setPlaying(next < last);
  }, [index, last]);
  useLayoutEffect(() => {
    const container = steps[0].parentElement;
    container?.style.setProperty('--nkzw-step-index', String(index));
    for (const [i, step] of steps.entries()) {
      step.hidden = i !== index;
    }
    return () => {
      container?.style.removeProperty('--nkzw-step-index');
      for (const step of steps) {
        step.hidden = false;
      }
    };
  }, [index, steps]);
  useEffect(() => {
    if (!playing) {
      return;
    }
    const timer = setTimeout(advance, 600);
    return () => clearTimeout(timer);
  }, [advance, playing]);

  return (
    <div aria-label={playback ? 'Playback' : 'Steps'} className="nkzw-player" role="group">
      <div className="nkzw-row nkzw-between">
        {playback && (
          <Button onClick={() => (playing ? setPlaying(false) : advance())} variant="primary">
            {playing ? <PauseIcon size={15} weight="fill" /> : <PlayIcon size={15} weight="fill" />}
            <StableLabel reserve={['Play', 'Pause']}>{playing ? 'Pause' : 'Play'}</StableLabel>
          </Button>
        )}
        <span role="status">{label}</span>
        <div className="nkzw-row">
          <Button aria-label="Restart" onClick={() => seek(0)} title="Restart">
            <ArrowCounterClockwiseIcon size={16} />
          </Button>
          <Button
            aria-label="Previous step"
            disabled={index === 0}
            onClick={() => seek(index - 1)}
            title="Previous step"
          >
            <ArrowLeftIcon size={16} />
          </Button>
          <Button
            aria-label="Next step"
            disabled={index === last}
            onClick={() => seek(index + 1)}
            title="Next step"
          >
            <ArrowRightIcon size={16} />
          </Button>
        </div>
      </div>
      <input
        aria-label="Choose a step"
        aria-valuetext={label}
        className="nkzw-slider"
        max={last}
        min={0}
        onChange={(e) => seek(e.target.valueAsNumber)}
        style={sliderStyle(index, 0, last)}
        type="range"
        value={index}
      />
    </div>
  );
}

for (const player of document.querySelectorAll('[data-nkzw-steps], [data-nkzw-player]')) {
  const steps = Array.from(player.querySelectorAll<HTMLElement>(':scope > [data-nkzw-step]'));
  if (steps.length > 1) {
    const controls = document.createElement('div');
    player.append(controls);
    createRoot(controls).render(
      <ReportPlayer playback={player.hasAttribute('data-nkzw-player')} steps={steps} />,
    );
  }
}
