import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { DataBasis } from '../../components/DataBasis';
import { M } from '../../components/Eq';
import { ExperimentHeader } from '../../components/ExperimentHeader';
import { Lab } from './Lab';
import { NumericsVariables } from './NumericsVariables';
import { DEFAULT_A, DEFAULT_B, NUMERICS_PRESETS, type NumericsPreset, type Solver } from './presets';
import { BlowUpScene, HalveScene, LeapScene, WalkScene } from './scenes';


const ASSUMPTIONS = [
  'The reference is not the true answer. It is RK4 with 1 ms steps, which is far closer than what it is compared with at most step sizes here.',
  'Only fixed step sizes are shown. Serious solvers change the step as they go.',
  'The errors here are errors in solving the model, not errors in the model. A perfect solution of wrong forces is still wrong.',
  'The orders 1, 1 and 4 need forces that change smoothly. A sudden stall or bounce would spoil them.',
  'At very small steps, rounding in the computer’s arithmetic eventually stops the error falling.',
  'The disc flight here ignores the ground: every method runs for the same length of time and is compared at its own steps.',
];

/** The chain from a throw to a picture of it, and what each link loses. */
const MODELLING = [
  { stage: 'A real throw', tex: '\\text{air, spin, wind}', lost: 'Everything happens at once, continuously.', here: false },
  { stage: '→ Equations', tex: 'm\\dot{\\mathbf v}=\\mathbf F(\\mathbf v)', lost: 'Lost: whatever the model leaves out. That was the business of Experiments 01 to 04.', here: false },
  { stage: '→ Computer steps', tex: '\\mathbf y_{n+1}=\\mathbf y_n+h\\,\\boldsymbol\\Phi', lost: 'Lost: everything between one step and the next. Too big a step gives a wrong path, or nonsense; tiny steps cost work.', here: true },
];

const scrollTo =(id: string) => document.getElementById(id)?.scrollIntoView({ block: 'start' });

export function NumericsExperiment() {
  const [a, setA] = useState<Solver>(DEFAULT_A);
  const [b, setB] = useState<Solver>(DEFAULT_B);
  const [applied, setApplied] = useState<NumericsPreset | null>(null);
  const [run, setRun] = useState(0);
  const labRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (run) labRef.current?.scrollIntoView({ block: 'start' });
  }, [run]);

  const apply = (preset: NumericsPreset) => {
    setA(preset.a);
    setB(preset.b);
    setApplied(preset);
    setRun((r) => r + 1);
  };

  return (
    <article>
      <ExperimentHeader
        id="numerics" number="05" title="Numerical methods"
        lead="This experiment adds no new physics. It is about how a computer works out the physics we already have, and what can go wrong when it does."
        tex="\mathbf y_{n+1}=\mathbf y_n+h\,\boldsymbol\Phi" caption="One small step, repeated."
        before="Experiments 02 and 04 quietly built their paths from many small straight steps."
        adds="Three ways of stepping, how wrong each one is, and when they fail."
        missing="Nothing new about flight. A perfect solution of wrong equations is still wrong."
      />

      <section id="mathematics" aria-labelledby="h-math" className="paper scroll-mt-14 px-5 py-20">
        <div className="mx-auto max-w-7xl">
          <p className="eyebrow text-aqua-deep">The mathematics</p>
          <h2 id="h-math" className="display text-4xl sm:text-5xl">Solving a step at a time</h2>
          <ol aria-label="From a real throw to a path on screen" className="mt-8 grid gap-6 md:grid-cols-3">
            {MODELLING.map(({ stage, lost, here, tex }) => (
              <li key={stage} className={`border-t-2 pt-3 ${here ? 'border-aqua-deep' : 'border-ink/20'}`}>
                <p className="display text-2xl">{stage}</p>
                <div className="num my-2 h-9 text-ink-soft"><M>{tex}</M></div>
                <p className="text-sm text-ink-soft">{lost}</p>
                {here && <p className="eyebrow mt-2 text-aqua-deep">This experiment</p>}
              </li>
            ))}
          </ol>
          <div className="mt-8 space-y-16">
            <NumericsVariables />
            <WalkScene />
            <LeapScene />
            <HalveScene />
            <BlowUpScene />
          </div>
          <button type="button" onClick={() => scrollTo('lab')} className="mt-12 border-b border-aqua-deep text-lg text-aqua-deep">
            Now race them ↓
          </button>
        </div>
      </section>

      <section id="lab" ref={labRef} aria-labelledby="h-lab" className="scroll-mt-14 px-5 py-16">
        <div className="mx-auto max-w-7xl">
          <p className="eyebrow text-aqua">Interactive experiment</p>
          <h2 id="h-lab" className="display mb-2 text-4xl sm:text-5xl">Race the methods</h2>
          <DataBasis items={[
            ['formula', 'The three stepping rules, and the lift and drag formulas of Experiment 02 that they are solving.'],
            ['estimate', 'Every error is measured from a very fine stepped solution, not from an exact answer.'],
          ]} />
          {applied && (
            <div role="status" className="mb-6 border-l-2 border-amber pl-4">
              <p className="display text-xl">{applied.title}</p>
              <p className="max-w-3xl text-mist">{applied.explain}</p>
            </div>
          )}
          <Lab key={run} a={a} b={b} setA={setA} setB={setB} />
        </div>
      </section>

      <section id="try" aria-labelledby="h-try" className="paper scroll-mt-14 px-5 py-20">
        <div className="mx-auto max-w-5xl">
          <p className="eyebrow text-aqua-deep">Suggested experiments</p>
          <h2 id="h-try" className="display mb-8 text-4xl sm:text-5xl">Five things to try</h2>
          <ol className="border-t border-ink/20">
            {NUMERICS_PRESETS.map((preset, i) => (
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
          <ol className="mb-6 list-decimal space-y-1 pl-5">{ASSUMPTIONS.map((t) => <li key={t}>{t}</li>)}</ol>
          <div className="flex justify-between gap-4">
            <Link to="/wobble" className="border-b border-aqua pb-1">← Experiment 04</Link>
            <Link to="/complete" className="border-b border-aqua pb-1">Experiment 06 →</Link>
          </div>
        </div>
      </section>
    </article>
  );
}
