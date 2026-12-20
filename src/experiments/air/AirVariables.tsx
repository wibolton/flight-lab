import { useState } from 'react';
import { MeetVariables, type Variable } from '../../components/MeetVariables';
import { DEFAULT_THROW } from '../../physics/models/discFlight';
import { degToRad } from '../../physics/constants';
import { AIR_VISCOSITY, aeroForces, discNormal, reynoldsNumber } from '../../physics/forces/aerodynamics';
import { magnitude, vec } from '../../physics/vector';
import { fmt } from '../../utils/format';
import { useSceneClock } from '../../hooks/useSceneClock';
import { Arrow, C } from '../../visualisations/kit';
import type { AirSceneProps } from './shared';

const HEIGHT = 390;
/** A fixed, patternless number from 0 to 1 for each index, to scatter the air. */
const scatter = (i: number) => Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;

/** One frozen instant of a flight, with exaggerated angles so each symbol can be seen. */
export function AirVariables({ params }: AirSceneProps) {
  const [nose, setNose] = useState(10);
  const [path, setPath] = useState(-8); // direction of travel above horizontal
  const [wind, setWind] = useState(-5);
  const speed = 14;
  const clock = useSceneClock();
  /** Where things sit in the picture, shared by the drawing and the drag points. */
  const layout = (width: number) => {
    const cx = width * 0.4;
    return { cx, cy: 185, half: Math.min(95, width * 0.23), kv: Math.min(10, (width - cx - 34) / 22) }; // kv is fixed, so a dragged tip stays under the pointer
  };
  const velocity = vec(speed * Math.cos(degToRad(path)), 0, speed * Math.sin(degToRad(path)));
  const a = aeroForces(velocity, vec(wind), discNormal(nose), params.airDensity, params.area, params.coefficients);
  const air = magnitude(a.relative);
  const diameter = 2 * Math.sqrt(params.area / Math.PI);
  const re = reynoldsNumber(params.airDensity, air, diameter);
  const weight = params.mass * params.gravity;
  const lift = magnitude(a.lift);
  const drag = magnitude(a.drag);

  const variables: Variable[] = [
    { key: 'm', name: 'disc mass', tex: 'm', meaning: 'mass of the disc. Gravity pulls with mg.', value: fmt(params.mass, 3), unit: 'kg', source: params.mass === DEFAULT_THROW.mass ? 'published estimate' : 'you set it' },
    { key: 'A', name: 'disc area', tex: 'A', meaning: 'reference area: the disc seen face on', value: fmt(params.area, 4), unit: 'm²', source: params.area === DEFAULT_THROW.area ? 'published estimate' : 'you set it' },
    { key: 'rho', name: 'air density', tex: '\\rho', meaning: 'air density: how much air is in each cubic metre', value: fmt(params.airDensity), unit: 'kg/m³', source: 'standard value' },
    { key: 'w', name: 'wind', tex: '\\mathbf w', meaning: 'wind: the velocity of the air itself (negative is a headwind)', value: fmt(wind, 1), unit: 'm/s', source: 'you set it' },
    { key: 'vr', name: 'airspeed', tex: '\\mathbf v_r', meaning: 'velocity through the air, v − w. This is what the disc feels.', value: fmt(air, 1), unit: 'm/s', source: 'calculated' },
    { key: 'beta', name: 'nose angle', tex: '\\beta', meaning: 'nose angle: how far the disc itself is tilted up from level', value: fmt(nose, 0), unit: '°', source: 'you set it' },
    { key: 'gamma', name: 'direction of travel', tex: '\\gamma', meaning: 'which way the disc is moving: up or down from level', value: fmt(path, 0), unit: '°', source: 'you set it' },
    { key: 'alpha', name: 'angle of attack', tex: '\\alpha', meaning: 'angle of attack: between the disc and the oncoming air', value: fmt(a.alphaDeg, 1), unit: '°', source: 'calculated' },
    { key: 'q', name: 'air pressure', tex: 'q', meaning: 'dynamic pressure, ½ρv². The push the moving air can give.', value: fmt(a.q, 0), unit: 'Pa', source: 'calculated' },
    { key: 'CL', name: 'lift coefficient', tex: 'C_L', meaning: 'lift coefficient: how well the shape turns that push into lift', value: fmt(a.cl), unit: '', source: 'published estimate' },
    { key: 'CD', name: 'drag coefficient', tex: 'C_D', meaning: 'drag coefficient: how much the shape is held back', value: fmt(a.cd), unit: '', source: 'published estimate' },
    { key: 'FL', name: 'lift', tex: '\\mathbf F_L', meaning: 'lift, qAC_L, at right angles to the oncoming air', value: fmt(lift), unit: 'N', source: 'calculated' },
    { key: 'FD', name: 'drag', tex: '\\mathbf F_D', meaning: 'drag, qAC_D, straight back against the motion through the air', value: fmt(drag), unit: 'N', source: 'calculated' },
    { key: 'Re', name: 'Reynolds number', tex: '\\mathrm{Re}', meaning: `Reynolds number, ρvD/μ: inertia against stickiness (μ = ${AIR_VISCOSITY} Pa s)`, value: fmt(re / 1e5), unit: '×10⁵', source: 'calculated' },
  ];

  return (
    <MeetVariables
      clock={clock}
      sliders={[
        { label: 'Tilt of the disc (nose angle)', symbol: 'β', unit: '°', value: nose, min: -5, max: 30, step: 1, digits: 0, onChange: setNose, lights: ['beta', 'alpha', 'FL', 'FD'], explain: 'The front edge tips up or down. The direction it is moving stays the same.',
          grab: (width) => {
            const { cx, cy, half } = layout(width);
            return { x: cx + half * Math.cos(degToRad(nose)), y: cy - half * Math.sin(degToRad(nose)), valueAt: (p) => (Math.atan2(cy - p.y, p.x - cx) * 180) / Math.PI };
          } },
        { label: 'Direction the disc is moving', symbol: 'γ', unit: '°', value: path, min: -30, max: 20, step: 1, digits: 0, onChange: setPath, lights: ['gamma', 'vr', 'w', 'alpha'], explain: 'Climbing or falling. The tilt of the disc stays the same, so the angle it meets the air at changes.',
          grab: (width) => {
            const { cx, cy, kv } = layout(width);
            return { x: cx + velocity.x * kv, y: cy - velocity.z * kv, valueAt: (p) => (Math.atan2(cy - p.y, p.x - cx) * 180) / Math.PI };
          } },
        { label: 'Wind speed', symbol: 'w', unit: 'm/s', value: wind, min: -10, max: 8, step: 0.5, onChange: setWind, lights: ['w', 'vr'], explain: 'How fast the air itself moves. Negative is a headwind, positive a tailwind.',
          grab: (width) => {
            const { cx, cy, kv } = layout(width);
            // Below the tail of the wind arrow, clear of the other points.
            return { x: cx + a.relative.x * kv, y: cy - velocity.z * kv + 30, valueAt: (p) => velocity.x - (p.x - cx) / kv };
          } },
      ]}
      intro="Experiment 01 needed speed, angle, height and gravity. The air brings these. Each one is something on this picture."
      variables={variables}
      height={HEIGHT}
      label={`A disc mid-flight. Angle of attack ${fmt(a.alphaDeg, 1)} degrees, lift ${fmt(lift)} newtons, drag ${fmt(drag)} newtons.`}
      draw={(width, o) => {
        const { cx, cy, half, kv } = layout(width);
        const kf = Math.min(45, 145 / Math.max(lift, drag, weight));
        const rel = Math.atan2(a.relative.z, a.relative.x);
        const tip = { x: cx + velocity.x * kv, y: cy - velocity.z * kv };
        const rtip = { x: cx + a.relative.x * kv, y: cy - a.relative.z * kv };
        const b = degToRad(nose);
        const at = (r: number, t: number) => `${cx + r * Math.cos(t)},${cy - r * Math.sin(t)}`;
        const arc = (r: number, from: number, to: number) => `M${at(r, from)}A${r},${r} 0 0 ${to > from ? 0 : 1} ${at(r, to)}`;
        const R = 34;
        const ix = width - R - 16;
        const iy = HEIGHT - R - 26;
        const text = { fontSize: 15, fontStyle: 'italic' as const };
        return (
          <>
            {/* air, streaming past the disc and bent downwards by it */}
            <g opacity={o('rho', 'vr', 'w', 'q', 'Re', 'FL', 'FD', 'alpha')} stroke={C.peri} strokeLinecap="round">
              {(() => {
                const speedPx = Math.max(air, 1);
                const dir = { x: -a.relative.x / speedPx, y: a.relative.z / speedPx }; // screen direction of the air, seen from the disc
                const up = lift > 0 ? { x: a.lift.x / lift, y: -a.lift.z / lift } : { x: 0, y: -1 };
                const span = width + 80;
                const wrap = (v: number, size: number) => ((v % size) + size) % size - 40;
                const bend = (x: number, y: number) => {
                  const along = (x - cx) * dir.x + (y - cy) * dir.y;
                  const across = Math.hypot(x - cx - along * dir.x, y - cy - along * dir.y);
                  const push = a.cl * 34 * Math.min(1, Math.max(0, (along + half) / (2 * half))) * Math.exp(-((across / 80) ** 2));
                  return [x - up.x * push, y - up.y * push];
                };
                return Array.from({ length: Math.round(46 * params.airDensity / 1.23) }, (_, i) => {
                  const travel = clock.time * air * 9;
                  const x = wrap(scatter(i) * span + dir.x * travel + 40, span);
                  const y = wrap(scatter(i + 101) * (HEIGHT + 80) + dir.y * travel + 40, HEIGHT + 80);
                  const [x1, y1] = bend(x, y);
                  const [x0, y0] = bend(x - dir.x * air, y - dir.y * air);
                  return <line key={i} x1={x0} y1={y0} x2={x1} y2={y1} strokeOpacity="0.55" strokeWidth="2" />;
                });
              })()}
              <text x="8" y="20" stroke="none" fill={C.peri} {...text}>ρ</text>
            </g>
            <line x1="0" x2={width} y1={cy} y2={cy} stroke={C.mist} strokeDasharray="3 5" strokeOpacity="0.4" />

            {/* velocities: over ground, wind, through air */}
            <g opacity={o('w', 'vr', 'gamma')}>
              <Arrow x1={cx} y1={cy} x2={tip.x} y2={tip.y} color={C.mist} dashed />
              <text x={tip.x} y={tip.y + 18} textAnchor="middle" fill={C.mist} fontSize="12">v over ground, at γ</text>
            </g>
            <g opacity={o('w')}>
              <line x1={rtip.x} x2={rtip.x} y1={rtip.y} y2={tip.y + 30} stroke={C.peri} strokeDasharray="2 3" />
              <Arrow x1={rtip.x} y1={rtip.y} x2={tip.x} y2={tip.y} color={C.peri} width={3} />
              <text x={(rtip.x + tip.x) / 2} y={tip.y + 34} textAnchor="middle" fill={C.peri} {...text}>w</text>
            </g>
            <g opacity={o('vr', 'alpha', 'q', 'Re')}>
              <Arrow x1={cx} y1={cy} x2={rtip.x} y2={rtip.y} color={C.paper} width={2.5} />
              <text x={rtip.x + 10} y={rtip.y - 16} fill={C.paper} {...text}>vᵣ</text>
            </g>

            {/* the disc */}
            <g opacity={o('m', 'A', 'beta', 'alpha', 'Re')} transform={`rotate(${-nose} ${cx} ${cy})`}>
              <path d={`M${cx - half},${cy + 6}Q${cx - half},${cy - 10} ${cx - half * 0.5},${cy - 12}L${cx + half * 0.5},${cy - 12}Q${cx + half},${cy - 10} ${cx + half},${cy + 6}L${cx + half - 7},${cy + 6}Q${cx + half - 9},${cy - 5} ${cx + half * 0.45},${cy - 6}L${cx - half * 0.45},${cy - 6}Q${cx - half + 9},${cy - 5} ${cx - half + 7},${cy + 6}Z`} fill={C.paper} />
            </g>

            {/* angles */}
            <g opacity={o('beta')} stroke={C.paper} fill="none">
              <line x1={cx} y1={cy} x2={cx - (half + 30) * Math.cos(b)} y2={cy + (half + 30) * Math.sin(b)} strokeDasharray="3 4" />
              <path d={arc(half + 18, Math.PI, Math.PI + b)} />
              <text x={cx - half - 30} y={cy + (nose >= 0 ? 18 : -10)} textAnchor="end" stroke="none" fill={C.paper} {...text}>β</text>
            </g>
            <g opacity={o('alpha')} stroke={C.amber} fill="none">
              <line x1={cx} y1={cy} x2={cx + (half + 34) * Math.cos(b)} y2={cy - (half + 34) * Math.sin(b)} strokeDasharray="3 4" />
              <path d={arc(half + 20, rel, b)} strokeWidth="2" />
              <text x={cx + (half + 40) * Math.cos((b + rel) / 2)} y={cy - (half + 40) * Math.sin((b + rel) / 2) + 5} stroke="none" fill={C.amber} {...text}>α</text>
            </g>

            {/* forces */}
            <g opacity={o('FL', 'CL', 'q', 'A')}>
              <Arrow x1={cx} y1={cy} x2={cx + a.lift.x * kf} y2={cy - a.lift.z * kf} color={C.aqua} width={4} />
              <text x={cx + a.lift.x * kf - 10} y={cy - a.lift.z * kf} textAnchor="end" fill={C.aqua} {...text}>F<tspan dy="4" fontSize="11">L</tspan></text>
            </g>
            <g opacity={o('FD', 'CD', 'q', 'A')}>
              <Arrow x1={cx} y1={cy} x2={cx + a.drag.x * kf} y2={cy - a.drag.z * kf} color={C.amber} width={4} />
              <text x={Math.max(6, cx + a.drag.x * kf - 4)} y={cy - a.drag.z * kf - 12} textAnchor="start" fill={C.amber} {...text}>F<tspan dy="4" fontSize="11">D</tspan></text>
            </g>
            <g opacity={o('m')}>
              <Arrow x1={cx} y1={cy} x2={cx} y2={cy + weight * kf} color={C.paper} />
              <text x={cx + 8} y={cy + weight * kf + 4} fill={C.paper} {...text}>mg</text>
            </g>

            {/* face-on view for the area */}
            <g opacity={o('A', 'Re')}>
              <circle cx={ix} cy={iy} r={R} fill={C.aqua} fillOpacity="0.25" stroke={C.aqua} />
              <line x1={ix - R} x2={ix + R} y1={iy} y2={iy} stroke={C.paper} />
              <text x={ix} y={iy - 8} textAnchor="middle" fill={C.paper} {...text}>A</text>
              <text x={ix} y={iy + 16} textAnchor="middle" fill={C.paper} {...text}>D</text>
              <text x={ix} y={iy + R + 16} textAnchor="middle" fill={C.mist} fontSize="11">face on</text>
            </g>

          </>
        );
      }}
    />
  );
}
