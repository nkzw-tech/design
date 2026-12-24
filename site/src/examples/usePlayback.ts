import { useEffect, useState } from 'react';

// Playback is always explicit. Keep a single clock for rendering and scrubbing.
export function usePlayback(duration: number, initial: number, speed = 1) {
  const [time, setTime] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing) {
      return;
    }
    let frame: number;
    let last = performance.now();
    function advance(now: number) {
      const elapsed = Math.max(0, now - last) * speed;
      last = now;
      setTime((t) => Math.min(duration, (t ?? 0) + elapsed));
      frame = requestAnimationFrame(advance);
    }
    frame = requestAnimationFrame(advance);
    return () => cancelAnimationFrame(frame);
  }, [duration, playing, speed]);
  if (time !== null && time >= duration && playing) {
    setPlaying(false);
  }

  function seek(ms: number | null) {
    setPlaying(false);
    setTime(ms);
  }
  function toggle() {
    if (time === null || time >= duration) {
      setTime(0);
    }
    setPlaying(!playing);
  }
  function replay() {
    setTime(0);
    setPlaying(true);
  }
  return { playing, replay, seek, time: Math.round(time ?? initial), toggle };
}
