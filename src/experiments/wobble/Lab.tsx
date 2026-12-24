import { useMemo, useState } from 'react';
import { Slider } from '../../components/Slider';
import { useInView } from '../../hooks/useInView';
import { usePlayback } from '../../hooks/usePlayback';
import { useWidth } from '../../hooks/useWidth';
import { DISCS, type DiscId } from '../../physics/forces/discData';
import { DEFAULT_SPIN_THROW, simulateSpin, spinSampleAt, type SpinFlight, type SpinSample, type SpinThrow } from '../../physics/models/spinFlight';
import { fmt } from '../../utils/format';
import { tickLabel, ticks } from '../../utils/scale';
import { C } from '../../visualisations/kit';
import { LineChart, type Series } from '../../visualisations/LineChart';
import { DiscSliders, HandChoice } from './parts';
import { DEFAULT_SPIN_THROW_B } from './presets';

const chip = (on: boolean) =>
  `border px-3 py-1 text-sm transition-colors ${on ? 'border-aqua bg-aqua/15 text-paper' : 'border-white/20 text-mist hover:text-paper'}`;

interface Props {
  a: SpinThrow;
  b: SpinThrow;
  compare: boolean;
  setA: (p: SpinThrow) => void;
  setB: (p: SpinThrow) => void;
  setCompare: (v: boolean) => void;
}

interface View { label: string; color: string; dash?: string; flight: SpinFlight }

/** Plan and side views sharing the distance axis, with a rear view of each disc's bank. */
function Paths({ views, time }: { views: View[]; time: number }) {
  const [ref, width] = useWidth<HTMLDivElement>(700);
  const pad = { l: 40, r: 14 };
  const xMax = Math.max(5, ...views.flatMap((v) => v.flight.samples.map((s) => s.position.x))) * 1.04;
  const side = Math.max(2, ...views.flatMap((v) => [v.flight.maxLeft, v.flight.maxRight])) * 1.15;
  const zMax = Math.max(2, ...views.map((v) => v.flight.maxHeight)) * 1.15;
  const k = (width - pad.l - pad.r) / xMax;
  const planH = 240;
  const sideH = 150;
  const px = (x: number) => pad.l + x * k;
  const planY = (y: number) => planH / 2 - (y / side) * (planH / 2 - 18); // world y is to the left, up the screen
  const sideY = (z: number) => sideH - 24 - (z / zMax) * (sideH - 38);
  const stretch = (planH / 2 - 18) / side / k;
  const path = (f: SpinFlight, y: (s: SpinSample) => number) =>
    [...f.samples.filter((s) => s.time < time), spinSampleAt(f, time)]
      .map((s, i) => `${i ? 'L' : 'M'}${px(s.position.x).toFixed(1)},${y(s).toFixed(1)}`).join('');
  const label = views.map((v) => `${v.label}: ${fmt(v.flight.distance, 1)} metres, finishing ${fmt(Math.abs(v.flight.finalSide), 1)} metres ${v.flight.finalSide < 0 ? 'left' : 'right'}.`).join(' ');

  return (
    <div ref={ref} className="w-full overflow-hidden">
      <p className="text-sm text-mist">From above{stretch > 1.05 ? ` (sideways stretched ${fmt(stretch, 1)}×)` : ''}</p>
      <svg width={width} height={planH} role="img" aria-label={`Plan view. ${label}`}>
        <line x1={pad.l} x2={width - pad.r} y1={planY(0)} y2={planY(0)} stroke={C.mist} strokeOpacity="0.4" strokeDasharray="4 4" />
        <g fontSize="12" fill={C.mist}><text x={2} y={14}>left</text><text x={2} y={planH - 4}>right</text></g>
        {views.map((v) => {
          const now = spinSampleAt(v.flight, time);
          return (
            <g key={v.label}>
              <path d={path(v.flight, (s) => planY(s.position.y))} fill="none" stroke={v.color} strokeWidth="2.5" strokeDasharray={v.dash} />
              <circle cx={px(now.position.x)} cy={planY(now.position.y)} r="7" fill={v.color} />
            </g>
          );
        })}
      </svg>
      <p className="text-sm text-mist">From the side</p>
      <svg width={width} height={sideH} role="img" aria-label={`Side view. ${views.map((v) => `${v.label}: greatest height ${fmt(v.flight.maxHeight, 1)} metres.`).join(' ')}`}>
        <line x1={pad.l} x2={width - pad.r} y1={sideY(0)} y2={sideY(0)} stroke={C.mist} strokeOpacity="0.5" />
        <g className="num" fontSize="11" fill={C.mist}>
          {ticks(0, xMax, width < 420 ? 4 : 7).map((x) => <text key={x} x={px(x)} y={sideH - 8} textAnchor="middle">{tickLabel(x)}</text>)}
          <text x={width - pad.r} y={12} textAnchor="end">distance / m</text>
        </g>
        {views.map((v) => {
          const now = spinSampleAt(v.flight, time);
          return (
            <g key={v.label}>
              <path d={path(v.flight, (s) => sideY(s.position.z))} fill="none" stroke={v.color} strokeWidth="2.5" strokeDasharray={v.dash} />
              <circle cx={px(now.position.x)} cy={sideY(now.position.z)} r="6" fill={v.color} />
            </g>
          );
        })}
      </svg>
      <p className="text-sm text-mist">From behind: how each disc is banked right now</p>
      <div className="flex">
        {views.map((v) => {
          const bank = spinSampleAt(v.flight, time).bankDeg;
          return (
            <svg key={v.label} viewBox="0 0 200 110" className="max-w-60 min-w-0 flex-1" role="img" aria-label={`${v.label} banked ${fmt(bank, 0)} degrees`}>
              <line x1="20" x2="180" y1="50" y2="50" stroke={C.mist} strokeDasharray="3 5" strokeOpacity="0.5" />
              <ellipse cx="100" cy="50" rx="70" ry="7" fill={v.color} transform={`rotate(${bank} 100 50)`} />
              <text x="100" y="105" textAnchor="middle" className="num" fontSize="13" fill={C.paper}>{fmt(Math.abs(bank), 0)}° {bank < -0.5 ? 'left down' : bank > 0.5 ? 'right down' : 'level'}</text>
            </svg>
          );
        })}
      </div>
    </div>
  );
}

export function Lab({ a, b, compare, setA, setB, setCompare }: Props) {
  const [editing, setEditing] = useState<'A' | 'B'>('A');
  const flightA = useMemo(() => simulateSpin(a), [a]);
  const flightB = useMemo(() => simulateSpin(b), [b]);
  const views: View[] = [{ label: compare ? 'Throw A' : 'This throw', color: C.aqua, flight: flightA }];
  if (compare) views.push({ label: 'Throw B', color: C.peri, dash: '9 5', flight: flightB });
  const duration = Math.max(...views.map((v) => v.flight.flightTime));
  const [viewRef, inView] = useInView<HTMLDivElement>();
  const play = usePlayback(duration, inView);

  const active = compare && editing === 'B' ? 1 : 0;
  const p = active ? b : a;
  const thumb = active ? C.peri : C.aqua;
  const update = (patch: Partial<SpinThrow>) => (active ? setB : setA)({ ...p, ...patch });

  const stats: [string, string, (f: SpinFlight) => string][] = [
    ['Distance', 'm', (f) => fmt(f.distance, 1)],
    ['Finishes to the side', 'm', (f) => `${fmt(Math.abs(f.finalSide), 1)} ${f.finalSide < -0.05 ? 'left' : f.finalSide > 0.05 ? 'right' : ''}`],
    ['Furthest right / left', 'm', (f) => `${fmt(f.maxRight, 1)} / ${fmt(f.maxLeft, 1)}`],
    ['Greatest height', 'm', (f) => fmt(f.maxHeight, 1)],
    ['Time in the air', 's', (f) => fmt(f.flightTime, 2)],
    ['Bank on landing (+ right down)', '°', (f) => fmt(f.samples[f.samples.length - 1].bankDeg, 0)],
  ];
  const series = (f: (s: SpinSample) => number): Series[] =>
    views.map((v) => ({ name: v.label, color: v.color, dash: v.dash, end: v.flight.flightTime, f: (t) => f(spinSampleAt(v.flight, t)) }));
  const worst = flightB.untrustedFraction > flightA.untrustedFraction && compare ? 1 : 0;
  const outside = views[worst].flight.untrustedFraction;
  const [low, high] = DISCS[(worst ? b : a).disc].range;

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
          <div className="flex flex-wrap gap-2" role="group" aria-label="Disc">
            {(Object.keys(DISCS) as DiscId[]).map((id) => (
              <button key={id} type="button" className={chip(p.disc === id)} aria-pressed={p.disc === id}
                onClick={() => update({ disc: id, mass: DISCS[id].base.mass, diameter: DISCS[id].base.diameter })}>
                {DISCS[id].name}
              </button>
            ))}
          </div>
          <HandChoice value={p.hand} onChange={(hand) => update({ hand })} />
          <Slider label="Spin rate" symbol="ω" unit="RPM" value={p.rpm} min={150} max={1500} step={10} digits={0} color={thumb} onChange={(rpm) => update({ rpm })} />
          <Slider label="Bank (+ right edge down)" symbol="φ" unit="°" value={p.rollDeg} min={-30} max={30} step={1} digits={0} color={thumb} onChange={(rollDeg) => update({ rollDeg })} />
          <Slider label="Nose angle" symbol="β" unit="°" value={p.pitchDeg} min={0} max={20} step={0.5} color={thumb} onChange={(pitchDeg) => update({ pitchDeg })} />
          <Slider label="Launch angle" symbol="θ" unit="°" value={p.launchDeg} min={-5} max={20} step={0.5} color={thumb} onChange={(launchDeg) => update({ launchDeg })} />
          <Slider label="Speed" symbol="v₀" unit="m/s" value={p.speed} min={8} max={30} step={0.5} color={thumb} onChange={(speed) => update({ speed })} />
          <Slider label="Release height" symbol="z₀" unit="m" value={p.height} min={0.3} max={2} step={0.1} color={thumb} onChange={(height) => update({ height })} />
          <DiscSliders mass={p.mass} diameter={p.diameter} color={thumb} onChange={update} />
          <p className="text-xs text-mist">Inertia and area follow from mass and diameter. Lift, drag and twist coefficients were measured on the chosen disc’s shape, so for another size treat the result as an estimate.{p.disc === 'driver' && ' The driver’s mass and inertia are assumed, not published.'}{(p.disc === 'putter' || p.disc === 'mid') && ' This disc’s drag is our estimate: the study measured only its lift-to-drag ratio and twist. Its inertia is assumed.'}</p>
          <button type="button" className={chip(p.twist)} aria-pressed={p.twist} onClick={() => update({ twist: !p.twist })}>Air’s twist: {p.twist ? 'on' : 'off'}</button>
          <button type="button" className="block text-sm text-mist underline" onClick={() => { setA(DEFAULT_SPIN_THROW); setB(DEFAULT_SPIN_THROW_B); setCompare(false); }}>
            Reset to defaults
          </button>
        </div>

        <div ref={viewRef} className="order-1 min-w-0 lg:order-2">
          <Paths views={views} time={play.time} />
          <div className="mt-3 flex items-center gap-3 text-sm">
            <button type="button" onClick={play.toggle} className="w-20 shrink-0 border border-white/25 py-1 hover:border-aqua">{play.playing ? 'Pause' : 'Play'}</button>
            <input type="range" min={0} max={duration} step="any" value={play.time} aria-label="Scrub time" onChange={(e) => play.seek(Number(e.target.value))} />
            <span className="num w-20 shrink-0 text-right text-mist">{fmt(play.time)} s</span>
          </div>
          {outside > 0.05 && (
            <p className="mt-3 border-l-2 border-amber pl-3 text-sm text-mist">
              For {fmt(outside * 100, 0)}% of this flight the angle of attack is outside the measured {low}° to {high}°. The values there are held at the last measured point, so treat that stretch with caution.
            </p>
          )}
          <div className="mt-6 overflow-x-auto">
            <table className="w-full text-left">
              <thead className="eyebrow text-mist">
                <tr><th className="py-2 font-normal">Quantity</th>{views.map((v) => <th key={v.label} className="py-2 text-right font-normal">{v.label}</th>)}<th className="py-2 pl-3 font-normal">Unit</th></tr>
              </thead>
              <tbody>
                {stats.map(([name, unit, get]) => (
                  <tr key={name} className="border-t border-white/10">
                    <th scope="row" className="py-2 pr-3 font-normal text-mist">{name}</th>
                    {views.map((v) => <td key={v.label} className="num py-2 pl-3 text-right">{get(v.flight)}</td>)}
                    <td className="num py-2 pl-3 text-sm text-mist">{unit}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="mt-14 grid grid-cols-[minmax(0,1fr)] gap-12 md:grid-cols-[repeat(2,minmax(0,1fr))]">
        <LineChart title="Bank angle (+ right down)" xLabel="t" xUnit="s" yUnit="degrees" cursor={play.time} series={series((s) => s.bankDeg)} />
        <LineChart title="Angle of attack" xLabel="t" xUnit="s" yUnit="degrees" cursor={play.time} series={series((s) => s.alphaDeg)} />
        <LineChart title="The air’s twist (+ nose up)" xLabel="t" xUnit="s" yUnit="×10⁻³ N m" cursor={play.time} series={series((s) => s.moment * 1000)} />
        <LineChart title="Sideways position (+ right)" xLabel="t" xUnit="s" yUnit="m" cursor={play.time} series={series((s) => -s.position.y)} />
      </div>
    </div>
  );
}
