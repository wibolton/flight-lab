import { useCallback, useEffect, useRef, useState } from 'react';
import { useReducedMotion } from './useReducedMotion';

/** A simulation clock running from 0 to `duration` seconds of model time. It advances only while `active`. */
export function usePlayback(duration: number, active: boolean) {
  const reduced = useReducedMotion();
  const [time, setTime] = useState(() => (reduced ? duration : 0));
  const [playing, setPlaying] = useState(!reduced);
  const [speed, setSpeed] = useState(1);
  const last = useRef<number | null>(null);

  useEffect(() => {
    if (!playing || !active) return;
    let frame = 0;
    last.current = null;
    const tick = (now: number) => {
      const dt = last.current === null ? 0 : Math.min((now - last.current) / 1000, 0.1);
      last.current = now;
      setTime((t) => Math.min(t + dt * speed, duration));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, active, speed, duration]);

  useEffect(() => {
    if (playing && time >= duration) setPlaying(false);
  }, [playing, time, duration]);

  const toggle = useCallback(() => {
    if (!playing && time >= duration) setTime(0);
    setPlaying(!playing);
  }, [playing, time, duration]);
  const seek = useCallback((t: number) => { setPlaying(false); setTime(t); }, []);
  const replay = useCallback(() => { setTime(0); setPlaying(true); }, []);

  return { time: Math.min(time, duration), playing, speed, setSpeed, toggle, seek, replay };
}
