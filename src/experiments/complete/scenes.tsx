import { useMemo, useState } from 'react';
import { Eq, M } from '../../components/Eq';
import { Slider } from '../../components/Slider';
import { useInView } from '../../hooks/useInView';
import { useLoop } from '../../hooks/useLoop';
import { useWidth } from '../../hooks/useWidth';
import { ALL_TERMS, at, DEFAULT_COMPLETE, simulate, type Flight, type Terms } from '../../physics/models/completeFlight';
import { fromAxisAngle, IDENTITY, rotate } from '../../physics/rotation/quaternion';
import { vec } from '../../physics/vector';
import { fmt } from '../../utils/format';
import { Arrow, C, Scene, Transport } from '../../visualisations/kit';
import { LineChart } from '../../visualisations/LineChart';
import { Disc3D, offset, pathD, projector, View3D, VIEWS } from '../../visualisations/view3d';
import { bounds, ground } from './shared';

const HINGES = [
  { name: 'Nose up', hinge: 'a hinge running left to right', axis: vec(0, -1, 0) },
  { name: 'Right edge down', hinge: 'a hinge pointing downrange', axis: vec(1, 0, 0) },
  { name: 'Turn it flat', hinge: 'an upright hinge', axis: vec(0, 0, 1) },
  { name: 'A slanting mix', hinge: 'a slanting hinge', axis: vec(1, -1, 1) },
];

const NUMBERS = ['how far: 1 means not turned', 'hinge: downrange part', 'hinge: leftward part', 'hinge: upward part'];

export function QuaternionScene() {
  const [i, setI] = useState(0);
  const [deg, setDeg] = useState(35);
  const { axis, hinge } = HINGES[i];
  const q = fromAxisAngle(axis, (deg * Math.PI) / 180);
  const length = Math.hypot(axis.x, axis.y, axis.z);
  const along = vec(axis.x / length, axis.y / length, axis.z / length);
  const n = rotate(q, vec(0, 0, 1));
  return (
    <Scene step="+" title="Recording the tilt"
      lead={<p>The computer must remember how the disc is tilted at every instant. Start with it level and turn it once, like a door on a hinge. Any tilt can be made this way, so it is enough to record <em>where the hinge is</em> and <em>how far you turned</em>.</p>}
      equation={<Eq tex="\mathbf Q=\Big(\underbrace{\cos\tfrac{\psi}{2}}_{\text{how far}},\;\underbrace{\hat{\mathbf a}\,\sin\tfrac{\psi}{2}}_{\text{which hinge}}\Big)" />}
      algebra={<>
        <p>This set of four numbers is called a <em>quaternion</em>, written <M>{'\\mathbf Q'}</M>. <M>\psi</M> is the angle turned and <M>{'\\hat{\\mathbf a}'}</M> an arrow of length 1 along the hinge.</p>
        <p>The angle is halved because of how quaternions act: a direction <M>{'\\mathbf u'}</M> fixed to the disc ends up along <M>{'\\mathbf Q\\,\\mathbf u\\,\\mathbf Q^*'}</M>, where <M>{'\\mathbf Q'}</M> is applied twice.</p>
        <p>While the disc turns at angular velocity <M>\boldsymbol\omega</M>, the four numbers change at the rate <M>{'\\dot{\\mathbf Q}=\\tfrac12\\,\\mathbf Q\\otimes\\boldsymbol\\omega'}</M>.</p>
        <p>Three angles would also record a tilt, but they break down at certain attitudes (gimbal lock). These four never do.</p>
      </>}>
      <View3D height={240} label={`Left, a level disc. Right, the same disc turned ${deg} degrees about ${hinge}.`}>
        {(camera, width) => {
          const r = Math.min(width * 0.19, 85);
          const [hx, hy] = offset(camera, along, r * 1.35);
          const [fx, fy] = offset(camera, vec(1, 0, 0), r * 1.3);
          const disc = (cx: number, normal: typeof n, orientation: typeof q, label: string) => (
            <g>
              <Disc3D camera={camera} cx={cx} cy={105} r={r} normal={normal} orientation={orientation} />
              <line x1={cx - hx} y1={105 - hy} x2={cx + hx} y2={105 + hy} stroke={C.amber} strokeWidth="3" />
              <text x={cx} y={228} textAnchor="middle" fill={C.paper} fontSize="14">{label}</text>
            </g>
          );
          return (
            <>
              <Arrow x1={width * 0.25} y1={105} x2={width * 0.25 + fx} y2={105 + fy} color={C.mist} width={1} />
              <text x={width * 0.25 + fx} y={105 + fy - 8} textAnchor="middle" fill={C.mist} fontSize="12">downrange</text>
              {disc(width * 0.25, vec(0, 0, 1), IDENTITY, 'Level')}
              {disc(width * 0.75, n, q, `Turned ${deg}°`)}
              <text x={width / 2} y={110} textAnchor="middle" fill={C.mist} fontSize="22">→</text>
            </>
          );
        }}
      </View3D>
      <div className="my-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span style={{ color: C.amber }}>Hinge (amber):</span>
          {HINGES.map((h, k) => (
            <button key={h.name} type="button" aria-pressed={i === k} onClick={() => setI(k)}
              className="border border-white/25 px-2 py-1 aria-pressed:border-aqua aria-pressed:bg-aqua/15">{h.name}</button>
          ))}
        </div>
        <Slider label="How far to turn" symbol="ψ" unit="°" value={deg} min={-90} max={90} step={5} digits={0} color={C.amber} onChange={setDeg} />
      </div>
      <p className="text-sm text-mist">What the computer stores:</p>
      <dl className="mt-1 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[q.w, q.x, q.y, q.z].map((v, k) => (
          <div key={k} className="flex flex-col-reverse justify-end border-t border-white/20 pt-1">
            <dt className="text-xs text-mist">{NUMBERS[k]}</dt>
            <dd className={`num m-0 text-xl ${Math.abs(v) < 0.005 ? 'text-mist' : 'text-paper'}`}>{fmt(v + 0, 2)}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-sm text-mist">A hinge number is 0 when the hinge does not point that way at all, so choose a different hinge to move it. The first number falls slowly at first: it is cos(ψ/2).</p>
    </Scene>
  );
}

const TERM_NAMES: [keyof Terms, string, string][] = [
  ['roll', 'Rolling', 'New. Tips one side down, because the disc is spinning.'],
  ['damping', 'Damping', 'New. Resists tumbling, so it matters most for a wobbling disc.'],
  ['spinDown', 'Spin-down', 'New. Slows the spin. Too weak here to move the path.'],
  ['pitch', 'Pitching', 'From Experiment 04: lifts or drops the nose.'],
];
const SLOPPY = 15; // rad/s of tumbling for the wobbling release

const where = (f: Flight) => `${fmt(f.distance, 1)} m, ${fmt(Math.abs(f.finalSide), 1)} m ${f.finalSide >= 0 ? 'right' : 'left'}`;
const spinAtEnd = (f: Flight) => f.samples[f.samples.length - 1].spin;

export function TwistsScene() {
  const [terms, setTerms] = useState<Terms>(ALL_TERMS);
  const [sloppy, setSloppy] = useState(false);
  const base = useMemo(() => ({ ...DEFAULT_COMPLETE, wobble: sloppy ? SLOPPY : 0 }), [sloppy]);
  const full = useMemo(() => simulate(base), [base]);
  const flight = useMemo(() => simulate({ ...base, terms }), [base, terms]);
  // What each twist does by itself: everything on, except that one.
  const without = useMemo(() => TERM_NAMES.map(([k]) => simulate({ ...base, terms: { ...ALL_TERMS, [k]: false } })), [base]);
  const effect = (k: keyof Terms, f: Flight) => {
    if (k === 'spinDown') return `spin at the end ${fmt(spinAtEnd(f), 1)} instead of ${fmt(spinAtEnd(full), 1)} rad/s`;
    if (k === 'damping' && sloppy) return `still wobbling ${fmt(at(f, 1).wobbleDeg, 1)}° after 1 s, instead of ${fmt(at(full, 1).wobbleDeg, 1)}°`;
    return `${where(f)}, instead of ${where(full)}`;
  };
  const off = TERM_NAMES.filter(([k]) => !terms[k]).map(([, n]) => n.toLowerCase());
  return (
    <Scene step="1" title="Three new twists"
      lead={<p>Experiment 04 had one torque from the air, pitching. A real disc feels three more. Switch each off and see what the flight loses.</p>}
      equation={<>
        <Eq tex="\tau_{roll}=qAd\,C_{Rr}\sqrt{d/g}\;\omega" />
        <Eq tex="\tau_{spin}=C_{Nr}\,\omega" />
        <p className="text-sm text-ink-soft">Damping is shown with the wobble, below.</p>
      </>}
      algebra={<>
        <p><M>q=\tfrac12\rho v^2</M> is the dynamic pressure of Experiment 02, <M>A</M> the disc’s area, <M>d</M> its diameter and <M>g</M> gravity. The <M>C</M>s are measured coefficients. All the torque formulas follow Hummel’s program.</p>
        <p>Pitching, as before, plus its damping:</p>
        <Eq tex="\tau_{pitch}=qAd\left(C_{M0}+C_{M\alpha}\,\alpha+C_{Mq}\,\omega_{pitch}\right)" />
        <p>Experiment 04 assumed the spin was fast. Here the full equations of a turning body are solved, with <M>I_s</M> about the spin axis, <M>I_t</M> about any axis in the disc, and <M>\omega_1,\omega_2</M> the two parts of <M>\omega_t</M>:</p>
        <Eq tex="I_t\dot\omega_1=\tau_1-(I_s-I_t)\,\omega_2\,\omega" />
        <Eq tex="I_t\dot\omega_2=\tau_2+(I_s-I_t)\,\omega\,\omega_1" />
        <Eq tex="I_s\dot\omega=\tau_{spin}" />
      </>}>
      <View3D height={300} label={`A throw ${off.length ? `without the ${off.join(' and ')} moment` : 'with every moment'}, ending ${where(flight)}.`} initial={{ azimuth: 30, elevation: 55 }}>
        {(camera, width) => {
          const { project } = projector(camera, bounds([full, flight]), width, 300, 16);
          return (
            <>
              <path d={pathD(project, full.samples.map((s) => s.position))} fill="none" stroke={C.paper} strokeDasharray="4 4" strokeOpacity="0.7" />
              <path d={pathD(project, flight.samples.map((s) => ground(s.position)))} fill="none" stroke={C.aqua} strokeOpacity="0.3" strokeWidth="3" />
              <path d={pathD(project, flight.samples.map((s) => s.position))} fill="none" stroke={C.aqua} strokeWidth="2.5" />
              {[0, 0.33, 0.66, 1].map((f) => {
                const s = at(flight, f * flight.flightTime);
                const [x, y] = project(s.position);
                return <Disc3D key={f} camera={camera} cx={x} cy={y} r={14} normal={s.normal} />;
              })}
            </>
          );
        }}
      </View3D>
      <p className="my-3 text-sm">
        <span className="num">{where(flight)}</span>, spin at the end <span className="num">{fmt(spinAtEnd(flight), 1)}</span> rad/s.
        <span className="text-mist"> Dashed: everything on.</span>
      </p>
      <ul className="space-y-2 text-sm">
        {TERM_NAMES.map(([k, name, role], i) => (
          <li key={k} className="grid grid-cols-[8.5rem_minmax(0,1fr)] items-start gap-3 border-t border-white/15 pt-2">
            <button type="button" aria-pressed={terms[k]} onClick={() => setTerms({ ...terms, [k]: !terms[k] })}
              className="border border-white/25 px-2 py-1 text-mist aria-pressed:border-aqua aria-pressed:bg-aqua/15 aria-pressed:text-paper">
              {name}: {terms[k] ? 'on' : 'off'}
            </button>
            <div>
              <p>{role}</p>
              <p className="text-mist">Remove only this one: <span className="num">{effect(k, without[i])}</span>.</p>
            </div>
          </li>
        ))}
      </ul>
      <label className="mt-3 flex items-center gap-2 text-sm">
        <input type="checkbox" checked={sloppy} onChange={(e) => setSloppy(e.target.checked)} className="!w-auto" />
        Throw it wobbling
      </label>
    </Scene>
  );
}

const SHOWN = 0.8; // seconds of flight in the wobble close-up

export function WobbleScene() {
  const [wobble, setWobble] = useState(15);
  const [viewRef, inView] = useInView<HTMLDivElement>();
  const [ref, width] = useWidth<HTMLDivElement>(600);
  const loop = useLoop(SHOWN, inView, 0.05);
  const [damped, free] = useMemo(() => {
    const t = { ...DEFAULT_COMPLETE, wobble };
    return [simulate(t), simulate({ ...t, terms: { ...ALL_TERMS, damping: false } })];
  }, [wobble]);
  const series = [
    { name: 'With damping', color: C.aqua, flight: damped },
    { name: 'Without', color: C.amber, dash: '6 4', flight: free },
  ];
  return (
    <Scene step="2" title="The wobble dies away"
      lead={<p>You met wobble in Experiment 04. What is new is that the air resists it, so a good disc settles within a fraction of a second. Below, time runs twenty times slower.</p>}
      equation={<>
        <Eq tex="\tau_{damp}=qAd\left(C_{Rp}\,\omega_{roll}+C_{Mq}\,\omega_{pitch}\right)" />
        <Eq tex="\tan\delta=\frac{I_t\,\omega_t}{I_s\,\omega}" />
      </>}
      algebra={<p><M>{'\\omega_{roll}'}</M> and <M>{'\\omega_{pitch}'}</M> are the two parts of the tumbling <M>\omega_t</M>. Both coefficients are negative, so the torque always opposes it. <M>\delta</M> is the angle between the disc’s axis and its angular momentum, as after the knock in Experiment 03.</p>}>
      <div ref={viewRef}>
        <div ref={ref} className="w-full overflow-hidden">
          <svg width={width} height={190} role="img" aria-label={`Two discs from behind, one damped and one not, ${fmt(loop.time, 2)} seconds after release.`}>
            {series.map((s, i) => {
              const now = at(s.flight, loop.time);
              const cx = (width * (2 * i + 1)) / 4;
              return (
                <g key={s.name}>
                  <Disc3D camera={VIEWS.Behind} cx={cx} cy={95} r={Math.min(width * 0.2, 80)} normal={now.normal} orientation={now.orientation} color={s.color} />
                  <text x={cx} y={180} textAnchor="middle" fill={s.color} fontSize="13">{s.name}</text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>
      <Transport loop={loop} duration={SHOWN} />
      <div className="my-4">
        <Slider label="Tumbling at release" symbol="ωₜ" unit="rad/s" value={wobble} min={0} max={25} step={1} digits={0} color={C.amber} onChange={setWobble} />
      </div>
      <LineChart title="Wobble angle δ" xLabel="t" xUnit="s" yUnit="degrees" cursor={loop.time}
        series={series.map((s) => ({ name: s.name, color: s.color, dash: s.dash, end: SHOWN, f: (t: number) => at(s.flight, t).wobbleDeg }))} />
    </Scene>
  );
}
