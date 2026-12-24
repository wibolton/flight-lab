/** "Meet the variables": pick a symbol, or let the tour run, and see it light up on a diagram. */
import { useEffect, useState, type ReactNode } from 'react';
import type { SceneClock } from '../hooks/useSceneClock';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useWidth } from '../hooks/useWidth';
import { C, Grab } from '../visualisations/kit';
import { M } from './Eq';
import { Slider } from './Slider';

export interface Variable {
  key: string;
  /** What it is, in a word or two. */
  name: string;
  tex: string;
  meaning: string;
  value: string;
  unit: string;
  /** Where the number comes from. */
  source: 'you set it' | 'calculated' | 'published estimate' | 'illustrative' | 'standard value' | 'assumed' | 'from the study' | 'uses estimated drag';
}

/** A slider that says in plain words what it changes, and lights that up in the picture. */
export interface Control {
  label: string;
  symbol: string;
  explain: string;
  /** The symbols to light up while this is being changed. */
  lights: string[];
  unit: string;
  value: number;
  min: number;
  max: number;
  step: number;
  digits?: number;
  onChange: (v: number) => void;
  /** For things that hold still in the picture: where to grab, and what value a pointer there means. */
  grab?: (width: number) => { x: number; y: number; valueAt: (p: { x: number; y: number }) => number };
}

interface Props {
  sliders: Control[];
  intro: string;
  variables: Variable[];
  label: string; // accessible name of the diagram
  height: number;
  /** Draws the diagram; `o` gives the opacity of an element belonging to the listed symbols. */
  draw: (width: number, o: (...keys: string[]) => number, selected: string | null) => ReactNode;
  controls?: ReactNode;
  /** Drives the animation; its ref tells it when the diagram is on screen. */
  clock: SceneClock;
}

export function MeetVariables({ intro, variables, label, height, draw, controls, sliders, clock }: Props) {
  const { ref: viewRef, inView } = clock;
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

  const [changing, setChanging] = useState<string | null>(null);
  const active = sliders.find((c) => c.label === changing);
  const lit = active?.lights ?? (selected === null ? null : [selected]);
  const o = (...keys: string[]) => (lit === null || keys.some((k) => lit.includes(k)) ? 1 : 0.14);
  const touch = (label: string) => { setTouring(false); setSelected(null); setChanging(label); };
  const current = variables.find((v) => v.key === selected);

  return (
    <section aria-label="The new variables, drawn" className="grid grid-cols-[minmax(0,1fr)] content-start gap-x-10 gap-y-4 border-t border-ink/20 pt-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
      <div>
        <p className="num text-sm text-aqua-deep">0</p>
        <h3 className="display mt-1 text-3xl">Meet the new variables</h3>
        <p className="mt-3 text-lg leading-relaxed text-ink-soft">{intro}</p>
        <ul className="mt-4 grid grid-cols-3 gap-1 sm:grid-cols-5 lg:grid-cols-3">
          {variables.map((v) => (
            <li key={v.key}>
              <button type="button" aria-pressed={selected === v.key} aria-label={`${v.name}: ${v.meaning}, ${v.value} ${v.unit}`}
                onClick={() => { setTouring(false); setChanging(null); setSelected(selected === v.key ? null : v.key); }}
                className={`h-full w-full border px-2 py-1 text-left ${selected === v.key ? 'border-ink bg-ink text-paper' : 'border-ink/20 hover:border-ink'}`}>
                <M>{v.tex}</M>
                <span className="block text-sm leading-tight">{v.name}</span>
                <span className="num block text-xs opacity-80">{v.value} {v.unit}</span>
              </button>
            </li>
          ))}
        </ul>
        <button type="button" className="mt-3 border-b border-aqua-deep text-aqua-deep"
          onClick={() => { if (touring) setTouring(false); else { setChanging(null); setSelected(variables[0].key); setTouring(true); } }}>
          {touring ? 'Stop the tour' : 'Play the tour'}
        </button>
      </div>

      <div ref={viewRef} className="min-w-0 self-start bg-midnight p-3 text-paper sm:p-5">
        <p className="min-h-20 text-mist" aria-live={touring ? 'off' : 'polite'}>
          {active
            ? <><span className="text-paper">You are changing: {active.label.toLowerCase()}.</span> {active.explain}</>
            : current
            ? <><span className="text-paper"><M>{current.tex}</M></span> — {current.meaning} <span className="eyebrow ml-1 whitespace-nowrap text-aqua">{current.source}</span></>
            : 'Choose a symbol to light it up, or move a slider to see what it changes.'}
        </p>
        <div ref={ref} className="w-full overflow-hidden">
          <svg width={width} height={height} role="group" aria-label={label} className="select-none [&_g]:transition-opacity [&_g]:duration-300"
            onPointerDown={() => { setTouring(false); setSelected(null); setChanging(null); }}>{draw(width, o, selected)}
            {sliders.map((c) => {
              if (!c.grab) return null;
              const g = c.grab(width);
              return (
                <Grab key={c.label} x={g.x} y={g.y} label={`Drag to change: ${c.label.toLowerCase()}`} onGrab={() => touch(c.label)}
                  onDrag={(p) => c.onChange(Math.min(c.max, Math.max(c.min, Math.round(g.valueAt(p) / c.step) * c.step)))} />
              );
            })}
          </svg>
        </div>
        {sliders.some((c) => c.grab) && <p className="mt-2 text-sm text-mist">Drag the amber points in the picture, or use the sliders.</p>}
        <div className="mt-3 grid gap-x-6 gap-y-3 sm:grid-cols-2">
          {sliders.map(({ lights: _, explain: __, ...c }) => (
            <div key={c.label} onPointerDown={() => touch(c.label)} onFocus={() => touch(c.label)}>
              <Slider {...c} color={C.aqua} onChange={(v) => { touch(c.label); c.onChange(v); }} />
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
          <button type="button" onClick={clock.toggle} className="w-20 border border-white/25 py-1 text-paper hover:border-aqua">{clock.playing ? 'Pause' : 'Play'}</button>
        </div>
        {controls && <div className="mt-3 space-y-3">{controls}</div>}
      </div>
    </section>
  );
}
