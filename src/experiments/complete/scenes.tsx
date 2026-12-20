import { useMemo, useState } from 'react';
import { Eq, M } from '../../components/Eq';
import { Slider } from '../../components/Slider';
import { useInView } from '../../hooks/useInView';
import { useLoop } from '../../hooks/useLoop';
import { useWidth } from '../../hooks/useWidth';
import { ALL_TERMS, at, DEFAULT_COMPLETE, simulate, type Flight, type Sample, type Terms } from '../../physics/models/completeFlight';
import { fromAxisAngle, IDENTITY, rotate } from '../../physics/rotation/quaternion';
import { vec } from '../../physics/vector';
import { fmt } from '../../utils/format';
import { Arrow, C, Scene, Transport } from '../../visualisations/kit';
import { LineChart } from '../../visualisations/LineChart';
import { Disc3D, offset, View3D, VIEWS } from '../../visualisations/view3d';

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

const SLOPPY = 15; // rad/s of tumbling for the wobbling release

interface Twist {
  key: keyof Terms;
  name: string;
  does: string;
  watch: string; // what the close-up shows
  duration: (f: Flight) => number; // s of flight shown
  rate: number; // playback speed
  speed: string;
}

const TWISTS: Twist[] = [
  { key: 'roll', name: 'Rolling', does: 'New. A twist about the line of flight, caused by the spin. A spinning disc answers a quarter-turn away from where it is twisted (Experiment 04), so what you see is the nose held higher: more lift, and a longer flight.',
    watch: 'From the side', duration: (f) => f.flightTime, rate: 0.5, speed: 'Half speed.' },
  { key: 'damping', name: 'Damping', does: 'New. Resists tumbling. Here the disc is thrown wobbling: with damping the wobble dies, without it the axis circles on and on.',
    watch: 'The tip of the disc’s axis, seen from above', duration: () => 0.6, rate: 0.05, speed: 'Twenty times slower.' },
  { key: 'spinDown', name: 'Spin-down', does: 'New. Slows the spin, but very gently: two marks on the rim drift apart only slowly, and the path does not noticeably change.',
    watch: 'The disc from above, one mark with spin-down and one without', duration: (f) => f.flightTime, rate: 0.12, speed: 'About eight times slower.' },
  { key: 'pitch', name: 'Pitching', does: 'From Experiment 04: a twist that pushes the nose up or down. Because the disc spins, it leans to one side instead, and then curves that way.',
    watch: 'From behind the thrower', duration: (f) => f.flightTime, rate: 0.5, speed: 'Half speed.' },
];

const where = (f: Flight) => `${fmt(f.distance, 1)} m, ${fmt(Math.abs(f.finalSide), 1)} m ${f.finalSide >= 0 ? 'right' : 'left'}`;

/** How far the disc has turned about its own axis by each sample, rad. */
function turned(f: Flight): number[] {
  let sum = 0;
  return f.samples.map((s, i) => (sum += i ? s.spin * (s.time - f.samples[i - 1].time) : 0));
}

/** One torque, shown by flying the same throw with it and without it, side by side in time. */
function TwistStage({ twist }: { twist: Twist }) {
  const [viewRef, inView] = useInView<HTMLDivElement>();
  const [ref, width] = useWidth<HTMLDivElement>(600);
  const [withIt, without] = useMemo(() => {
    const t = { ...DEFAULT_COMPLETE, wobble: twist.key === 'damping' ? SLOPPY : 0 };
    return [simulate(t), simulate({ ...t, terms: { ...ALL_TERMS, [twist.key]: false } })];
  }, [twist]);
  const [turnedWith, turnedWithout] = useMemo(() => [turned(withIt), turned(without)], [withIt, without]);
  const duration = twist.duration(without.flightTime > withIt.flightTime ? without : withIt);
  const loop = useLoop(duration, inView, twist.rate);
  const runs = [
    { name: 'With it', color: C.aqua, flight: withIt, angle: turnedWith, dash: undefined },
    { name: 'Without', color: C.amber, flight: without, angle: turnedWithout, dash: '7 5' },
  ].map((r) => {
    const now = at(r.flight, loop.time);
    return { ...r, now, index: r.flight.samples.indexOf(now) };
  });

  const H = 210;
  const cx = width / 2;
  const cy = H / 2;
  const half = Math.min(130, width * 0.36);
  const noseDeg = (s: Sample) => (Math.asin(Math.max(-1, Math.min(1, -s.normal.x))) * 180) / Math.PI;

  let close;
  let reading: (r: (typeof runs)[number]) => string;
  if (twist.key === 'roll' || twist.key === 'pitch') {
    const side = twist.key === 'roll';
    close = (
      <>
        <line x1={cx - half - 20} x2={cx + half + 20} y1={cy} y2={cy} stroke={C.mist} strokeDasharray="3 5" strokeOpacity="0.6" />
        {runs.map((r) => (
          <g key={r.name} transform={`rotate(${side ? -noseDeg(r.now) : r.now.bankDeg} ${cx} ${cy})`}>
            <line x1={cx - half} x2={cx + half} y1={cy} y2={cy} stroke={r.color} strokeWidth={r.dash ? 4 : 9} strokeDasharray={r.dash} strokeLinecap="round" />
            {/* The dome, so that it reads as a disc. */}
            <path d={`M${cx - half * 0.45},${cy} q${half * 0.45},-26 ${half * 0.9},0`} fill="none" stroke={r.color} strokeWidth="2" strokeDasharray={r.dash} />
          </g>
        ))}
        <text x={cx - half - 20} y={H - 8} fill={C.mist} fontSize="12">{side ? 'tail' : 'left'}</text>
        <text x={cx + half + 20} y={H - 8} textAnchor="end" fill={C.mist} fontSize="12">{side ? 'nose →' : 'right'}</text>
      </>
    );
    reading = (r) => (side ? `nose ${fmt(noseDeg(r.now), 0)}° up` : `${fmt(Math.abs(r.now.bankDeg), 0)}° ${r.now.bankDeg >= 0 ? 'right' : 'left'} side down`);
  } else if (twist.key === 'damping') {
    // Where the top of the axis points: right of the thrower across, downrange up the page.
    const tip = (s: Sample) => [-s.normal.y, s.normal.x];
    const all = runs.flatMap((r) => r.flight.samples.filter((s) => s.time <= duration).map(tip));
    const xs = all.map((q) => q[0]);
    const ys = all.map((q) => q[1]);
    const mx = (Math.min(...xs) + Math.max(...xs)) / 2;
    const my = (Math.min(...ys) + Math.max(...ys)) / 2;
    const k = (H - 30) / Math.max(0.05, Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
    const pt = (s: Sample) => [cx + (tip(s)[0] - mx) * k, cy - (tip(s)[1] - my) * k];
    close = runs.map((r) => {
      const [x, y] = pt(r.now);
      return (
        <g key={r.name}>
          <path d={r.flight.samples.slice(0, r.index + 1).map((s, i) => `${i ? 'L' : 'M'}${pt(s).map((v) => v.toFixed(1)).join(',')}`).join('')} fill="none" stroke={r.color} strokeWidth="2" strokeDasharray={r.dash} />
          <circle cx={x} cy={y} r="7" fill={r.color} />
        </g>
      );
    });
    reading = (r) => `wobbling ${fmt(r.now.wobbleDeg, 1)}°`;
  } else {
    const R = H / 2 - 12;
    close = (
      <>
        <circle cx={cx} cy={cy} r={R} fill={C.paper} fillOpacity="0.1" stroke={C.paper} />
        {runs.map((r) => {
          const angle = r.angle[r.index];
          const x = cx + R * 0.78 * Math.sin(angle);
          const y = cy - R * 0.78 * Math.cos(angle);
          return (
            <g key={r.name}>
              <line x1={cx} y1={cy} x2={x} y2={y} stroke={r.color} strokeWidth="2.5" strokeDasharray={r.dash} />
              <circle cx={x} cy={y} r="9" fill={r.color} />
            </g>
          );
        })}
      </>
    );
    reading = (r) => `spinning ${fmt(r.now.spin, 1)} rad/s`;
  }

  // The whole flight: from the side for rolling (it changes height), from above for the rest.
  const sideOn = twist.key === 'roll';
  const across = (q: Sample) => (sideOn ? q.position.z : -q.position.y);
  const every = runs.flatMap((r) => r.flight.samples);
  const xMax = Math.max(1, ...every.map((q) => q.position.x)) * 1.05;
  const low = Math.min(0, ...every.map(across));
  const high = Math.max(2, ...every.map(across));
  const mapH = 130;
  const px = (q: Sample) => 14 + (q.position.x / xMax) * (width - 28);
  // Seen from above, right of the thrower is down the page.
  const py = (q: Sample) => (sideOn ? mapH - 14 - ((across(q) - low) / (high - low)) * (mapH - 36) : 30 + ((across(q) - low) / (high - low)) * (mapH - 44));
  const gap = runs[1].angle[runs[1].index] - runs[0].angle[runs[0].index];

  return (
    <div ref={viewRef} className="space-y-3">
      <p className="text-sm">{twist.does}</p>
      <div ref={ref} className="w-full overflow-hidden">
        <p className="text-sm text-mist">{twist.watch}. {twist.speed}</p>
        <svg width={width} height={H} role="img" aria-label={`${twist.watch}: ${runs.map((r) => `${r.name.toLowerCase()}, ${reading(r)}`).join('; ')}.`}>
          {close}
        </svg>
        <p className="num flex flex-wrap gap-x-5 text-sm">
          {runs.map((r) => <span key={r.name} style={{ color: r.color }}>{r.name}: {reading(r)}</span>)}
          {twist.key === 'spinDown' && <span className="text-mist">gap {fmt((gap * 180) / Math.PI, 0)}°</span>}
        </p>
        <svg width={width} height={mapH} role="img" aria-label={`The flight ${sideOn ? 'from the side' : 'from above'}: with it ${where(withIt)}; without it ${where(without)}.`}>
          <text x="14" y="12" fontSize="11" fill={C.mist}>the flight, {sideOn ? 'from the side' : 'from above'}</text>
          {runs.map((r) => (
            <g key={r.name}>
              <path d={r.flight.samples.map((q, i) => `${i ? 'L' : 'M'}${px(q).toFixed(1)},${py(q).toFixed(1)}`).join('')} fill="none" stroke={r.color} strokeWidth={r.dash ? 1.5 : 3} strokeDasharray={r.dash} />
              <circle cx={px(r.now)} cy={py(r.now)} r={r.dash ? 6 : 8} fill={r.color} stroke={C.night} strokeWidth="2" />
            </g>
          ))}
        </svg>
      </div>
      <Transport loop={loop} duration={duration} />
      <p className="text-sm text-mist">
        Lands with it: <span className="num" style={{ color: C.aqua }}>{where(withIt)}</span>. Without: <span className="num" style={{ color: C.amber }}>{where(without)}</span>.
      </p>
    </div>
  );
}

export function TwistsScene() {
  const [twist, setTwist] = useState(TWISTS[0]);
  return (
    <Scene step="1" title="Three new twists"
      lead={<p>Experiment 04 had one torque from the air, pitching. A real disc feels three more. Pick one and watch the same throw with it and without it.</p>}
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
      <div className="space-y-3">
        <div className="flex flex-wrap gap-2 text-sm" role="group" aria-label="Which twist">
          {TWISTS.map((w) => (
            <button key={w.key} type="button" aria-pressed={twist === w} onClick={() => setTwist(w)}
              className="border border-white/25 px-3 py-1 text-mist aria-pressed:border-aqua aria-pressed:bg-aqua/15 aria-pressed:text-paper">{w.name}</button>
          ))}
        </div>
        <TwistStage key={twist.key} twist={twist} />
      </div>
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
