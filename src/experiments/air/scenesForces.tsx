/** Scenes 1–2: adding the air one force at a time, and the disc as a wing. */
import { useMemo, useState } from 'react';
import { Eq, M } from '../../components/Eq';
import { Slider } from '../../components/Slider';
import { useInView } from '../../hooks/useInView';
import { useLoop } from '../../hooks/useLoop';
import { useWidth } from '../../hooks/useWidth';
import { degToRad } from '../../physics/constants';
import { dragCoefficient, dynamicPressure, liftCoefficient, TRUSTED_ALPHA_DEG } from '../../physics/forces/aerodynamics';
import { sampleAt, simulateDisc, type DiscFlight } from '../../physics/models/discFlight';
import { fmt } from '../../utils/format';
import { Grab, Arrow, C, equalFrame, Scene, Transport, type Px } from '../../visualisations/kit';
import { weight, type AirSceneProps } from './shared';

export const flightPath = (f: DiscFlight, px: Px, py: Px, until = f.flightTime): string =>
  f.samples
    .filter((s) => s.time < until)
    .concat(sampleAt(f, until))
    .map((s, i) => `${i ? 'L' : 'M'}${px(s.position.x).toFixed(1)},${py(s.position.z).toFixed(1)}`)
    .join('');

const STAGES = [
  { key: 'none', label: 'Gravity only', color: C.mist, lift: false, drag: false },
  { key: 'drag', label: '+ drag', color: C.amber, lift: false, drag: true },
  { key: 'both', label: '+ drag + lift', color: C.aqua, lift: true, drag: true },
] as const;

export function AddForcesScene({ params }: AirSceneProps) {
  const [viewRef, inView] = useInView<HTMLDivElement>();
  const [ref, width] = useWidth<HTMLDivElement>(640);
  const [shown, setShown] = useState(3);
  const flights = useMemo(
    () => STAGES.map((s) => simulateDisc({ ...params, lift: s.lift, drag: s.drag })),
    [params],
  );
  const visible = flights.slice(0, shown);
  const T = Math.max(...visible.map((f) => f.flightTime));
  const loop = useLoop(T, inView, 0.8);
  const height = 340;
  const { px, py } = equalFrame(width, height,
    Math.max(8, ...flights.map((f) => f.downrange)), Math.max(4, ...flights.map((f) => f.maxHeight)),
    { l: 16, r: 30, t: 30, b: 34 });

  return (
    <Scene step="1" title="Add the air, one force at a time"
      lead={<p>The same throw, three times. Drag robs the disc of speed, so it falls short of the vacuum path. Then switch on lift and watch it stay up.</p>}
      equation={<Eq tex={['m\\mathbf a=m\\mathbf g', 'm\\mathbf a=m\\mathbf g+\\mathbf F_D', 'm\\mathbf a=m\\mathbf g+\\mathbf F_D+\\mathbf F_L'][shown - 1]} />}
      algebra={<>
        <p>Newton’s second law still holds; only the list of forces grows. Both new forces depend on the velocity, so <M>x</M> and <M>z</M> are now coupled:</p>
        <Eq tex="\frac{d\mathbf v}{dt}=\mathbf g+\frac{\rho A|\mathbf v_{r}|^2}{2m}\left(C_L\,\hat{\mathbf n}_L-C_D\,\hat{\mathbf v}_{r}\right)" />
        <p>There is no formula for the answer. The paths here are computed in steps of 0.01 s (Runge–Kutta); Experiment 05 will open that up.</p>
      </>}>
      <div ref={viewRef} className="space-y-3">
        <div className="flex flex-wrap gap-2 text-sm" role="group" aria-label="Forces included">
          {STAGES.map((s, i) => (
            <button key={s.key} type="button" aria-pressed={shown === i + 1} onClick={() => { setShown(i + 1); loop.seek(0); if (!loop.playing) loop.toggle(); }}
              className={`border px-3 py-1 ${i < shown ? 'text-paper' : 'text-mist'} ${shown === i + 1 ? 'bg-white/10' : ''}`} style={{ borderColor: s.color }}>
              {s.label}
            </button>
          ))}
        </div>
        <div ref={ref} className="w-full overflow-hidden">
          <svg width={width} height={height} role="img"
            aria-label={visible.map((f, i) => `${STAGES[i].label}: ${fmt(f.range, 1)} metres`).join(', ')}>
            <line x1="0" x2={width} y1={py(0)} y2={py(0)} stroke={C.mist} strokeOpacity="0.4" />
            {visible.map((f, i) => {
              const s = sampleAt(f, loop.time);
              return (
                <g key={STAGES[i].key}>
                  <path d={flightPath(f, px, py)} fill="none" stroke={STAGES[i].color} strokeOpacity="0.45" strokeDasharray="3 5" />
                  <path d={flightPath(f, px, py, Math.min(loop.time, f.flightTime))} fill="none" stroke={STAGES[i].color} strokeWidth="2.5" />
                  <circle cx={px(s.position.x)} cy={py(s.position.z)} r="6" fill={STAGES[i].color} />
                </g>
              );
            })}
          </svg>
        </div>
        <ul className="num flex flex-wrap gap-x-5 text-sm">
          {visible.map((f, i) => <li key={STAGES[i].key} style={{ color: STAGES[i].color }}>{STAGES[i].label}: {fmt(f.range, 1)} m in {fmt(f.flightTime, 1)} s</li>)}
        </ul>
        <Transport loop={loop} duration={T} />
      </div>
    </Scene>
  );
}

/** A qualitative picture of flow past a tilted disc: not a fluid simulation. */
function streamline(y0: number, cl: number, cx: number, cy: number, r: number, width: number): string {
  return Array.from({ length: 61 }, (_, i) => {
    const x = (width * i) / 60;
    const u = (x - cx) / r;
    const near = Math.exp(-((y0 / (r * 1.1)) ** 2));
    const bulge = Math.sign(y0 || 1) * r * 0.22 * Math.exp(-u * u * 1.4) * near; // flow parts around the disc
    const turn = cl * r * 0.32 * near * (-Math.exp(-((u + 0.8) ** 2)) + 0.9 / (1 + Math.exp(-2 * (u - 0.8))));
    return `${i ? 'L' : 'M'}${x.toFixed(1)},${(cy + y0 + bulge + turn).toFixed(1)}`;
  }).join('');
}

export function WingScene({ params }: AirSceneProps) {
  const [ref, width] = useWidth<HTMLDivElement>(640);
  const [alphaDeg, setAlpha] = useState(10);
  const [speed, setSpeed] = useState(14);
  const alpha = degToRad(alphaDeg);
  const cl = liftCoefficient(params.coefficients, alpha);
  const cd = dragCoefficient(params.coefficients, alpha);
  const q = dynamicPressure(params.airDensity, speed);
  const lift = q * params.area * cl;
  const drag = q * params.area * cd;
  const W = weight(params);

  const height = 360;
  const cx = width * 0.45;
  const cy = 200;
  const r = Math.min(110, width * 0.22);
  const perN = 34; // pixels per newton
  const clampLen = (n: number) => Math.max(-160, Math.min(160, n * perN));

  // Lift against speed at this angle, with the weight for comparison.
  const chartH = 130;
  const vMax = 30;
  const liftAt = (v: number) => dynamicPressure(params.airDensity, v) * params.area * cl;
  const yMax = Math.max(W * 1.5, liftAt(vMax));
  const gx = (v: number) => 34 + (v / vMax) * (width - 48);
  const gy = (f: number) => chartH - 22 - (Math.max(0, f) / yMax) * (chartH - 34);
  const balance = cl > 0 ? Math.sqrt((2 * W) / (params.airDensity * params.area * cl)) : Infinity;

  return (
    <Scene step="2" title="A disc is a wing"
      lead={<p>In the disc’s own frame the air streams past it. Tilt the nose up and the air is turned downwards, so the disc is pushed up, and also back. Double the speed and both forces quadruple.</p>}
      equation={<>
        <Eq tex={`q=\\tfrac12\\rho v^2=${fmt(q, 1)}\\ \\text{Pa}`} />
        <Eq tex={`F_L=qAC_L=${fmt(q, 1)}\\times${params.area}\\times${fmt(cl)}=${fmt(lift)}\\ \\text{N}`} />
        <Eq tex={`F_D=qAC_D=${fmt(q, 1)}\\times${params.area}\\times${fmt(cd)}=${fmt(drag)}\\ \\text{N}`} />
      </>}
      algebra={<>
        <p>Air of density <M>\rho</M> (kg/m³) moving at speed <M>v</M> carries kinetic energy <M>{'\\tfrac12\\rho v^2'}</M> per cubic metre. That is the dynamic pressure <M>q</M>. Multiplying by the disc area <M>A</M> gives a force, and a dimensionless coefficient says how much of it the shape captures.</p>
        <Eq tex="[qA]=\frac{\mathsf M}{\mathsf L^3}\cdot\frac{\mathsf L^2}{\mathsf T^2}\cdot\mathsf L^2=\frac{\mathsf{ML}}{\mathsf T^2}" />
        <p>Lift is defined perpendicular to the oncoming air and drag parallel to it. The angle of attack <M>\alpha</M> is between the oncoming air and the plane of the disc.</p>
      </>}>
      <div className="space-y-3">
        <div ref={ref} className="w-full overflow-hidden">
          <svg width={width} height={height} role="img" aria-label={`Disc at ${alphaDeg} degrees angle of attack: lift ${fmt(lift)} newtons, drag ${fmt(drag)} newtons, weight ${fmt(W)} newtons.`}>
            {[-105, -75, -48, -24, 24, 48, 75, 105].map((y0) => (
              <path key={y0} d={streamline(y0, cl, cx, cy, r, width)} fill="none" stroke={C.peri} strokeOpacity="0.55" strokeWidth="1.5"
                className="flow" style={{ animationDuration: `${Math.max(0.25, 12 / Math.max(speed, 1))}s` }} />
            ))}
            <g transform={`translate(${cx} ${cy}) rotate(${alphaDeg})`}>
              <path d={`M${-r},8 Q${-r},-14 ${-r * 0.55},-17 L${r * 0.55},-17 Q${r},-14 ${r},8 L${r - 9},8 Q${r - 12},-7 ${r * 0.5},-8 L${-r * 0.5},-8 Q${-r + 12},-7 ${-r + 9},8 Z`}
                fill={C.paper} />
            </g>
            <line x1={cx - r - 40} x2={cx + r + 20} y1={cy} y2={cy} stroke={C.mist} strokeDasharray="3 5" strokeOpacity="0.6" />
            <text x={cx - r - 40} y={cy + 18} fill={C.mist} fontSize="13" fontStyle="italic">α = {fmt(alphaDeg, 0)}°</text>
            <Arrow x1={cx} y1={cy} x2={cx} y2={cy - clampLen(lift)} color={C.aqua} width={4} label="L" />
            <Arrow x1={cx} y1={cy} x2={cx + clampLen(drag)} y2={cy} color={C.amber} width={4} label="D" />
            <Arrow x1={cx} y1={cy} x2={cx} y2={cy + clampLen(W)} color={C.paper} width={2} label="mg" />
            <Arrow x1={14} y1={24} x2={74} y2={24} color={C.peri} />
            <text x="14" y="48" fill={C.mist} fontSize="12">oncoming air</text>
            <text x={width - 6} y={height - 6} textAnchor="end" fill={C.mist} fontSize="11">flow lines are a sketch, not a simulation</text>
            <Grab x={cx - r * Math.cos(alpha)} y={cy - r * Math.sin(alpha)} label="Drag to tilt the disc"
              onDrag={(p) => setAlpha(Math.round(Math.max(-10, Math.min(45, (Math.atan2(cy - p.y, cx - p.x) * 180) / Math.PI))))} />
          </svg>
          <svg width={width} height={chartH} role="img" aria-label={`Lift against speed. Lift equals weight at ${Number.isFinite(balance) ? fmt(balance, 1) : 'no'} metres per second.`}>
            <line x1="34" x2={width - 14} y1={gy(0)} y2={gy(0)} stroke={C.mist} strokeOpacity="0.5" />
            <line x1="34" x2={width - 14} y1={gy(W)} y2={gy(W)} stroke={C.paper} strokeDasharray="4 4" />
            <text x={width - 14} y={gy(W) - 5} textAnchor="end" fill={C.paper} fontSize="11">weight {fmt(W)} N</text>
            <path d={Array.from({ length: 61 }, (_, i) => `${i ? 'L' : 'M'}${gx(i / 2)},${gy(liftAt(i / 2))}`).join('')} fill="none" stroke={C.aqua} strokeWidth="2" />
            <circle cx={gx(speed)} cy={gy(lift)} r="6" fill={C.aqua} stroke={C.night} strokeWidth="2" />
            {balance <= vMax && <circle cx={gx(balance)} cy={gy(W)} r="4" fill="none" stroke={C.paper} strokeWidth="2" />}
            <g className="num" fontSize="11" fill={C.mist}>
              <text x="34" y={chartH - 6}>0</text>
              <text x={gx(vMax)} y={chartH - 6} textAnchor="end">{vMax} m/s</text>
              <text x="6" y="12">lift / N, against speed</text>
            </g>
          </svg>
        </div>
        <p className="num text-sm text-mist">
          {Number.isFinite(balance) ? <>At this angle, lift matches weight at <span className="text-paper">{fmt(balance, 1)} m/s</span>.</> : 'At this angle the disc is pushed down, not up.'}
          {Math.abs(alphaDeg) > TRUSTED_ALPHA_DEG && <span className="text-amber"> Beyond ±{TRUSTED_ALPHA_DEG}° these fits are not trustworthy: a real disc stalls.</span>}
        </p>
        <p className="text-sm text-mist">Drag the amber point on the nose to tilt the disc, or use the slider.</p>
        <Slider label="Angle of attack" symbol="α" unit="°" value={alphaDeg} min={-10} max={45} step={1} digits={0} onChange={setAlpha} />
        <Slider label="Air speed" symbol="v" unit="m/s" value={speed} min={0} max={30} step={0.5} onChange={setSpeed} />
      </div>
    </Scene>
  );
}
