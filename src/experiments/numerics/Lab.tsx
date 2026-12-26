import { useMemo, useState } from 'react';
import { Slider } from '../../components/Slider';
import { useWidth } from '../../hooks/useWidth';
import { DEFAULT_THROW, simulateDisc, type DiscThrow } from '../../physics/models/discFlight';
import { METHOD_INFO, METHODS, positionAt, referenceDisc, solveDisc } from '../../physics/models/numerics';
import { magnitude, sub } from '../../physics/vector';
import { fmt } from '../../utils/format';
import { C } from '../../visualisations/kit';
import { LineChart } from '../../visualisations/LineChart';
import type { Solver } from './presets';
import { errText, sideFrame } from './shared';

const SIZES = [0.01, 0.02, 0.05, 0.1, 0.2, 0.25, 0.4, 0.5, 0.75, 1];
const COLORS = [C.aqua, C.peri];

export function run(t: DiscThrow, solver: Solver) {
  const duration = simulateDisc(t).flightTime;
  const reference = referenceDisc(t, duration);
  const states = solveDisc(solver.method, t, solver.h, duration);
  // Compare at the method's own times. The reference is interpolated between its 1 ms steps, which costs a few
  // micrometres; taking its nearest step instead would be out by millimetres, more than RK4's own error.
  const gaps = states.map((s) => magnitude(sub(s.position, positionAt(reference, s.time))));
  const steps = states.length - 1;
  return { duration, reference, states, gaps, steps, calls: steps * METHOD_INFO[solver.method].evals, final: gaps[steps] };
}

type Run = ReturnType<typeof run>;

const ROWS: [string, (r: Run) => string][] = [
  ['Steps taken', (r) => String(r.steps)],
  ['Force calculations', (r) => String(r.calls)],
  ['Gap at the end', (r) => errText(r.final)],
  ['Largest gap', (r) => errText(Math.max(...r.gaps))],
];

export function Lab({ a, b, setA, setB }: { a: Solver; b: Solver; setA: (s: Solver) => void; setB: (s: Solver) => void }) {
  const [t, setT] = useState<DiscThrow>(DEFAULT_THROW);
  const [ref, width] = useWidth<HTMLDivElement>(700);
  const runs = useMemo(() => [run(t, a), run(t, b)], [t, a, b]);
  const reference = runs[0].reference;
  const f = sideFrame(width, 280, [reference, ...runs.map((r) => r.states)]);
  const solvers = [[a, setA], [b, setB]] as const;
  const names = solvers.map(([s], i) => `${i ? 'B' : 'A'}: ${METHOD_INFO[s.method].name}`);
  const update = (patch: Partial<DiscThrow>) => setT({ ...t, ...patch });

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[19rem_minmax(0,1fr)]">
      <div className="order-2 space-y-6 lg:order-1">
        {solvers.map(([s, change], i) => (
          <fieldset key={i} className="space-y-3 border-l-2 pl-3" style={{ borderColor: COLORS[i] }}>
            <legend className="eyebrow">Solver {i ? 'B (dashed)' : 'A (solid)'}</legend>
            <div className="flex flex-wrap gap-2">
              {METHODS.map((m) => (
                <button key={m} type="button" aria-pressed={s.method === m} onClick={() => change({ ...s, method: m })}
                  className={`border px-2 py-1 text-sm ${s.method === m ? 'border-aqua bg-aqua/15 text-paper' : 'border-white/20 text-mist'}`}>
                  {METHOD_INFO[m].name}
                </button>
              ))}
            </div>
            <Slider label="Step size (longer →)" symbol="h" unit="s" shown={String(s.h)} value={SIZES.indexOf(s.h)} min={0} max={SIZES.length - 1} step={1} digits={0} color={COLORS[i]}
              onChange={(n) => change({ ...s, h: SIZES[n] })} />
          </fieldset>
        ))}
        <Slider label="Speed" symbol="v₀" unit="m/s" value={t.speed} min={8} max={25} step={0.5} onChange={(speed) => update({ speed })} />
        <Slider label="Launch angle" symbol="θ" unit="°" value={t.launchDeg} min={0} max={25} step={0.5} onChange={(launchDeg) => update({ launchDeg })} />
        <Slider label="Nose angle" symbol="β" unit="°" value={t.pitchDeg} min={0} max={20} step={0.5} onChange={(pitchDeg) => update({ pitchDeg })} />
        <button type="button" className="text-sm text-mist underline" onClick={() => setT(DEFAULT_THROW)}>Reset the throw</button>
      </div>

      <div className="order-1 min-w-0 lg:order-2">
        <div ref={ref} className="w-full overflow-hidden">
          <svg width={width} height={280} role="img" aria-label={runs.map((r, i) => `${names[i]} ends ${errText(r.final)} from the reference.`).join(' ')}>
            <path d={f.d(reference)} fill="none" stroke={C.paper} strokeWidth="1.5" strokeDasharray="3 4" />
            {runs.map((r, i) => (
              <g key={i}>
                <path d={f.d(r.states)} fill="none" stroke={COLORS[i]} strokeWidth="2.5" strokeDasharray={i ? '9 5' : undefined} />
                {r.steps <= 60 && r.states.map((s, k) => <circle key={k} cx={f.px(s.position.x)} cy={f.py(s.position.z)} r={i ? 3 : 4} fill={COLORS[i]} />)}
              </g>
            ))}
          </svg>
        </div>
        <p className="text-sm text-mist">From the side, height stretched {fmt(f.stretch, 1)}×. Dashed white: the reference.</p>
        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-left">
            <thead className="eyebrow text-mist">
              <tr><th className="py-2 font-normal">Quantity</th>{names.map((n, i) => <th key={i} className="py-2 pl-3 text-right font-normal">{n}</th>)}</tr>
            </thead>
            <tbody>
              {ROWS.map(([name, get]) => (
                <tr key={name} className="border-t border-white/10">
                  <th scope="row" className="py-2 pr-3 font-normal text-mist">{name}</th>
                  {runs.map((r, i) => <td key={i} className="num py-2 pl-3 text-right">{get(r)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-10">
          <LineChart title="Distance from the reference" xLabel="t" xUnit="s" yUnit="m"
            series={runs.map((r, i) => ({
              name: names[i], color: COLORS[i], dash: i ? '9 5' : undefined, end: r.duration,
              f: (x: number) => {
                const at = (x / r.duration) * r.steps;
                const k = Math.max(0, Math.min(r.steps - 1, Math.floor(at)));
                return r.gaps[k] + (r.gaps[k + 1] - r.gaps[k]) * (at - k);
              },
            }))} />
        </div>
      </div>
    </div>
  );
}
