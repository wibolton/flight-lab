import { useState } from 'react';
import { MeetVariables, type Variable } from '../../components/MeetVariables';
import { Slider } from '../../components/Slider';
import { DEFAULT_COMPLETE, discOf, loads, release } from '../../physics/models/completeFlight';
import { fmt } from '../../utils/format';
import { Arrow, C } from '../../visualisations/kit';
import { Disc3D, offset, type Camera } from '../../visualisations/view3d';

const CAMERA: Camera = { azimuth: 55, elevation: 28 };

export function CompleteVariables() {
  const [wobble, setWobble] = useState(12);
  const [spin, setSpin] = useState(DEFAULT_COMPLETE.spin);
  const t = { ...DEFAULT_COMPLETE, spin, wobble };
  const s = release(t);
  const a = loads(t, s);
  const disc = discOf(t);
  const delta = Math.atan2(disc.inertiaTilt * wobble, disc.inertiaSpin * t.spin);
  const only = (terms: Partial<typeof t.terms>) => loads({ ...t, terms: { pitch: false, roll: false, damping: false, spinDown: false, ...terms } }, s);
  const roll = only({ roll: true }).rollMoment;
  const brake = only({ damping: true }).pitchMoment;
  const slow = only({ spinDown: true }).spinMoment;
  const variables: Variable[] = [
    { key: 'tumble', tex: '\\omega_t', meaning: 'tumbling: turning about an axis lying in the disc, on top of the spin', value: fmt(wobble, 0), unit: 'rad/s', source: 'you set it' },
    { key: 'delta', tex: '\\delta', meaning: 'wobble angle: how far tumbling tips the angular momentum off the disc’s axis', value: fmt((delta * 180) / Math.PI, 1), unit: '°', source: 'calculated' },
    { key: 'roll', tex: '\\tau_{roll}', meaning: 'rolling torque: the air tips one side down, because the disc is spinning', value: fmt(roll * 1000, 1), unit: '×10⁻³ N m', source: 'calculated' },
    { key: 'damp', tex: '\\tau_{damp}', meaning: 'damping torque: the air resisting the tumbling', value: fmt(Math.abs(brake) * 1000, 1), unit: '×10⁻³ N m', source: 'calculated' },
    { key: 'slow', tex: '\\tau_{spin}', meaning: 'spin-down torque: the air slowing the spin', value: fmt(Math.abs(slow) * 1000, 1), unit: '×10⁻³ N m', source: 'calculated' },
  ];

  return (
    <MeetVariables
      intro="Spin ω, inertia and the pitching torque τ you have met. These five are new."
      variables={variables}
      height={300}
      label="A tilted disc with its axis, angular momentum, tumbling and the three new torques from the air."
      controls={<>
        <Slider label="Spin" symbol="ω" unit="rad/s" value={spin} min={10} max={130} step={1} digits={0} color={C.aqua} onChange={setSpin} />
        <Slider label="Tumbling at release" symbol="ωₜ" unit="rad/s" value={wobble} min={0} max={25} step={1} digits={0} color={C.amber} onChange={setWobble} />
      </>}
      draw={(width, o) => {
        const cx = width / 2;
        const cy = 165;
        const r = Math.min(120, width * 0.3);
        const n = a.n;
        // L = I_a w3 (along the axis) + I_d w12 (in the plane).
        const along = (s.w.z * disc.inertiaSpin);
        const L = {
          x: along * n.x + disc.inertiaTilt * (a.omega.x - s.w.z * n.x),
          y: along * n.y + disc.inertiaTilt * (a.omega.y - s.w.z * n.y),
          z: along * n.z + disc.inertiaTilt * (a.omega.z - s.w.z * n.z),
        };
        const size = Math.hypot(L.x, L.y, L.z) * (along < 0 ? -1 : 1);
        const arrow = (v: { x: number; y: number; z: number }, len: number, color: string, label: string, keys: string[], dashed = false) => {
          const [dx, dy] = offset(CAMERA, v, len);
          return <g opacity={o(...keys)}><Arrow x1={cx} y1={cy} x2={cx + dx} y2={cy + dy} color={color} label={label} width={2.5} dashed={dashed} /></g>;
        };
        return (
          <>
            <Disc3D camera={CAMERA} cx={cx} cy={cy} r={r} normal={n} orientation={s.q} />
            {arrow(n, 45 + spin * 0.5, C.paper, 'ω', ['delta', 'slow'])}
            {arrow({ x: L.x / size, y: L.y / size, z: L.z / size }, 145, C.amber, 'L', ['delta'], true)}
            {arrow(a.right, r * (0.4 + wobble / 25), C.peri, 'ωₜ', ['tumble', 'delta', 'damp'])}
            {arrow(a.right, -r * (0.3 + wobble / 25), C.aqua, 'τ damp', ['damp'])}
            {arrow(a.forward, r * 1.2, C.aqua, 'τ roll', ['roll'])}
            {arrow(n, -(30 + spin * 0.4), C.aqua, 'τ spin', ['slow'])}
          </>
        );
      }}
    />
  );
}
