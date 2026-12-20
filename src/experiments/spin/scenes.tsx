import { useState } from 'react';
import { useSceneClock } from '../../hooks/useSceneClock';
import { Eq, M } from '../../components/Eq';
import { Slider } from '../../components/Slider';
import { useInView } from '../../hooks/useInView';
import { useSpinClock } from '../../hooks/useSpinClock';
import { useWidth } from '../../hooks/useWidth';
import { angularMomentum, massRings, momentOfInertia, rpmToRadPerSec, tiltAfterNudgeDeg } from '../../physics/rotation/spin';
import { fmt } from '../../utils/format';
import { Arrow, C, PlayButton, Scene } from '../../visualisations/kit';
import { angleAt, SLOW, TopDisc, type SpinSceneProps } from './shared';

const button = 'border border-white/25 px-3 py-1 text-sm text-paper hover:border-aqua';

export function TurningScene({ params, onChange }: SpinSceneProps) {
  const [viewRef, inView] = useInView<HTMLDivElement>();
  const [ref, width] = useWidth<HTMLDivElement>(640);
  const clock = useSpinClock(inView);
  const [at, setAt] = useState(0.7); // marker radius as a fraction of R
  const omega = rpmToRadPerSec(params.rpm);
  const r = at * params.radius;
  const speed = omega * r;

  const height = 340;
  const cx = width / 2;
  const cy = height / 2;
  const R = Math.min(105, width * 0.28);
  const angle = angleAt(params.rpm, clock.time);
  const mx = cx + at * R * Math.cos(angle);
  const my = cy - at * R * Math.sin(angle);
  const len = speed * 4.5;

  return (
    <Scene step="1" title="How fast is it turning?"
      lead={<p>Spin is an angle swept every second. Every point of the disc sweeps the same angle, but the further out it sits, the faster it has to travel.</p>}
      equation={<>
        <Eq tex={`\\omega=\\frac{2\\pi\\,\\text{RPM}}{60}=\\frac{2\\pi\\times${fmt(params.rpm, 0)}}{60}=${fmt(omega, 1)}\\ \\text{rad/s}`} />
        <Eq tex={`v=\\omega r=${fmt(omega, 1)}\\times${fmt(r, 3)}=${fmt(speed, 1)}\\ \\text{m/s}`} />
      </>}
      algebra={<>
        <p>One revolution is <M>2\pi</M> radians and a minute is 60 seconds, which gives <M>\omega</M>. In a time <M>dt</M> a point at radius <M>r</M> moves along an arc <M>{'r\\,\\omega\\,dt'}</M>, so its speed is <M>\omega r</M>, at right angles to the radius.</p>
      </>}>
      <div ref={viewRef} className="space-y-3">
        <div ref={ref} className="w-full overflow-hidden">
          <svg width={width} height={height} role="img"
            aria-label={`Disc spinning at ${fmt(params.rpm, 0)} RPM. A point ${fmt(r * 100, 1)} centimetres from the centre moves at ${fmt(speed, 1)} metres per second.`}>
            <TopDisc cx={cx} cy={cy} r={R} angle={angle} rim={params.rim} />
            <circle cx={cx} cy={cy} r={at * R} fill="none" stroke={C.aqua} strokeDasharray="3 5" />
            <Arrow x1={mx} y1={my} x2={mx - len * Math.sin(angle)} y2={my - len * Math.cos(angle)} color={C.amber} width={3} label="v" />
            <circle cx={mx} cy={my} r="7" fill={C.aqua} stroke={C.night} strokeWidth="2" />
            <text x={width - 8} y={height - 8} textAnchor="end" fill={C.mist} fontSize="11">shown {SLOW}× slower than real life</text>
          </svg>
        </div>
        <button type="button" className={button} onClick={clock.toggle}>{clock.playing ? 'Pause' : 'Play'}</button>
        <Slider label="Spin rate" symbol="ω" unit="RPM" value={params.rpm} min={0} max={1200} step={10} digits={0} onChange={(rpm) => onChange({ ...params, rpm })} />
        <Slider label="Marker distance from centre" symbol="r" unit="cm" value={r * 100} min={0} max={params.radius * 100} step={0.1}
          onChange={(cm) => setAt(Math.min(1, cm / 100 / params.radius))} />
      </div>
    </Scene>
  );
}

export function MassScene({ params, onChange }: SpinSceneProps) {
  const [ref, width] = useWidth<HTMLDivElement>(640);
  const [n, setN] = useState(8);
  const [picked, setPicked] = useState<number | null>(null);
  const rings = massRings(params, n);
  const sum = rings.reduce((a, b) => a + b.contribution, 0);
  const exact = momentOfInertia(params);
  const clock = useSceneClock(1.5);
  const since = Math.min(3, clock.time % 4); // s into the race, with a pause at the end
  const even = momentOfInertia({ ...params, rim: 0 });
  const racers = [
    { name: 'Even plate, f = 0', rim: 0, inertia: even, color: C.paper },
    { name: `Yours, f = ${Math.round(params.rim * 100)}%`, rim: params.rim, inertia: exact, color: C.aqua },
  ].map((r) => ({ ...r, turned: 0.5 * 5 * (even / r.inertia) * since ** 2 }));
  const top = Math.max(...rings.map((x) => x.contribution));

  const discH = 240;
  const R = Math.min(105, width * 0.3);
  const barH = 170;
  const bw = (width - 24) / n;
  const hi = picked !== null && picked < n ? picked : null;

  return (
    <Scene step="2" title="Where the mass sits"
      lead={<p>Cut the disc into rings. Each ring counts its mass times its distance squared, so the outer ones matter far more. Move mass to the rim without adding any, and the total climbs.</p>}
      equation={<>
        <Eq tex="I=\int r^2\,dm\;\approx\;\sum_i r_i^2\,m_i" />
        <Eq tex={`\\sum_i r_i^2m_i=${fmt(sum * 1000, 3)}\\times10^{-3}`} />
        <Eq tex={`I=mR^2\\left(\\tfrac{1-f}{2}+f\\right)=${fmt(exact * 1000, 3)}\\times10^{-3}\\ \\text{kg m}^2`} />
      </>}
      algebra={<>
        <p>A ring of an even plate has area <M>{'2\\pi r\\,dr'}</M>, so with total mass <M>m_p</M> and radius <M>R</M></p>
        <Eq tex="I_{\text{plate}}=\int_0^R r^2\,\frac{2m_p}{R^2}\,r\,dr=\tfrac12m_pR^2" />
        <p>All of a thin rim sits at <M>R</M>, giving <M>{'m_rR^2'}</M>. With a share <M>f</M> of the mass in the rim the two add to the formula above. Make the rings thinner and watch the sum close on it.</p>
      </>}>
      <div className="space-y-3">
        <div ref={clock.ref}>
          <p className="text-sm text-mist">The race: both discs start still and get the same twist. The one with more out at the rim falls behind.</p>
          <svg viewBox="0 0 320 130" className="mx-auto block w-full max-w-md" role="img" aria-label="Two discs given the same torque. The one with a larger moment of inertia turns less.">
            {racers.map((r, i) => (
              <g key={r.name}>
                <TopDisc cx={80 + i * 160} cy={55} r={45} angle={r.turned} rim={r.rim} color={r.color} />
                <text x={80 + i * 160} y={118} textAnchor="middle" fontSize="11" fill={r.color}>{r.name}: {fmt(r.turned / (2 * Math.PI), 1)} turns</text>
              </g>
            ))}
          </svg>
          <PlayButton clock={clock} />
        </div>
        <div ref={ref} className="w-full overflow-hidden">
          <svg width={width} height={discH} role="img" aria-label={`Disc cut into ${n} rings, ${Math.round(params.rim * 100)} percent of its mass in the rim.`}>
            {rings.map((ring, i) => (
              <circle key={i} cx={width / 2} cy={discH / 2} r={(ring.radius / params.radius) * R} fill="none"
                stroke={i === hi ? C.amber : C.aqua} strokeWidth={R / n - 1} strokeOpacity={i === hi ? 1 : 0.12 + 0.88 * (ring.contribution / top)}
                onPointerEnter={() => setPicked(i)} onPointerDown={() => setPicked(i)} />
            ))}
          </svg>
          <svg width={width} height={barH} role="img" aria-label="Contribution of each ring to the moment of inertia, from the centre outwards.">
            <text x="6" y="12" className="num" fontSize="11" fill={C.mist}>each ring’s r² × mass, centre → rim</text>
            {rings.map((ring, i) => {
              const h = (ring.contribution / top) * (barH - 48);
              return <rect key={i} x={12 + i * bw + 1} y={barH - 22 - h} width={Math.max(1, bw - 2)} height={h} fill={i === hi ? C.amber : C.aqua}
                onPointerEnter={() => setPicked(i)} onPointerDown={() => setPicked(i)} />;
            })}
            <text x="12" y={barH - 6} className="num" fontSize="11" fill={C.mist}>r = 0</text>
            <text x={width - 12} y={barH - 6} textAnchor="end" className="num" fontSize="11" fill={C.mist}>r = R</text>
          </svg>
        </div>
        <p className="num min-h-10 text-sm text-mist">
          {hi === null ? 'Point at a ring or bar to read it.' : <>Ring {hi + 1}: r = {fmt(rings[hi].radius * 100, 1)} cm, mass {fmt(rings[hi].mass * 1000, 1)} g, adds {fmt((rings[hi].contribution / sum) * 100, 1)}% of I</>}
        </p>
        <Slider label="Share of mass in the rim" symbol="f" unit="%" value={params.rim * 100} min={0} max={100} step={1} digits={0} onChange={(v) => onChange({ ...params, rim: v / 100 })} />
        <Slider label="Number of rings" symbol="N" unit="" value={n} min={3} max={40} step={1} digits={0} onChange={(v) => { setN(v); setPicked(null); }} />
      </div>
    </Scene>
  );
}

export function NudgeScene({ params }: SpinSceneProps) {
  const [ref, width] = useWidth<HTMLDivElement>(640);
  const [impulse, setImpulse] = useState(0.05);
  const [slow, setSlow] = useState(0);
  const clock = useSceneClock(3);
  const HIT = 1.2;
  const since = (clock.time % 5) - HIT; // s since the knock, negative just before it
  const hit = since >= 0;
  const inertia = momentOfInertia(params);
  const cases = [
    { name: 'Other disc', rpm: slow, color: C.amber },
    { name: 'Spinning disc', rpm: params.rpm, color: C.aqua },
  ].map((c) => {
    const L = angularMomentum(inertia, rpmToRadPerSec(c.rpm));
    return { ...c, L, tilt: tiltAfterNudgeDeg(L, impulse) };
  });
  const height = 295;
  const half = width / 2;
  const baseY = 200;
  // One scale for both pictures, so arrow lengths can be compared.
  const k = Math.min(150 / Math.max(0.05, ...cases.map((c) => c.L)), (half * 0.65 - 16) / 0.15);
  const j = hit ? impulse : 0;

  return (
    <Scene step="3" title="Why spin keeps it level"
      lead={<p>A spinning disc carries angular momentum, an arrow along its axis. A knock adds a small arrow sideways. The longer the first arrow, the less the same knock can turn it.</p>}
      equation={<>
        <Eq tex="\mathbf L=I\boldsymbol\omega\qquad\mathbf L'=\mathbf L+\mathbf J" />
        <Eq tex="\tan\delta=\frac{J}{I\omega}" />
        <Eq tex={`\\delta_{\\text{other}}=${fmt(cases[0].tilt, 1)}^\\circ,\\;\\;\\delta_{\\text{spinning}}=${fmt(cases[1].tilt, 1)}^\\circ`} />
      </>}
      algebra={<>
        <p>Torque changes angular momentum, <M>{'\\boldsymbol\\tau=d\\mathbf L/dt'}</M>. A sharp knock is a torque acting briefly, so it adds <M>{'\\mathbf J=\\int\\boldsymbol\\tau\\,dt'}</M>. With <M>{'\\mathbf J'}</M> in the plane of the disc it is at right angles to <M>{'\\mathbf L'}</M>, which gives the tangent above.</p>
        <p><M>\delta</M> is the turn in the angular momentum. The disc does not jump there: it wobbles around the new direction, which Experiment 04 takes up.</p>
      </>}>
      <div ref={clock.ref} className="space-y-3">
        <div ref={ref} className="w-full overflow-hidden">
          <svg width={width} height={height} role="img"
            aria-label={cases.map((c) => `${c.name}, ${fmt(c.rpm, 0)} RPM: angular momentum turns ${fmt(c.tilt, 1)} degrees`).join('. ')}>
            {cases.map((c, i) => {
              const x = half * i + half * 0.35;
              const tipX = x + j * k;
              const tipY = baseY - c.L * k;
              const tilt = hit ? c.tilt : 0;
              // With spin the axis circles the new momentum. With none there is nothing to circle: the disc keeps turning over.
              const lean = !hit || impulse === 0 ? 0 : c.L > 0 ? c.tilt * (1 - Math.cos(since * Math.max(2, c.rpm / 80))) : since * impulse * 2400;
              const spot = (c.rpm / 60) * clock.time * 0.6;
              const rx = Math.min(56, half * 0.32);
              return (
                <g key={c.name}>
                  <text x={half * i + 8} y="18" fill={c.color} fontSize="13">{c.name} · {fmt(c.rpm, 0)} RPM</text>
                  <g transform={`rotate(${lean} ${x} ${baseY})`}>
                    <ellipse cx={x} cy={baseY} rx={rx} ry="9" fill={C.paper} fillOpacity="0.85" />
                    <circle cx={x + rx * 0.8 * Math.cos(spot * 2 * Math.PI)} cy={baseY + 6 * Math.sin(spot * 2 * Math.PI)} r="3.5" fill={c.color} />
                  </g>
                  {!hit && impulse > 0 && <circle cx={x - 60 * (-since / HIT)} cy={tipY} r="6" fill={C.peri} />}
                  <line x1={half * i + 12} x2={half * i + half - 12} y1={baseY} y2={baseY} stroke={C.mist} strokeDasharray="3 5" strokeOpacity="0.5" />
                  {c.L > 0 && <Arrow x1={x} y1={baseY} x2={x} y2={tipY} color={c.color} width={3} label="L" />}
                  {j > 0 && <Arrow x1={x} y1={tipY} x2={tipX} y2={tipY} color={C.peri} width={3} label="J" />}
                  {j > 0 && <Arrow x1={x} y1={baseY} x2={tipX} y2={tipY} color={C.paper} dashed />}
                  <text x={half * i + half / 2} y={height - 8} textAnchor="middle" className="num" fontSize="15" fill={C.paper}>δ = {fmt(tilt, 1)}°</text>
                </g>
              );
            })}
          </svg>
        </div>
        <PlayButton clock={clock} />
        <Slider label="Size of the knock" symbol="J" unit="N m s" value={impulse} min={0} max={0.15} step={0.005} digits={3} color={C.peri} onChange={setImpulse} />
        <Slider label="Spin of the other disc" symbol="ω" unit="RPM" value={slow} min={0} max={600} step={10} digits={0} color={C.amber} onChange={setSlow} />
      </div>
    </Scene>
  );
}
