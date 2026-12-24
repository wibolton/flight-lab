import { useMemo, useState } from 'react';
import { Slider } from '../../components/Slider';
import { useInView } from '../../hooks/useInView';
import { usePlayback } from '../../hooks/usePlayback';
import { TRUSTED_ALPHA_DEG } from '../../physics/forces/aerodynamics';
import { DEFAULT_THROW, sampleAt, simulateDisc, type DiscFlight, type DiscThrow, type FlightSample } from '../../physics/models/discFlight';
import { magnitude, vec } from '../../physics/vector';
import { fmt } from '../../utils/format';
import { DiscFlightPlot, type DiscThrowView } from '../../visualisations/DiscFlightPlot';
import { C } from '../../visualisations/kit';
import { LineChart, type Series } from '../../visualisations/LineChart';
import { DEFAULT_THROW_B } from './presets';
import type { AirSceneProps } from './shared';

const DASH = '9 5';
const chip = (on: boolean) =>
  `border px-3 py-1 text-sm transition-colors ${on ? 'border-aqua bg-aqua/15 text-paper' : 'border-white/20 text-mist hover:text-paper'}`;

/** `params` is throw A, which the scenes above share; `b` is only flown when comparing. */
interface Props extends AirSceneProps {
  b: DiscThrow;
  compare: boolean;
  setB: (p: DiscThrow) => void;
  setCompare: (v: boolean) => void;
}

export function Lab({ params: a, onChange: setA, b, compare, setB, setCompare }: Props) {
  const [editing, setEditing] = useState<'A' | 'B'>('A');
  const flightA = useMemo(() => simulateDisc(a), [a]);
  const flightB = useMemo(() => simulateDisc(b), [b]);
  const throws: DiscThrowView[] = [{ label: 'A', color: C.aqua, params: a, flight: flightA }];
  if (compare) throws.push({ label: 'B', color: C.peri, dash: DASH, params: b, flight: flightB });
  const duration = Math.max(...throws.map((t) => t.flight.flightTime));
  const [viewRef, inView] = useInView<HTMLDivElement>();
  const clock = usePlayback(duration, inView);

  const active = compare && editing === 'B' ? 1 : 0;
  const params = active ? b : a;
  const thumb = active ? C.peri : C.aqua;
  const update = (patch: Partial<DiscThrow>) => (active ? setB : setA)({ ...params, ...patch });

  const series = (name: string, color: string, t: DiscThrowView, f: (s: FlightSample) => number, dash?: string): Series =>
    ({ name: compare ? `${name} ${t.label}` : name, color, dash, end: t.flight.flightTime, f: (x) => f(sampleAt(t.flight, x)) });
  /** One line per throw, in the throw's own colour. */
  const perThrow = (name: string, f: (s: FlightSample) => number) => throws.map((t) => series(name, t.color, t, f, t.dash));
  /** Several quantities: colour says which quantity; when comparing, dashes say throw B. */
  const perQuantity = (list: [string, string, string | undefined, (s: FlightSample, p: DiscThrow) => number][]) =>
    list.flatMap(([name, color, dash, f]) => throws.map((t) => series(name, color, t, (s) => f(s, t.params), compare ? t.dash : dash)));

  const stats: [string, string, (f: DiscFlight) => number][] = [
    ['Distance to landing', 'm', (f) => f.range],
    ['Sideways drift (+ left)', 'm', (f) => f.drift],
    ['Maximum height', 'm', (f) => f.maxHeight],
    ['Flight time', 's', (f) => f.flightTime],
    ['Landing speed', 'm/s', (f) => magnitude(f.samples[f.samples.length - 1].velocity)],
    ['Time beyond trusted angle', '%', (f) => 100 * f.untrustedFraction],
  ];

  return (
    <div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[19rem_minmax(0,1fr)]">
        <div className="order-2 space-y-4 lg:order-1">
          <div className="flex flex-wrap gap-2">
            <button type="button" className={chip(compare)} aria-pressed={compare} onClick={() => setCompare(!compare)}>Compare two throws</button>
            {compare && <button type="button" className={chip(false)} onClick={() => setB(a)}>Copy A → B</button>}
          </div>
          {compare && (
            <div className="flex gap-2" role="group" aria-label="Throw to edit">
              {(['A', 'B'] as const).map((l, i) => (
                <button key={l} type="button" aria-pressed={active === i} onClick={() => setEditing(l)}
                  className={`flex-1 border-b-2 py-1 ${active === i ? 'text-paper' : 'text-mist'}`}
                  style={{ borderColor: active === i ? (i ? C.peri : C.aqua) : 'transparent' }}>
                  Edit {l} {i ? '(dashed)' : '(solid)'}
                </button>
              ))}
            </div>
          )}
          <Slider label="Throw speed" symbol="v₀" unit="m/s" value={params.speed} min={0} max={30} step={0.5} color={thumb} onChange={(speed) => update({ speed })} />
          <Slider label="Launch angle" symbol="θ" unit="°" value={params.launchDeg} min={-10} max={45} step={1} digits={0} color={thumb} onChange={(launchDeg) => update({ launchDeg })} />
          <Slider label="Nose angle of disc" symbol="β" unit="°" value={params.pitchDeg} min={-10} max={30} step={1} digits={0} color={thumb} onChange={(pitchDeg) => update({ pitchDeg })} />
          <Slider label="Release height" symbol="z₀" unit="m" value={params.height} min={0} max={5} step={0.1} color={thumb} onChange={(height) => update({ height })} />
          <Slider label="Wind along (− head)" symbol="w_x" unit="m/s" value={params.wind.x} min={-10} max={10} step={0.5} color={thumb} onChange={(x) => update({ wind: vec(x, params.wind.y, 0) })} />
          <Slider label="Crosswind (+ left)" symbol="w_y" unit="m/s" value={params.wind.y} min={-10} max={10} step={0.5} color={thumb} onChange={(y) => update({ wind: vec(params.wind.x, y, 0) })} />
          <Slider label="Disc mass" symbol="m" unit="kg" value={params.mass} min={0.1} max={0.3} step={0.005} digits={3} color={thumb} onChange={(mass) => update({ mass })} />
          <Slider label="Diameter" symbol="d" unit="cm" value={200 * Math.sqrt(params.area / Math.PI)} min={20} max={32} step={0.1} color={thumb} onChange={(cm) => update({ area: Math.PI * (cm / 200) ** 2 })} />
          <Slider label="Air density" symbol="ρ" unit="kg/m³" value={params.airDensity} min={0.8} max={1.4} step={0.01} digits={2} color={thumb} onChange={(airDensity) => update({ airDensity })} />
          <div className="flex gap-5 text-sm text-mist">
            {(['lift', 'drag'] as const).map((key) => (
              <label key={key} className="flex items-center gap-2 capitalize">
                <input type="checkbox" className="accent-aqua" checked={params[key]} onChange={(e) => update({ [key]: e.target.checked })} />
                {key}
              </label>
            ))}
          </div>
          <button type="button" className="text-sm text-mist underline" onClick={() => { setA(DEFAULT_THROW); setB(DEFAULT_THROW_B); setCompare(false); clock.replay(); }}>
            Reset to defaults
          </button>
        </div>

        <div ref={viewRef} className="order-1 min-w-0 lg:order-2">
          <DiscFlightPlot throws={throws} active={active} time={clock.time} />
          {throws.map((t) => !t.flight.landed && (
            <p key={t.label} className="text-amber">{compare ? `Throw ${t.label} is s` : 'S'}till airborne when the simulation stops at 30 s.</p>
          ))}
          {throws.map((t) => {
            const alpha = sampleAt(t.flight, clock.time).alphaDeg;
            return Math.abs(alpha) > TRUSTED_ALPHA_DEG && (
              <p key={t.label} className="text-amber">{compare ? `Throw ${t.label}: angle` : 'Angle'} of attack is {fmt(alpha, 0)}° here: beyond ±{TRUSTED_ALPHA_DEG}° the model is guesswork.</p>
            );
          })}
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
          {throws.map((t) => {
            const now = sampleAt(t.flight, clock.time);
            return (
              <div key={t.label} className="mt-4 border-t border-white/10 pt-3 text-sm">
                {compare && <p style={{ color: t.color }}>Throw {t.label} at this instant</p>}
                <dl className="num grid grid-cols-2 gap-x-4 gap-y-1 sm:grid-cols-4">
                  {([
                    ['air speed', `${fmt(magnitude(now.relative), 1)} m/s`], ['angle of attack', `${fmt(now.alphaDeg, 1)}°`],
                    ['CL / CD', `${fmt(now.cl)} / ${fmt(now.cd)}`], ['lift / drag', `${fmt(magnitude(now.lift))} / ${fmt(magnitude(now.drag))} N`],
                  ] as const).map(([k, v]) => <div key={k}><dt className="text-mist">{k}</dt><dd>{v}</dd></div>)}
                </dl>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-14 overflow-x-auto">
        <h3 className="display mb-3 text-2xl">Flight statistics</h3>
        <table className="w-full text-left">
          <thead className="eyebrow text-mist">
            <tr>
              <th className="py-2 font-normal">Quantity</th>
              {throws.map((t) => <th key={t.label} className="py-2 text-right font-normal">{compare ? `Throw ${t.label}` : 'This flight'}</th>)}
              {compare && <th className="py-2 text-right font-normal">B − A</th>}
              <th className="py-2 pl-3 font-normal">Unit</th>
            </tr>
          </thead>
          <tbody>
            {stats.map(([name, unit, get]) => (
              <tr key={name} className="border-t border-white/10">
                <th scope="row" className="py-2 pr-3 font-normal text-mist">{name}</th>
                {throws.map((t) => <td key={t.label} className="num py-2 pl-3 text-right">{fmt(get(t.flight), 1)}</td>)}
                {compare && <td className="num py-2 pl-3 text-right text-amber">{fmt(get(flightB) - get(flightA), 1)}</td>}
                <td className="num py-2 pl-3 text-sm text-mist">{unit}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-14 grid grid-cols-[minmax(0,1fr)] gap-12 md:grid-cols-[repeat(2,minmax(0,1fr))]">
        <LineChart title="Height" xLabel="t" xUnit="s" yUnit="m" cursor={clock.time} series={perThrow('height', (s) => s.position.z)} />
        <LineChart title="Speed" xLabel="t" xUnit="s" yUnit="m/s" cursor={clock.time}
          series={perQuantity([
            ['over ground', C.aqua, undefined, (s) => magnitude(s.velocity)],
            ['through air', C.amber, '8 5', (s) => magnitude(s.relative)],
          ])} />
        <LineChart title="Angle of attack" xLabel="t" xUnit="s" yUnit="degrees" cursor={clock.time} series={perThrow('α', (s) => s.alphaDeg)} />
        <LineChart title="Forces" xLabel="t" xUnit="s" yUnit="N" cursor={clock.time}
          series={perQuantity([
            ['lift', C.aqua, undefined, (s) => magnitude(s.lift)],
            ['drag', C.amber, '8 5', (s) => magnitude(s.drag)],
            ['weight', C.peri, '2 4', (_, p) => p.mass * p.gravity],
          ])} />
      </div>
    </div>
  );
}
