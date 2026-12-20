import { useEffect, useState } from 'react';
import { useReducedMotion } from './useReducedMotion';

/** An ever-increasing clock (seconds) for rotating things. Starts paused under reduced motion. */
export function useSpinClock(active: boolean) {
  const reduced = useReducedMotion();
  const [time, setTime] = useState(0);
  const [wanted, setWanted] = useState<boolean | null>(null);
  const playing = wanted ?? !reduced;

  useEffect(() => {
    if (!playing || !active) return;
    let frame = 0;
    let last: number | null = null;
    const tick = (now: number) => {
      const dt = last === null ? 0 : Math.min(0.1, (now - last) / 1000);
      last = now;
      setTime((t) => t + dt);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, active]);

  return { time, playing, toggle: () => setWanted(!playing) };
}
