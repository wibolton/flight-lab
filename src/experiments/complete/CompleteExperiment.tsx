import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { DataBasis } from '../../components/DataBasis';
import { ExperimentHeader } from '../../components/ExperimentHeader';
import { DEFAULT_COMPLETE, simulate, type Throw } from '../../physics/models/completeFlight';
import { fmt } from '../../utils/format';
import { CompleteVariables } from './CompleteVariables';
import { Lab } from './Lab';
import { COMPLETE_PRESETS, type CompletePreset } from './presets';
import { QuaternionScene, TwistsScene, WobbleScene } from './scenes';


const ASSUMPTIONS = [
  'There is no fluid dynamics here. The air is a handful of measured coefficients, and the model knows nothing they do not.',
  'The disc is rigid and symmetrical about its axis.',
  'Coefficients depend only on angle of attack. Real ones also change with speed and spin.',
  'The sideways (Magnus) force on a spinning disc is left out, as in Hummel’s model.',
  'The coefficients were measured or fitted for angles from about −10° to 30° (−5° to 15° for the golf discs). Outside that they are guesswork.',
  'The wind-tunnel discs have no rolling moment, and their damping and spin-down are borrowed from the frisbee fit. So is the golf discs’ distribution of mass.',
  'The wind is steady and the same at every height. There are no gusts, and the flight ends at the ground with no bounce or skip.',
];

const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ block: 'start' });

export function CompleteExperiment() {
  const [a, setA] = useState<Throw>(DEFAULT_COMPLETE);
  const [b, setB] = useState<Throw>({ ...DEFAULT_COMPLETE, wobble: 15 });
  const [applied, setApplied] = useState<CompletePreset | null>(null);
  const [run, setRun] = useState(0);
  const labRef = useRef<HTMLElement>(null);
  const [example] = useState(() => simulate({ ...DEFAULT_COMPLETE, coefficients: 'ultrastar' }));

  useEffect(() => {
    if (run) labRef.current?.scrollIntoView({ block: 'start' });
  }, [run]);

  const apply = (preset: CompletePreset) => {
    setA(preset.a);
    setB(preset.b);
    setApplied(preset);
    setRun((r) => r + 1);
  };

  return (
    <article>
      <ExperimentHeader
        id="complete" number="06" title="The complete model"
        lead="Every piece at once: a spinning, wobbling disc moving through the air in three dimensions. Most of it you have met already."
        tex="m\dot{\mathbf v}=\mathbf F,\qquad \dot{\mathbf L}=\boldsymbol\tau" caption="Move and turn, together."
        before={<>Gravity (<Link to="/trajectory" className="underline">01</Link>), lift and drag (<Link to="/air" className="underline">02</Link>), spin (<Link to="/spin" className="underline">03</Link>), pitching and wobble (<Link to="/wobble" className="underline">04</Link>) and stepping (<Link to="/numerics" className="underline">05</Link>).</>}
        adds="Three more torques, wobble that happens during the flight, and coefficients fitted to filmed throws."
        missing="The air itself. There is no fluid dynamics, only measured coefficients."
      />

      <section id="mathematics" aria-labelledby="h-math" className="paper scroll-mt-14 px-5 py-20">
        <div className="mx-auto max-w-7xl">
          <p className="eyebrow text-aqua-deep">The mathematics</p>
          <h2 id="h-math" className="display text-4xl sm:text-5xl">What is new</h2>
          <div className="mt-8 space-y-16">
            <CompleteVariables />
            <TwistsScene />
            <WobbleScene />
          </div>
          <details className="mt-12 border-t border-ink/20 pt-6">
            <summary className="eyebrow cursor-pointer text-aqua-deep">Behind the scenes: how the computer records the tilt</summary>
            <div className="mt-6"><QuaternionScene /></div>
          </details>
          <button type="button" onClick={() => scrollTo('lab')} className="mt-12 border-b border-aqua-deep text-lg text-aqua-deep">
            Now fly it ↓
          </button>
        </div>
      </section>

      <section id="lab" ref={labRef} aria-labelledby="h-lab" className="scroll-mt-14 px-5 py-16">
        <div className="mx-auto max-w-7xl">
          <p className="eyebrow text-aqua">Interactive experiment</p>
          <h2 id="h-lab" className="display mb-2 text-4xl sm:text-5xl">The flight laboratory</h2>
          <DataBasis items={[
            ['formula', 'Newton’s and Euler’s equations of motion, stepped with RK4 every 2 ms.'],
            ['measured', '“Filmed flights” coefficients: fitted by Hummel to high-speed video of an ultimate frisbee. “Wind tunnel” lift, drag and pitching tables: Potts and Crowther, and Kamaruddin and colleagues.'],
            ['estimate', 'Golf discs: putter and mid-range drag, and the damping and spin-down of every wind-tunnel disc.'],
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
          <h2 id="h-try" className="display mb-8 text-4xl sm:text-5xl">Six things to try</h2>
          <ol className="border-t border-ink/20">
            {COMPLETE_PRESETS.map((preset, i) => (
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

      <section id="check" aria-labelledby="h-check" className="scroll-mt-14 px-5 py-20">
        <div className="mx-auto max-w-3xl">
          <p className="eyebrow text-aqua">Validation</p>
          <h2 id="h-check" className="display mb-6 text-4xl sm:text-5xl">How we checked it</h2>
          <table className="w-full text-left">
            <thead className="eyebrow text-mist">
              <tr><th className="py-2 font-normal">Hummel’s thesis</th><th className="py-2 pl-3 font-normal">She reports</th><th className="py-2 pl-3 font-normal">This model</th></tr>
            </thead>
            <tbody className="align-top">
              <tr className="border-t border-white/10"><th scope="row" className="py-2 pr-3 font-normal text-mist">Example throw, distance</th><td className="py-2 pl-3">25 m</td><td className="num py-2 pl-3">{fmt(example.distance, 1)} m</td></tr>
              <tr className="border-t border-white/10"><th scope="row" className="py-2 pr-3 font-normal text-mist">Example throw, highest point</th><td className="py-2 pl-3">2.55 m</td><td className="num py-2 pl-3">{fmt(example.maxHeight, 2)} m</td></tr>
              <tr className="border-t border-white/10"><th scope="row" className="py-2 pr-3 font-normal text-mist">Filmed flight f2302, length</th><td className="py-2 pl-3">15 m</td><td className="num py-2 pl-3">about 14 m</td></tr>
              <tr className="border-t border-white/10"><th scope="row" className="py-2 pr-3 font-normal text-mist">The same flight, final angle of attack</th><td className="py-2 pl-3">0.11 rad</td><td className="num py-2 pl-3">0.17 rad</td></tr>
            </tbody>
          </table>
          <p className="mt-4 text-mist">
            The last line does not match. Run from the same start, our equations and a copy of her program agree with each other to within a tenth of a millimetre, so we do not know where her figure comes from.
            The example throw matches with the wind-tunnel tables, which here carry no rolling moment.
          </p>
        </div>
      </section>

      <section id="limits" aria-labelledby="h-limits" className="scroll-mt-14 px-5 pb-20">
        <div className="mx-auto max-w-3xl">
          <p className="eyebrow text-amber">Model limitations</p>
          <h2 id="h-limits" className="display mb-6 text-4xl sm:text-5xl">Where this breaks down</h2>
          <ol className="mb-6 list-decimal space-y-1 pl-5">{ASSUMPTIONS.map((t) => <li key={t}>{t}</li>)}</ol>
          <Link to="/numerics" className="border-b border-aqua pb-1">← Experiment 05</Link>
        </div>
      </section>
    </article>
  );
}
