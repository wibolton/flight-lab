import { useState } from 'react';
import { Slider } from '../../components/Slider';
import { useInView } from '../../hooks/useInView';
import { useSpinClock } from '../../hooks/useSpinClock';
import { useWidth } from '../../hooks/useWidth';
import { angularMomentum, momentOfInertia, rpmToRadPerSec, spinEnergy, tiltAfterNudgeDeg } from '../../physics/rotation/spin';
import { fmt } from '../../utils/format';
import { C } from '../../visualisations/kit';
import { LineChart, type Series } from '../../visualisations/LineChart';
import { DEFAULT_SPIN_B } from './presets';
import { angleAt, DEFAULT_SPIN, SLOW, TopDisc, type SpinSceneProps, type SpinState } from './shared';

const chip = (on: boolean) =>
  `border px-3 py-1 text-sm transition-colors ${on ? 'border-aqua bg-aqua/15 text-paper' : 'border-white/20 text-mist hover:text-paper'}`;

export function analyse(s: SpinState, impulse: number) {
  const omega = rpmToRadPerSec(s.rpm);
  const inertia = momentOfInertia(s);
  const momentum = angularMomentum(inertia, omega);
  return { omega, inertia, momentum, energy: spinEnergy(inertia, omega), rimSpeed: omega * s.radius, tilt: tiltAfterNudgeDeg(momentum, impulse) };
}

/** `params` is disc A, shared with the scenes above. */
interface Props extends SpinSceneProps {
  b: SpinState;
  compare: boolean;
  setB: (p: SpinState) => void;
  setCompare: (v: boolean) => void;
}

export function Lab({ params: a, onChange: setA, b, compare, setB, setCompare }: Props) {
  const [editing, setEditing] = useState<'A' | 'B'>('A');
  const [impulse, setImpulse] = useState(0.05);
  const [viewRef, inView] = useInView<HTMLDivElement>();
  const [ref, width] = useWidth<HTMLDivElement>(700);
  const clock = useSpinClock(inView);

  const discs: { label: 'A' | 'B'; color: string; dash?: string; state: SpinState }[] = [{ label: 'A', color: C.aqua, state: a }];
  if (compare) discs.push({ label: 'B', color: C.peri, dash: '9 5', state: b });
  const results = discs.map((d) => analyse(d.state, impulse));
  const active = compare && editing === 'B' ? 1 : 0;
  const params = active ? b : a;
  const thumb = active ? C.peri : C.aqua;
  const update = (patch: Partial<SpinState>) => (active ? setB : setA)({ ...params, ...patch });

  const column = width / discs.length;
  const R = Math.min(100, column * 0.36);
  // Leaves room for a disc turned a full 90° between the top view and the label.
  const sideY = R * 2.8 + 40;
  const height = sideY + R * 0.8 + 24;

  const stats: [string, string, number, (i: number) => number][] = [
    ['Angular velocity ω', 'rad/s', 1, (i) => results[i].omega],
    ['Moment of inertia I', '×10⁻³ kg m²', 3, (i) => results[i].inertia * 1000],
    ['Angular momentum L', 'N m s', 3, (i) => results[i].momentum],
    ['Spin energy ½Iω²', 'J', 2, (i) => results[i].energy],
    ['Speed of the rim', 'm/s', 1, (i) => results[i].rimSpeed],
    ['Turn from the knock δ', '°', 1, (i) => results[i].tilt],
  ];

  const lines = (f: (s: SpinState, x: number) => number, end: number): Series[] =>
    discs.map((d) => ({ name: compare ? `disc ${d.label}` : 'disc', color: d.color, dash: d.dash, end, f: (x) => f(d.state, x) }));
  const markers = (x: (s: SpinState) => number, y: (i: number) => number) => discs.map((d, i) => ({ x: x(d.state), y: y(i), color: d.color }));

  return (
    <div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[19rem_minmax(0,1fr)]">
        <div className="order-2 space-y-4 lg:order-1">
          <div className="flex flex-wrap gap-2">
            <button type="button" className={chip(compare)} aria-pressed={compare} onClick={() => setCompare(!compare)}>Compare two discs</button>
            {compare && <button type="button" className={chip(false)} onClick={() => setB(a)}>Copy A → B</button>}
          </div>
          {compare && (
            <div className="flex gap-2" role="group" aria-label="Disc to edit">
              {(['A', 'B'] as const).map((l, i) => (
                <button key={l} type="button" aria-pressed={active === i} onClick={() => setEditing(l)}
                  className={`flex-1 border-b-2 py-1 ${active === i ? 'text-paper' : 'text-mist'}`}
                  style={{ borderColor: active === i ? (i ? C.peri : C.aqua) : 'transparent' }}>
                  Edit {l} {i ? '(dashed)' : '(solid)'}
                </button>
              ))}
            </div>
          )}
          <Slider label="Spin rate" symbol="ω" unit="RPM" value={params.rpm} min={0} max={1200} step={10} digits={0} color={thumb} onChange={(rpm) => update({ rpm })} />
          <Slider label="Mass in the rim" symbol="f" unit="%" value={params.rim * 100} min={0} max={100} step={1} digits={0} color={thumb} onChange={(v) => update({ rim: v / 100 })} />
          <Slider label="Disc mass" symbol="m" unit="kg" value={params.mass} min={0.1} max={0.3} step={0.005} digits={3} color={thumb} onChange={(mass) => update({ mass })} />
          <Slider label="Radius" symbol="R" unit="cm" value={params.radius * 100} min={8} max={18} step={0.05} digits={2} color={thumb} onChange={(cm) => update({ radius: cm / 100 })} />
          <div className="border-t border-white/10 pt-3">
            <Slider label="Knock (both discs)" symbol="J" unit="N m s" value={impulse} min={0} max={0.15} step={0.005} digits={3} onChange={setImpulse} />
          </div>
          <button type="button" className="text-sm text-mist underline" onClick={() => { setA(DEFAULT_SPIN); setB(DEFAULT_SPIN_B); setCompare(false); setImpulse(0.05); }}>
            Reset to defaults
          </button>
        </div>

        <div ref={viewRef} className="order-1 min-w-0 lg:order-2">
          <div ref={ref} className="w-full overflow-hidden">
            <svg width={width} height={height} role="img"
              aria-label={discs.map((d, i) => `Disc ${d.label}: ${fmt(d.state.rpm, 0)} RPM, turned ${fmt(results[i].tilt, 1)} degrees by the knock.`).join(' ')}>
              {discs.map((d, i) => {
                const x = column * i + column / 2;
                const r = R * Math.min(1, d.state.radius / Math.max(...discs.map((q) => q.state.radius)));
                return (
                  <g key={d.label}>
                    <TopDisc cx={x} cy={R + 24} r={r} angle={angleAt(d.state.rpm, clock.time)} rim={d.state.rim} color={compare ? d.color : C.paper} />
                    <text x={x} y="14" textAnchor="middle" fill={d.color} fontSize="13">{compare ? `${d.label} · ` : ''}{fmt(d.state.rpm, 0)} RPM</text>
                    <line x1={x - r - 10} x2={x + r + 10} y1={sideY} y2={sideY} stroke={C.mist} strokeDasharray="3 5" strokeOpacity="0.5" />
                    <ellipse cx={x} cy={sideY} rx={r * 0.8} ry="8" fill={compare ? d.color : C.paper} transform={`rotate(${results[i].tilt} ${x} ${sideY})`} />
                    <text x={x} y={height - 6} textAnchor="middle" className="num" fontSize="13" fill={C.paper}>δ = {fmt(results[i].tilt, 1)}°</text>
                  </g>
                );
              })}
            </svg>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-mist">
            <button type="button" className={`${chip(true)} w-24`} onClick={clock.toggle}>{clock.playing ? 'Pause' : 'Play'}</button>
            <span>Above: from the top, {SLOW}× slower than real life. Below: how far the knock turns it, seen from the side.</span>
          </div>

          <div className="mt-8 overflow-x-auto">
            <table className="w-full text-left">
              <thead className="eyebrow text-mist">
                <tr>
                  <th className="py-2 font-normal">Quantity</th>
                  {discs.map((d) => <th key={d.label} className="py-2 text-right font-normal">{compare ? `Disc ${d.label}` : 'This disc'}</th>)}
                  <th className="py-2 pl-3 font-normal">Unit</th>
                </tr>
              </thead>
              <tbody>
                {stats.map(([name, unit, digits, get]) => (
                  <tr key={name} className="border-t border-white/10">
                    <th scope="row" className="py-2 pr-3 font-normal text-mist">{name}</th>
                    {discs.map((d, i) => <td key={d.label} className="num py-2 pl-3 text-right">{fmt(get(i), digits)}</td>)}
                    <td className="num py-2 pl-3 text-sm text-mist">{unit}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="mt-14 grid grid-cols-[minmax(0,1fr)] gap-12 md:grid-cols-[repeat(2,minmax(0,1fr))]">
        <LineChart title="Turn from the knock against spin" xLabel="spin" xUnit="RPM" yUnit="degrees"
          series={lines((s, rpm) => analyse({ ...s, rpm }, impulse).tilt, 1200)} markers={markers((s) => s.rpm, (i) => results[i].tilt)} />
        <LineChart title="Angular momentum against rim share" xLabel="f" xUnit="%" yUnit="N m s"
          series={lines((s, f) => analyse({ ...s, rim: f / 100 }, impulse).momentum, 100)} markers={markers((s) => s.rim * 100, (i) => results[i].momentum)} />
        <LineChart title="Spin energy against spin" xLabel="spin" xUnit="RPM" yUnit="J"
          series={lines((s, rpm) => analyse({ ...s, rpm }, impulse).energy, 1200)} markers={markers((s) => s.rpm, (i) => results[i].energy)} />
      </div>
    </div>
  );
}
