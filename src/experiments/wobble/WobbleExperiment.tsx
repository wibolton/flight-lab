import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { DataBasis } from '../../components/DataBasis';
import { ExperimentHeader } from '../../components/ExperimentHeader';
import { DEFAULT_SPIN_THROW, type SpinThrow } from '../../physics/models/spinFlight';
import { Coefficients } from './Coefficients';
import { Lab } from './Lab';
import { DEFAULT_SPIN_THROW_B, WOBBLE_PRESETS, type WobblePreset } from './presets';
import { OffCentreScene, PrecessionScene, WobbleScene } from './scenes';
import { DEFAULT_TWIST, type TwistState } from './shared';
import { WobbleVariables } from './WobbleVariables';


const ASSUMPTIONS = [
  'The spin is so fast that angular momentum stays along the disc’s axis. Wobble is left out of the flight.',
  'Only the pitching moment turns the disc. The smaller rolling moment and the damping moments are ignored.',
  'The spin rate never decays.',
  'Lift, drag and twist depend only on angle of attack, not on spin or speed. Each disc shape has its own measured values.',
  'The wind-tunnel points cover −10° to 30° for the ultimate frisbee and −5° to 15° for the disc golf discs. Beyond that they are held constant, which is not real stall behaviour.',
  'The putter’s and mid-range’s drag is estimated, not measured, so treat their distances as rough.',
  'Disc golf inertias are scaled from the ultimate frisbee’s. A real driver carries more mass in its rim, so would turn more slowly.',
  'Lift and drag here come from wind-tunnel tables, not the two formulas of Experiment 02, so the same throw can give quite different distances: a gentle 14 m/s throw goes about 26 m with the table and 18 m with the formulas, whose lift rises only about half as fast with angle.',
  'Still air, rigid disc, flat ground.',
];

const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ block: 'start' });

export function WobbleExperiment() {
  const [params, setParams] = useState<TwistState>(DEFAULT_TWIST);
  const [a, setA] = useState<SpinThrow>(DEFAULT_SPIN_THROW);
  const [b, setB] = useState<SpinThrow>(DEFAULT_SPIN_THROW_B);
  const [compare, setCompare] = useState(false);
  const [applied, setApplied] = useState<WobblePreset | null>(null);
  const [run, setRun] = useState(0);
  const labRef = useRef<HTMLElement>(null);
  const scene = { params, onChange: setParams };

  useEffect(() => {
    if (run) labRef.current?.scrollIntoView({ block: 'start' });
  }, [run]);

  const apply = (preset: WobblePreset) => {
    setA(preset.a);
    setB(preset.b);
    setCompare(true);
    setApplied(preset);
    setRun((r) => r + 1);
  };

  return (
    <article>
      <ExperimentHeader
        id="wobble" number="04" title="The wobble"
        lead="A frisbee rarely flies straight. It drifts one way, then leans back the other. This is the air twisting a spinning disc."
        tex="\Omega=\frac{\tau}{I_s\,\omega}" caption="A twist slowly rolls a spinning disc."
        before="Spin resisted a single knock."
        adds="The air knocking continuously: the pitching torque, the roll it causes, and wobble."
        missing="Wobble during flight, rolling torque, damping and spin-down."
      />

      <section id="mathematics" aria-labelledby="h-math" className="paper scroll-mt-14 px-5 py-20">
        <div className="mx-auto max-w-7xl">
          <p className="eyebrow text-aqua-deep">The mathematics</p>
          <h2 id="h-math" className="display text-4xl sm:text-5xl">Why a disc curves</h2>
          <div className="mt-8 space-y-16">
            <WobbleVariables {...scene} />
            <OffCentreScene {...scene} />
            <PrecessionScene {...scene} />
            <WobbleScene />
          </div>
          <button type="button" onClick={() => scrollTo('lab')} className="mt-12 border-b border-aqua-deep text-lg text-aqua-deep">
            Now throw it ↓
          </button>
        </div>
      </section>

      <section id="lab" ref={labRef} aria-labelledby="h-lab" className="scroll-mt-14 px-5 py-16">
        <div className="mx-auto max-w-7xl">
          <p className="eyebrow text-aqua">Interactive experiment</p>
          <h2 id="h-lab" className="display mb-2 text-4xl sm:text-5xl">Throw a curve</h2>
          <DataBasis items={[
            ['measured', 'Lift, drag and twist of the ultimate frisbee and disc golf driver, from wind tunnels. Twist and lift-to-drag ratio of the putter and mid-range.'],
            ['estimate', 'Drag of the putter and mid-range, and the inertia of all three disc golf discs.'],
            ['formula', 'How those forces move and turn the disc.'],
          ]} />
          <p className="mb-8 max-w-2xl text-mist">Right-handed thrower. The disc starts as a 175 g Discraft UltraStar; its mass and diameter are yours to change.</p>
          {applied && (
            <div role="status" className="mb-6 border-l-2 border-amber pl-4">
              <p className="display text-xl">{applied.title}</p>
              <p className="max-w-3xl text-mist">{applied.explain}</p>
            </div>
          )}
          <Lab key={run} a={a} b={b} setA={setA} setB={setB} compare={compare} setCompare={setCompare} />
          <Coefficients />
        </div>
      </section>

      <section id="try" aria-labelledby="h-try" className="paper scroll-mt-14 px-5 py-20">
        <div className="mx-auto max-w-5xl">
          <p className="eyebrow text-aqua-deep">Suggested experiments</p>
          <h2 id="h-try" className="display mb-8 text-4xl sm:text-5xl">Six things to try</h2>
          <ol className="border-t border-ink/20">
            {WOBBLE_PRESETS.map((preset, i) => (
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
          <p className="prose-lab mt-6">
            As a check, the default throw (14 m/s, 11° nose, about 50 rad/s) goes roughly as far, as high and as long as the example
            throw simulated in Hummel’s thesis with a fuller model, though it turns back less at the end. That is agreement with another
            simulation, not with a filmed flight.
          </p>
          <div className="flex justify-between gap-4">
            <Link to="/spin" className="border-b border-aqua pb-1">← Experiment 03</Link>
            <Link to="/numerics" className="border-b border-aqua pb-1">Experiment 05 →</Link>
          </div>
        </div>
      </section>
    </article>
  );
}
