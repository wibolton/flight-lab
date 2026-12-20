import { MeetVariables, type Variable } from '../../components/MeetVariables';
import { DISCS, type DiscId } from '../../physics/forces/discData';
import { fmt } from '../../utils/format';
import { C } from '../../visualisations/kit';
import { BackDisc, SideDisc, TwistControls } from './parts';
import { angleRange, twist, type TwistProps } from './shared';

export function WobbleVariables({ params, onChange }: TwistProps) {
  const t = twist(params);
  const golf = params.disc !== 'ultrastar';
  const estimated = params.disc === 'putter' || params.disc === 'mid';
  const inertia = golf ? 'assumed' : 'published estimate';
  const choose = (id: DiscId) => {
    const [low, high] = angleRange(id);
    onChange({ ...params, disc: id, mass: DISCS[id].base.mass, diameter: DISCS[id].base.diameter, alphaDeg: Math.min(high, Math.max(low, params.alphaDeg)) });
  };
  const variables: Variable[] = [
    { key: 'd', tex: 'd', meaning: 'diameter of the disc', value: fmt(params.diameter * 100, 1), unit: 'cm', source: estimated ? 'from the study' : 'published estimate' },
    { key: 'm', tex: 'm', meaning: 'mass of the disc', value: fmt(params.mass * 1000, 0), unit: 'g', source: estimated ? 'from the study' : golf ? 'assumed' : 'published estimate' },
    { key: 'x', tex: 'x', meaning: 'how far ahead of the centre the air’s push effectively acts (negative: behind)', value: fmt(t.offset * 1000, 1), unit: 'mm', source: estimated ? 'uses estimated drag' : 'calculated' },
    { key: 'CM', tex: 'C_M', meaning: 'pitching-moment coefficient: the twist the disc’s shape produces, measured in a wind tunnel', value: fmt(t.cm, 3), unit: '', source: 'published estimate' },
    { key: 'tau', tex: '\\boldsymbol\\tau', meaning: 'torque: the air’s twist, nose up (positive) or nose down', value: fmt(t.moment * 1000, 1), unit: '×10⁻³ N m', source: 'calculated' },
    { key: 'Is', tex: 'I_s', meaning: 'moment of inertia about the spin axis (the I of Experiment 03, now measured)', value: fmt(t.disc.inertiaSpin * 1000, 2), unit: '×10⁻³ kg m²', source: inertia },
    { key: 'It', tex: 'I_t', meaning: 'moment of inertia for tipping the disc edge over edge', value: fmt(t.disc.inertiaTilt * 1000, 2), unit: '×10⁻³ kg m²', source: inertia },
    { key: 'phi', tex: '\\phi', meaning: 'bank angle: how far the right edge is below level', value: '0', unit: '° here', source: 'assumed' },
    { key: 'Omega', tex: '\\Omega', meaning: 'precession rate: how fast the twist rolls the spinning disc', value: fmt(Math.abs(t.bankRate), 1), unit: '°/s', source: 'calculated' },
    { key: 'wob', tex: '\\omega_w', meaning: 'wobble rate: how fast an unsteady disc nods round', value: fmt(t.wobble, 0), unit: 'rad/s', source: 'calculated' },
  ];

  return (
    <MeetVariables
      intro="The air does not push through the centre of a disc. That adds a handful of new quantities. Above, from the side; below, from behind the thrower."
      variables={variables}
      height={400}
      label={`A disc from the side and from behind. Angle of attack ${fmt(params.alphaDeg, 1)} degrees, twist ${fmt(t.moment * 1000, 1)} thousandths of a newton metre.`}
      controls={<>
        <TwistControls params={params} onChange={onChange} />
        <div className="grid grid-cols-2 gap-2" role="group" aria-label="Disc">
          {(Object.keys(DISCS) as DiscId[]).map((id) => (
            <button key={id} type="button" aria-pressed={params.disc === id} onClick={() => choose(id)}
              className={`border px-2 py-1 text-sm ${params.disc === id ? 'border-aqua bg-aqua/15 text-paper' : 'border-white/20 text-mist'}`}>
              {DISCS[id].name}
            </button>
          ))}
        </div>
      </>}
      draw={(width, o) => {
        const cx = width / 2;
        const half = Math.min(105, width * 0.27);
        const text = { fontSize: 15, fontStyle: 'italic' as const };
        return (
          <>
            <SideDisc cx={cx} cy={95} half={half} alphaDeg={params.alphaDeg} offset={t.offset} normal={t.normal} diameter={params.diameter}
              push={o('x', 'CM', 'tau')} lever={o('x', 'tau')} chord={o('d', 'm', 'x', 'CM', 'tau')} />
            <g opacity={o('d')}>
              <path d={`M${cx - half},148H${cx + half}M${cx - half},142v12M${cx + half},142v12`} stroke={C.paper} />
              <text x={cx} y={167} textAnchor="middle" fill={C.paper} {...text}>d</text>
            </g>
            <g opacity={o('x')}><text x={cx - half - 8} y={120} textAnchor="end" fill={C.amber} {...text}>x</text></g>
            <BackDisc cx={cx} cy={280} half={half} bank={0} momentum={t.momentum} moment={t.moment} hand={params.hand} o={o} />
            <g opacity={o('phi')}>
              <path d={`M${cx + half + 16},280A${half + 16},${half + 16} 0 0 1 ${cx + (half + 16) * 0.94},${280 + (half + 16) * 0.34}`} fill="none" stroke={C.paper} />
              <text x={cx + half + 6} y={325} fill={C.paper} {...text}>φ</text>
            </g>
            <g opacity={o('Omega')}>
              <path d={`M${cx - half - 8},262q-12,18 0,36`} fill="none" stroke={C.peri} strokeWidth="2" />
              <text x={cx - half - 22} y={315} fill={C.peri} {...text}>Ω</text>
            </g>
            <g opacity={o('It', 'wob')}>
              <line x1={cx - half - 20} x2={cx + half + 20} y1={280} y2={280} stroke={C.peri} strokeWidth="2" strokeDasharray="6 4" />
              <text x={cx - half + 4} y={260} fill={C.peri} {...text}>I<tspan fontSize="11" dy="4">t</tspan></text>
            </g>
            <g opacity={o('Is')}><text x={cx + 10} y={245} fill={C.paper} {...text}>I<tspan fontSize="11" dy="4">s</tspan></text></g>
          </>
        );
      }}
    />
  );
}
