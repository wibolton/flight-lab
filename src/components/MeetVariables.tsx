/** "Meet the variables": pick a symbol, or let the tour run, and see it light up on a diagram. */
import { useEffect, useState, type ReactNode } from 'react';
import { useInView } from '../hooks/useInView';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useWidth } from '../hooks/useWidth';
import { M } from './Eq';

export interface Variable {
  key: string;
  tex: string;
  meaning: string;
  value: string;
  unit: string;
  /** Where the number comes from. */
  source: 'you set it' | 'calculated' | 'published estimate' | 'illustrative' | 'standard value' | 'assumed' | 'from the study' | 'uses estimated drag';
}

interface Props {
  intro: string;
  variables: Variable[];
  label: string; // accessible name of the diagram
  height: number;
  /** Draws the diagram; `o` gives the opacity of an element belonging to the listed symbols. */
  draw: (width: number, o: (...keys: string[]) => number, selected: string | null) => ReactNode;
  controls?: ReactNode;
}

export function MeetVariables({ intro, variables, label, height, draw, controls }: Props) {
  const [viewRef, inView] = useInView<HTMLDivElement>();
  const [ref, width] = useWidth<HTMLDivElement>(700);
  const reduced = useReducedMotion();
  const [selected, setSelected] = useState<string | null>(null);
  const [touring, setTouring] = useState(!reduced);

  useEffect(() => {
    if (!touring || !inView) return;
    const id = setInterval(() => {
      setSelected((k) => variables[(variables.findIndex((v) => v.key === k) + 1) % variables.length].key);
    }, 2800);
    return () => clearInterval(id);
  }, [touring, inView, variables.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const o = (...keys: string[]) => (selected === null || keys.includes(selected) ? 1 : 0.14);
  const current = variables.find((v) => v.key === selected);

  return (
    <section ref={viewRef} aria-label="The new variables, drawn" className="grid grid-cols-[minmax(0,1fr)] content-start gap-x-10 gap-y-4 border-t border-ink/20 pt-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
      <div>
        <p className="num text-sm text-aqua-deep">0</p>
        <h3 className="display mt-1 text-3xl">Meet the new variables</h3>
        <p className="mt-3 text-lg leading-relaxed text-ink-soft">{intro}</p>
        <ul className="mt-4 grid grid-cols-3 gap-1 sm:grid-cols-5 lg:grid-cols-3">
          {variables.map((v) => (
            <li key={v.key}>
              <button type="button" aria-pressed={selected === v.key} aria-label={`${v.meaning}, ${v.value} ${v.unit}`}
                onClick={() => { setTouring(false); setSelected(selected === v.key ? null : v.key); }}
                className={`h-full w-full border px-2 py-1 text-left ${selected === v.key ? 'border-ink bg-ink text-paper' : 'border-ink/20 hover:border-ink'}`}>
                <M>{v.tex}</M>
                <span className="num block truncate text-xs opacity-80">{v.value} {v.unit}</span>
              </button>
            </li>
          ))}
        </ul>
        <button type="button" className="mt-3 border-b border-aqua-deep text-aqua-deep"
          onClick={() => { if (touring) setTouring(false); else { setSelected(variables[0].key); setTouring(true); } }}>
          {touring ? 'Stop the tour' : 'Play the tour'}
        </button>
      </div>

      <div className="min-w-0 self-start bg-midnight p-3 text-paper sm:p-5">
        <p className="min-h-20 text-mist" aria-live={touring ? 'off' : 'polite'}>
          {current
            ? <><span className="text-paper"><M>{current.tex}</M></span> — {current.meaning} <span className="eyebrow ml-1 whitespace-nowrap text-aqua">{current.source}</span></>
            : 'Choose a symbol to light it up.'}
        </p>
        <div ref={ref} className="w-full overflow-hidden">
          <svg width={width} height={height} role="img" aria-label={label}>{draw(width, o, selected)}</svg>
        </div>
        {controls && <div className="mt-3 space-y-3">{controls}</div>}
      </div>
    </section>
  );
}
