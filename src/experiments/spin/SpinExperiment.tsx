import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eq } from '../../components/Eq';
import { DataBasis } from '../../components/DataBasis';
import { ExperimentHeader } from '../../components/ExperimentHeader';
import { Lab } from './Lab';
import { DEFAULT_SPIN_B, SPIN_PRESETS, type SpinPreset } from './presets';
import { MassScene, NudgeScene, TurningScene } from './scenes';
import { DEFAULT_SPIN, type SpinState } from './shared';
import { SpinVariables } from './SpinVariables';


const ASSUMPTIONS = [
  'The disc is rigid and spins only about its own axis of symmetry.',
  'Its mass is an even flat plate plus a thin ring at the outer edge. Real discs are curved, with a thick lip.',
  'The spin rate never decays.',
  'The knock is instantaneous and acts about an axis in the plane of the disc.',
  'No air: nothing here changes the flight path computed in Experiment 02.',
];

const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ block: 'start' });

export function SpinExperiment() {
  const [params, setParams] = useState<SpinState>(DEFAULT_SPIN);
  const [b, setB] = useState<SpinState>(DEFAULT_SPIN_B);
  const [compare, setCompare] = useState(false);
  const [applied, setApplied] = useState<SpinPreset | null>(null);
  const [run, setRun] = useState(0);
  const labRef = useRef<HTMLElement>(null);
  const scene = { params, onChange: setParams };

  useEffect(() => {
    if (run) labRef.current?.scrollIntoView({ block: 'start' });
  }, [run]);

  const apply = (preset: SpinPreset) => {
    setParams(preset.a);
    setB(preset.b);
    setCompare(true);
    setApplied(preset);
    setRun((r) => r + 1);
  };

  return (
    <article>
      <ExperimentHeader
        id="spin" number="03" title="The spin"
        lead="Throw a frisbee without spin and it flips. Spin it and it stays level. This is why."
        tex="\mathbf L=I\boldsymbol\omega" caption="Spin carries momentum that is hard to turn."
        before="The air pushed on a disc whose tilt we simply held fixed."
        adds="Angular velocity, moment of inertia and angular momentum: how spin resists a knock."
        missing="Any twist from the air itself, and so any curve."
      />

      <section id="mathematics" aria-labelledby="h-math" className="paper scroll-mt-14 px-5 py-20">
        <div className="mx-auto max-w-7xl">
          <p className="eyebrow text-aqua-deep">The mathematics</p>
          <h2 id="h-math" className="display text-4xl sm:text-5xl">What spin stores</h2>
          <div className="mt-8 space-y-16">
            <SpinVariables {...scene} />
            <TurningScene {...scene} />
            <MassScene {...scene} />
            <NudgeScene {...scene} />
          </div>
          <button type="button" onClick={() => scrollTo('lab')} className="mt-12 border-b border-aqua-deep text-lg text-aqua-deep">
            Now compare two discs ↓
          </button>
        </div>
      </section>

      <section id="lab" ref={labRef} aria-labelledby="h-lab" className="scroll-mt-14 px-5 py-16">
        <div className="mx-auto max-w-7xl">
          <p className="eyebrow text-aqua">Interactive experiment</p>
          <h2 id="h-lab" className="display mb-8 text-4xl sm:text-5xl">Spin a disc</h2>
          <DataBasis items={[
            ['formula', 'Spin, angular momentum, energy and the tilt from a knock.'],
            ['estimate', 'The disc’s mass and size: published estimates, not a disc we weighed.'],
          ]} />
          {applied && (
            <div role="status" className="mb-6 border-l-2 border-amber pl-4">
              <p className="display text-xl">{applied.title}</p>
              <p className="max-w-3xl text-mist">{applied.explain}</p>
            </div>
          )}
          <Lab key={run} {...scene} b={b} setB={setB} compare={compare} setCompare={setCompare} />
        </div>
      </section>

      <section id="try" aria-labelledby="h-try" className="paper scroll-mt-14 px-5 py-20">
        <div className="mx-auto max-w-5xl">
          <p className="eyebrow text-aqua-deep">Suggested experiments</p>
          <h2 id="h-try" className="display mb-8 text-4xl sm:text-5xl">Four things to try</h2>
          <ol className="border-t border-ink/20">
            {SPIN_PRESETS.map((preset, i) => (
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
          <ol className="list-decimal space-y-1 pl-5">{ASSUMPTIONS.map((t) => <li key={t}>{t}</li>)}</ol>
          <div className="prose-lab mt-6">
            <p>
              The rim share and spin rates are illustrative, not measured from any disc. Real air also pushes on a flying disc
              off-centre, a steady twist rather than a single knock. That makes the spin axis creep round, and the throw curve.
            </p>
            <Eq tex="\text{Next: } \boldsymbol\Omega=\frac{\boldsymbol\tau}{L}\ \text{(precession)}" />
            <p><Link to="/wobble" className="border-b border-aqua">Experiment 04</Link> follows that slow turning.</p>
          </div>
          <Link to="/air" className="border-b border-aqua pb-1">← Experiment 02</Link>
        </div>
      </section>
    </article>
  );
}
