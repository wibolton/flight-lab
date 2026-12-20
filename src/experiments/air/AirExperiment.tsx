import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eq } from '../../components/Eq';
import { DataBasis } from '../../components/DataBasis';
import { ExperimentHeader } from '../../components/ExperimentHeader';
import { DEFAULT_THROW, type DiscThrow } from '../../physics/models/discFlight';
import { AirVariables } from './AirVariables';
import { Lab } from './Lab';
import { AIR_PRESETS, DEFAULT_THROW_B, type AirPreset } from './presets';
import { AddForcesScene, WingScene } from './scenesForces';
import { CoefficientScene, WindScene } from './scenesWind';


const ASSUMPTIONS = [
  'The disc keeps the same tilt for the whole flight, as if spinning fast with no torque on it.',
  'No bank: the disc never rolls, so it cannot curve the way a real throw does.',
  'Lift and drag depend only on angle of attack, through two published fits.',
  'The wind is steady and the same at every height.',
  'The disc is a point for its motion; the flight ends when that point reaches flat ground.',
];

const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ block: 'start' });

export function AirExperiment() {
  const [params, setParams] = useState<DiscThrow>(DEFAULT_THROW);
  const [b, setB] = useState<DiscThrow>(DEFAULT_THROW_B);
  const [compare, setCompare] = useState(false);
  const [applied, setApplied] = useState<AirPreset | null>(null);
  const [run, setRun] = useState(0);
  const labRef = useRef<HTMLElement>(null);
  const scene = { params, onChange: setParams };

  useEffect(() => {
    if (run) labRef.current?.scrollIntoView({ block: 'start' });
  }, [run]);

  const apply = (preset: AirPreset) => {
    setParams(preset.a);
    setB(preset.b);
    setCompare(true);
    setApplied(preset);
    setRun((r) => r + 1);
  };

  return (
    <article>
      <ExperimentHeader
        id="air" number="02" title="The air"
        lead="Now it is a disc. Air pushes on it, holding it up and holding it back, and the clean parabola is gone."
        tex="m\mathbf a=m\mathbf g+\mathbf F_L+\mathbf F_D" caption="Gravity, now joined by lift and drag."
        before="A ball with no air: gravity only."
        adds="Lift, drag and wind, from the angle at which the disc meets the air."
        missing="Spin, wobble and banking. The tilt is held fixed, so real throws curve in ways this cannot."
      />

      <section id="mathematics" aria-labelledby="h-math" className="paper scroll-mt-14 px-5 py-20">
        <div className="mx-auto max-w-7xl">
          <p className="eyebrow text-aqua-deep">The mathematics</p>
          <h2 id="h-math" className="display text-4xl sm:text-5xl">What the air does</h2>
          <div className="mt-8 space-y-16">
            <AirVariables {...scene} />
            <AddForcesScene {...scene} />
            <WingScene {...scene} />
            <WindScene {...scene} />
            <CoefficientScene {...scene} />
          </div>
          <button type="button" onClick={() => scrollTo('lab')} className="mt-12 border-b border-aqua-deep text-lg text-aqua-deep">
            Now fly it ↓
          </button>
        </div>
      </section>

      <section id="lab" ref={labRef} aria-labelledby="h-lab" className="scroll-mt-14 px-5 py-16">
        <div className="mx-auto max-w-7xl">
          <p className="eyebrow text-aqua">Interactive experiment</p>
          <h2 id="h-lab" className="display mb-8 text-4xl sm:text-5xl">Fly a disc</h2>
          <DataBasis items={[
            ['formula', 'Lift and drag: two simple published formulas for an ultimate frisbee, not a table of measurements. Experiment 04 uses measurements.'],
            ['formula', 'The flight: stepped forward from those forces.'],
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
          <h2 id="h-try" className="display mb-8 text-4xl sm:text-5xl">Five things to try</h2>
          <ol className="border-t border-ink/20">
            {AIR_PRESETS.map((preset, i) => (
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
              The coefficient fits are least reliable at large angles of attack, which often happen late in a flight as the disc
              drops with its nose still up. Treat that part of a path, and any distance, as indicative rather than a prediction.
            </p>
            <Eq tex="\text{Next: } \boldsymbol\tau=\frac{d\mathbf L}{dt}" />
            <p><Link to="/spin" className="underline">Experiment 03</Link> adds spin. <Link to="/wobble" className="underline">Experiment 04</Link> adds torque, so that the tilt can change.</p>
          </div>
          <Link to="/trajectory" className="border-b border-aqua pb-1">← Experiment 01</Link>
        </div>
      </section>
    </article>
  );
}
