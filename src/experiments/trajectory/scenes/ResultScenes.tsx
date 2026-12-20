/** Scenes 5–6: the best angle (two solutions merging) and energy conservation. */
import { useSceneClock } from '../../../hooks/useSceneClock';
import { useState, type PointerEvent } from 'react';
import { Eq, M } from '../../../components/Eq';
import { Slider } from '../../../components/Slider';
import { useInView } from '../../../hooks/useInView';
import { useLoop } from '../../../hooks/useLoop';
import { useWidth } from '../../../hooks/useWidth';
import { anglesToReach, flightTime, maximumRange, optimalAngleDeg, stateAt, summarise } from '../../../physics/models/projectile';
import { magnitude } from '../../../physics/vector';
import { fmt } from '../../../utils/format';
import { C, equalFrame, PlayButton, Scene, svgPoint, trajectoryPath, Transport } from '../../../visualisations/kit';
import { n, type SceneProps } from './shared';

export function BestAngleScene({ params }: SceneProps) {
  const [ref, width] = useWidth<HTMLDivElement>(640);
  const [fraction, setFraction] = useState(0.75); // target distance as a fraction of maximum range
  const [dragging, setDragging] = useState(false);
  const rMax = maximumRange(params);
  const best = optimalAngleDeg(params);
  const target = fraction * rMax;
  // Snap to the exact maximum so the two solutions visibly become one.
  const angles = Math.abs(fraction - 1) < 0.004 ? [best] : anglesToReach(params, target);
  const height = 400;
  const steepest = summarise({ ...params, angleDeg: 75 }).maxHeight;
  const { k, px, py } = equalFrame(width, height, Math.max(1, rMax * 1.15), Math.max(3, steepest), { l: 16, r: 16, t: 40, b: 56 });

  const clock = useSceneClock(1);
  const longest = Math.max(1, ...angles.map((angleDeg) => flightTime({ ...params, angleDeg })));
  const now = clock.time % (longest + 0.8);
  const move = (e: PointerEvent<SVGElement>) => {
    if (!dragging) return;
    const x = (svgPoint(e).x - px(0)) / k;
    const f = Math.max(0.1, Math.min(1.12, x / rMax));
    setFraction(Math.abs(f - 1) < 0.02 ? 1 : f);
  };

  return (
    <Scene step="5" title="Two ways to hit a target, until there is one"
      lead={<p>Drag the flag. Usually a flat throw and a lofted throw both reach it. Push the flag further and the two arcs close together, merge at the best angle, then nothing reaches it.</p>}
      equation={<>
        <Eq tex="R_{\max}=\frac{v_0}{g}\sqrt{v_0^2+2gz_0}" />
        <Eq tex={`\\tan\\theta^*=\\frac{v_0}{\\sqrt{v_0^2+2gz_0}}\\;\\Rightarrow\\;\\theta^*=${n(best)}^\\circ`} />
      </>}
      algebra={<>
        <p>Set <M>{'u=\\tan\\theta'}</M> and use <M>{'1/\\cos^2\\theta=1+u^2'}</M>. Landing at distance <M>R</M> means</p>
        <Eq tex="\frac{gR^2}{2v_0^2}u^2-Ru+\left(\frac{gR^2}{2v_0^2}-z_0\right)=0" />
        <p>A quadratic: two roots are the two throws. A real root needs a non-negative discriminant, which bounds <M>R</M>. At the bound the roots coincide. On flat ground this gives 45°.</p>
      </>}>
      <div className="space-y-3">
        <div ref={clock.ref}>
        <div ref={ref} className="w-full overflow-hidden">
          <svg width={width} height={height} role="img"
            aria-label={`Target at ${fmt(target, 1)} metres. ${angles.length ? `Reached at ${angles.map((a) => `${fmt(a, 0)} degrees`).join(' and ')}.` : 'Out of reach.'}`}>
            <line x1="0" x2={width} y1={py(0)} y2={py(0)} stroke={C.mist} strokeOpacity="0.4" />
            {Array.from({ length: 15 }, (_, i) => 5 + i * 5).map((angleDeg) => (
              <path key={angleDeg} d={trajectoryPath({ ...params, angleDeg }, px, py, undefined, 40)} fill="none" stroke={C.mist} strokeOpacity="0.14" />
            ))}
            <path d={trajectoryPath({ ...params, angleDeg: best }, px, py)} fill="none" stroke={C.paper} strokeOpacity="0.5" strokeDasharray="4 5" />
            {angles.map((angleDeg, i) => {
              const q = { ...params, angleDeg };
              const s = summarise(q);
              const color = angles.length === 1 ? C.amber : i ? C.peri : C.aqua;
              return (
                <g key={i}>
                  <path d={trajectoryPath(q, px, py)} fill="none" stroke={color} strokeWidth="3" />
                  {(() => {
                    const ball = stateAt(q, Math.min(now, flightTime(q))).position;
                    return <circle cx={px(ball.x)} cy={py(ball.z)} r="7" fill={color} stroke={C.night} strokeWidth="2" />;
                  })()}
                  <text x={px(s.apexDistance)} y={Math.max(14, py(s.maxHeight) - 9)} textAnchor="middle" className="num" fontSize="14" fill={C.paper}>{fmt(angleDeg, 1)}°</text>
                </g>
              );
            })}
            <g style={{ cursor: 'ew-resize', touchAction: 'none' }}
              onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setDragging(true); }}
              onPointerMove={move} onPointerUp={() => setDragging(false)} onPointerCancel={() => setDragging(false)}>
              <rect x={px(target) - 20} y={py(0) - 44} width="40" height="80" fill="transparent" />
              <path d={`M${px(target)},${py(0)}v-34l18,7l-18,7`} fill={angles.length ? C.amber : 'none'} stroke={C.amber} strokeWidth="2" />
              <text x={Math.min(width - 50, Math.max(60, px(target)))} y={py(0) + 22} textAnchor="middle" className="num" fontSize="12" fill={C.paper}>{fmt(target, 1)} m</text>
            </g>
          </svg>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-mist">
          <PlayButton clock={clock} />
          <span className="num">t = {fmt(Math.min(now, longest), 1)} s. Both leave together: the flat one arrives first.</span>
        </div>
        </div>
        <Slider label="Target distance" symbol="R" unit="% of maximum" value={Math.round(fraction * 100)} min={10} max={112} step={1} digits={0}
          onChange={(v) => setFraction(v / 100)} />
        <p className="num text-sm text-mist" aria-live="polite">
          {angles.length === 2 && <>Two throws reach it: <span className="text-paper">{fmt(angles[0], 1)}°</span> and <span className="text-paper">{fmt(angles[1], 1)}°</span></>}
          {angles.length === 1 && <>Exactly one: the best angle, <span className="text-amber">{fmt(angles[0], 1)}°</span></>}
          {angles.length === 0 && <>Out of reach at {n(params.speed)} m/s.</>}
        </p>
      </div>
    </Scene>
  );
}

export function EnergyScene({ params }: SceneProps) {
  const [viewRef, inView] = useInView<HTMLDivElement>();
  const [ref, width] = useWidth<HTMLDivElement>(640);
  const T = flightTime(params);
  const loop = useLoop(T, inView);
  const s = summarise(params);
  const state = stateAt(params, loop.time);
  // Energy per kilogram, J/kg.
  const kinetic = 0.5 * magnitude(state.velocity) ** 2;
  const potential = params.gravity * state.position.z;
  const total = Math.max(1e-6, 0.5 * params.speed ** 2 + params.gravity * params.height);
  const height = 300;
  const barsW = 150;
  const { px, py } = equalFrame(width - barsW, height, Math.max(8, s.range), Math.max(5, s.maxHeight), { l: 14, r: 14, t: 24, b: 34 });
  const full = height - 60;
  const kh = (kinetic / total) * full;
  const ph = (potential / total) * full;
  const bx = width - barsW + 40;
  const base = height - 34;

  return (
    <Scene step="6" title="Energy trades places"
      lead={<p>Rising, the object swaps speed for height; falling, it swaps back. The stacked bar never changes size, so it lands at the same speed whatever the angle.</p>}
      equation={<>
        <Eq tex="\tfrac12v^2+gz=\tfrac12v_0^2+gz_0" />
        <Eq tex={`v_{\\text{impact}}=\\sqrt{v_0^2+2gz_0}=${n(s.impactSpeed)}\\ \\text{m/s}`} />
      </>}>
      <div ref={viewRef} className="space-y-3">
        <ul className="flex gap-5 text-sm text-mist">
          <li><span style={{ color: C.amber }}>■</span> motion ½v²</li>
          <li><span style={{ color: C.peri }}>■</span> height gz</li>
        </ul>
        <div ref={ref} className="w-full overflow-hidden">
          <svg width={width} height={height} role="img" aria-label="Kinetic and potential energy per kilogram exchange while their total stays constant.">
            <line x1="0" x2={width - barsW} y1={py(0)} y2={py(0)} stroke={C.mist} strokeOpacity="0.4" />
            <path d={trajectoryPath(params, px, py)} fill="none" stroke={C.paper} strokeOpacity="0.35" />
            <circle cx={px(state.position.x)} cy={py(state.position.z)} r="8" fill={C.paper} />
            <rect x={bx} y={base - ph} width="44" height={ph} fill={C.peri} />
            <rect x={bx} y={base - ph - kh} width="44" height={Math.max(0, kh - 2)} fill={C.amber} />
            <line x1={bx - 8} x2={bx + 52} y1={base - full} y2={base - full} stroke={C.paper} strokeDasharray="3 3" />
            <g className="num" fontSize="11" fill={C.paper}>
              <text x={bx + 52} y={base - ph - kh / 2 + 4}>{fmt(kinetic, 0)}</text>
              <text x={bx + 52} y={base - ph / 2 + 4}>{fmt(potential, 0)}</text>
              <text x={bx + 22} y={base - full - 8} textAnchor="middle">total {fmt(total, 0)}</text>
              <text x={bx + 22} y={base + 18} textAnchor="middle" fill={C.mist}>J per kg</text>
            </g>
          </svg>
        </div>
        <Transport loop={loop} duration={T} />
      </div>
    </Scene>
  );
}
