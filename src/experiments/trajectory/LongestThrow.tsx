/** How the best launch angle is found: push a flag away until only one throw can still reach it. */
import { useEffect, useState } from 'react';
import { Eq, M } from '../../components/Eq';
import { Slider } from '../../components/Slider';
import { useInView } from '../../hooks/useInView';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useWidth } from '../../hooks/useWidth';
import { degToRad, radToDeg } from '../../physics/constants';
import { anglesToReach, heightAtDistance, maximumRange, optimalAngleDeg, summarise, type ProjectileParams } from '../../physics/models/projectile';
import { fmt } from '../../utils/format';
import { C, equalFrame, Scene, trajectoryPath } from '../../visualisations/kit';

const START = 0.75; // flag distance as a fraction of the maximum, where the sweep begins
const U_MAX = 2; // largest tan(theta) on the graph

export function LongestThrow({ params }: { params: ProjectileParams }) {
  const [ref, width] = useWidth<HTMLDivElement>(640);
  const reduced = useReducedMotion();
  const [viewRef, inView] = useInView<HTMLDivElement>();
  const [fraction, setFraction] = useState(reduced ? 0.8 : START);
  const [sweeping, setSweeping] = useState(!reduced);

  useEffect(() => {
    if (!sweeping || !inView) return;
    let frame = 0;
    let last: number | null = null;
    const tick = (now: number) => {
      const dt = last === null ? 0 : (now - last) / 1000;
      last = now;
      setFraction((f) => Math.min(1, f + dt * 0.08));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [sweeping, inView]);
  useEffect(() => {
    if (fraction >= 1) setSweeping(false);
  }, [fraction]);

  const { speed: v, height: z0, gravity: g } = params;
  if (v <= 0) return <p className="text-mist">Give throw A some speed to see this.</p>;

  const rMax = maximumRange(params);
  const best = optimalAngleDeg(params);
  const R = fraction * rMax;
  const atLimit = Math.abs(fraction - 1) < 1e-6;
  const hits = atLimit ? [best] : anglesToReach(params, R);
  // The angle that passes highest over the flag: the top of the curve below.
  const uTop = (v * v) / (g * R);
  const topAngle = radToDeg(Math.atan(uTop));
  const heightAtFlag = (u: number) => heightAtDistance({ ...params, angleDeg: radToDeg(Math.atan(u)) }, R);
  const top = atLimit ? 0 : heightAtFlag(uTop);
  const root = Math.sqrt(v * v + 2 * g * z0);

  const sceneH = 250;
  const scene = equalFrame(width, sceneH, rMax * 1.2, Math.max(3, summarise({ ...params, angleDeg: 60 }).maxHeight), { l: 14, r: 14, t: 24, b: 30 });

  // Graph: height of the ball as it passes the flag, against tan(theta).
  const graphH = 220;
  const yMax = Math.max(1, heightAtFlag(v * v / (g * START * rMax))) * 1.15;
  const yMin = -yMax * 0.8;
  const gx = (u: number) => 40 + (u / U_MAX) * (width - 54);
  const gy = (z: number) => 38 + ((yMax - z) / (yMax - yMin)) * (graphH - 64);
  const curve = Array.from({ length: 101 }, (_, i) => (i / 100) * U_MAX)
    .map((u, i) => `${i ? 'L' : 'M'}${gx(u)},${gy(heightAtFlag(u))}`).join('');

  return (
    <div className="paper px-4 pb-8 sm:px-8">
      <Scene step="How we found it" title="Push the flag until one throw is left"
        lead={<p>Put a flag at distance <M>R</M> and ask, for every angle: how high is the ball as it gets there? Above the ground it flies past; below, it falls short. Move the flag away and the whole curve sinks.</p>}
        equation={<ol className="space-y-5">
          <li>
            <p className="font-semibold text-aqua-deep">1 · Height at the flag, with u = tan θ</p>
            <Eq tex="z(u)=z_0+Ru-\frac{gR^2}{2v_0^2}(1+u^2)" />
          </li>
          <li>
            <p className="font-semibold text-aqua-deep">2 · It is a parabola in u. Its top is at</p>
            <Eq tex={`u=\\frac{v_0^2}{gR}\\qquad z_{\\text{top}}=z_0+\\frac{v_0^2}{2g}-\\frac{gR^2}{2v_0^2}`} />
          </li>
          <li>
            <p className="font-semibold text-aqua-deep">3 · Longest throw: the top only just touches zero</p>
            <Eq tex="z_{\text{top}}=0\;\Rightarrow\;R_{\max}=\frac{v_0}{g}\sqrt{v_0^2+2gz_0}" />
            <Eq tex="\tan\theta^*=\frac{v_0^2}{gR_{\max}}=\frac{v_0}{\sqrt{v_0^2+2gz_0}}" />
          </li>
          <li>
            <p className="font-semibold text-aqua-deep">With throw A’s numbers</p>
            <Eq tex={`R_{\\max}=\\frac{${fmt(v, 1)}}{${fmt(g)}}\\times${fmt(root)}=${fmt(rMax)}\\ \\text{m}`} />
            <Eq tex={`\\theta^*=\\arctan\\frac{${fmt(v, 1)}}{${fmt(root)}}=${fmt(best, 1)}^\\circ`} />
          </li>
        </ol>}
        algebra={<>
          <p>The ball follows <M>{'z=z_0+x\\tan\\theta-\\dfrac{gx^2}{2v_0^2\\cos^2\\theta}'}</M>. Put <M>x=R</M>, then use <M>{'1/\\cos^2\\theta=1+\\tan^2\\theta'}</M> to get step ①.</p>
          <p>A parabola <M>{'c+bu-au^2'}</M> has its top at <M>{'u=b/2a'}</M>. Here <M>b=R</M> and <M>{'a=gR^2/2v_0^2'}</M>, which gives step ②.</p>
          <p>On flat ground <M>z_0=0</M>, so <M>{'\\tan\\theta^*=1'}</M>: the familiar 45°. Any height makes the square root bigger than <M>v_0</M>, so the angle drops below 45°.</p>
        </>}>
        <div className="space-y-3">
          <div ref={viewRef}>
          <div ref={ref} className="w-full overflow-hidden">
            <svg width={width} height={sceneH} role="img"
              aria-label={`Flag at ${fmt(R, 1)} metres. ${hits.length ? `Reached at ${hits.map((a) => `${fmt(a, 0)} degrees`).join(' and ')}.` : 'Out of reach.'}`}>
              <line x1="0" x2={width} y1={scene.py(0)} y2={scene.py(0)} stroke={C.mist} strokeOpacity="0.4" />
              {!atLimit && <path d={trajectoryPath({ ...params, angleDeg: topAngle }, scene.px, scene.py)} fill="none" stroke={C.paper} strokeOpacity="0.55" strokeDasharray="4 5" />}
              {hits.map((angleDeg, i) => (
                <path key={i} d={trajectoryPath({ ...params, angleDeg }, scene.px, scene.py)} fill="none" strokeWidth="3"
                  stroke={atLimit ? C.amber : i ? C.peri : C.aqua} />
              ))}
              <path d={`M${scene.px(R)},${scene.py(0)}v-32l17,7l-17,7`} fill={C.amber} stroke={C.amber} strokeWidth="2" />
              <text x={Math.min(width - 40, scene.px(R))} y={scene.py(0) + 20} textAnchor="middle" className="num" fontSize="12" fill={C.paper}>R = {fmt(R, 1)} m</text>
            </svg>
            <svg width={width} height={graphH} role="img" aria-label={`Highest the ball can be at the flag: ${fmt(top, 1)} metres, at ${fmt(topAngle, 1)} degrees.`}>
              <text x="6" y="13" className="num" fontSize="11" fill={C.mist}>height at flag (m) against angle</text>
              <line x1="40" x2={width - 14} y1={gy(0)} y2={gy(0)} stroke={C.paper} strokeOpacity="0.5" />
              <path d={curve} fill="none" stroke={C.paper} strokeWidth="2" clipPath="url(#longest-clip)" />
              <clipPath id="longest-clip"><rect x="40" y="30" width={width - 54} height={graphH - 52} /></clipPath>
              <line x1={gx(uTop)} x2={gx(uTop)} y1={gy(top)} y2={graphH - 22} stroke={C.amber} strokeDasharray="3 3" />
              <circle cx={gx(uTop)} cy={gy(top)} r="6" fill={C.amber} stroke={C.night} strokeWidth="2" />
              {!atLimit && hits.filter((a) => a >= 0 && Math.tan(degToRad(a)) <= U_MAX).map((a, i) => (
                <circle key={i} cx={gx(Math.tan(degToRad(a)))} cy={gy(0)} r="5" fill={i ? C.peri : C.aqua} />
              ))}
              <g className="num" fontSize="11" fill={C.mist}>
                <text x="34" y={gy(0) + 4} textAnchor="end">0</text>
                {[0, 15, 30, 45, 60].map((d) => <text key={d} x={gx(Math.tan(degToRad(d)))} y={graphH - 6} textAnchor="middle">{d}°</text>)}
              </g>
              <text x={Math.min(width - 64, Math.max(100, gx(uTop)))} y={Math.max(31, gy(top) - 11)} textAnchor="middle" className="num" fontSize="12" fill={C.paper}>
                top: {fmt(top, 1)} m at {fmt(topAngle, 1)}°
              </text>
            </svg>
          </div>
          </div>
          <Slider label="Flag distance" symbol="R" unit="m" value={Number(R.toFixed(2))} min={Number((0.4 * rMax).toFixed(2))} max={Number(rMax.toFixed(2))} step={0.01}
            onChange={(x) => { setSweeping(false); setFraction(x >= rMax - 0.05 ? 1 : x / rMax); }} />
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            <button type="button" className="border border-white/25 px-3 py-1 hover:border-aqua"
              onClick={() => { if (reduced) { setFraction(1); return; } if (atLimit) setFraction(START); setSweeping((s) => !s); }}>
              {sweeping ? 'Pause' : atLimit ? 'Watch again' : 'Push the flag out'}
            </button>
            <span className="text-mist" aria-live="polite">
              {atLimit ? <>One throw left: <span className="text-amber">{fmt(best, 1)}°</span></> : 'Two angles still reach the flag.'}
            </span>
          </div>
        </div>
      </Scene>
    </div>
  );
}
