import { useMemo, useState } from 'react';
import { Slider } from '../../components/Slider';
import { useInView } from '../../hooks/useInView';
import { useLoop } from '../../hooks/useLoop';
import { DATA_RANGE_DEG, DISCS, type DiscId } from '../../physics/forces/discData';
import { at, simulate, type Coefficients, type Flight, type Sample, type Terms, type Throw } from '../../physics/models/completeFlight';
import { fmt } from '../../utils/format';
import { C, Transport } from '../../visualisations/kit';
import { LineChart } from '../../visualisations/LineChart';
import { Disc3D, pathD, projector, View3D, VIEWS } from '../../visualisations/view3d';
import { withCoefficients } from './presets';
import { bounds, DiscWithForces, ForceKey, Ground, ground } from './shared';

const COLORS = [C.aqua, C.peri];
const RATES = [{ label: 'Real time', rate: 1 }, { label: '4× slower', rate: 0.25 }, { label: '20× slower', rate: 0.05 }];
const TERM_NAMES: [keyof Terms, string][] = [['pitch', 'Pitching moment'], ['roll', 'Rolling moment'], ['damping', 'Damping'], ['spinDown', 'Spin-down']];

const toggle = 'border border-white/20 px-2 py-1 text-sm text-mist aria-pressed:border-aqua aria-pressed:bg-aqua/15 aria-pressed:text-paper';

const side = (m: number) => `${fmt(Math.abs(m), 1)} m ${m >= 0 ? 'right' : 'left'}`;

/** Share of the flight spent outside the angles the measurements cover. */
const outside = (f: Flight, c: Coefficients) => {
  const [low, high] = c === 'fit' ? DATA_RANGE_DEG : DISCS[c].range;
  return f.samples.filter((s) => s.alphaDeg < low || s.alphaDeg > high).length / f.samples.length;
};

const ROWS: [string, (f: Flight, c: Coefficients) => string][] = [
  ['Distance', (f) => `${fmt(f.distance, 1)} m`],
  ['Ends', (f) => side(f.finalSide)],
  ['Time in the air', (f) => `${fmt(f.flightTime, 2)} s`],
  ['Highest point', (f) => `${fmt(f.maxHeight, 1)} m`],
  ['Spin at the end', (f) => `${fmt(f.samples[f.samples.length - 1].spin, 0)} rad/s`],
  ['Time outside measured angles', (f, c) => `${fmt(outside(f, c) * 100, 0)}%`],
];

const CHARTS: [string, string, (s: Sample) => number][] = [
  ['Angle of attack', 'degrees', (s) => s.alphaDeg],
  ['Bank (right edge down)', 'degrees', (s) => s.bankDeg],
  ['Wobble angle', 'degrees', (s) => s.wobbleDeg],
  ['Speed', 'm/s', (s) => Math.hypot(s.velocity.x, s.velocity.y, s.velocity.z)],
];

export function Lab({ a, b, setA, setB }: { a: Throw; b: Throw; setA: (t: Throw) => void; setB: (t: Throw) => void }) {
  const [editing, setEditing] = useState(0);
  const [compare, setCompare] = useState(true);
  const [rate, setRate] = useState(1);
  const flightA = useMemo(() => simulate(a), [a]);
  const flightB = useMemo(() => simulate(b), [b]);
  const throws = compare ? [a, b] : [a];
  const flights = compare ? [flightA, flightB] : [flightA];
  const names = compare ? ['A', 'B'] : ['A'];
  const sel = compare ? editing : 0;
  const t = [a, b][sel];
  const set = [setA, setB][sel];
  const update = (patch: Partial<Throw>) => set({ ...t, ...patch });
  const duration = Math.max(...flights.map((f) => f.flightTime));
  const [viewRef, inView] = useInView<HTMLDivElement>();
  const loop = useLoop(duration, inView, rate);
  const now = flights.map((f) => at(f, loop.time));
  const points = bounds(flights);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[19rem_minmax(0,1fr)]">
      <div className="order-2 space-y-4 lg:order-1">
        <div className="flex flex-wrap gap-2">
          {['Edit A', 'Edit B'].map((label, i) => (compare || i === 0) && (
            <button key={label} type="button" aria-pressed={sel === i} onClick={() => setEditing(i)} className={toggle}>{label}</button>
          ))}
          <button type="button" aria-pressed={compare} onClick={() => setCompare(!compare)} className={toggle}>Compare two</button>
        </div>

        <fieldset className="space-y-2 border-l-2 pl-3" style={{ borderColor: COLORS[sel] }}>
          <legend className="eyebrow">Which disc and measurements to model</legend>
          <p className="text-sm text-mist">The lift, drag and pitching coefficients (how strongly the air pushes on the disc) come from one of these sources. {compare ? `Pick one for ${sel === 0 ? 'A' : 'B'}.` : 'Pick one.'}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" aria-pressed={t.coefficients === 'fit'} onClick={() => set(withCoefficients(t, 'fit'))} className={toggle}>Filmed flights: ultimate frisbee</button>
            {(Object.keys(DISCS) as DiscId[]).map((id) => (
              <button key={id} type="button" aria-pressed={t.coefficients === id} onClick={() => set(withCoefficients(t, id))} className={toggle}>Wind tunnel: {DISCS[id].name}</button>
            ))}
          </div>
        </fieldset>

        <Slider label="Speed" symbol="v₀" unit="m/s" value={t.speed} min={8} max={30} step={0.5} onChange={(speed) => update({ speed })} />
        <Slider label="Launch angle" symbol="θ" unit="°" value={t.launchDeg} min={-5} max={25} step={0.5} onChange={(launchDeg) => update({ launchDeg })} />
        <Slider label="Nose angle" symbol="β" unit="°" value={t.pitchDeg} min={-10} max={25} step={0.5} onChange={(pitchDeg) => update({ pitchDeg })} />
        <Slider label="Bank, right edge down" symbol="φ" unit="°" value={t.rollDeg} min={-45} max={45} step={1} digits={0} onChange={(rollDeg) => update({ rollDeg })} />
        <Slider label="Spin" symbol="ω" unit="rad/s" value={t.spin} min={10} max={130} step={1} digits={0} onChange={(spin) => update({ spin })} />
        <Slider label="Tumbling (wobble)" symbol="ωₜ" unit="rad/s" value={t.wobble} min={0} max={25} step={1} digits={0} onChange={(wobble) => update({ wobble })} />
        <div className="flex gap-2">
          {(['backhand', 'forehand'] as const).map((hand) => (
            <button key={hand} type="button" aria-pressed={t.hand === hand} onClick={() => update({ hand })} className={toggle}>{hand}</button>
          ))}
        </div>
        <details className="space-y-4">
          <summary className="cursor-pointer text-mist">Wind, disc and moments</summary>
          <Slider label="Headwind (negative is behind)" symbol="w_head" unit="m/s" value={t.headwind} min={-8} max={8} step={0.5} onChange={(headwind) => update({ headwind })} />
          <Slider label="Crosswind, towards the right" symbol="w_side" unit="m/s" value={t.crosswind} min={-8} max={8} step={0.5} onChange={(crosswind) => update({ crosswind })} />
          <Slider label="Release height" symbol="z₀" unit="m" value={t.height} min={0.3} max={2.5} step={0.1} onChange={(height) => update({ height })} />
          <Slider label="Mass" symbol="m" unit="g" value={t.mass * 1000} min={120} max={220} step={1} digits={0} onChange={(g) => update({ mass: g / 1000 })} />
          <Slider label="Diameter" symbol="d" unit="cm" value={t.diameter * 100} min={19} max={30} step={0.1} onChange={(cm) => update({ diameter: cm / 100 })} />
          <Slider label="Air density" symbol="ρ" unit="kg/m³" value={t.airDensity} min={0.9} max={1.35} step={0.01} digits={2} onChange={(airDensity) => update({ airDensity })} />
          <div className="flex flex-wrap gap-2">
            {TERM_NAMES.filter(([k]) => k !== 'roll' || t.coefficients === 'fit').map(([k, name]) => (
              <button key={k} type="button" aria-pressed={t.terms[k]} onClick={() => update({ terms: { ...t.terms, [k]: !t.terms[k] } })} className={toggle}>{name}</button>
            ))}
          </div>
        </details>
      </div>

      <div ref={viewRef} className="order-1 min-w-0 lg:order-2">
        <View3D height={400} label={flights.map((f, i) => `Throw ${names[i]} lands ${fmt(f.distance, 1)} metres away, ${side(f.finalSide)}.`).join(' ')}>
          {(camera, width) => {
            const { project } = projector(camera, points, width, 400, 36);
            return (
              <>
                <Ground project={project} points={points} />
                {flights.map((f, i) => (
                  <g key={i} fill="none" stroke={COLORS[i]}>
                    <path d={pathD(project, f.samples.map((s) => ground(s.position)))} strokeOpacity="0.3" strokeWidth="3" />
                    <path d={pathD(project, f.samples.map((s) => s.position))} strokeWidth="2.5" strokeDasharray={i ? '9 5' : undefined} />
                  </g>
                ))}
                {now.map((s, i) => (
                  <DiscWithForces key={i} camera={camera} project={project} sample={s} mass={throws[i].mass} gravity={throws[i].gravity} color={COLORS[i]} forces={i === sel} />
                ))}
              </>
            );
          }}
        </View3D>
        <div className="mt-3 space-y-2">
          <Transport loop={loop} duration={duration} />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-2">
              {RATES.map((r) => <button key={r.label} type="button" aria-pressed={rate === r.rate} onClick={() => setRate(r.rate)} className={toggle}>{r.label}</button>)}
              <button type="button" className={toggle} onClick={() => loop.seek(0)}>Back to release</button>
            </div>
            <ForceKey />
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3">
          {now.map((s, i) => (
            <figure key={i} className="m-0 border-t-2 pt-2" style={{ borderColor: COLORS[i] }}>
              <figcaption className="eyebrow">{names[i]} from behind, riding along</figcaption>
              <svg viewBox="0 0 200 110" className="w-full max-w-xs" role="img" aria-label={`Disc ${names[i]} banked ${fmt(s.bankDeg, 0)} degrees.`}>
                <line x1="10" x2="190" y1="55" y2="55" stroke={C.mist} strokeOpacity="0.4" strokeDasharray="3 4" />
                <Disc3D camera={VIEWS.Behind} cx={100} cy={55} r={75} normal={s.normal} orientation={s.orientation} color={COLORS[i]} />
              </svg>
              <p className="num text-sm text-mist">α {fmt(s.alphaDeg, 1)}° · bank {fmt(s.bankDeg, 1)}° · wobble {fmt(s.wobbleDeg, 1)}°</p>
            </figure>
          ))}
        </div>

        <div className="mt-8 overflow-x-auto">
          <table className="w-full text-left">
            <thead className="eyebrow text-mist">
              <tr><th className="py-2 font-normal">Quantity</th>{names.map((n) => <th key={n} className="py-2 pl-3 text-right font-normal">Throw {n}</th>)}</tr>
            </thead>
            <tbody>
              {ROWS.map(([name, get]) => (
                <tr key={name} className="border-t border-white/10">
                  <th scope="row" className="py-2 pr-3 font-normal text-mist">{name}</th>
                  {flights.map((f, i) => <td key={i} className="num py-2 pl-3 text-right">{get(f, throws[i].coefficients)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {flights.some((f, i) => outside(f, throws[i].coefficients) > 0.1) && (
          <p role="status" className="mt-3 text-sm text-amber">
            More than a tenth of a flight here is at angles of attack outside the measured range (−10° to 30° for the ultimate frisbee, −5° to 15° for the golf discs). The coefficients are guesswork there.
          </p>
        )}

        <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-10 md:grid-cols-2">
          {CHARTS.map(([title, unit, get]) => (
            <LineChart key={title} title={title} xLabel="t" xUnit="s" yUnit={unit} cursor={Math.min(loop.time, duration)}
              series={flights.map((f, i) => ({ name: names[i], color: COLORS[i], dash: i ? '9 5' : undefined, end: f.flightTime, f: (x: number) => get(at(f, x)) }))} />
          ))}
        </div>
      </div>
    </div>
  );
}
