/** Scenes 3–4: relative velocity, and where the coefficients come from. */
import { useSceneClock } from '../../hooks/useSceneClock';
import { useMemo, useState, type PointerEvent } from 'react';
import { Eq, M } from '../../components/Eq';
import { Slider } from '../../components/Slider';
import { useWidth } from '../../hooks/useWidth';
import { degToRad } from '../../physics/constants';
import { dragCoefficient, dynamicPressure, liftCoefficient, relativeVelocity, reynoldsNumber, TRUSTED_ALPHA_DEG } from '../../physics/forces/aerodynamics';
import { sampleAt, simulateDisc } from '../../physics/models/discFlight';
import { magnitude, vec } from '../../physics/vector';
import { fmt } from '../../utils/format';
import { Arrow, C, Grab, PlayButton, Scene, svgPoint } from '../../visualisations/kit';
import { type AirSceneProps } from './shared';

/** The whole throw seen from above by someone standing still: the same throw with and without the wind. */
function GroundView({ params, width, time, onWind }: {
  params: AirSceneProps['params']; width: number; time: number; onWind: (x: number, y: number) => void;
}) {
  const { wind } = params;
  const flight = useMemo(() => simulateDisc(params), [params]);
  const still = useMemo(() => simulateDisc({ ...params, wind: vec() }), [params]);
  const height = 360;
  const all = [...flight.samples, ...still.samples].map((q) => q.position);
  const xMin = Math.min(0, ...all.map((q) => q.x));
  const xMax = Math.max(35, ...all.map((q) => q.x));
  const yMax = Math.max(8, ...all.map((q) => Math.abs(q.y)));
  const top = 110; // room for the wind control
  const k = Math.min((width - 40) / (xMax - xMin), (height - top - 30) / (2 * yMax));
  const mid = top + (height - top - 30) / 2;
  const px = (x: number) => 20 + (x - xMin) * k;
  const py = (y: number) => mid - y * k;
  const d = (f: typeof flight) => f.samples.map((q, i) => `${i ? 'L' : 'M'}${px(q.position.x).toFixed(1)},${py(q.position.y).toFixed(1)}`).join('');
  const t = time % (Math.max(flight.flightTime, still.flightTime) + 1);
  const now = sampleAt(flight, t);
  const ghost = sampleAt(still, t);
  const flying = t < flight.flightTime;
  const x = px(now.position.x);
  const y = py(now.position.y);
  const wrap = (v: number, size: number) => ((v % size) + size) % size;
  const dial = { x: width - 66, y: 62, k: 4 };
  const calm = magnitude(wind) === 0;
  const landing = (f: typeof flight) => `${fmt(f.downrange, 1)} m on, ${fmt(Math.abs(f.drift), 1)} m ${f.drift >= 0 ? 'left' : 'right'}`;
  return (
    <>
      <svg width={width} height={height} role="img" aria-label={`From above. With this wind the disc lands ${landing(flight)}; in still air ${landing(still)}.`}>
        <g fill={C.peri} stroke={C.peri} strokeOpacity="0.45" strokeWidth="2.5" strokeLinecap="round">
          {Array.from({ length: 36 }, (_, i) => {
            const sx = wrap(i * 137.5 + wind.x * k * time, width);
            const sy = wrap(i * 89.3 + (i % 7) * 23 - wind.y * k * time, height);
            return <line key={i} x1={sx} y1={sy} x2={sx - wind.x * 1.6 - 0.1} y2={sy + wind.y * 1.6} />;
          })}
        </g>
        <text x="8" y="18" className="eyebrow" fill={C.mist}>seen from above</text>
        <path d={d(still)} fill="none" stroke={C.paper} strokeOpacity="0.6" strokeDasharray="4 4" strokeWidth="1.5" />
        <path d={d(flight)} fill="none" stroke={C.aqua} strokeWidth="2.5" />
        <circle cx={px(0)} cy={py(0)} r="4" fill={C.paper} />
        <text x={px(0) - 6} y={py(0) + 20} fill={C.mist} fontSize="12">thrower</text>
        <circle cx={px(ghost.position.x)} cy={py(ghost.position.y)} r="9" fill="none" stroke={C.paper} strokeDasharray="3 3" />
        <circle cx={x} cy={y} r="10" fill={C.aqua} stroke={C.paper} />
        {flying && (
          <g>
            <Arrow x1={x} y1={y} x2={x + now.velocity.x * 3} y2={y - now.velocity.y * 3} color={C.paper} width={2} />
            <Arrow x1={x} y1={y} x2={x + now.relative.x * 3} y2={y - now.relative.y * 3} color={C.aqua} width={3} />
          </g>
        )}
        <circle cx={dial.x} cy={dial.y} r="44" fill={C.night} fillOpacity="0.8" stroke={C.mist} strokeOpacity="0.3" />
        {!calm && <Arrow x1={dial.x} y1={dial.y} x2={dial.x + wind.x * dial.k} y2={dial.y - wind.y * dial.k} color={C.peri} width={3} />}
        <text x={dial.x} y="12" textAnchor="middle" fontSize="12" fill={C.peri}>wind, w</text>
        <Grab x={dial.x + wind.x * dial.k} y={dial.y - wind.y * dial.k} label="Drag to set the wind"
          onDrag={(q) => onWind((q.x - dial.x) / dial.k, (dial.y - q.y) / dial.k)} />
      </svg>
      <p className="num text-sm text-mist">
        t = {fmt(Math.min(t, flight.flightTime), 1)} s: <span className="text-paper">over the ground {fmt(magnitude(now.velocity), 1)} m/s</span>, <span className="text-aqua">felt by disc {fmt(magnitude(now.relative), 1)} m/s</span>
      </p>
      <p className="text-sm text-mist">
        Lands <span className="text-aqua">{landing(flight)}</span>. Dashed, in still air: {landing(still)}.
        {calm && ' There is no wind yet: drag the amber point to add some.'}
      </p>
    </>
  );
}

export function WindScene({ params, onChange }: AirSceneProps) {
  const [ref, width] = useWidth<HTMLDivElement>(640);
  const [dragging, setDragging] = useState(false);
  const [fromDisc, setFromDisc] = useState(true);
  const clock = useSceneClock();
  const { wind, speed } = params;
  const ground = vec(speed, 0, 0);
  const rel = relativeVelocity(ground, wind);
  const air = magnitude(rel);
  const ratio = speed > 0 ? (air / speed) ** 2 : 0;

  // Seen from above: x to the right, y (left of the thrower) upwards.
  const height = 320;
  const ox = width * 0.24;
  const oy = height / 2;
  const k = Math.min((width - ox - 30) / Math.max(18, speed + 10), 130 / 10);
  const gx = ox + speed * k;
  const wx = ox + wind.x * k;
  const wy = oy - wind.y * k;
  const snap = (v: number) => Math.max(-10, Math.min(10, Math.round(v * 2) / 2));
  const setWind = (x: number, y: number) => onChange({ ...params, wind: vec(snap(x), snap(y), 0) });

  // Riding along, everything else moves backwards: the air passes at the wind minus our own velocity.
  const PACE = 9; // screen pixels per second for each m/s
  const drift = { x: (wind.x - speed) * PACE, y: -wind.y * PACE };
  const wrap = (v: number, size: number) => ((v % size) + size) % size;
  const move = (e: PointerEvent<SVGElement>) => {
    if (!dragging) return;
    const q = svgPoint(e);
    setWind((q.x - ox) / k, (oy - q.y) / k);
  };

  return (
    <Scene step="3" title="The disc only feels the air"
      lead={<p>Forces depend on velocity through the air, not over the ground. Looking down from above, drag the wind arrow: a headwind lengthens the arrow the disc feels, a tailwind shortens it. Then stand on the ground and watch what that does to the whole throw.</p>}
      equation={<>
        <Eq tex="\mathbf v_{r}=\mathbf v-\mathbf w" />
        <Eq tex={`|\\mathbf v_r|=${fmt(air, 1)}\\ \\text{m/s}\\quad\\Rightarrow\\quad q=${fmt(dynamicPressure(params.airDensity, air), 0)}\\ \\text{Pa}`} />
      </>}
      algebra={<>
        <p><M>{'\\mathbf v'}</M> is the disc’s velocity over the ground and <M>{'\\mathbf w'}</M> the velocity of the air. Lift and drag use <M>{'\\mathbf v_r'}</M>; position is still updated with <M>{'\\mathbf v'}</M>. Because forces go as <M>{'|\\mathbf v_r|^2'}</M>, a little wind matters a lot.</p>
      </>}>
      <div ref={clock.ref} className="space-y-3">
        <div className="flex flex-wrap gap-2 text-sm" role="group" aria-label="Point of view">
          {([[true, 'Ride with the disc'], [false, 'Stand on the ground']] as const).map(([value, name]) => (
            <button key={name} type="button" aria-pressed={fromDisc === value} onClick={() => setFromDisc(value)}
              className="border border-white/25 px-3 py-1 text-mist aria-pressed:border-aqua aria-pressed:bg-aqua/15 aria-pressed:text-paper">{name}</button>
          ))}
          <PlayButton clock={clock} />
        </div>
        <div ref={ref} className="w-full overflow-hidden">
          {!fromDisc ? <GroundView params={params} width={width} time={clock.time} onWind={setWind} /> : (
          <svg width={width} height={height} role="img" aria-label={`Ground speed ${fmt(speed, 1)}, wind ${fmt(wind.x, 1)} along and ${fmt(wind.y, 1)} across, air speed ${fmt(air, 1)} metres per second.`}>
            <text x="8" y="18" className="eyebrow" fill={C.mist}>seen from above</text>
            <line x1="0" x2={width} y1={oy} y2={oy} stroke={C.mist} strokeOpacity="0.2" />
            <g stroke={C.peri} strokeOpacity="0.6" strokeWidth="3" strokeLinecap="round">
              {Array.from({ length: 40 }, (_, i) => {
                const x = wrap(i * 137.5 + drift.x * clock.time, width + 40) - 20;
                const y = wrap(i * 89.3 + (i % 7) * 23 + drift.y * clock.time, height);
                const long = Math.hypot(drift.x, drift.y) / 14;
                const way = Math.atan2(drift.y, drift.x);
                return <line key={i} x1={x} y1={y} x2={x - long * Math.cos(way) - 0.1} y2={y - long * Math.sin(way)} />;
              })}
            </g>
            <circle cx={ox} cy={oy} r="20" fill={C.paper} fillOpacity="0.2" stroke={C.paper} />
            <Arrow x1={ox} y1={oy} x2={gx} y2={oy} color={C.paper} width={3} />
            <text x={(ox + gx) / 2} y={oy + 20} textAnchor="middle" fill={C.paper} fontSize="13">v over ground {fmt(speed, 1)}</text>
            <Arrow x1={ox} y1={oy} x2={wx} y2={wy} color={C.peri} width={3} />
            <Arrow x1={wx} y1={wy} x2={gx} y2={oy} color={C.aqua} width={4} />
            <text x={(wx + gx) / 2} y={(wy + oy) / 2 - 12} textAnchor="middle" fill={C.aqua} fontSize="14">felt by disc {fmt(air, 1)}</text>
            <circle cx={ox} cy={oy} r="4" fill={C.paper} />
            <g style={{ cursor: 'grab', touchAction: 'none' }}
              onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setDragging(true); }}
              onPointerMove={move} onPointerUp={() => setDragging(false)} onPointerCancel={() => setDragging(false)}>
              <circle cx={wx} cy={wy} r="22" fill="transparent" />
              <circle cx={wx} cy={wy} r="10" fill={C.peri} fillOpacity="0.3" stroke={C.peri} strokeWidth="2" />
              <text x={wx} y={wy - 30} textAnchor="middle" fill={C.peri} fontSize="13">wind</text>
            </g>
          </svg>
          )}
        </div>
        <p className="num text-sm text-mist">Forces compared with still air at this speed: <span className="text-paper">{fmt(ratio)}×</span></p>
        <Slider label="Wind along the throw (− is a headwind)" symbol="w_x" unit="m/s" value={wind.x} min={-10} max={10} step={0.5} onChange={(x) => setWind(x, wind.y)} />
        <Slider label="Crosswind (+ blows leftwards)" symbol="w_y" unit="m/s" value={wind.y} min={-10} max={10} step={0.5} onChange={(y) => setWind(wind.x, y)} />
      </div>
    </Scene>
  );
}

export function CoefficientScene({ params }: AirSceneProps) {
  const [ref, width] = useWidth<HTMLDivElement>(640);
  const [alphaDeg, setAlpha] = useState(10);
  const c = params.coefficients;
  const a0 = -10;
  const a1 = 45;
  const plotH = 160;
  const gx = (a: number) => 36 + ((a - a0) / (a1 - a0)) * (width - 50);
  const curves = [
    { name: 'Lift coefficient C_L', color: C.aqua, f: (d: number) => liftCoefficient(c, degToRad(d)) },
    { name: 'Drag coefficient C_D', color: C.amber, f: (d: number) => dragCoefficient(c, degToRad(d)) },
  ];
  const re = reynoldsNumber(params.airDensity, params.speed, 2 * Math.sqrt(params.area / Math.PI));

  return (
    <Scene step="4" title="The numbers are measured, not universal"
      lead={<p>The two coefficients are not constants of nature. They depend on the angle of attack, the disc’s shape and the flow, and someone has to measure or fit them.</p>}
      equation={<>
        <Eq tex={`C_L=${c.cl0}+${c.clAlpha}\\,\\alpha`} />
        <Eq tex={`C_D=${c.cd0}+${c.cdAlpha}\\,(\\alpha-\\alpha_0)^2,\\quad\\alpha_0=${c.alpha0Deg}^\\circ`} />
        <p className="text-center text-sm text-ink-soft">α in radians inside the formulas</p>
      </>}
      algebra={<>
        <p><strong>Source.</strong> These are fits by S. A. Hummel (2003), as reported in V. R. Morrison, <em>The Physics of Frisbees</em> (2005). These two formulas were checked against Morrison’s paper. We have since read Hummel’s thesis, whose summary table does not list this pair, so treat the attribution as Morrison’s. Its drag matches the thesis’s straight-line fit to Potts and Crowther’s wind tunnel data (<M>{'C_{D0}=0.08'}</M>, 2.72), but that fit has <M>{'C_{L0}=0.2'}</M> and a lift slope of 2.96, about twice the 1.4 used here. We do not know why. So this page’s disc gets much less lift than the measured one in Experiment 04. Morrison’s text gives <M>{'C_{L0}=0.15'}</M> but the paper’s program uses 0.10; we use 0.15. The value of <M>{'\\alpha_0'}</M> comes from that program.</p>
        <p><strong>Status.</strong> Published estimates for an Ultimate-style disc, not measurements of any particular model. They stay the same when you change the disc’s mass or diameter, so another size is an estimate. The ±{TRUSTED_ALPHA_DEG}° limit is our own caution, not a measured stall angle.</p>
        <p><strong>Reynolds number.</strong> <M>{'\\mathrm{Re}=\\rho vD/\\mu'}</M> compares inertia with viscosity in the flow. Coefficients can change with it; this model ignores that.</p>
      </>}>
      <div className="space-y-3">
        <div ref={ref} className="w-full overflow-hidden">
          {curves.map(({ name, color, f }) => {
            const pts = Array.from({ length: 112 }, (_, i) => a0 + (i * (a1 - a0)) / 111);
            const hi = Math.max(...pts.map(f));
            const lo = Math.min(0, ...pts.map(f));
            const gy = (v: number) => 26 + ((hi - v) / (hi - lo)) * (plotH - 46);
            return (
              <svg key={name} width={width} height={plotH} role="img" aria-label={`${name} at ${alphaDeg} degrees is ${fmt(f(alphaDeg))}.`}>
                <rect x={gx(TRUSTED_ALPHA_DEG)} y="20" width={gx(a1) - gx(TRUSTED_ALPHA_DEG)} height={plotH - 40} fill={C.mist} fillOpacity="0.12" />
                <line x1="36" x2={width - 14} y1={gy(0)} y2={gy(0)} stroke={C.mist} strokeOpacity="0.5" />
                <line x1={gx(0)} x2={gx(0)} y1="20" y2={plotH - 20} stroke={C.mist} strokeOpacity="0.25" />
                <path d={pts.map((d, i) => `${i ? 'L' : 'M'}${gx(d)},${gy(f(d))}`).join('')} fill="none" stroke={color} strokeWidth="2" />
                <line x1={gx(alphaDeg)} x2={gx(alphaDeg)} y1="20" y2={plotH - 20} stroke={C.paper} strokeOpacity="0.4" />
                <circle cx={gx(alphaDeg)} cy={gy(f(alphaDeg))} r="6" fill={color} stroke={C.night} strokeWidth="2" />
                <text x="6" y="13" fill={C.paper} fontSize="12">{name.replace('_', '')} = {fmt(f(alphaDeg))}</text>
                <g className="num" fontSize="11" fill={C.mist}>
                  <text x="30" y={gy(hi) + 4} textAnchor="end">{fmt(hi, 1)}</text>
                  <text x="30" y={gy(0) + 4} textAnchor="end">0</text>
                  {[-10, 0, 15, 30, 45].map((t) => <text key={t} x={gx(t)} y={plotH - 6} textAnchor="middle">{t}°</text>)}
                  <text x={gx(a1)} y="32" textAnchor="end">untrusted</text>
                </g>
              </svg>
            );
          })}
        </div>
        <Slider label="Angle of attack" symbol="α" unit="°" value={alphaDeg} min={a0} max={a1} step={1} digits={0} onChange={setAlpha} />
        <p className="num text-sm text-mist">Reynolds number at {fmt(params.speed, 1)} m/s: <span className="text-paper">{fmt(re / 1e5)} × 10⁵</span></p>
      </div>
    </Scene>
  );
}
