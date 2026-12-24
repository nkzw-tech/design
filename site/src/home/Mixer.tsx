import { Button, Checkbox, SegmentedControl, Select, Switch } from '@nkzw/design';
import { AnimatedNumber } from '@nkzw/design/animated-number';
import { Scrubber } from '@nkzw/design/scrubber';
import { ArrowCounterClockwiseIcon } from '@phosphor-icons/react/ArrowCounterClockwise';
import { PlayIcon } from '@phosphor-icons/react/Play';
import { useState, useEffect, useRef } from 'react';

const poses = import.meta.glob<string>('./assets/{fighter,tank,infantry}*.png', {
  eager: true,
  import: 'default',
});
const sounds = import.meta.glob<string>('./assets/*.mp3', { eager: true, import: 'default' });
const shots = { AirToAirMissile: 'Air-to-air missile', HeavyGun: 'Heavy gun', MiniGun: 'Mini gun' };
const impacts = {
  AirExplosion: 'Air explosion',
  ExplosionImpact: 'Impact',
  GroundUnitExplosion: 'Ground explosion',
};
const directions = ['Right', 'Up', 'Down'];
const presets = [
  {
    count: 1,
    gap: 180,
    impact: 'AirExplosion',
    name: 'Fighter jet',
    shot: 'AirToAirMissile',
    travel: 360,
    unit: 'fighter',
  },
  {
    count: 2,
    gap: 340,
    impact: 'GroundUnitExplosion',
    name: 'Heavy tank',
    shot: 'HeavyGun',
    travel: 240,
    unit: 'tank',
  },
  {
    count: 3,
    gap: 120,
    impact: 'ExplosionImpact',
    name: 'Infantry',
    shot: 'MiniGun',
    travel: 120,
    unit: 'infantry',
  },
];

function mixes() {
  return presets.map((item) => ({
    ...item,
    approved: directions.map(() => false),
    audio: true,
    gain: 55,
    pitch: 0,
    volume: 45,
  }));
}
type Mix = ReturnType<typeof mixes>[number];

function lastHit({ count, gap, travel }: Mix) {
  return (count - 1) * gap + travel;
}

function Timing({ mix }: { mix: Mix }) {
  const duration = lastHit(mix);
  return (
    <div className="mixTiming">
      <div>
        Last hit{' '}
        <strong>
          <AnimatedNumber reserve={4} value={duration} /> ms
        </strong>
      </div>
      <div aria-hidden className="mixTracks">
        {Array.from({ length: mix.count }, (_, i) => (
          <span
            key={i}
            style={{
              marginLeft: (100 * i * mix.gap) / duration + '%',
              width: (100 * mix.travel) / duration + '%',
            }}
          />
        ))}
        <i className="mixHead" />
      </div>
    </div>
  );
}

function cancelMotion(node: HTMLElement) {
  for (const element of node.querySelectorAll('.flight i, .mixHead')) {
    for (const animation of element.getAnimations()) {
      animation.cancel();
    }
  }
}

function createPlayer() {
  const context = new AudioContext();
  const buffers = new Map<string, Promise<AudioBuffer>>();
  const playing = new Set<AudioBufferSourceNode>();
  let version = 0;
  function stop() {
    version++;
    for (const source of playing) {
      source.stop();
    }
    playing.clear();
  }
  async function load(name: string) {
    let pending = buffers.get(name);
    if (!pending) {
      pending = fetch(sounds['./assets/' + name + '.mp3'])
        .then((res) => res.arrayBuffer())
        .then((buffer) => context.decodeAudioData(buffer));
      buffers.set(name, pending);
      void pending.catch(() => buffers.delete(name));
    }
    return pending;
  }
  async function play(mix: Mix, stage: HTMLElement) {
    stop();
    const current = version;
    const clips = mix.audio
      ? await Promise.all([load(mix.shot), load(mix.impact), context.resume()])
      : null;
    if (current !== version) {
      return;
    }
    const start = context.currentTime + 0.03;
    const sound = (clip: AudioBuffer, level: number, delay: number) => {
      const source = context.createBufferSource();
      const gain = context.createGain();
      source.buffer = clip;
      source.playbackRate.value = 2 ** (mix.pitch / 12);
      gain.gain.value = level / (160 * Math.sqrt(mix.count));
      source.connect(gain).connect(context.destination);
      playing.add(source);
      source.onended = () => playing.delete(source);
      source.start(start + delay / 1000);
    };
    const motion = matchMedia('(prefers-reduced-motion: no-preference)').matches;
    if (motion) {
      stage.querySelector('.mixHead')?.animate(
        [
          { left: '0%', opacity: 1 },
          { left: '100%', opacity: 1 },
        ],
        { delay: 30, duration: lastHit(mix) },
      );
    }
    for (let i = 0; i < mix.count; i++) {
      const delay = i * mix.gap;
      if (clips) {
        sound(clips[0], mix.gain, delay);
        sound(clips[1], mix.volume, delay + mix.travel);
      }
      if (motion) {
        for (const track of stage.querySelectorAll('.flight')) {
          track.querySelector('.projectile')?.animate(
            [
              { left: '0%', opacity: 1 },
              { left: '100%', opacity: 1 },
            ],
            { delay: delay + 30, duration: mix.travel },
          );
          track.querySelector('.burst')?.animate(
            [
              { opacity: 1, scale: '.4' },
              { offset: 0.35, opacity: 0.92, scale: '1' },
              { opacity: 0, scale: '1.35' },
            ],
            { delay: delay + 30 + mix.travel, duration: 170 },
          );
        }
      }
    }
  }
  return {
    dispose() {
      stop();
      void context.close();
    },
    play,
    stop,
  };
}

export default function Mixer({ density }: { density: string }) {
  const [values, update] = useState(mixes);
  const [index, choose] = useState(1);
  const [mode, setMode] = useState('Weapon');
  const [error, setError] = useState(false);
  const player = useRef<ReturnType<typeof createPlayer> | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const mix = values[index];
  const count = mix.approved.filter(Boolean).length;
  function change(patch: Partial<Mix>) {
    if (patch.audio != null) {
      setError(false);
    }
    if (!patch.approved || patch.unit) {
      player.current?.stop();
      cancelMotion(stage.current!);
    }
    update(
      values.map((item, i) =>
        i === index
          ? {
              ...item,
              approved: patch.audio === undefined ? directions.map(() => false) : item.approved,
              ...patch,
            }
          : item,
      ),
    );
  }
  useEffect(() => {
    const node = stage.current!;
    return () => {
      player.current?.dispose();
      player.current = null;
      cancelMotion(node);
    };
  }, [index]);
  async function play() {
    setError(false);
    try {
      const node = stage.current!;
      cancelMotion(node);
      player.current ??= createPlayer();
      await player.current.play(mix, node);
    } catch {
      setError(true);
    }
  }
  return (
    <div className="units" data-density={density} data-nkzw="dark" ref={stage}>
      <div className="appBar">
        <b>Effect mixer</b>
        <Select
          aria-label="Unit"
          onChange={(v) => {
            setError(false);
            choose(Number(v));
          }}
          value={String(index)}
        >
          {presets.map((unit, i) => (
            <option key={unit.unit} value={i}>
              {unit.name}
            </option>
          ))}
        </Select>
        <div className="grow" />
        <Switch checked={mix.audio} label="Audio" onChange={(audio) => change({ audio })} />
        <Button action={play} icon={<PlayIcon weight="fill" />}>
          Play
        </Button>
      </div>
      <div className="poses">
        {directions.map((dir, i) => (
          <div key={dir}>
            <div className="pose">
              <img
                alt={dir + ' facing ' + mix.name}
                src={poses['./assets/' + mix.unit + i + '.png']}
              />
              <div
                aria-hidden
                className="flight"
                data-dir={dir}
                data-impact={mix.impact}
                data-shot={mix.shot}
              >
                <i className="projectile" />
                <i className="burst" />
              </div>
            </div>
            <div>
              <b>{dir}</b>
              <Checkbox
                aria-label={'Approve ' + dir.toLowerCase()}
                checked={mix.approved[i]}
                label="Approved"
                onChange={(v) =>
                  change({ approved: mix.approved.map((x, k) => (i === k ? v : x)) })
                }
              />
            </div>
          </div>
        ))}
      </div>

      <div className="mixBar">
        <SegmentedControl
          label="Adjust effects"
          onChange={setMode}
          options={['Weapon', 'Sound'].map((value) => ({ label: value, value }))}
          value={mode}
        />
        <Button
          icon={<ArrowCounterClockwiseIcon />}
          onClick={() => change(mixes()[index])}
          variant="quiet"
        >
          Reset
        </Button>
      </div>
      <div className="mixControls">
        <div className="mixScript" key={mode}>
          {mode === 'Weapon' ? (
            <>
              <p>
                Set the{' '}
                <Select
                  aria-label="Weapon"
                  onChange={(shot) => change({ shot })}
                  value={mix.shot}
                  variant="filled"
                >
                  {Object.entries(shots).map(([id, name]) => (
                    <option key={id} value={id}>
                      {name.toLowerCase()}
                    </option>
                  ))}
                </Select>{' '}
                to fire{' '}
                <Scrubber
                  label="Shots"
                  max={6}
                  min={1}
                  onChange={(count) => change({ count })}
                  pixelsPerStep={20}
                  value={mix.count}
                />{' '}
                {mix.count === 1 ? 'shot' : 'shots'}
                {mix.count > 1 && (
                  <>
                    {' '}
                    <Scrubber
                      label="Interval"
                      max={500}
                      min={80}
                      onChange={(gap) => change({ gap })}
                      step={20}
                      unit=" ms"
                      value={mix.gap}
                    />{' '}
                    apart
                  </>
                )}
                .
              </p>
              <p>
                Each shot hits after{' '}
                <Scrubber
                  label="Time to hit"
                  max={600}
                  min={60}
                  onChange={(travel) => change({ travel })}
                  step={20}
                  unit=" ms"
                  value={mix.travel}
                />
                .
              </p>
            </>
          ) : (
            <>
              <p>
                Play the weapon at{' '}
                <Scrubber
                  label="Weapon volume"
                  onChange={(gain) => change({ gain })}
                  unit="%"
                  value={mix.gain}
                />{' '}
                and the{' '}
                <Select
                  aria-label="Impact"
                  onChange={(impact) => change({ impact })}
                  value={mix.impact}
                  variant="filled"
                >
                  {Object.entries(impacts).map(([id, name]) => (
                    <option key={id} value={id}>
                      {name.toLowerCase()}
                    </option>
                  ))}
                </Select>{' '}
                at{' '}
                <Scrubber
                  label="Impact volume"
                  onChange={(volume) => change({ volume })}
                  unit="%"
                  value={mix.volume}
                />
                .
              </p>
              <p>
                Shift both sounds by{' '}
                <Scrubber
                  label="Pitch"
                  max={12}
                  min={-12}
                  onChange={(pitch) => change({ pitch })}
                  value={mix.pitch}
                />{' '}
                {Math.abs(mix.pitch) === 1 ? 'semitone' : 'semitones'}.
              </p>
            </>
          )}
        </div>
        <Timing mix={mix} />
      </div>
      <div className="appFoot">
        {error ? (
          <span role="alert">Turn off audio to preview the timing.</span>
        ) : (
          <span>{count} of 3 approved</span>
        )}
        <div className="grow" />
        <Button onClick={() => change({ approved: directions.map(() => count !== 3) })}>
          {count === 3 ? 'Clear approvals' : 'Approve all'}
        </Button>
      </div>
    </div>
  );
}
