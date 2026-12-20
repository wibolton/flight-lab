import { useEffect, useState } from 'react';
import { useReducedMotion } from './useReducedMotion';

/**
 * A looping clock from 0 to `duration` with a short hold at the end, for explanatory scenes.
 * Runs only while `active`. With reduced motion it starts paused on a representative frame.
 */
export function useLoop(duration: number, active: boolean, rate = 0.7) {
  const reduced = useReducedMotion();
  const [playing, setPlaying] = useState(!reduced);
  const [raw, setRaw] = useState(() => (reduced ? duration * 0.7 : 0));
  const hold = 1.2 * rate;

  useEffect(() => {
    if (!playing || !active) return;
    let frame = 0;
    let last: number | null = null;
    const tick = (now: number) => {
      const dt = last === null ? 0 : Math.min((now - last) / 1000, 0.1);
      last = now;
      setRaw((t) => (t >= duration + hold ? 0 : t + dt * rate));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, active, duration, rate, hold]);

  return {
    time: Math.min(raw, duration),
    playing,
    toggle: () => setPlaying((p) => !p),
    seek: (t: number) => { setPlaying(false); setRaw(t); },
  };
}

export type Loop = ReturnType<typeof useLoop>;
