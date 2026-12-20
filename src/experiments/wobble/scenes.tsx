import { useState } from 'react';
import { useSceneClock } from '../../hooks/useSceneClock';
import { Eq, M } from '../../components/Eq';
import { Slider } from '../../components/Slider';
import { useInView } from '../../hooks/useInView';
import { useLoop } from '../../hooks/useLoop';
import { useSpinClock } from '../../hooks/useSpinClock';
import { useWidth } from '../../hooks/useWidth';
import { degToRad } from '../../physics/constants';
import { DISCS, lookup, ULTRASTAR } from '../../physics/forces/discData';
import { wobbleRate } from '../../physics/rotation/precession';
import { fmt } from '../../utils/format';
import { C, Grab, PlayButton, Scene, Transport } from '../../visualisations/kit';
import { BackDisc, NO_PUSH, SideDisc, TwistControls } from './parts';
import { angleRange, noTwistAngle, twist, type TwistProps } from './shared';

export function OffCentreScene({ params, onChange }: TwistProps) {
  const [ref, width] = useWidth<HTMLDivElement>(600);
  const t = twist(params);
  const clock = useSceneClock(1.6);
  const cycle = Math.min(2, clock.time % 2.6);
  // How far the twist alone would have tipped a disc that is not spinning. Scaled to be seen.
  const tip = Math.sign(t.moment) * Math.min(14, Math.abs(t.moment) * 500) * (cycle / 2) ** 2;
  const [low, high] = angleRange(params.disc);
  const table = DISCS[params.disc].cm;
  const trim = noTwistAngle(params.disc);
  const trimLabel = fmt(trim, params.disc === 'ultrastar' ? 0 : 1);
  const half = Math.min(110, width * 0.28);
  const px = (a: number) => 40 + ((a + 10) / 40) * (width - 54);
  const py = (cm: number) => 270 - ((cm + 0.04) / 0.15) * 110;
  const tiny = Math.abs(t.normal) < NO_PUSH;
  const nose = `nose pushed ${t.moment > 0 ? 'up' : 'down'}`;
  const where = tiny ? `almost no push, yet still a twist: ${nose}`
    : Math.abs(t.moment) < 1e-4 ? 'through the centre: no twist'
    : `${fmt(Math.abs(t.offset * 1000), 1)} mm ${t.offset > 0 ? 'ahead' : 'behind'}: ${nose}`;
  return (
    <Scene step="1" title="The push misses the centre"
      lead={<p>Lift and drag act a little ahead of or behind the middle of the disc, so as well as pushing, the air twists. Slide the angle of attack and watch the push cross the centre at {trimLabel}°. Tip the nose well down and the air pushes the disc downwards instead.</p>}
      equation={<Eq tex="\tau = \tfrac12\rho v^2 A\,d\;C_M(\alpha)" />}
      algebra={<>
        <p>This is the same <M>{'\\tfrac12\\rho v^2 A'}</M> as lift and drag, times the diameter to turn a force into a torque. We cannot derive <M>{'C_M'}</M>: it is measured. Here it is read from wind-tunnel points by drawing straight lines between them.</p>
        <p>The offset is <M>{'x=\\tau/F_n'}</M>, where <M>{'F_n'}</M> is the part of lift plus drag at right angles to the disc.</p>
      </>}>
      <div ref={clock.ref}>
      <div ref={ref} className="w-full overflow-hidden">
        <svg width={width} height={300} role="img" aria-label={`At ${fmt(params.alphaDeg, 1)} degrees: ${where}.`}>
          <ellipse cx={width / 2} cy={85} rx={half} ry="7" fill="none" stroke={C.amber} strokeDasharray="4 3" transform={`rotate(${-params.alphaDeg - tip} ${width / 2} 85)`} />
          <SideDisc cx={width / 2} cy={85} half={half} alphaDeg={params.alphaDeg} offset={t.offset} normal={t.normal} diameter={params.diameter} />
          <text x={width / 2} y={t.normal < 0 ? 20 : 132} textAnchor="middle" fontSize="13" fill={C.paper} stroke={C.night} strokeWidth="5" paintOrder="stroke">
            {where}
          </text>
          <line x1={px(0)} x2={px(0)} y1={160} y2={275} stroke={C.mist} strokeOpacity="0.25" />
          <line x1={40} x2={width - 14} y1={py(0)} y2={py(0)} stroke={C.mist} strokeOpacity="0.5" />
          <path d={table.map(([a, v], i) => `${i ? 'L' : 'M'}${px(a)},${py(v)}`).join('')} fill="none" stroke={C.amber} strokeWidth="2" />
          {table.map(([a, v]) => <circle key={a} cx={px(a)} cy={py(v)} r="2.5" fill={C.amber} />)}
          <circle cx={px(params.alphaDeg)} cy={py(lookup(table, degToRad(params.alphaDeg)))} r="6" fill={C.paper} />
          <g className="num" fontSize="11" fill={C.mist}>
            {[-10, 0, trim, 20, 30].map((a) => <text key={a} x={px(a)} y={292} textAnchor="middle">{a === trim ? trimLabel : a}°</text>)}
            <text x={40} y={156}>C<tspan fontSize="9" dy="3">M</tspan><tspan dy="-3"> = {fmt(t.cm, 3)}</tspan></text>
          </g>
          <Grab x={width / 2 + half * Math.cos(degToRad(params.alphaDeg))} y={85 - half * Math.sin(degToRad(params.alphaDeg))} label="Drag to tilt the disc"
            onDrag={(p) => onChange({ ...params, alphaDeg: Math.min(high, Math.max(low, Math.round((Math.atan2(85 - p.y, p.x - width / 2) * 360) / Math.PI) / 2)) })} />
        </svg>
      </div>
      <div className="my-2 flex flex-wrap items-center gap-3 text-sm text-mist">
        <PlayButton clock={clock} />
        <span>Dashed amber: where the twist would take a disc that was not spinning.</span>
      </div>
      </div>
      <p className="mb-3 text-sm text-mist">The offset is drawn 5× larger than life. It is only millimetres.</p>
      <TwistControls params={params} onChange={onChange} spin={false} />
    </Scene>
  );
}

const SECONDS = 3;

/** The angle the slider sets, which the view from behind cannot show. */
function NoseView({ alphaDeg, label }: { alphaDeg: number; label: string }) {
  return (
    <svg viewBox="0 0 320 96" className="mx-auto block w-full max-w-80" role="img" aria-label={`From the side: angle of attack ${fmt(alphaDeg, 1)} degrees, ${label}.`}>
      <text x="160" y="13" textAnchor="middle" fontSize="12" fill={C.mist}>From the side: α = {fmt(alphaDeg, 1)}°, {label}</text>
      <line x1="80" x2="240" y1="56" y2="56" stroke={C.mist} strokeDasharray="3 5" strokeOpacity="0.6" />
      <ellipse cx="160" cy="56" rx="70" ry="6" fill={C.paper} transform={`rotate(${-alphaDeg} 160 56)`} />
      <path d="M292,56 H250 m9,-5 l-9,5 l9,5" fill="none" stroke={C.peri} strokeWidth="2.5" />
      <text x="292" y="76" textAnchor="end" fontSize="12" fill={C.peri}>air</text>
    </svg>
  );
}

export function PrecessionScene({ params, onChange }: TwistProps) {
  const [viewRef, inView] = useInView<HTMLDivElement>();
  const [ref, width] = useWidth<HTMLDivElement>(600);
  const loop = useLoop(SECONDS, inView, 1);
  const t = twist(params);
  const bank = t.bankRate * loop.time;
  const way = Math.abs(t.bankRate) < 0.05 ? 'it stays level' : t.bankRate > 0 ? 'it rolls right edge down' : 'it rolls left edge down';
  const nose = Math.abs(t.moment) < 1e-4 ? 'no twist' : `twist pushes the nose ${t.moment > 0 ? 'up' : 'down'}`;
  return (
    <Scene step="2" title="A twist turns the spin, it does not tip it"
      lead={<p>You would expect a nose-up twist to lift the nose. A spinning disc instead <em>rolls</em>. The twist adds to the angular momentum, so the tip of <M>{'\\mathbf L'}</M> creeps towards <M>{'\\boldsymbol\\tau'}</M>. More spin, slower creep.</p>}
      equation={<>
        <Eq tex="\boldsymbol\tau=\frac{d\mathbf L}{dt}" />
        <Eq tex={`\\Omega=\\frac{\\tau}{I_s\\,\\omega}=\\frac{${(t.moment * 1000).toFixed(1)}\\times10^{-3}}{${t.disc.inertiaSpin.toFixed(5)}\\times${t.omega.toFixed(1)}}`} />
      </>}
      algebra={<>
        <p>In a short time <M>{'dt'}</M> the twist adds <M>{'d\\mathbf L=\\boldsymbol\\tau\\,dt'}</M>. It is at right angles to <M>{'\\mathbf L'}</M>, so the length of <M>{'\\mathbf L'}</M> stays the same and only its direction turns, by the angle <M>{'dL/L=\\tau\\,dt/L'}</M>.</p>
        <p>Dividing by <M>{'dt'}</M> gives <M>{'\\Omega=\\tau/L'}</M> with <M>{'L=I_s\\omega'}</M>. This holds when the spin is much faster than the creep, which it is here.</p>
      </>}>
      <div ref={viewRef}>
        <NoseView alphaDeg={params.alphaDeg} label={nose} />
        <div ref={ref} className="w-full overflow-hidden">
          <svg width={width} height={260} role="img" aria-label={`From behind: ${way}, at ${fmt(Math.abs(t.bankRate), 1)} degrees per second.`}>
            <BackDisc cx={width / 2} cy={130} half={Math.min(120, width * 0.3)} bank={bank} momentum={t.momentum} moment={t.moment} hand={params.hand} />
            <text x={width / 2} y={20} textAnchor="middle" fontSize="13" fill={C.paper}>From behind the thrower: {way}</text>
            <text x={width / 2} y={248} textAnchor="middle" className="num" fontSize="13" fill={C.paper}>φ = {fmt(bank, 1)}° after {fmt(loop.time, 1)} s</text>
          </svg>
        </div>
      </div>
      <p className="mb-3 text-sm text-mist">Real time, at a steady {params.speed} m/s. In flight both speed and angle of attack keep changing.</p>
      <div className="space-y-3">
        <Transport loop={loop} duration={SECONDS} />
        <TwistControls params={params} onChange={onChange} />
      </div>
    </Scene>
  );
}

const SLOW_SPIN = 1.6; // rad/s on screen

export function WobbleScene() {
  const [viewRef, inView] = useInView<HTMLDivElement>();
  const [ref, width] = useWidth<HTMLDivElement>(600);
  const clock = useSpinClock(inView);
  const [size, setSize] = useState(14);
  const spin = SLOW_SPIN * clock.time;
  const nod = wobbleRate(ULTRASTAR.inertiaSpin, ULTRASTAR.inertiaTilt, SLOW_SPIN) * clock.time;
  const cx = width / 2;
  const R = Math.min(130, width * 0.34);
  const theta = degToRad(size);
  // The disc's axis circles the vertical; u and v span the disc. Seen from a little above the edge.
  const n = [Math.sin(theta) * Math.cos(nod), Math.sin(theta) * Math.sin(nod), Math.cos(theta)];
  const u = [1 - (n[0] * n[0]) / (1 + n[2]), (-n[0] * n[1]) / (1 + n[2]), -n[0]];
  const v = [(-n[0] * n[1]) / (1 + n[2]), 1 - (n[1] * n[1]) / (1 + n[2]), -n[1]];
  const ELEV = degToRad(22);
  const project = (p: number[], r: number) => [cx + r * p[0], 130 - r * (p[2] * Math.cos(ELEV) + p[1] * Math.sin(ELEV))];
  const rim = (a: number) => project([0, 1, 2].map((i) => u[i] * Math.cos(a) + v[i] * Math.sin(a)), R);
  const [mx, my] = rim(spin);
  const [ax, ay] = project(n, R * 0.75);
  return (
    <Scene step="3" title="And the wobble itself"
      lead={<p>Release a disc a little crooked and its own axis circles the angular momentum. That is the wobble, and it needs no air at all. For a flat disc it goes round about twice for every turn of spin.</p>}
      equation={<Eq tex={`\\omega_w\\approx\\frac{I_s}{I_t}\\,\\omega=${(ULTRASTAR.inertiaSpin / ULTRASTAR.inertiaTilt).toFixed(2)}\\,\\omega`} />}
      algebra={<>
        <p>With no torque, <M>{'\\mathbf L'}</M> is fixed in space. For a disc symmetric about its axis, Euler’s rigid-body equations make that axis circle <M>{'\\mathbf L'}</M> at <M>{'L/I_t'}</M>. For a small wobble <M>{'L\\approx I_s\\omega'}</M>.</p>
        <p>The flight below does <strong>not</strong> include this. It assumes a clean release. Hummel’s thesis reports that the air damps wobble quickly.</p>
      </>}>
      <div ref={viewRef}>
        <div ref={ref} className="w-full overflow-hidden">
          <svg width={width} height={260} role="img" aria-label={`A disc wobbling by ${size} degrees, nodding round about twice for each turn.`}>
            <line x1={cx} y1={130} x2={cx} y2={130 - R * 0.85} stroke={C.aqua} strokeWidth="3" strokeDasharray="5 4" />
            <text x={cx - 12} y={130 - R * 0.8} fontSize="15" fontStyle="italic" fill={C.aqua}>L</text>
            <path d={Array.from({ length: 60 }, (_, i) => rim((i / 60) * 2 * Math.PI)).map(([x, y], i) => `${i ? 'L' : 'M'}${x},${y}`).join('') + 'Z'}
              fill={C.paper} fillOpacity="0.18" stroke={C.paper} strokeWidth="2" />
            <line x1={cx} y1={130} x2={mx} y2={my} stroke={C.paper} strokeOpacity="0.6" />
            <circle cx={mx} cy={my} r="7" fill={C.amber} />
            <line x1={cx} y1={130} x2={ax} y2={ay} stroke={C.peri} strokeWidth="3" />
            <circle cx={ax} cy={ay} r="4" fill={C.peri} />
            <text x={cx} y={248} textAnchor="middle" className="num" fontSize="13" fill={C.paper}>
              spins {fmt(spin / (2 * Math.PI), 1)} · wobbles {fmt(nod / (2 * Math.PI), 1)}
            </text>
          </svg>
        </div>
      </div>
      <p className="mb-3 text-sm text-mist">Amber: a mark on the rim. Periwinkle: the disc’s own axis. Heavily slowed.</p>
      <div className="space-y-3">
        <button type="button" className="w-24 border border-white/25 py-1 text-sm hover:border-aqua" onClick={clock.toggle}>{clock.playing ? 'Pause' : 'Play'}</button>
        <Slider label="How crooked the release" symbol="δ" unit="°" value={size} min={0} max={25} step={1} digits={0} color={C.peri} onChange={setSize} />
      </div>
    </Scene>
  );
}
