import { useState } from 'react';
import { MeetVariables, type Variable } from '../../components/MeetVariables';
import { Slider } from '../../components/Slider';
import { fmt } from '../../utils/format';
import { Arrow, C } from '../../visualisations/kit';
import { analyse } from './Lab';
import { TopDisc, type SpinSceneProps } from './shared';

const HEIGHT = 420;

export function SpinVariables({ params, onChange }: SpinSceneProps) {
  const [impulse, setImpulse] = useState(0.06);
  const s = analyse(params, impulse);

  const [pointAt, setPointAt] = useState(0.65); // the marked point, as a share of the radius
  const variables: Variable[] = [
    { key: 'M', tex: 'm', meaning: 'mass of the disc', value: fmt(params.mass, 3), unit: 'kg', source: 'published estimate' },
    { key: 'R', tex: 'R', meaning: 'radius of the disc. (In Experiment 01, R meant range.)', value: fmt(params.radius * 100, 1), unit: 'cm', source: 'published estimate' },
    { key: 'f', tex: 'f', meaning: 'share of the mass that sits in the rim', value: fmt(params.rim * 100, 0), unit: '%', source: 'illustrative' },
    { key: 'r', tex: 'r', meaning: 'distance of any chosen point from the centre', value: fmt(params.radius * pointAt * 100, 1), unit: 'cm', source: 'you set it' },
    { key: 'rpm', tex: '\\text{RPM}', meaning: 'spin rate in revolutions per minute', value: fmt(params.rpm, 0), unit: '', source: 'you set it' },
    { key: 'omega', tex: '\\omega', meaning: 'angular velocity: the same spin, in radians per second', value: fmt(s.omega, 1), unit: 'rad/s', source: 'calculated' },
    { key: 'v', tex: 'v', meaning: 'speed of the point at r, from spinning alone: ωr', value: fmt(s.omega * params.radius * pointAt, 1), unit: 'm/s', source: 'calculated' },
    { key: 'I', tex: 'I', meaning: 'moment of inertia: how hard the disc is to spin up, set by where the mass is', value: fmt(s.inertia * 1000, 2), unit: '×10⁻³ kg m²', source: 'calculated' },
    { key: 'L', tex: '\\mathbf L', meaning: 'angular momentum, Iω: an arrow along the spin axis', value: fmt(s.momentum, 3), unit: 'N m s', source: 'calculated' },
    { key: 'E', tex: 'E', meaning: 'energy stored in the spin, ½Iω²', value: fmt(s.energy, 1), unit: 'J', source: 'calculated' },
    { key: 'J', tex: '\\mathbf J', meaning: 'a knock: a short sideways twist, added to L', value: fmt(impulse, 3), unit: 'N m s', source: 'you set it' },
    { key: 'delta', tex: '\\delta', meaning: 'how far the knock turns the angular momentum', value: fmt(s.tilt, 1), unit: '°', source: 'calculated' },
  ];

  return (
    <MeetVariables
      intro="Spin brings a new set of quantities. Above, the disc from the top; below, from the side, with a knock."
      variables={variables}
      height={HEIGHT}
      label={`A spinning disc seen from above and from the side. ${fmt(params.rpm, 0)} RPM, turned ${fmt(s.tilt, 1)} degrees by the knock.`}
      controls={<>
        <Slider label="Spin rate" unit="RPM" value={params.rpm} min={0} max={1200} step={10} digits={0} onChange={(rpm) => onChange({ ...params, rpm })} />
        <Slider label="Mass in the rim" symbol="f" unit="%" value={params.rim * 100} min={0} max={100} step={1} digits={0} onChange={(v) => onChange({ ...params, rim: v / 100 })} />
        <Slider label="Point’s distance from the centre" symbol="r" unit="cm" value={params.radius * pointAt * 100} min={0} max={params.radius * 100} step={0.1} onChange={(cm) => setPointAt(Math.min(1, cm / (params.radius * 100)))} />
        <Slider label="Knock" symbol="J" unit="N m s" value={impulse} min={0} max={0.15} step={0.005} digits={3} color={C.peri} onChange={setImpulse} />
      </>}
      draw={(width, o) => {
        const cx = width / 2;
        const cy = 105;
        const R = Math.min(90, width * 0.26);
        const r = R * pointAt;
        const a = 0.7; // where the marked point sits, radians
        const px = cx + r * Math.cos(a);
        const py = cy - r * Math.sin(a);
        const base = 370;
        const k = Math.min(130 / Math.max(0.05, s.momentum), (width / 2 - 30) / 0.15);
        const tipY = base - s.momentum * k;
        const tipX = cx + impulse * k;
        const text = { fontSize: 15, fontStyle: 'italic' as const };
        return (
          <>
            <g opacity={o('M', 'f', 'I', 'E', 'R')}><TopDisc cx={cx} cy={cy} r={R} angle={Math.PI} rim={params.rim} /></g>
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
              <circle cx={px} cy={py} r="6" fill={C.aqua} />
              <text x={(cx + px) / 2 + 4} y={(cy + py) / 2 + 14} fill={C.aqua} {...text}>r</text>
            </g>
            <g opacity={o('v')}>
              <Arrow x1={px} y1={py} x2={px - 32 * Math.sin(a)} y2={py - 32 * Math.cos(a)} color={C.amber} width={3} label="v" />
            </g>
            <g opacity={o('omega', 'rpm', 'E', 'L')} fill="none" stroke={C.amber}>
              <path d={`M${cx + R + 14},${cy}A${R + 14},${R + 14} 0 0 0 ${cx},${cy - R - 14}`} strokeWidth="2" />
              <path d={`M${cx + 10},${cy - R - 20}L${cx},${cy - R - 14}L${cx + 10},${cy - R - 7}`} strokeWidth="2" />
              <text x={cx + R * 0.95} y={cy - R * 0.85} stroke="none" fill={C.amber} {...text}>ω</text>
            </g>

            <line x1="12" x2={width - 12} y1={base} y2={base} stroke={C.mist} strokeDasharray="3 5" strokeOpacity="0.5" />
            <g opacity={o('delta', 'J')}>
              <ellipse cx={cx} cy={base} rx={R * 0.8} ry="8" fill={C.paper} transform={`rotate(${s.tilt} ${cx} ${base})`} />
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
          </>
        );
      }}
    />
  );
}
