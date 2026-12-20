import { useMemo, useRef, useState } from 'react';
import { MeetVariables, type Variable } from '../../components/MeetVariables';
import { useSceneClock } from '../../hooks/useSceneClock';
import { at, DEFAULT_COMPLETE, discOf, loads, simulate, stateFrom } from '../../physics/models/completeFlight';
import type { Vec3 } from '../../physics/types';
import { add, cross, dot, scale, unit, vec } from '../../physics/vector';
import { fmt } from '../../utils/format';
import { Arrow, C } from '../../visualisations/kit';
import { Disc3D, offset, pathD, type Camera } from '../../visualisations/view3d';

const HEIGHT = 360;
const SLOW = 20;
const SHOWN = 0.6; // s of flight replayed
const size = (v: Vec3) => Math.hypot(v.x, v.y, v.z);

export function CompleteVariables() {
  const [wobble, setWobble] = useState(12);
  const [spin, setSpin] = useState(DEFAULT_COMPLETE.spin);
  const [camera, setCamera] = useState<Camera>({ azimuth: 55, elevation: 28 });
  const grab = useRef<{ x: number; y: number; camera: Camera } | null>(null);
  const clock = useSceneClock(2);

  const t = useMemo(() => ({ ...DEFAULT_COMPLETE, spin, wobble }), [spin, wobble]);
  const flight = useMemo(() => simulate(t, 0.002, SHOWN), [t]);
  const s = at(flight, (clock.time % (SHOWN * SLOW)) / SLOW);
  const disc = discOf(t);

  const n = s.normal;
  const along = dot(s.omega, n);
  const tumble = add(s.omega, scale(n, -along)); // the part of the turning that lies in the disc
  const momentum = add(scale(n, disc.inertiaSpin * along), scale(tumble, disc.inertiaTilt));
  const L = scale(unit(momentum), along < 0 ? -1 : 1);

  // Ask the model for one torque at a time, at this very instant.
  const state = stateFrom(s.position, s.velocity, unit(cross(vec(0, 1, 0), n)), n, s.omega);
  const only = (term: 'roll' | 'damping' | 'spinDown') => loads({ ...t, terms: { pitch: false, roll: false, damping: false, spinDown: false, [term]: true } }, state);
  const roll = only('roll').rollMoment;
  const damping = only('damping');
  const brake = Math.hypot(damping.pitchMoment, damping.rollMoment);
  const slow = only('spinDown').spinMoment;

  const variables: Variable[] = [
    { key: 'tumble', name: 'tumbling rate', tex: '\\omega_t', meaning: 'tumbling: turning about an axis lying in the disc, on top of the spin', value: fmt(size(tumble), 1), unit: 'rad/s', source: 'calculated' },
    { key: 'delta', name: 'wobble angle', tex: '\\delta', meaning: 'wobble angle: how far tumbling tips the angular momentum off the disc’s axis. The axis circles L.', value: fmt(s.wobbleDeg, 1), unit: '°', source: 'calculated' },
    { key: 'roll', name: 'rolling torque', tex: '\\tau_{roll}', meaning: 'rolling torque: a twist about the line of flight, caused by the spin, which the spinning disc answers by holding its nose higher', value: fmt(roll * 1000, 1), unit: '×10⁻³ N m', source: 'calculated' },
    { key: 'damp', name: 'damping torque', tex: '\\tau_{damp}', meaning: 'damping torque: the air resisting the tumbling', value: fmt(brake * 1000, 1), unit: '×10⁻³ N m', source: 'calculated' },
    { key: 'slow', name: 'spin-down torque', tex: '\\tau_{spin}', meaning: 'spin-down torque: the air slowing the spin', value: fmt(Math.abs(slow) * 1000, 1), unit: '×10⁻³ N m', source: 'calculated' },
  ];

  return (
    <MeetVariables
      clock={clock}
      sliders={[
        { label: 'Spin given at release', symbol: 'ω', unit: 'rad/s', value: spin, min: 10, max: 130, step: 1, digits: 0, onChange: setSpin, lights: ['delta', 'slow'], explain: 'How fast the disc is turning about its own axis. More spin means a smaller wobble.' },
        { label: 'Wobble given at release', symbol: 'ωₜ', unit: 'rad/s', value: wobble, min: 0, max: 25, step: 1, digits: 0, onChange: setWobble, lights: ['tumble', 'delta', 'damp'], explain: 'A sloppy release: the disc also tips end over end, on top of its spin.' },
      ]}
      intro="Spin ω, inertia and the pitching torque τ you have met. These five are new. This is the first moment of a throw, twenty times slower: watch the wobble die."
      variables={variables}
      height={HEIGHT}
      label="A wobbling disc with its axis circling its angular momentum, and the three new torques from the air. Drag the background to turn the view."
      draw={(width, o) => {
        const cx = width / 2;
        const cy = 185;
        const r = Math.min(120, width * 0.3);
        const project = (p: Vec3): [number, number] => {
          const [dx, dy] = offset(camera, p, 1);
          return [cx + dx, cy + dy];
        };
        const arrow = (v: Vec3, len: number, color: string, label: string, keys: string[], dashed = false) => {
          const [x, y] = project(scale(v, len));
          return <g opacity={o(...keys)}><Arrow x1={cx} y1={cy} x2={x} y2={y} color={color} label={label} width={2.5} dashed={dashed} /></g>;
        };
        const trail = flight.samples.filter((q) => q.time <= s.time && q.time > s.time - 0.12).map((q) => scale(q.normal, 150));
        const ahead = unit(add(s.velocity, scale(n, -dot(s.velocity, n))));
        const tumbling = size(tumble);
        const way = tumbling > 0.05 ? unit(tumble) : vec(0);
        return (
          <>
            <rect x="0" y="0" width={width} height={HEIGHT} fill="transparent" className="cursor-grab" style={{ touchAction: 'pan-y' }}
              onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); grab.current = { x: e.clientX, y: e.clientY, camera }; }}
              onPointerMove={(e) => {
                const g = grab.current;
                if (g) setCamera({ azimuth: g.camera.azimuth - (e.clientX - g.x) * 0.4, elevation: Math.max(0, Math.min(90, g.camera.elevation + (e.clientY - g.y) * 0.4)) });
              }}
              onPointerUp={() => { grab.current = null; }} onPointerCancel={() => { grab.current = null; }} />
            <g pointerEvents="none">
              <Disc3D camera={camera} cx={cx} cy={cy} r={r} normal={n} orientation={s.orientation} />
              <g opacity={o('delta')}>
                {trail.length > 1 && <path d={pathD(project, trail)} fill="none" stroke={C.paper} strokeOpacity="0.6" strokeWidth="1.5" />}
              </g>
              {arrow(n, 150, C.paper, 'ω', ['delta', 'slow'])}
              {arrow(L, 175, C.amber, 'L', ['delta'], true)}
              {arrow(way, r * Math.min(1.1, tumbling / 14), C.peri, 'ωₜ', ['tumble', 'delta', 'damp'])}
              {arrow(way, -r * Math.min(1.1, brake / 0.3), C.aqua, 'τ damp', ['damp'])}
              {arrow(ahead, Math.sign(roll) * r * 1.2, C.aqua, 'τ roll', ['roll'])}
              {arrow(n, -(30 + Math.abs(along) * 0.4), C.aqua, 'τ spin', ['slow'])}
            </g>
            <text x="6" y="14" fill={C.mist} fontSize="12">t = {fmt(s.time, 2)} s · drag the background to turn</text>
          </>
        );
      }}
    />
  );
}
