import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { M } from '../../components/Eq';
import { DataBasis } from '../../components/DataBasis';
import { ExperimentHeader } from '../../components/ExperimentHeader';
import { Lab } from './Lab';
import { LongestThrow } from './LongestThrow';
import { DEFAULT_A, DEFAULT_B, PRESETS, type Preset } from './presets';
import { Theory } from './Theory';


const ASSUMPTIONS = [
  'The object is a point particle: no size, orientation or spin.',
  'Gravity is uniform and points straight down.',
  'There is no air: no drag, lift or wind.',
  'The ground is flat and level, and the flight ends at first contact.',
  'The Earth’s rotation and curvature are negligible over the length of the throw.',
];

const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ block: 'start' });

export function TrajectoryExperiment() {
  const [a, setA] = useState(DEFAULT_A);
  const [b, setB] = useState(DEFAULT_B);
  const [compare, setCompare] = useState(false);
  const [applied, setApplied] = useState<Preset | null>(null);
  const [run, setRun] = useState(0); // remounts the lab so a preset replays from t = 0
  const labRef = useRef<HTMLElement>(null);
  const [showWorking, setShowWorking] = useState(false);

  // Scroll only after the preset has rendered: it changes the live equations above the lab.
  useEffect(() => {
    if (run) labRef.current?.scrollIntoView({ block: 'start' });
  }, [run]);

  const apply = (preset: Preset) => {
    setA(preset.a);
    setB(preset.b);
    setCompare(true);
    setApplied(preset);
    setRun((r) => r + 1);
    setShowWorking(false);
  };

  return (
    <article>
      <ExperimentHeader
        id="trajectory" number="01" title="The trajectory"
        lead="Throw a ball. It rises, slows, turns over and falls, tracing an arch that Galileo showed to be a parabola when air resistance can be neglected."
        tex="\mathbf a=\mathbf g" caption="The entire model, in one line."
        before="Nothing yet. This is the starting point."
        adds="Position, velocity and gravity, solved exactly with calculus."
        missing="The air, and everything about the disc itself."
        notice={(
          <div role="note" className="mt-6 max-w-3xl border-l-4 border-amber bg-amber/10 px-5 py-4">
            <p className="display text-2xl text-amber">This is not how a frisbee flies.</p>
            <p className="mt-1">
              Experiment 01 models a small, dense object, like a ball, with no air at all. It has no lift, drag, spin or tilt,
              so none of its numbers apply to a flying disc. It is the baseline that later experiments build on.
            </p>
          </div>
        )}
      />

      <section id="mathematics" aria-labelledby="h-math" className="paper scroll-mt-14 px-5 py-20">
        <div className="mx-auto max-w-7xl">
          <p className="eyebrow text-aqua-deep">The mathematics</p>
          <h2 id="h-math" className="display text-4xl sm:text-5xl">See it happen</h2>
          <p className="mt-3 max-w-2xl text-lg text-ink-soft">
            From a force to a curve, one picture at a time. All the scenes share one throw: change it anywhere and they all follow.
          </p>
          <Theory params={a} onChange={setA} />
          <button type="button" onClick={() => scrollTo('lab')} className="mt-12 border-b border-aqua-deep text-lg text-aqua-deep">
            Now test it in the experiment ↓
          </button>
        </div>
      </section>

      <section id="lab" ref={labRef} aria-labelledby="h-lab" className="scroll-mt-14 px-5 py-16">
        <div className="mx-auto max-w-7xl">
          <p className="eyebrow text-aqua">Interactive experiment</p>
          <h2 id="h-lab" className="display mb-8 text-4xl sm:text-5xl">Throw a ball, without air</h2>
          <DataBasis items={[
            ['formula', 'The whole flight: exact equations for a ball under gravity, with no air.'],
            ['measured', 'Only the strength of gravity on each world.'],
          ]} />
          {applied && (
            <div role="status" className="mb-6 border-l-2 border-amber pl-4">
              <p className="display text-xl">{applied.title}</p>
              <p className="max-w-3xl text-mist">{applied.explain}</p>
              {applied.showsWorking && (
                <button type="button" aria-expanded={showWorking} onClick={() => setShowWorking((s) => !s)}
                  className="mt-3 border border-aqua px-4 py-2 text-aqua hover:bg-aqua hover:text-midnight">
                  {showWorking ? 'Hide the maths' : 'Show how we found the best angle'}
                </button>
              )}
            </div>
          )}
          {applied?.showsWorking && showWorking && <div className="mb-10"><LongestThrow params={a} /></div>}
          <Lab key={run} a={a} b={b} compare={compare} setA={setA} setB={setB} setCompare={setCompare} />
        </div>
      </section>

      <section id="try" aria-labelledby="h-try" className="paper scroll-mt-14 px-5 py-20">
        <div className="mx-auto max-w-5xl">
          <p className="eyebrow text-aqua-deep">Suggested experiments</p>
          <h2 id="h-try" className="display mb-8 text-4xl sm:text-5xl">Four things to try</h2>
          <ol className="border-t border-ink/20">
            {PRESETS.map((preset, i) => (
              <li key={preset.title} className="grid gap-3 border-b border-ink/20 py-6 sm:grid-cols-[3rem_1fr_auto] sm:items-center">
                <span className="num text-ink-soft">{i + 1}</span>
                <div>
                  <h3 className="display text-2xl">{preset.title}</h3>
                  <p className="text-ink-soft">{preset.prompt}</p>
                </div>
                <button type="button" onClick={() => apply(preset)} className="justify-self-start border border-ink/40 px-4 py-2 hover:bg-ink hover:text-paper">
                  Set it up
                </button>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="limits" aria-labelledby="h-limits" className="scroll-mt-14 px-5 py-20">
        <div className="mx-auto max-w-3xl">
          <p className="eyebrow text-amber">Model limitations</p>
          <h2 id="h-limits" className="display mb-6 text-4xl sm:text-5xl">Where this breaks down</h2>
          <h3 className="eyebrow mb-3 text-mist">What the model assumes</h3>
          <ol className="mb-8 list-decimal space-y-1 pl-5">{ASSUMPTIONS.map((t) => <li key={t}>{t}</li>)}</ol>
          <div className="prose-lab">
            <p>
              For a dense, compact object thrown slowly, this model is a good approximation. For a flying disc it is badly wrong.
              A disc is light and broad, so aerodynamic forces can be comparable with its weight. Lift can hold it up far longer
              than the parabola allows, drag steadily removes speed, and spin and tilt make it curve sideways, something this
              planar model cannot do at all.
            </p>
            <p>Do not read the ranges above as predictions of frisbee throws. They are the baseline against which the air will be measured.</p>
            <p>
              <strong>Next, <Link to="/air" className="underline">Experiment 02</Link>:</strong> add <M>{'\\mathbf F_D'}</M> and <M>{'\\mathbf F_L'}</M>, both
              growing with the square of the speed relative to the air. The equations then couple <M>x</M> and <M>z</M>, and the
              tidy closed-form solution disappears.
            </p>
          </div>
          <Link to="/" className="border-b border-aqua pb-1">← All experiments</Link>
        </div>
      </section>
    </article>
  );
}
