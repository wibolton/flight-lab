import { useState } from 'react';
import { MeetVariables, type Variable } from '../../components/MeetVariables';
import { fmt } from '../../utils/format';
import { useSceneClock } from '../../hooks/useSceneClock';
import { Arrow, C } from '../../visualisations/kit';
import { analyse } from './Lab';
import { angleAt, TopDisc, type SpinSceneProps } from './shared';

const HEIGHT = 420;
const KNOCK_EVERY = 5; // s
const HIT = 1.4; // s into each cycle

export function SpinVariables({ params, onChange }: SpinSceneProps) {
  const [impulse, setImpulse] = useState(0.06);
  const s = analyse(params, impulse);
  const clock = useSceneClock(3);
  const turned = angleAt(params.rpm, clock.time);
  const cycle = clock.time % KNOCK_EVERY;
  const since = cycle - HIT;

  const [pointAt, setPointAt] = useState(0.65); // the marked point, as a share of the radius
  const variables: Variable[] = [
    { key: 'M', name: 'disc mass', tex: 'm', meaning: 'mass of the disc', value: fmt(params.mass, 3), unit: 'kg', source: 'published estimate' },
    { key: 'R', name: 'disc radius', tex: 'R', meaning: 'radius of the disc. (In Experiment 01, R meant range.)', value: fmt(params.radius * 100, 1), unit: 'cm', source: 'published estimate' },
    { key: 'f', name: 'rim share', tex: 'f', meaning: 'share of the mass that sits in the rim', value: fmt(params.rim * 100, 0), unit: '%', source: 'illustrative' },
    { key: 'r', name: 'point’s distance', tex: 'r', meaning: 'distance of any chosen point from the centre', value: fmt(params.radius * pointAt * 100, 1), unit: 'cm', source: 'you set it' },
    { key: 'rpm', name: 'spin rate', tex: '\\text{RPM}', meaning: 'spin rate in revolutions per minute', value: fmt(params.rpm, 0), unit: '', source: 'you set it' },
    { key: 'omega', name: 'angular velocity', tex: '\\omega', meaning: 'angular velocity: the same spin, in radians per second', value: fmt(s.omega, 1), unit: 'rad/s', source: 'calculated' },
    { key: 'v', name: 'point’s speed', tex: 'v', meaning: 'speed of the point at r, from spinning alone: ωr', value: fmt(s.omega * params.radius * pointAt, 1), unit: 'm/s', source: 'calculated' },
    { key: 'I', name: 'moment of inertia', tex: 'I', meaning: 'moment of inertia: how hard the disc is to spin up, set by where the mass is', value: fmt(s.inertia * 1000, 2), unit: '×10⁻³ kg m²', source: 'calculated' },
    { key: 'L', name: 'angular momentum', tex: '\\mathbf L', meaning: 'angular momentum, Iω: an arrow along the spin axis', value: fmt(s.momentum, 3), unit: 'N m s', source: 'calculated' },
    { key: 'E', name: 'spin energy', tex: 'E', meaning: 'energy stored in the spin, ½Iω²', value: fmt(s.energy, 1), unit: 'J', source: 'calculated' },
    { key: 'J', name: 'knock', tex: '\\mathbf J', meaning: 'a knock: a short sideways twist, added to L', value: fmt(impulse, 3), unit: 'N m s', source: 'you set it' },
    { key: 'delta', name: 'tip angle', tex: '\\delta', meaning: 'how far the knock turns the angular momentum', value: fmt(s.tilt, 1), unit: '°', source: 'calculated' },
  ];

  return (
    <MeetVariables
      clock={clock}
      sliders={[
        { label: 'How fast the disc spins', symbol: 'ω', unit: 'RPM', value: params.rpm, min: 0, max: 1200, step: 10, digits: 0, onChange: (rpm) => onChange({ ...params, rpm }), lights: ['rpm', 'omega', 'v', 'L', 'E', 'delta'], explain: 'More spin means more angular momentum, so the same knock turns it less.' },
        { label: 'Weight out at the rim', symbol: 'f', unit: '%', value: Math.round(params.rim * 100), min: 0, max: 100, step: 1, digits: 0, onChange: (v) => onChange({ ...params, rim: v / 100 }), lights: ['f', 'I', 'L', 'delta'], explain: 'The mass stays the same, but more of it moves to the edge, making the disc harder to spin up or tip.' },
        { label: 'Which point we watch', symbol: 'r', unit: 'cm', value: params.radius * pointAt * 100, min: 0, max: params.radius * 100, step: 0.1, onChange: (cm) => setPointAt(Math.min(1, cm / (params.radius * 100))), lights: ['r', 'v'], explain: 'Distance from the centre. The disc does not change; points further out just move faster.' },
        { label: 'How hard the disc is knocked', symbol: 'J', unit: 'N m s', value: impulse, min: 0, max: 0.15, step: 0.005, digits: 3, onChange: setImpulse, lights: ['J', 'delta'], explain: 'A short sideways tap. A bigger tap tips the spin axis further.',
          grab: (width) => {
            const cx = width / 2;
            const k = Math.min(130 / Math.max(0.05, s.momentum), (width / 2 - 30) / 0.15);
            return { x: cx + impulse * k, y: 370 - s.momentum * k, valueAt: (p) => (p.x - cx) / k };
          } },
      ]}
      intro="Spin brings a new set of quantities. Above, the disc from the top; below, from the side, with a knock."
      variables={variables}
      height={HEIGHT}
      label={`A spinning disc seen from above and from the side. ${fmt(params.rpm, 0)} RPM, turned ${fmt(s.tilt, 1)} degrees by the knock.`}
      draw={(width, o) => {
        const cx = width / 2;
        const cy = 105;
        const R = Math.min(90, width * 0.26);
        const r = R * pointAt;
        const a = 0.7 + turned; // where the marked point is now, radians
        const px = cx + r * Math.cos(a);
        const py = cy - r * Math.sin(a);
        const base = 370;
        const k = Math.min(130 / Math.max(0.05, s.momentum), (width / 2 - 30) / 0.15);
        const tipY = base - s.momentum * k;
        const tipX = cx + impulse * k;
        // After the knock the disc's axis circles the new angular momentum, starting from where it was.
        const lean = since > 0 ? s.tilt * (1 - Math.cos(since * 5)) : 0;
        const puck = since < 0 ? { x: cx - 90 * (-since / HIT), y: tipY } : null;
        const text = { fontSize: 15, fontStyle: 'italic' as const };
        return (
          <>
            <g opacity={o('M', 'f', 'I', 'E', 'R')}><TopDisc cx={cx} cy={cy} r={R} angle={Math.PI + turned} rim={params.rim} /></g>
            <g opacity={o('f', 'I')}>
              <text x={cx - R - 8} y={cy - R * 0.6} textAnchor="end" fill={C.paper} {...text}>f</text>
            </g>
            <g opacity={o('M', 'I')}><text x={cx - R - 8} y={cy + R * 0.6} textAnchor="end" fill={C.paper} {...text}>m</text></g>
            <g opacity={o('R')}>
              <line x1={cx} y1={cy} x2={cx} y2={cy + R} stroke={C.paper} />
              <text x={cx + 6} y={cy + R * 0.65} fill={C.paper} {...text}>R</text>
            </g>
            <g opacity={o('r', 'v')}>
              <line x1={cx} y1={cy} x2={px} y2={py} stroke={C.aqua} strokeWidth="2" />
              {Array.from({ length: 10 }, (_, i) => {
                const back = a - (i + 1) * Math.min(0.14, s.omega / 500);
                return <circle key={i} cx={cx + r * Math.cos(back)} cy={cy - r * Math.sin(back)} r={5 - i * 0.4} fill={C.aqua} fillOpacity={s.omega > 0 ? 0.5 - i * 0.05 : 0} />;
              })}
              <text x={(cx + px) / 2 + 4} y={(cy + py) / 2 + 14} fill={C.aqua} {...text}>r</text>
            </g>
            <g opacity={o('v')}>
              <Arrow x1={px} y1={py} x2={px - s.omega * params.radius * pointAt * 4.5 * Math.sin(a)} y2={py - s.omega * params.radius * pointAt * 4.5 * Math.cos(a)} color={C.amber} width={3} label="v" />
            </g>
            <g opacity={o('omega', 'rpm', 'E', 'L')} fill="none" stroke={C.amber}>
              <path d={`M${cx + R + 14},${cy}A${R + 14},${R + 14} 0 0 0 ${cx},${cy - R - 14}`} strokeWidth="2" />
              <path d={`M${cx + 10},${cy - R - 20}L${cx},${cy - R - 14}L${cx + 10},${cy - R - 7}`} strokeWidth="2" />
              <text x={cx + R * 0.95} y={cy - R * 0.85} stroke="none" fill={C.amber} {...text}>ω</text>
            </g>

            <line x1="12" x2={width - 12} y1={base} y2={base} stroke={C.mist} strokeDasharray="3 5" strokeOpacity="0.5" />
            <g opacity={o('delta', 'J')}>
              <g transform={`rotate(${s.momentum > 0 ? lean : Math.min(90, Math.max(0, since) * 60)} ${cx} ${base})`}>
                <ellipse cx={cx} cy={base} rx={R * 0.8} ry="8" fill={C.paper} />
                <circle cx={cx + R * 0.66 * Math.cos(turned)} cy={base + 5 * Math.sin(turned)} r="3.5" fill={C.amber} />
              </g>
            </g>
            <g opacity={o('L', 'I', 'delta', 'J')}>
              {s.momentum > 0 && <Arrow x1={cx} y1={base} x2={cx} y2={tipY} color={C.aqua} width={3} label="L" />}
            </g>
            <g opacity={o('J', 'delta')}>
              {impulse > 0 && <Arrow x1={cx} y1={tipY} x2={tipX} y2={tipY} color={C.peri} width={3} label="J" />}
              {impulse > 0 && <Arrow x1={cx} y1={base} x2={tipX} y2={tipY} color={C.paper} dashed />}
            </g>
            <g opacity={o('delta')}>
              <text x={cx - R * 0.8 - 6} y={base - 12} textAnchor="end" fill={C.paper} {...text}>δ = {fmt(s.tilt, 1)}°</text>
            </g>
            {puck && impulse > 0 && <circle cx={puck.x} cy={puck.y} r="7" fill={C.peri} />}
            {since >= 0 && since < 0.45 && impulse > 0 && <circle cx={cx} cy={tipY} r={8 + since * 70} fill="none" stroke={C.peri} strokeWidth="2" strokeOpacity={1 - since / 0.45} />}

          </>
        );
      }}
    />
  );
}
