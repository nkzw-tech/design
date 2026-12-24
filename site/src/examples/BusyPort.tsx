import { CaretDownIcon } from '@phosphor-icons/react/CaretDown';
import { CheckIcon } from '@phosphor-icons/react/Check';
import message from './assets/Action-Message.mp3';
import captain from './assets/captain.webp';
import victory from './assets/Event-objective-achieved.mp3';
import start from './assets/Event-start.mp3';
import infantry from './assets/infantry.webp';
import power from './assets/Inferno.mp3';
import commander from './assets/inferno.webp';
import pioneer from './assets/pioneer.webp';
import port from './assets/port.webp';
import './scene.css';

const lines = [
  {
    emote: 2,
    name: 'Valentin',
    portrait: infantry,
    words: 'The tide’s coming in. Is the pier clear?',
    x: 0.277,
  },
  {
    emote: 8,
    name: 'Sam',
    portrait: pioneer,
    words: 'Last truck is across. Bring it in.',
    x: 0.337,
  },
  { name: 'Port control', portrait: captain, words: 'Copy that. All crews are accounted for.' },
];
export const aspectRatio = 1040 / 552;
export const lineLength = 2400;
export type Take = { choices: Readonly<Record<string, string>>; decision?: string };
export function sequence({ choices, decision }: Take) {
  const scenes = [
    {
      duration: choices.intro === 'focus' ? 1550 : choices.intro === 'slash' ? 1380 : 1420,
      id: 'intro',
      sound: start,
    },
    { duration: lines.length * lineLength, id: 'dialogue', sound: message },
    { duration: 1890, id: 'power', sound: power },
    {
      duration: choices.objective === 'seal' ? 1520 : choices.objective === 'ribbon' ? 1450 : 1320,
      id: 'objective',
      sound: victory,
    },
  ];
  return decision ? scenes.filter((item) => item.id === decision) : scenes;
}
export function locate(take: Take, time: number) {
  const scenes = sequence(take);
  for (const scene of scenes) {
    if (time < scene.duration || scene === scenes.at(-1)) {
      const line =
        scene.id === 'dialogue' ? Math.min(lines.length - 1, Math.floor(time / lineLength)) : 0;
      return { ...scene, elapsed: time - line * lineLength, line, progress: time / scene.duration };
    }
    time -= scene.duration;
  }
  throw Error('Unknown opening scene');
}

const ramp = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
function smooth(t: number, a: number, b: number) {
  const x = ramp(t, a, b);
  return x * x * (3 - 2 * x);
}
const ease = (x: number) => 1 - (1 - x) ** 3;

function Dialogue({
  advance,
  elapsed,
  line,
  variant,
}: {
  advance?: () => void;
  elapsed: number;
  line: number;
  variant: string;
}) {
  const { emote, name, portrait, words, x } = lines[line];
  const tick = Math.floor(elapsed / 180);
  const Panel = advance ? 'button' : 'div';
  return (
    <>
      {x && (
        <>
          <div
            className="portSpeaker"
            style={{ backgroundPositionX: ((tick % 4) * 100) / 3 + '%', left: x * 100 + '%' }}
          />
          <div
            className="portEmote"
            style={{
              backgroundPosition: ((tick % 8) * 100) / 7 + '% ' + (emote / 14) * 100 + '%',
              left: (x + 0.008) * 100 + '%',
            }}
          />
        </>
      )}
      <Panel
        className="portSpeech"
        data-mode={!x && variant === 'balloon' ? 'radio' : variant}
        data-speaker={line}
        onClick={advance}
        type={advance ? 'button' : undefined}
      >
        {variant !== 'rail' && <img alt="" src={portrait} />}
        <span>
          {!x && variant !== 'rail' && <small>Transmission</small>}
          <b>{name}</b>
          {words}
          <CaretDownIcon aria-hidden weight="fill" />
        </span>
      </Panel>
    </>
  );
}

// The 64 frames come from the game’s Inferno shader. The pilots follow the same flight paths
// independently so they stay sharp at any zoom and when stepping through the animation.
function Inferno({ opacity, t, variant }: { opacity: number; t: number; variant: string }) {
  const frame = Math.round(t * 63);
  const reveal = ease(ramp(t, 0.04, 0.235));
  const depart = ramp(t, 0.7, 0.86);
  const wipe = (1 - reveal + depart) * 100 + '%';
  return (
    <>
      {variant !== 'formation' && (
        <div
          className="portFire"
          style={{
            backgroundPosition:
              ((frame % 8) * 100) / 7 + '% ' + (Math.floor(frame / 8) * 100) / 7 + '%',
          }}
        />
      )}
      <div className="portFlight">
        {[-1, 0, 1].map((wing) => {
          const along = -0.86 + 2.04 * smooth(t, 0.05, 0.87) - 0.14 * Math.abs(wing) + 0.045 * wing;
          const across =
            0.11 * Math.sin(3 * along - 3 * t) + wing * (0.084 + 0.125 * smooth(t, 0.035, 0.92));
          return (
            <i
              key={wing}
              style={{
                backgroundPositionX: ((Math.floor(t * 15 + wing + 1) % 4) * 100) / 3 + '%',
                left: 54 + (100 * (0.82 * along - 0.572 * across)) / aspectRatio + '%',
                opacity: smooth(t, 0.13, 0.28) * (1 - smooth(t, 0.77, 0.91)),
                top: 43 - 100 * (0.572 * along + 0.82 * across) + '%',
              }}
            />
          );
        })}
      </div>
      {variant === 'full' && (
        <div
          className="portCommander"
          style={{
            clipPath: 'polygon(max(15%, ' + wipe + ') 13%,100% 0,100% 94%,' + wipe + ' 100%)',
            opacity: reveal * (1 - depart),
            translate: (1 - reveal) * 20 + depart * 8 + '% 0',
          }}
        >
          <img
            alt="Super Yuki"
            src={commander}
            style={{
              transform:
                'translateX(' +
                (11 * (1 - reveal) - 3 * t) +
                '%) scale(' +
                (1.065 - 0.065 * reveal) +
                ')',
            }}
          />
        </div>
      )}
      <div className="portPowerTitle" style={{ opacity, translate: (opacity - 1) * 9 + '% 0' }}>
        <small>Power activated</small>
        <strong>Inferno</strong>
      </div>
    </>
  );
}

export function Scene({
  advance,
  choices,
  decision,
  time,
}: Take & { advance?: () => void; time: number }) {
  const { elapsed, id, line, progress: t } = locate({ choices, decision }, time);
  const variant = choices[id];
  const enter = ease(ramp(t, 0, 0.22));
  const exit = ease(ramp(t, 0.79, 1));
  const opacity = enter * (1 - exit);
  return (
    <div className="portScene" data-take={variant}>
      <img alt="Two scouts on the north road at Busy Port" className="portArt" src={port} />
      {id === 'dialogue' ? (
        <Dialogue advance={advance} elapsed={elapsed} line={line} variant={variant} />
      ) : (
        <>
          <div
            className="portShade"
            style={{
              opacity:
                opacity *
                (id === 'intro' ? 1 : id === 'power' ? 0.66 : variant === 'seal' ? 0.8 : 0.18),
            }}
          />
          {id === 'intro' && (
            <div className="portOpening" style={{ opacity }}>
              {variant === 'atlas' && (
                <>
                  <div className="portGrid" style={{ opacity: 0.45 * (1 - ramp(t, 0.28, 0.7)) }} />
                  <div className="portScan" style={{ left: -18 + 143 * t + '%' }} />
                </>
              )}
              {variant === 'focus' && (
                <div
                  className="portBracket"
                  style={{ transform: 'scale(' + (1.4 - 0.4 * enter + 0.12 * exit) + ')' }}
                />
              )}
              {variant === 'slash' && (
                <div
                  className="portBand"
                  style={{ clipPath: 'inset(0 ' + (1 - enter) * 100 + '% 0 ' + exit * 100 + '%)' }}
                />
              )}
              <div
                className="portTitle"
                style={{ translate: '0 ' + ((1 - enter) * 3 - exit) + 'cqw' }}
              >
                <small>Mission start</small>
                <strong>Busy Port</strong>
              </div>
            </div>
          )}
          {id === 'power' && <Inferno opacity={opacity} t={t} variant={variant} />}
          {id === 'objective' && (
            <div
              className="portResult"
              style={{
                opacity,
                scale: variant === 'seal' ? 1 + 0.14 * (1 - enter) : 1,
                translate:
                  variant === 'receipt'
                    ? (enter - 1) * 90 + '% 0'
                    : '0 ' + (1 - enter) * 2.3 + 'cqw',
              }}
            >
              <span>
                <CheckIcon weight="bold" />
              </span>
              <div>
                <small>Optional objective achieved</small>Deliver the flag
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
