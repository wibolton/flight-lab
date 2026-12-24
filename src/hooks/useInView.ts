import { useEffect, useState } from 'react';

/**
 * True once the element has been scrolled properly into view (its top is above the bottom quarter
 * of the screen) and until it leaves, so animations wait for the reader.
 */
export function useInView<T extends Element>() {
  // A callback ref, so an element that mounts later (or remounts) is still watched.
  const [el, ref] = useState<T | null>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    if (!el) return;
    const obs = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin: '0px 0px -25% 0px' });
    obs.observe(el);
    return () => obs.disconnect();
  }, [el]);
  return [ref, inView] as const;
}
