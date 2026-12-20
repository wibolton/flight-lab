import { MeetVariables, type Variable } from '../../components/MeetVariables';
import { DISCS, type DiscId } from '../../physics/forces/discData';
import { fmt } from '../../utils/format';
import { useSceneClock } from '../../hooks/useSceneClock';
import { rpmToRadPerSec } from '../../physics/rotation/spin';
import { C } from '../../visualisations/kit';
import { BackDisc, SideDisc, TwistControls } from './parts';
import { angleRange, twist, type TwistProps } from './shared';

export function WobbleVariables({ params, onChange }: TwistProps) {
  const t = twist(params);
  const clock = useSceneClock(1.5);
  const elapsed = clock.time % 3; // s of real time, replayed
  const bank = Math.max(-75, Math.min(75, t.bankRate * elapsed));
  const [low, high] = angleRange(params.disc);
  const setAlpha = (v: number) => onChange({ ...params, alphaDeg: Math.min(high, Math.max(low, Math.round(v * 2) / 2)) });
  const golf = params.disc !== 'ultrastar';
  const estimated = params.disc === 'putter' || params.disc === 'mid';
  const inertia = golf ? 'assumed' : 'published estimate';
  const choose = (id: DiscId) => {
    const [low, high] = angleRange(id);
    onChange({ ...params, disc: id, mass: DISCS[id].base.mass, diameter: DISCS[id].base.diameter, alphaDeg: Math.min(high, Math.max(low, params.alphaDeg)) });
  };
  const variables: Variable[] = [
    { key: 'd', name: 'diameter', tex: 'd', meaning: 'diameter of the disc', value: fmt(params.diameter * 100, 1), unit: 'cm', source: estimated ? 'from the study' : 'published estimate' },
    { key: 'm', name: 'disc mass', tex: 'm', meaning: 'mass of the disc', value: fmt(params.mass * 1000, 0), unit: 'g', source: estimated ? 'from the study' : golf ? 'assumed' : 'published estimate' },
    { key: 'x', name: 'push offset', tex: 'x', meaning: 'how far ahead of the centre the air’s push effectively acts (negative: behind)', value: fmt(t.offset * 1000, 1), unit: 'mm', source: estimated ? 'uses estimated drag' : 'calculated' },
    { key: 'CM', name: 'moment coefficient', tex: 'C_M', meaning: 'pitching-moment coefficient: the twist the disc’s shape produces, measured in a wind tunnel', value: fmt(t.cm, 3), unit: '', source: 'published estimate' },
    { key: 'tau', name: 'twist (torque)', tex: '\\boldsymbol\\tau', meaning: 'torque: the air’s twist, nose up (positive) or nose down', value: fmt(t.moment * 1000, 1), unit: '×10⁻³ N m', source: 'calculated' },
    { key: 'Is', name: 'spin inertia', tex: 'I_s', meaning: 'moment of inertia about the spin axis (the I of Experiment 03, now measured)', value: fmt(t.disc.inertiaSpin * 1000, 2), unit: '×10⁻³ kg m²', source: inertia },
    { key: 'It', name: 'tipping inertia', tex: 'I_t', meaning: 'moment of inertia for tipping the disc edge over edge', value: fmt(t.disc.inertiaTilt * 1000, 2), unit: '×10⁻³ kg m²', source: inertia },
    { key: 'phi', name: 'bank angle', tex: '\\phi', meaning: 'bank angle: how far the right edge is below level', value: fmt(bank, 1), unit: '°', source: 'calculated' },
    { key: 'Omega', name: 'roll-over rate', tex: '\\Omega', meaning: 'precession rate: how fast the twist rolls the spinning disc', value: fmt(Math.abs(t.bankRate), 1), unit: '°/s', source: 'calculated' },
    { key: 'wob', name: 'wobble rate', tex: '\\omega_w', meaning: 'wobble rate: how fast an unsteady disc nods round', value: fmt(t.wobble, 0), unit: 'rad/s', source: 'calculated' },
  ];

  return (
    <MeetVariables
      clock={clock}
      sliders={[
        { label: 'Angle of the disc to the air', symbol: 'α', unit: '°', value: params.alphaDeg, min: low, max: high, step: 0.5, onChange: setAlpha, lights: ['x', 'CM', 'tau'], explain: 'How far the nose is tipped against the oncoming air. It moves where the air pushes, and so the twist.',
          grab: (width) => {
            const cx = width / 2;
            const half = Math.min(105, width * 0.27);
            const a = (params.alphaDeg * Math.PI) / 180;
            return { x: cx + half * Math.cos(a), y: 95 - half * Math.sin(a), valueAt: (p) => (Math.atan2(95 - p.y, p.x - cx) * 180) / Math.PI };
          } },
        { label: 'How fast the disc spins', symbol: 'ω', unit: 'RPM', value: params.rpm, min: 150, max: 1200, step: 10, digits: 0, onChange: (rpm) => onChange({ ...params, rpm }), lights: ['Omega', 'wob', 'Is', 'phi'], explain: 'A faster disc is rolled more slowly by the same twist.' },
      ]}
      intro="The air does not push through the centre of a disc. That adds a handful of new quantities. Above, from the side; below, from behind the thrower."
      variables={variables}
      height={400}
      label={`A disc from the side and from behind. Angle of attack ${fmt(params.alphaDeg, 1)} degrees, twist ${fmt(t.moment * 1000, 1)} thousandths of a newton metre.`}
      controls={<>
        <TwistControls params={params} onChange={onChange} sliders={false} />
        <div className="grid grid-cols-2 gap-2" role="group" aria-label="Disc">
          {(Object.keys(DISCS) as DiscId[]).map((id) => (
            <button key={id} type="button" aria-pressed={params.disc === id} onClick={() => choose(id)}
              className={`border px-2 py-1 text-sm ${params.disc === id ? 'border-aqua bg-aqua/15 text-paper' : 'border-white/20 text-mist'}`}>
              {DISCS[id].name}
            </button>
          ))}
        </div>
      </>}
      draw={(width, o, selected) => {
        const cx = width / 2;
        const half = Math.min(105, width * 0.27);
        const text = { fontSize: 15, fontStyle: 'italic' as const };
        const nod = selected === 'wob' ? 5 * Math.sin((t.wobble * clock.time) / 12) : 0;
        return (
          <>
            <g stroke={C.peri} strokeOpacity="0.5" strokeWidth="2" strokeLinecap="round" opacity={o('x', 'CM', 'tau')}>
              {Array.from({ length: 30 }, (_, i) => {
                const row = [-58, -40, -24, 24, 40, 58][i % 6];
                const x = width - (((clock.time * params.speed * 9 + i * 0.618034 * width) % width) + width) % width;
                const behind = (u: number) => 95 + row + t.normal * 30 * Math.min(1, Math.max(0, (cx + half - u) / (2 * half)));
                return <line key={i} x1={x} y1={behind(x)} x2={x + 14} y2={behind(x + 14)} />;
              })}
            </g>
            <SideDisc cx={cx} cy={95} half={half} alphaDeg={params.alphaDeg} offset={t.offset} normal={t.normal} diameter={params.diameter}
              push={o('x', 'CM', 'tau')} lever={o('x', 'tau')} chord={o('d', 'm', 'x', 'CM', 'tau')} />
            <g opacity={o('d')}>
              <path d={`M${cx - half},148H${cx + half}M${cx - half},142v12M${cx + half},142v12`} stroke={C.paper} />
              <text x={cx} y={167} textAnchor="middle" fill={C.paper} {...text}>d</text>
            </g>
            <g opacity={o('x')}><text x={cx - half - 8} y={120} textAnchor="end" fill={C.amber} {...text}>x</text></g>
            <BackDisc cx={cx} cy={280} half={half} bank={bank + nod} phase={(rpmToRadPerSec(params.rpm) * clock.time) / 20} momentum={t.momentum} moment={t.moment} hand={params.hand} o={o} />
            <text x={width - 6} y={388} textAnchor="end" fill={C.mist} fontSize="12">t = {fmt(elapsed, 1)} s</text>
            <g opacity={o('phi')}>
              <path d={`M${cx + half + 16},280A${half + 16},${half + 16} 0 0 ${bank >= 0 ? 1 : 0} ${cx + (half + 16) * Math.cos((bank * Math.PI) / 180)},${280 + (half + 16) * Math.sin((bank * Math.PI) / 180)}`} fill="none" stroke={C.paper} />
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
