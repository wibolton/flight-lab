/** Scenes 3–4: relative velocity, and where the coefficients come from. */
import { useState, type PointerEvent } from 'react';
import { Eq, M } from '../../components/Eq';
import { Slider } from '../../components/Slider';
import { useWidth } from '../../hooks/useWidth';
import { degToRad } from '../../physics/constants';
import { dragCoefficient, dynamicPressure, liftCoefficient, relativeVelocity, reynoldsNumber, TRUSTED_ALPHA_DEG } from '../../physics/forces/aerodynamics';
import { magnitude, vec } from '../../physics/vector';
import { fmt } from '../../utils/format';
import { Arrow, C, Scene, svgPoint } from '../../visualisations/kit';
import { type AirSceneProps } from './shared';

export function WindScene({ params, onChange }: AirSceneProps) {
  const [ref, width] = useWidth<HTMLDivElement>(640);
  const [dragging, setDragging] = useState(false);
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

  const move = (e: PointerEvent<SVGElement>) => {
    if (!dragging) return;
    const q = svgPoint(e);
    setWind((q.x - ox) / k, (oy - q.y) / k);
  };

  return (
    <Scene step="3" title="The disc only feels the air"
      lead={<p>Forces depend on velocity through the air, not over the ground. Looking down from above, drag the wind arrow: a headwind lengthens the arrow the disc feels, a tailwind shortens it.</p>}
      equation={<>
        <Eq tex="\mathbf v_{r}=\mathbf v-\mathbf w" />
        <Eq tex={`|\\mathbf v_r|=${fmt(air, 1)}\\ \\text{m/s}\\quad\\Rightarrow\\quad q=${fmt(dynamicPressure(params.airDensity, air), 0)}\\ \\text{Pa}`} />
      </>}
      algebra={<>
        <p><M>{'\\mathbf v'}</M> is the disc’s velocity over the ground and <M>{'\\mathbf w'}</M> the velocity of the air. Lift and drag use <M>{'\\mathbf v_r'}</M>; position is still updated with <M>{'\\mathbf v'}</M>. Because forces go as <M>{'|\\mathbf v_r|^2'}</M>, a little wind matters a lot.</p>
      </>}>
      <div className="space-y-3">
        <div ref={ref} className="w-full overflow-hidden">
          <svg width={width} height={height} role="img" aria-label={`Ground speed ${fmt(speed, 1)}, wind ${fmt(wind.x, 1)} along and ${fmt(wind.y, 1)} across, air speed ${fmt(air, 1)} metres per second.`}>
            <text x="8" y="18" className="eyebrow" fill={C.mist}>seen from above</text>
            <line x1="0" x2={width} y1={oy} y2={oy} stroke={C.mist} strokeOpacity="0.2" />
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
        </div>
        <p className="num text-sm text-mist">Forces compared with still air at this speed: <span className="text-paper">{fmt(ratio)}×</span></p>
        <Slider label="Wind along the throw (− is a headwind)" unit="m/s" value={wind.x} min={-10} max={10} step={0.5} onChange={(x) => setWind(x, wind.y)} />
        <Slider label="Crosswind (+ blows leftwards)" unit="m/s" value={wind.y} min={-10} max={10} step={0.5} onChange={(y) => setWind(wind.x, y)} />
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
