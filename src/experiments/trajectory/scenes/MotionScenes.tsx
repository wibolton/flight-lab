/** Scenes 1–2: the force, and the two independent motions. */
import { useState } from 'react';
import { Eq, M } from '../../../components/Eq';
import { Slider } from '../../../components/Slider';
import { useInView } from '../../../hooks/useInView';
import { useLoop } from '../../../hooks/useLoop';
import { useWidth } from '../../../hooks/useWidth';
import { gravityForce } from '../../../physics/forces/gravity';
import { flightTime, initialVelocity, stateAt, summarise } from '../../../physics/models/projectile';
import { fmt } from '../../../utils/format';
import { Arrow, C, equalFrame, Scene, trajectoryPath, Transport } from '../../../visualisations/kit';
import { n, type SceneProps } from './shared';

export function ForceScene({ params }: SceneProps) {
  const [viewRef, inView] = useInView<HTMLDivElement>();
  const [ref, width] = useWidth<HTMLDivElement>(640);
  const [heavy, setHeavy] = useState(0.35);
  const s = summarise(params);
  const loop = useLoop(s.flightTime, inView);
  const masses = [0.1, heavy];
  const column = width / 2;
  const height = 320;
  const { px, py } = equalFrame(column, height, Math.max(8, s.range), Math.max(5, s.maxHeight), { l: 16, r: 30, t: 40, b: 100 });
  const state = stateAt(params, loop.time);

  return (
    <Scene step="1" title="One force, and mass drops out"
      lead={<p>Gravity pulls harder on the heavier ball, but the heavier ball is also harder to accelerate. Change the mass: the force arrow grows, the motion does not.</p>}
      equation={<Eq tex="\mathbf F=m\mathbf a=m\mathbf g\;\Rightarrow\;\mathbf a=\mathbf g" />}
      algebra={<>
        <p>Newton’s second law, <M>{'\\mathbf F=m\\mathbf a'}</M>, is a vector equation, so it holds separately along each axis. The only force here is the weight. With <M>z</M> up and <M>x</M> forward:</p>
        <Eq tex="\frac{d^2x}{dt^2}=0,\qquad\frac{d^2z}{dt^2}=-g" />
      </>}>
      <div ref={viewRef} className="space-y-3">
        <div ref={ref} className="w-full overflow-hidden">
          <svg width={width} height={height} role="img" aria-label={`Balls of 0.1 and ${heavy} kilograms follow identical paths.`}>
            {masses.map((m, i) => {
              const x = px(state.position.x) + i * column;
              const y = py(state.position.z);
              const weight = -gravityForce(m, params.gravity).z;
              const radius = 6 + m * 18;
              return (
                <g key={i}>
                  <line x1={i * column + 8} x2={(i + 1) * column - 8} y1={py(0)} y2={py(0)} stroke={C.mist} strokeOpacity="0.4" />
                  <path d={trajectoryPath(params, (v) => px(v) + i * column, py)} fill="none" stroke={C.aqua} strokeOpacity="0.5" />
                  <circle cx={x} cy={y} r={radius} fill={C.aqua} />
                  <Arrow x1={x - 6} y1={y} x2={x - 6} y2={y + weight * 13} color={C.amber} label="F" />
                  <Arrow x1={x + 8} y1={y} x2={x + 8} y2={y + params.gravity * 4} color={C.paper} label="a" />
                  <g className="num" fontSize="12" textAnchor="middle" transform={`translate(${i * column + column / 2} 0)`}>
                    <text y="18" fill={C.paper}>m = {fmt(m, 3)} kg</text>
                    <text y={height - 24} fill={C.amber}>F = {fmt(weight)} N</text>
                    <text y={height - 6} fill={C.paper}>a = {fmt(params.gravity)} m/s²</text>
                  </g>
                </g>
              );
            })}
          </svg>
        </div>
        <Slider label="Mass of the second ball" symbol="m" unit="kg" value={heavy} min={0.05} max={0.5} step={0.005} digits={3} onChange={setHeavy} />
        <Transport loop={loop} duration={s.flightTime} />
      </div>
    </Scene>
  );
}

export function ShadowScene({ params }: SceneProps) {
  const [viewRef, inView] = useInView<HTMLDivElement>();
  const [ref, width] = useWidth<HTMLDivElement>(640);
  const T = flightTime(params);
  const loop = useLoop(T, inView);
  const s = summarise(params);
  const v = initialVelocity(params);
  const height = 380;
  const { px, py } = equalFrame(width, height, Math.max(8, s.range), Math.max(5, s.maxHeight), { l: 56, r: 24, t: 30, b: 54 });
  const ticks = 10;
  const marks = Array.from({ length: ticks + 1 }, (_, i) => (T * i) / ticks).filter((t) => t <= loop.time + 1e-9);
  const now = stateAt(params, loop.time).position;
  const wall = 26;
  const floor = py(0) + 24;

  return (
    <Scene step="2" title="Two motions at once"
      lead={<p>The launch splits into a forward part and an upward part. Light the object from above and from the side. Its ground shadow moves at a steady pace. Its wall shadow slows, stops and falls back. The arc is simply both happening together.</p>}
      equation={<>
        <Eq tex={`v_{x0}=v_0\\cos\\theta=${n(v.x)},\\quad v_{z0}=v_0\\sin\\theta=${n(v.z)}\\ \\text{m/s}`} />
        <Eq tex="x(t)=v_0\cos\theta\;t" />
        <Eq tex="z(t)=z_0+v_0\sin\theta\;t-\tfrac12gt^2" />
      </>}>
      <div ref={viewRef} className="space-y-3">
        <ul className="flex flex-wrap gap-x-5 text-sm text-mist">
          <li><span style={{ color: C.aqua }}>●</span> ground shadow: equal steps</li>
          <li><span style={{ color: C.peri }}>●</span> wall shadow: unequal steps</li>
          <li>one dot every {fmt(T / ticks)} s</li>
        </ul>
        <div ref={ref} className="w-full overflow-hidden">
          <svg width={width} height={height} role="img" aria-label="Stroboscopic throw with its shadows: horizontal steps are equal, vertical steps are not.">
            <line x1={wall} x2={width} y1={floor} y2={floor} stroke={C.mist} strokeOpacity="0.5" />
            <line x1={wall} x2={wall} y1="10" y2={floor} stroke={C.mist} strokeOpacity="0.5" />
            <path d={trajectoryPath(params, px, py)} fill="none" stroke={C.paper} strokeOpacity="0.25" />
            {marks.map((t) => {
              const r = stateAt(params, t).position;
              return (
                <g key={t}>
                  <line x1={px(r.x)} x2={px(r.x)} y1={py(r.z)} y2={floor} stroke={C.aqua} strokeOpacity="0.2" />
                  <line x1={wall} x2={px(r.x)} y1={py(r.z)} y2={py(r.z)} stroke={C.peri} strokeOpacity="0.2" />
                  <circle cx={px(r.x)} cy={floor} r="4" fill={C.aqua} />
                  <circle cx={wall} cy={py(r.z)} r="4" fill={C.peri} />
                  <circle cx={px(r.x)} cy={py(r.z)} r="4" fill={C.paper} fillOpacity="0.6" />
                </g>
              );
            })}
            <circle cx={px(now.x)} cy={py(now.z)} r="8" fill={C.paper} />
            <circle cx={px(now.x)} cy={floor} r="6" fill={C.aqua} />
            <circle cx={wall} cy={py(now.z)} r="6" fill={C.peri} />
            <text x={px(now.x)} y={floor + 22} textAnchor="middle" className="num" fontSize="12" fill={C.paper}>x = {fmt(now.x, 1)} m</text>
            <text x={wall + 8} y={py(now.z) - 8} className="num" fontSize="12" fill={C.paper}>z = {fmt(now.z, 1)} m</text>
          </svg>
        </div>
        <Transport loop={loop} duration={T} />
      </div>
    </Scene>
  );
}
