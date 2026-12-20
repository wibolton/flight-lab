import { useLayoutEffect, useRef, useState } from 'react';

/** Measured width of an element, so SVG is drawn at true pixel size and labels stay legible. */
export function useWidth<T extends HTMLElement>(fallback = 800) {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(fallback);
  useLayoutEffect(() => {
    if (!ref.current) return;
    setWidth(Math.max(260, Math.floor(ref.current.clientWidth))); // before first paint
    const obs = new ResizeObserver(([e]) => setWidth(Math.max(260, Math.floor(e.contentRect.width))));
    obs.observe(ref.current);
    return () => obs.disconnect();
  }, []);
  return [ref, width] as const;
}
