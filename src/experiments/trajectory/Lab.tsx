import { useState } from 'react';
import { M } from '../../components/Eq';
import { Slider } from '../../components/Slider';
import { useInView } from '../../hooks/useInView';
import { usePlayback } from '../../hooks/usePlayback';
import { GRAVITY } from '../../physics/constants';
import {
  flightTime, maximumRange, optimalAngleDeg, stateAt, summarise, type ProjectileParams,
} from '../../physics/models/projectile';
import { magnitude } from '../../physics/vector';
import { fmt } from '../../utils/format';
import { LineChart, type Series } from '../../visualisations/LineChart';
import { TrajectoryPlot, type Throw, type VectorToggles } from '../../visualisations/TrajectoryPlot';
import { DEFAULT_A, DEFAULT_B } from './presets';

const AQUA = '#1fa99c';
const AMBER = '#b9822f';
const PERI = '#7385e0';
const DASH = '9 5';

const chip = (on: boolean) =>
  `border px-3 py-1 text-sm transition-colors ${on ? 'border-aqua bg-aqua/15 text-paper' : 'border-white/20 text-mist hover:text-paper'}`;

const VECTOR_LABELS = [
  ['position', 'Position r'], ['velocity', 'Velocity v'], ['components', 'Velocity components'], ['acceleration', 'Acceleration a'],
] as const;

export interface LabProps {
  a: ProjectileParams;
  b: ProjectileParams;
  compare: boolean;
  setA: (p: ProjectileParams) => void;
  setB: (p: ProjectileParams) => void;
  setCompare: (v: boolean) => void;
}

export function Lab({ a, b, compare, setA, setB, setCompare }: LabProps) {
  const [editing, setEditing] = useState<'A' | 'B'>('A');
  const [vectors, setVectors] = useState<VectorToggles>({ position: false, velocity: true, components: false, acceleration: true });
  const throws: Throw[] = [{ label: 'A', color: AQUA, params: a }];
  if (compare) throws.push({ label: 'B', color: PERI, dash: DASH, params: b });
  const duration = Math.max(...throws.map((t) => flightTime(t.params)));
  const [viewRef, inView] = useInView<HTMLDivElement>();
  const clock = usePlayback(duration, inView);

  const active = compare && editing === 'B' ? 'B' : 'A';
  const params = active === 'A' ? a : b;
  const update = (patch: Partial<ProjectileParams>) => (active === 'A' ? setA : setB)({ ...params, ...patch });
  const thumb = active === 'A' ? AQUA : PERI;

  const perThrow = (name: string, f: (p: ProjectileParams, t: number) => number, color?: string): Series[] =>
    throws.map((t) => ({
      name: compare ? `${name} ${t.label}` : name,
      color: color ?? t.color,
      dash: t.dash,
      end: flightTime(t.params),
      f: (x) => f(t.params, x),
    }));

  const velocitySeries: Series[] = [
    ...perThrow('horizontal', (p, t) => stateAt(p, t).velocity.x, AQUA),
    ...perThrow('vertical', (p, t) => stateAt(p, t).velocity.z, PERI),
    ...perThrow('speed', (p, t) => magnitude(stateAt(p, t).velocity), AMBER),
  ];

  const summaries = throws.map((t) => summarise(t.params));
  const stats: [string, string, (i: number) => number][] = [
    ['Horizontal range', 'm', (i) => summaries[i].range],
    ['Maximum height', 'm', (i) => summaries[i].maxHeight],
    ['Flight duration', 's', (i) => summaries[i].flightTime],
    ['Time of apex', 's', (i) => summaries[i].apexTime],
    ['Impact speed', 'm/s', (i) => summaries[i].impactSpeed],
    ['Impact angle below horizontal', '°', (i) => summaries[i].impactAngleDeg],
    ['Best angle at this speed and height', '°', (i) => optimalAngleDeg(throws[i].params)],
    ['Range at that angle', 'm', (i) => maximumRange(throws[i].params)],
  ];

  return (
    <div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[19rem_minmax(0,1fr)]">
        <div className="order-2 space-y-5 lg:order-1">
          <div className="flex flex-wrap gap-2">
            <button type="button" className={chip(compare)} aria-pressed={compare} onClick={() => setCompare(!compare)}>Compare two throws</button>
            {compare && <button type="button" className={chip(false)} onClick={() => setB(a)}>Copy A → B</button>}
          </div>
          {compare && (
            <div className="flex gap-2" role="group" aria-label="Throw to edit">
              {(['A', 'B'] as const).map((l) => (
                <button key={l} type="button" aria-pressed={active === l} onClick={() => setEditing(l)}
                  className={`flex-1 border-b-2 py-1 ${active === l ? 'text-paper' : 'text-mist'}`}
                  style={{ borderColor: active === l ? (l === 'A' ? AQUA : PERI) : 'transparent' }}>
                  Edit {l} {l === 'A' ? '(solid)' : '(dashed)'}
                </button>
              ))}
            </div>
          )}
          <Slider label="Initial speed" symbol="v₀" unit="m/s" value={params.speed} min={0} max={40} step={0.5} color={thumb} onChange={(speed) => update({ speed })} />
          <Slider label="Launch angle" symbol="θ" unit="°" value={params.angleDeg} min={-20} max={90} step={0.1} color={thumb} onChange={(angleDeg) => update({ angleDeg })} />
          <Slider label="Release height" symbol="z₀" unit="m" value={params.height} min={0} max={20} step={0.1} color={thumb} onChange={(height) => update({ height })} />
          <Slider label="Gravity" symbol="g" unit="m/s²" value={params.gravity} min={1} max={26} step={0.01} digits={2} color={thumb} onChange={(gravity) => update({ gravity })} />
          <div className="flex flex-wrap gap-2" role="group" aria-label="Gravity presets">
            {Object.entries(GRAVITY).map(([name, gravity]) => (
              <button key={name} type="button" aria-pressed={params.gravity === gravity} className={`${chip(params.gravity === gravity)} capitalize`} onClick={() => update({ gravity })}>{name}</button>
            ))}
          </div>
          <button type="button" className="text-sm text-mist underline" onClick={() => { setA(DEFAULT_A); setB(DEFAULT_B); setCompare(false); clock.replay(); }}>
            Reset to defaults
          </button>
        </div>

        <div ref={viewRef} className="order-1 min-w-0 lg:order-2">
          <TrajectoryPlot throws={throws} time={clock.time} vectors={vectors} />
          {flightTime(params) === 0 && <p className="text-amber">Throw {active} starts on the ground without upward velocity, so it lands immediately.</p>}
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
            <button type="button" className={`${chip(true)} w-24`} onClick={clock.toggle}>{clock.playing ? 'Pause' : 'Play'}</button>
            <button type="button" className={chip(false)} onClick={clock.replay}>Replay</button>
            <label className="flex min-w-48 flex-1 items-center gap-3">
              <span className="num w-24 shrink-0 whitespace-nowrap text-sm">t = {fmt(clock.time)} s</span>
              <span className="sr-only">Scrub through time</span>
              <input type="range" min={0} max={duration || 1} step="any" value={clock.time} onChange={(e) => clock.seek(Number(e.target.value))} />
            </label>
            <label className="text-sm text-mist">
              Speed{' '}
              <select className="border border-white/20 bg-midnight px-1 py-1 text-paper" value={clock.speed} onChange={(e) => clock.setSpeed(Number(e.target.value))}>
                {[0.25, 0.5, 1, 2].map((s) => <option key={s} value={s}>{s}×</option>)}
              </select>
            </label>
          </div>
          <fieldset className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-mist">
            <legend className="sr-only">Vectors shown</legend>
            {VECTOR_LABELS.map(([key, label]) => (
              <label key={key} className="flex items-center gap-2">
                <input type="checkbox" className="accent-aqua" checked={vectors[key]} onChange={(e) => setVectors({ ...vectors, [key]: e.target.checked })} />
                {label}
              </label>
            ))}
          </fieldset>
          <dl className="mt-4 grid grid-cols-1 gap-2 border-t border-white/10 pt-3 text-sm sm:grid-cols-2">
            {throws.map((t) => {
              const s = stateAt(t.params, clock.time);
              return (
                <div key={t.label} className="num">
                  <dt style={{ color: t.color }}>Throw {t.label} at this instant (x, z)</dt>
                  <dd>r = ({fmt(s.position.x)}, {fmt(s.position.z)}) m</dd>
                  <dd>v = ({fmt(s.velocity.x)}, {fmt(s.velocity.z)}) m/s</dd>
                  <dd>a = (0.00, {fmt(-t.params.gravity)}) m/s²</dd>
                </div>
              );
            })}
          </dl>
        </div>
      </div>

      <div className="mt-14">
        <h3 className="display mb-3 text-2xl">Flight statistics</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="eyebrow text-mist">
              <tr>
                <th className="py-2 font-normal">Quantity</th>
                {throws.map((t) => <th key={t.label} className="py-2 text-right font-normal">Throw {t.label}</th>)}
                {compare && <th className="py-2 text-right font-normal">B − A</th>}
                <th className="py-2 pl-3 font-normal">Unit</th>
              </tr>
            </thead>
            <tbody>
              {stats.map(([name, unit, get]) => (
                <tr key={name} className="border-t border-white/10">
                  <th scope="row" className="py-2 pr-3 font-normal text-mist">{name}</th>
                  {throws.map((t, i) => <td key={t.label} className="num py-2 pl-3 text-right">{fmt(get(i))}</td>)}
                  {compare && <td className="num py-2 pl-3 text-right text-amber">{fmt(get(1) - get(0))}</td>}
                  <td className="num py-2 pl-3 text-sm text-mist">{unit}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="mt-14 grid grid-cols-[minmax(0,1fr)] gap-12 md:grid-cols-[repeat(2,minmax(0,1fr))]">
        <LineChart title="Height against time" xLabel="t" xUnit="s" yUnit="m" cursor={clock.time}
          series={perThrow('height', (p, t) => stateAt(p, t).position.z)} />
        <LineChart title="Velocity against time" xLabel="t" xUnit="s" yUnit="m/s" cursor={clock.time} series={velocitySeries} />
        <div className="md:col-span-2">
          <LineChart title="Range against launch angle" xLabel="θ" xUnit="°" yUnit="m"
            series={throws.map((t) => ({
              name: compare ? `range ${t.label}` : 'range', color: t.color, dash: t.dash, end: 90,
              f: (angleDeg) => summarise({ ...t.params, angleDeg }).range,
            }))}
            markers={throws.map((t) => ({ x: optimalAngleDeg(t.params), y: maximumRange(t.params), color: t.color }))} />
          <p className="text-sm text-mist">
            Dots mark the optimum <M>{'\\theta^*'}</M>. The curve covers 0–90°, holding each throw’s speed, height and gravity fixed.
          </p>
        </div>
      </div>
    </div>
  );
}
