import { Button } from '@nkzw/design';
import { DirectManipulation } from '@nkzw/design/direct-manipulation';
import { ExplodedView } from '@nkzw/design/exploded-view';
import { MockupWorkspace, type MockupReview } from '@nkzw/design/mockups';
import { SharedFraming } from '@nkzw/design/shared-framing';
import { ArrowCounterClockwiseIcon } from '@phosphor-icons/react/ArrowCounterClockwise';
import { PauseIcon } from '@phosphor-icons/react/Pause';
import { PlayIcon } from '@phosphor-icons/react/Play';
import { SpeakerHighIcon } from '@phosphor-icons/react/SpeakerHigh';
import { SpeakerSlashIcon } from '@phosphor-icons/react/SpeakerSlash';
import { useEffect, useState } from 'react';
import cutIn from './assets/command.webp';
import fire from './assets/fire.webp';
import flight from './assets/flight.webp';
import port from './assets/port.webp';
import { aspectRatio, lineLength, locate, Scene, sequence, type Take } from './BusyPort.js';
import { usePlayback } from './usePlayback.js';
import './port.css';

const review: MockupReview = {
  decisions: [
    {
      id: 'intro',
      options: [
        {
          description: 'Sweep across the harbor before naming the map.',
          id: 'atlas',
          label: 'Atlas reveal',
        },
        {
          description: 'Frame the battlefield as the title appears.',
          id: 'focus',
          label: 'Viewfinder',
        },
        {
          description: 'Cut across the map with the mission title.',
          id: 'slash',
          label: 'Title slash',
        },
      ],
      recommendation: {
        option: 'focus',
        reason: 'The frame draws attention to the starting position.',
      },
      revision: 'survey',
      task: 'Where should the player look first?',
      title: 'Map introduction',
    },
    {
      id: 'dialogue',
      options: [
        {
          description: 'Anchor each line to the scout on the map.',
          id: 'balloon',
          label: 'Inline',
        },
        {
          description: 'Keep the portrait and dialogue at the bottom of the screen.',
          id: 'portrait',
          label: 'Bottom',
        },
        { description: 'Leave more room for the battlefield.', id: 'rail', label: 'Compact' },
      ],
      recommendation: { option: 'balloon', reason: 'The speaker stays connected to the action.' },
      revision: 'placement',
      task: 'Where should dialogue appear?',
      title: 'Dialogue',
    },
    {
      id: 'power',
      options: [
        {
          description: 'Show Super Yuki as the jetpacks fly through the flames.',
          id: 'full',
          label: 'Cut-in',
        },
        {
          description: 'Keep the flight and fire visible across the map.',
          id: 'flight',
          label: 'Flyover',
        },
        {
          description: 'Follow the three jetpacks without fire or a portrait.',
          id: 'formation',
          label: 'Formation',
        },
      ],
      recommendation: { option: 'flight', reason: 'Players can see which tiles caught fire.' },
      revision: 'inferno',
      task: 'How much of the battlefield should the power cover?',
      title: 'Inferno',
    },
    {
      id: 'objective',
      options: [
        {
          description: 'Confirm the delivery in the corner.',
          id: 'receipt',
          label: 'Field receipt',
        },
        { description: 'Celebrate the delivery in the center.', id: 'seal', label: 'Mission seal' },
        {
          description: 'Give the result the full width of the map.',
          id: 'ribbon',
          label: 'Result ribbon',
        },
      ],
      recommendation: {
        option: 'receipt',
        reason: 'The destination stays visible after delivery.',
      },
      revision: 'flag',
      task: 'How much attention should the result get?',
      title: 'Objective',
    },
  ],
  id: 'busy-port',
  title: 'Busy Port',
};

// Same frame as the opening preview of the full cut-in, with each plane isolated.
const layers = [
  { label: 'Busy Port', src: port },
  { label: 'Fire and lighting', src: fire },
  { label: 'Jetpack formation', src: flight },
  { label: 'Super Yuki and title', src: cutIn },
];

function still(take: Take) {
  return take.decision === 'dialogue' ? 600 : Math.round(sequence(take)[0].duration * 0.43);
}
const seconds = (time: number) => (time / 1000).toFixed(2) + ' s';

function Player({
  choices,
  decision,
  setSound,
  sound,
}: Take & { setSound: (value: boolean) => void; sound: boolean }) {
  const take = { choices, decision };
  const scenes = sequence(take);
  const duration = scenes.reduce((total, item) => total + item.duration, 0);
  const initial = still(take);
  const { playing, replay, seek, time, toggle } = usePlayback(duration, initial);

  const [repeat, setRepeat] = useState(0);
  const [view, setView] = useState('motion');
  const [frame, setFrame] = useState({ x: 0.3, y: 0.36 });
  const cue = locate(take, time);
  useEffect(() => {
    if (!sound || !playing) {
      return;
    }
    const audio = new Audio(cue.sound);
    void audio.play().catch(() => {});
    return () => audio.pause();
  }, [cue.sound, cue.line, playing, repeat, sound]);
  function advance() {
    const next = time - cue.elapsed + lineLength;
    seek(next >= duration ? 0 : next);
  }
  function inspect(name: string) {
    if (playing) {
      seek(time);
    }
    setView(name === view ? 'motion' : name);
  }
  return (
    <div className="portPlayer">
      <div className="portControls">
        <Button
          disabled={view !== 'motion'}
          icon={playing ? <PauseIcon weight="fill" /> : <PlayIcon weight="fill" />}
          onClick={toggle}
        >
          {playing ? 'Pause' : decision ? 'Play' : 'Play opening'}
        </Button>
        <Button
          aria-label="Replay from start"
          icon={<ArrowCounterClockwiseIcon />}
          iconOnly
          onClick={() => {
            setView('motion');
            setRepeat(repeat + 1);
            replay();
          }}
        />
        <Button
          aria-label="Sound"
          aria-pressed={sound}
          icon={sound ? <SpeakerHighIcon /> : <SpeakerSlashIcon />}
          iconOnly
          onClick={() => setSound(!sound)}
        />
        <Button aria-pressed={view === 'layers'} onClick={() => inspect('layers')}>
          Layers
        </Button>
        <Button aria-pressed={view === 'frame'} onClick={() => inspect('frame')}>
          Framing
        </Button>
      </div>
      {view === 'layers' ? (
        <ExplodedView aspectRatio={aspectRatio} label="Inferno" layers={layers} />
      ) : view === 'frame' ? (
        <SharedFraming
          aspectRatio={aspectRatio}
          formats={[
            { aspectRatio, label: 'Desktop' },
            { aspectRatio: 1, label: 'Square' },
            { aspectRatio: 9 / 16, label: 'Phone' },
          ]}
          label="Keep both scouts in view"
          onChange={setFrame}
          subjects={[{ height: 0.1, id: 'scouts', label: 'Scouts', width: 0.1, x: 0.298, y: 0.36 }]}
          value={frame}
        >
          <img alt="Busy Port" src={port} />
        </SharedFraming>
      ) : (
        <DirectManipulation
          format={seconds}
          label="Opening time"
          max={duration}
          onChange={seek}
          step={10}
          thumbnail={(value) => <Scene {...take} time={value} />}
          value={time}
          variant="filmstrip"
        >
          {(value) => <Scene {...take} advance={advance} time={value} />}
        </DirectManipulation>
      )}
    </div>
  );
}

export default function Mockup({ embedded = true }: { embedded?: boolean }) {
  const [sound, setSound] = useState(false);
  return (
    <div className="portReview">
      <MockupWorkspace
        embedded={embedded}
        render={({ decision, thumbnail, variant }) => {
          const choices = { [decision]: variant };
          return thumbnail ? (
            <Scene choices={choices} decision={decision} time={still({ choices, decision })} />
          ) : (
            <Player choices={choices} decision={decision} setSound={setSound} sound={sound} />
          );
        }}
        renderChoices={(choices) => <Player choices={choices} setSound={setSound} sound={sound} />}
        review={review}
      />
    </div>
  );
}
