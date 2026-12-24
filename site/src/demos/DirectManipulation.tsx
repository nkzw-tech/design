import { DirectManipulation } from '@nkzw/design/direct-manipulation';
import { MoonStarsIcon } from '@phosphor-icons/react/MoonStars';
import { SunHorizonIcon } from '@phosphor-icons/react/SunHorizon';
import { useState } from 'react';
import { Picture, clock, lake, sun } from '../lake.js';

function position(time: number) {
  const [x, y] = sun(time);
  return { x, y: Math.min(0.667, y) };
}
export function Demo({
  disabled,
  step,
  variant,
}: {
  disabled: boolean;
  step: number;
  variant: 'handle' | 'filmstrip';
}) {
  const [time, setTime] = useState(lake.time);
  return (
    <DirectManipulation
      disabled={disabled}
      format={clock}
      label="Time of day"
      max={240}
      onChange={setTime}
      position={position}
      step={step}
      thumbnail={(t) => <Picture art={{ ...lake, time: t }} width={176} />}
      value={time}
      variant={variant}
    >
      {(t) => (
        <>
          <Picture art={{ ...lake, time: t }} />
          <div
            style={{
              bottom: '6%',
              color: 'white',
              display: 'grid',
              gap: 4,
              left: '5%',
              position: 'absolute',
              textShadow: '0 1px 8px #1a0c3766',
            }}
          >
            <strong
              style={{
                fontSize: 'clamp(28px,8cqw,64px)',
                fontVariantNumeric: 'tabular-nums',
                fontWeight: 550,
                letterSpacing: '-.065em',
                lineHeight: 1,
              }}
            >
              {clock(t)}
            </strong>
            <span
              style={{
                alignItems: 'center',
                display: 'flex',
                fontSize: 'clamp(12px,3cqw,18px)',
                gap: 4,
              }}
            >
              {t < 175 ? <SunHorizonIcon /> : <MoonStarsIcon />}
              {t < 55
                ? 'Afternoon'
                : t < 120
                  ? 'Golden hour'
                  : t < 153
                    ? 'Sunset'
                    : t < 184
                      ? 'Twilight'
                      : t < 218
                        ? 'Blue hour'
                        : 'Night'}
            </span>
          </div>
        </>
      )}
    </DirectManipulation>
  );
}
