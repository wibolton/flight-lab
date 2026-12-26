import { useState } from 'react';
import { useSceneClock } from '../../hooks/useSceneClock';
import { Eq, M } from '../../components/Eq';
import { Slider } from '../../components/Slider';
import { useInView } from '../../hooks/useInView';
import { useLoop } from '../../hooks/useLoop';
import { useWidth } from '../../hooks/useWidth';
import { discError, discStart, METHOD_INFO, METHODS, referenceDisc, rk4Probes, solveCircle, solveDisc, stepCount } from '../../physics/models/numerics';
import { magnitude } from '../../physics/vector';
import { fmt } from '../../utils/format';
import { Arrow, C, PlayButton, Scene, Transport } from '../../visualisations/kit';
import { errText, SCENE_REF, SCENE_T, SCENE_THROW, sideFrame, STYLE } from './shared';

const end = SCENE_REF[SCENE_REF.length - 1];
const reference = (d: string) => <path d={d} fill="none" stroke={C.paper} strokeOpacity="0.7" strokeDasharray="3 4" strokeWidth="1.5" />;

export function WalkScene() {
  const [h, setH] = useState(0.4);
  const [viewRef, inView] = useInView<HTMLDivElement>();
  const [ref, width] = useWidth<HTMLDivElement>(600);
  const loop = useLoop(SCENE_T, inView);
  const states = solveDisc('euler', SCENE_THROW, h, SCENE_T);
  const f = sideFrame(width, 250, [states, SCENE_REF]);
  const shown = states.filter((s) => s.time <= loop.time + 1e-9);
  const gap = discError('euler', SCENE_THROW, h, SCENE_T, end);
  return (
    <Scene step="1" title="Take a step, look again"
      lead={<p>No formula gives a flying disc’s path. But we always know which way it is heading <em>now</em>. So go that way for a short time <M>h</M>, look again, and repeat. This is Euler’s method.</p>}
      equation={<>
        <Eq tex="\mathbf r_{n+1}=\mathbf r_n+h\,\mathbf v_n" />
        <Eq tex="\mathbf v_{n+1}=\mathbf v_n+h\,\mathbf a(\mathbf v_n)" />
      </>}
      algebra={<p>This is the start of a Taylor series, <M>{"\\mathbf r(t+h)=\\mathbf r(t)+h\\,\\mathbf r'(t)+\\tfrac12h^2\\mathbf r''(t)+\\dots"}</M>, cut off after the second term. Each step is wrong by about <M>h^2</M>, and there are <M>T/h</M> steps, so the total is wrong by about <M>h</M>.</p>}>
      <div ref={viewRef}>
        <div ref={ref} className="w-full overflow-hidden">
          <svg width={width} height={250} role="img" aria-label={`Euler’s method with steps of ${fmt(h, 2)} seconds ends ${errText(gap)} from the reference path.`}>
            {reference(f.d(SCENE_REF))}
            <path d={f.d(shown)} fill="none" stroke={C.amber} strokeWidth="2.5" />
            {shown.map((s, i) => <circle key={i} cx={f.px(s.position.x)} cy={f.py(s.position.z)} r={states.length > 30 ? 2 : 4} fill={C.amber} />)}
            {shown.length < states.length && (() => {
              const s = shown[shown.length - 1];
              const n = states[shown.length];
              return <Arrow x1={f.px(s.position.x)} y1={f.py(s.position.z)} x2={f.px(n.position.x)} y2={f.py(n.position.z)} color={C.paper} />;
            })()}
          </svg>
        </div>
      </div>
      <p className="mb-3 text-sm text-mist">Dashed: the reference. Height stretched {fmt(f.stretch, 1)}×. {states.length - 1} steps end <span className="num text-paper">{errText(gap)}</span> away.</p>
      <div className="space-y-3">
        <Transport loop={loop} duration={SCENE_T} />
        <Slider label="Step size" symbol="h" unit="s" value={h} min={0.05} max={1} step={0.05} digits={2} color={C.amber} onChange={setH} />
      </div>
    </Scene>
  );
}

export function LeapScene() {
  const [h, setH] = useState(0.8);
  const [ref, width] = useWidth<HTMLDivElement>(600);
  const truth = referenceDisc(SCENE_THROW, h); // ends exactly at h, unlike a slice of SCENE_REF
  const truthEnd = truth[truth.length - 1];
  const probes = rk4Probes(SCENE_THROW, discStart(SCENE_THROW), h);
  const results = METHODS.map((m) => ({ m, states: solveDisc(m, SCENE_THROW, h, h), e: discError(m, SCENE_THROW, h, h, truthEnd) }));
  const clock = useSceneClock(6);
  const t = clock.time % 7;
  const looks = Math.min(4, 1 + Math.floor(t)); // one RK4 look a second
  const jump = Math.min(1, Math.max(0, t - 4)); // then all three jump together
  const f = sideFrame(width, 260, [truth, ...results.map((r) => r.states), probes.map((p) => ({ time: 0, ...p }))]);
  return (
    <Scene step="2" title="One big step, three ways"
      lead={<p>The disc’s heading changes during the step. Euler only looks at the start. Semi-implicit Euler updates the velocity first, then moves with the new one. RK4 looks four times and averages.</p>}
      equation={<Eq tex="\mathbf r_{n+1}=\mathbf r_n+\tfrac h6\left(\mathbf k_1+2\mathbf k_2+2\mathbf k_3+\mathbf k_4\right)" />}
      algebra={<>
        <p><M>{'\\mathbf k_1'}</M> is the velocity at the start. <M>{'\\mathbf k_2'}</M> is the velocity found half a step along, <M>{'\\mathbf k_3'}</M> is a second try at the half step using what was found there, and <M>{'\\mathbf k_4'}</M> is a full step along. The velocity is updated the same way from four accelerations.</p>
        <p>The weights 1, 2, 2, 1 are chosen so the result matches the Taylor series up to <M>h^4</M>.</p>
        <p>Semi-implicit Euler: <M>{'\\mathbf v_{n+1}=\\mathbf v_n+h\\,\\mathbf a(\\mathbf v_n),\\;\\mathbf r_{n+1}=\\mathbf r_n+h\\,\\mathbf v_{n+1}'}</M>.</p>
      </>}>
      <div ref={clock.ref}>
      <div ref={ref} className="w-full overflow-hidden">
        <svg width={width} height={260} role="img" aria-label={results.map(({ m, e }) => `${METHOD_INFO[m].name} misses by ${errText(e)}`).join(', ')}>
          {reference(f.d(truth))}
          {results.map(({ m, states: [a, b] }) => (
            <Arrow key={m} x1={f.px(a.position.x)} y1={f.py(a.position.z)} x2={f.px(a.position.x + (b.position.x - a.position.x) * jump)} y2={f.py(a.position.z + (b.position.z - a.position.z) * jump)} color={STYLE[m].color} width={2.5} dashed={!!STYLE[m].dash} />
          ))}
          {probes.slice(0, looks).map((p, i) => (
            <g key={i}>
              <Arrow x1={f.px(p.position.x)} y1={f.py(p.position.z)} x2={f.px(p.position.x + p.velocity.x * 0.12)} y2={f.py(p.position.z + p.velocity.z * 0.12)} color={C.paper} width={1.5} />
              <circle cx={f.px(p.position.x)} cy={f.py(p.position.z)} r="3.5" fill={C.paper} />
              <text x={f.px(p.position.x)} y={f.py(p.position.z) + (i % 2 ? 18 : -9)} fontSize="12" textAnchor="middle" fill={C.paper}>k{i + 1}</text>
            </g>
          ))}
          <circle cx={f.px(truthEnd.position.x)} cy={f.py(truthEnd.position.z)} r="6" fill="none" stroke={C.paper} strokeWidth="2" />
        </svg>
      </div>
      <div className="my-2 flex flex-wrap items-center gap-3 text-sm">
        <PlayButton clock={clock} />
        <span className="text-mist">{jump === 0 ? `RK4 takes look ${looks} of 4. Euler only ever uses the first.` : 'All three jump.'}</span>
      </div>
      </div>
      <ul className="mb-3 text-sm">
        {results.map(({ m, e }) => <li key={m}><span style={{ color: STYLE[m].color }}>{METHOD_INFO[m].name}</span> misses the ring by <span className="num">{errText(e)}</span></li>)}
      </ul>
      <p className="mb-3 text-sm text-mist">Height stretched {fmt(f.stretch, 1)}×. The white arrows are the four velocities RK4 finds.</p>
      <Slider label="Step size" symbol="h" unit="s" value={h} min={0.4} max={1.4} step={0.1} color={C.amber} onChange={setH} />
    </Scene>
  );
}

const STEPS = [1, 0.5, 0.25, 0.125, 0.0625, 0.03125, 0.015625];

export function HalveScene() {
  const [chosen, setI] = useState(1);
  const clock = useSceneClock();
  const last = STEPS.length - 2;
  // While playing, halve the step again and again; the slider takes over and pauses.
  const beat = (clock.time / 1.8) % (last + 1);
  const at = clock.playing ? Math.min(last, Math.floor(beat) + Math.min(1, (beat % 1) * 2)) : chosen;
  const i = Math.min(last, Math.floor(at));
  const [ref, width] = useWidth<HTMLDivElement>(600);
  const [all] = useState(() => METHODS.map((m) => ({ m, errors: STEPS.map((h) => discError(m, SCENE_THROW, h, SCENE_T, end)) })));
  const H = 290;
  const px = (h: number) => 52 + (Math.log2(1 / h) / 6) * (width - 70);
  const py = (e: number) => 16 + ((1 - Math.log10(e)) / 10) * (H - 52);
  return (
    <Scene step="3" title="Halve the step"
      lead={<p>Smaller steps mean more work and less error. How much less is the method’s <em>order</em>. Halve <M>h</M>: Euler’s error roughly halves. RK4’s falls more than tenfold, nearing sixteenfold as the step shrinks.</p>}
      equation={<Eq tex="e\approx C\,h^{p}\quad\Rightarrow\quad\log e\approx\log C+p\log h" />}
      algebra={<p>On axes where each gridline is a fixed multiple of the last, <M>{'e=Ch^p'}</M> is a straight line whose slope gives <M>p</M>. Both Euler methods have <M>p=1</M>, RK4 has <M>p=4</M>. At large steps the lines bend, because the rule is only true once <M>h</M> is small.</p>}>
      <div ref={clock.ref}>
      <div ref={ref} className="w-full overflow-hidden">
        <svg width={width} height={H} role="img" aria-label={all.map(({ m, errors }) => `${METHOD_INFO[m].name}: ${errText(errors[i])} at a step of ${STEPS[i]} seconds`).join(', ')}>
          <g className="num" fontSize="11" fill={C.mist}>
            {([[1, '1 m'], [0.001, '1 mm'], [1e-6, '1 µm']] as const).map(([e, label]) => (
              <g key={label}><line x1="52" x2={width - 18} y1={py(e)} y2={py(e)} stroke={C.mist} strokeOpacity="0.2" /><text x="46" y={py(e) + 4} textAnchor="end">{label}</text></g>
            ))}
            {STEPS.map((h, n) => (n % 2 === 0 ? <text key={h} x={px(h)} y={H - 20} textAnchor="middle">{n ? `1/${1 / h}` : '1'}</text> : null))}
            <text x={width - 18} y={H - 4} textAnchor="end">step h / s (smaller →)</text>
          </g>
          <line x1={px(2 ** -at)} x2={px(2 ** -at)} y1="12" y2={H - 36} stroke={C.paper} strokeOpacity="0.4" />
          {all.map(({ m, errors }) => (
            <g key={m}>
              <path d={errors.map((e, n) => `${n ? 'L' : 'M'}${px(STEPS[n])},${py(e)}`).join('')} fill="none" stroke={STYLE[m].color} strokeWidth="2" strokeDasharray={STYLE[m].dash} />
              <circle cx={px(2 ** -at)} cy={py(errors[i] * (errors[i + 1] / errors[i]) ** (at - i))} r="6" fill={STYLE[m].color} />
            </g>
          ))}
        </svg>
      </div>
      {/* The same flight, cut into steps. */}
      <svg viewBox="0 0 300 14" preserveAspectRatio="none" className="block h-4 w-full" aria-hidden="true">
        <line x1="0" x2="300" y1="7" y2="7" stroke={C.mist} />
        {Array.from({ length: stepCount(SCENE_T, STEPS[i]) + 1 }, (_, n) => {
          const x = Math.min(299, n * STEPS[i] * (300 / SCENE_T));
          return <line key={n} x1={x} x2={x} y1="1" y2="13" stroke={C.amber} />;
        })}
      </svg>
      <div className="my-2 flex flex-wrap items-center gap-3 text-sm text-mist">
        <PlayButton clock={clock} />
        <span>{stepCount(SCENE_T, STEPS[i])} steps over the flight</span>
      </div>
      </div>
      <table className="mb-3 w-full text-right text-sm">
        <thead className="text-mist"><tr><th className="text-left font-normal">Error</th><th className="font-normal">h = {STEPS[i]} s</th><th className="font-normal">half that</th><th className="font-normal">smaller by</th></tr></thead>
        <tbody className="num">
          {all.map(({ m, errors }) => (
            <tr key={m} className="border-t border-white/10">
              <th scope="row" className="py-1 text-left font-normal" style={{ color: STYLE[m].color }}>{METHOD_INFO[m].name}</th>
              <td>{errText(errors[i])}</td><td>{errText(errors[i + 1])}</td><td>{fmt(errors[i] / errors[i + 1], 1)}×</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Slider label="Choose a step (finer →)" symbol="h" unit="s" shown={String(STEPS[i])} value={i} min={0} max={STEPS.length - 2} step={1} digits={0} onChange={(v) => { if (clock.playing) clock.toggle(); setI(v); }} />
    </Scene>
  );
}

const TURNS = 3;

export function BlowUpScene() {
  const [turn, setTurn] = useState(0.5); // radians of turn per step, h·ω
  const [viewRef, inView] = useInView<HTMLDivElement>();
  const [ref, width] = useWidth<HTMLDivElement>(600);
  const duration = TURNS * 2 * Math.PI;
  const loop = useLoop(duration, inView, 3);
  const H = 320;
  const unit = Math.min(width, H) / 5.4;
  const clamp = (v: number) => Math.max(-20, Math.min(20, v));
  const paths = METHODS.map((m) => {
    const all = solveCircle(m, 1, turn, duration);
    return { m, radius: magnitude(all[all.length - 1].position), shown: all.filter((s) => s.time <= loop.time + 1e-9) };
  });
  const radiusText = (r: number) => (r > 1000 ? 'over 1000 m' : `${fmt(r, 2)} m`);
  return (
    <Scene step="4" title="Too big a step blows up"
      lead={<p>A dot one metre from the centre of a spinning disc should stay on its circle for ever. Stepped, it need not. Slide how far the disc turns in one step, and watch.</p>}
      equation={<>
        <Eq tex="\ddot{\mathbf r}=-\omega^2\mathbf r" />
        <Eq tex="r_{n+1}=r_n\sqrt{1+(h\omega)^2}\quad\text{(Euler)}" />
      </>}
      algebra={<>
        <p>Euler moves along the tangent, which always leaves the circle outwards. By Pythagoras the radius grows by <M>{'\\sqrt{1+(h\\omega)^2}'}</M> every step, however small the step.</p>
        <p>Semi-implicit Euler wobbles round a slightly squashed circle and stays there while <M>{'h\\omega<2'}</M>. RK4 slowly shrinks while <M>{'h\\omega<2\\sqrt2\\approx2.83'}</M>. Past those limits each grows without end.</p>
      </>}>
      <div ref={viewRef}>
        <div ref={ref} className="w-full overflow-hidden">
          <svg width={width} height={H} role="img" aria-label={paths.map((p) => `${METHOD_INFO[p.m].name} ends ${radiusText(p.radius)} from the centre`).join(', ')}>
            <circle cx={width / 2} cy={H / 2} r={unit} fill="none" stroke={C.paper} strokeDasharray="3 4" strokeOpacity="0.7" />
            <circle cx={width / 2} cy={H / 2} r="3" fill={C.paper} />
            {paths.map(({ m, shown }) => {
              const pts = shown.map((s) => [width / 2 + clamp(s.position.x) * unit, H / 2 - clamp(s.position.y) * unit]);
              const last = pts[pts.length - 1];
              return (
                <g key={m}>
                  <path d={pts.map(([x, y], k) => `${k ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join('')} fill="none" stroke={STYLE[m].color} strokeWidth="1.8" strokeDasharray={STYLE[m].dash} />
                  <circle cx={last[0]} cy={last[1]} r="5" fill={STYLE[m].color} />
                </g>
              );
            })}
          </svg>
        </div>
      </div>
      <ul className="mb-3 text-sm">
        {paths.map((p) => <li key={p.m}><span style={{ color: STYLE[p.m].color }}>{METHOD_INFO[p.m].name}</span>: after {TURNS} turns, <span className="num">{radiusText(p.radius)}</span> from the centre</li>)}
      </ul>
      <div className="space-y-3">
        <Transport loop={loop} duration={duration} />
        <Slider label="Turn per step" symbol="hω" unit="rad" value={turn} min={0.1} max={3.1} step={0.05} digits={2} color={C.amber} onChange={setTurn} />
      </div>
      <p className="mt-2 text-sm text-mist">{stepCount(duration, turn)} steps in all.</p>
    </Scene>
  );
}
