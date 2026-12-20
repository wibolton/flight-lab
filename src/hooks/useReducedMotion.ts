import { useEffect, useState } from 'react';

const query = '(prefers-reduced-motion: reduce)';
const read = () => typeof window !== 'undefined' && window.matchMedia(query).matches;

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(read);
  useEffect(() => {
    const m = window.matchMedia(query);
    const on = () => setReduced(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return reduced;
}
