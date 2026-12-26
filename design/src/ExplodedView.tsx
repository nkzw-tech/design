import { EyeIcon } from '@phosphor-icons/react/Eye';
import { EyeSlashIcon } from '@phosphor-icons/react/EyeSlash';
import { PauseIcon } from '@phosphor-icons/react/Pause';
import { PlayIcon } from '@phosphor-icons/react/Play';
import { useState, useRef, useEffect, type CSSProperties } from 'react';
import { SliderControl } from './Inputs.js';
import { useMessages } from './locale.js';
import { Button } from './react.js';
import '#styles/tokens';
import '#styles/slider';
import '#styles/exploded-view';

export type ExplodedViewProps = {
  aspectRatio?: number;
  controls?: boolean;
  defaultSeparation?: number;
  duration?: number;
  label: string;
  layers: ReadonlyArray<{ label: string; src: string }>;
  variant?: 'depth' | 'spread';
};
export function ExplodedView({
  aspectRatio = 1,
  controls = true,
  defaultSeparation = 100,
  duration = 1350,
  label,
  layers,
  variant = 'depth',
}: ExplodedViewProps) {
  const m = useMessages();

  const [hidden, setHidden] = useState<Array<number>>([]);
  const columns = Math.max(1, Math.ceil(Math.sqrt(layers.length)));
  const rows = Math.ceil(layers.length / columns);
  const depth = variant === 'depth';
  const [amount, setAmount] = useState(Math.min(100, Math.max(0, defaultSeparation)));
  const [playing, setPlaying] = useState(false);
  const playback = useRef({ from: 100, target: 0 });
  const p = amount / 100;
  useEffect(() => {
    if (!playing || !controls) {
      return;
    }
    const start = performance.now();
    const { from, target } = playback.current;
    let id: number;
    function draw(t: number) {
      const elapsed = Math.min(
        1,
        Math.max(0, (t - start) / ((duration / 100) * Math.abs(from - target))),
      );
      setAmount(Math.round(from + ((target - from) * (1 - Math.cos(elapsed * Math.PI))) / 2));
      if (elapsed < 1) {
        id = requestAnimationFrame(draw);
      } else {
        setPlaying(false);
      }
    }
    id = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(id);
  }, [playing, controls, duration]);
  function play() {
    if (playing) {
      setPlaying(false);
      return;
    }
    const target = amount === 0 ? 100 : amount === 100 ? 0 : playback.current.target;
    playback.current = { from: amount, target };
    if (duration <= 0 || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setAmount(target);
    } else {
      setPlaying(true);
    }
  }
  function toggle(i: number) {
    setHidden((previous) =>
      previous.includes(i) ? previous.filter((n) => n !== i) : [...previous, i],
    );
  }
  return (
    <div className="nkzw-exploded-view" data-controls={controls}>
      <div className="nkzw-plate-pair">
        <div
          aria-label={[
            label,
            ...layers.filter((_, i) => !hidden.includes(i)).map((layer) => layer.label),
          ].join(', ')}
          className="nkzw-plates"
          role="img"
          style={{ aspectRatio }}
        >
          {layers.map(({ src }, i) => {
            const d = layers.length > 1 ? (i / (layers.length - 1) - 0.5) * p * 55.5 : 0;
            const shift = depth
              ? 'translateY(' + d + '%)'
              : 'translate(' +
                (((i % columns) - (columns - 1) / 2) * p * 116) / columns +
                '%,' +
                ((Math.floor(i / columns) - (rows - 1) / 2) * p * 112) / columns +
                '%)';
            const tilt = depth ? 'rotateX(' + p * 57 + 'deg) rotateZ(' + -p * 29 + 'deg)' : '';
            return (
              <div
                className="nkzw-plane"
                key={src}
                style={
                  {
                    '--nkzw-separation': p,
                    opacity: hidden.includes(i) ? 0 : 1,
                    transform:
                      shift +
                      ' ' +
                      tilt +
                      ' scale(' +
                      (1 - p * (depth ? 0.3 : 1 - 1 / columns)) +
                      ')',
                  } as CSSProperties
                }
              >
                <img alt="" src={src} />
              </div>
            );
          })}
        </div>
        {controls && (
          <div className="nkzw-layer-list">
            <strong>{label}</strong>
            {layers.map(({ label, src }, i) => (
              <button
                aria-label={label}
                aria-pressed={!hidden.includes(i)}
                key={label}
                onClick={() => toggle(i)}
                type="button"
              >
                <img alt="" src={src} />
                {label}
                {hidden.includes(i) ? <EyeSlashIcon /> : <EyeIcon />}
              </button>
            ))}
          </div>
        )}
      </div>
      {controls && (
        <div className="nkzw-separate">
          <SliderControl
            label={m.separation}
            max={100}
            min={0}
            numberField
            onChange={(v) => {
              setPlaying(false);
              playback.current = { from: v, target: v >= 50 ? 0 : 100 };
              setAmount(v);
            }}
            unit="%"
            value={amount}
          />
          <Button icon={playing ? <PauseIcon /> : <PlayIcon />} onClick={play}>
            {playing ? m.pause : amount === 100 ? m.assemble : amount === 0 ? m.separate : m.play}
          </Button>
        </div>
      )}
    </div>
  );
}
