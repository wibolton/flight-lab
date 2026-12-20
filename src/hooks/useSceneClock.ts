import { useEffect, useState } from 'react';
import { useInView } from './useInView';
import { useReducedMotion } from './useReducedMotion';

/**
 * An open-ended clock in seconds for an animated diagram. It runs only while the diagram is on screen.
 * With reduced motion it starts paused at `still`, a representative moment.
 */
export function useSceneClock(still = 0) {
  const [ref, inView] = useInView<HTMLDivElement>();
  const reduced = useReducedMotion();
  const [playing, setPlaying] = useState(!reduced);
  const [time, setTime] = useState(reduced ? still : 0);

  useEffect(() => {
    if (!playing || !inView) return;
    let frame = 0;
    let last: number | null = null;
    const tick = (now: number) => {
      const dt = last === null ? 0 : Math.min((now - last) / 1000, 0.1);
      last = now;
      setTime((t) => t + dt);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, inView]);

  return { ref, inView, time, playing, toggle: () => setPlaying((p) => !p) };
}

export type SceneClock = ReturnType<typeof useSceneClock>;
