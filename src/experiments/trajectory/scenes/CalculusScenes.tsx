/** Scenes 3–4: velocity as accumulated acceleration, and the parabola. */
import { useState } from 'react';
import { Eq, M } from '../../../components/Eq';
import { Slider } from '../../../components/Slider';
import { useInView } from '../../../hooks/useInView';
import { useLoop } from '../../../hooks/useLoop';
import { useWidth } from '../../../hooks/useWidth';
import { flightTime, inertialPosition, initialVelocity, stateAt, summarise } from '../../../physics/models/projectile';
import { fmt } from '../../../utils/format';
import { Arrow, C, equalFrame, Scene, trajectoryPath, Transport } from '../../../visualisations/kit';
import { n, type SceneProps } from './shared';

export function HodographScene({ params }: SceneProps) {
  const [viewRef, inView] = useInView<HTMLDivElement>();
  const [ref, width] = useWidth<HTMLDivElement>(640);
  const T = flightTime(params);
  const loop = useLoop(T, inView);
  const s = summarise(params);
  const count = 6;
  const dt = T / count;
  const times = Array.from({ length: count + 1 }, (_, i) => i * dt).filter((t) => t <= loop.time + 1e-9);

  const narrow = width < 520;
  const pathW = narrow ? width : width * 0.58;
  const hodoW = narrow ? width : width - pathW;
  const panelH = 300;
  const height = narrow ? panelH * 2 : panelH;
  const hx = narrow ? 0 : pathW;
  const hy = narrow ? panelH : 0;
  const { px, py } = equalFrame(pathW, panelH, Math.max(8, s.range), Math.max(5, s.maxHeight), { l: 14, r: 40, t: 60, b: 50 });

  // Velocity space: scale so every velocity of this flight fits.
  const vx = initialVelocity(params).x;
  const vzTop = Math.max(0, initialVelocity(params).z);
  const vzBottom = Math.min(0, stateAt(params, T).velocity.z);
  const vk = Math.min((hodoW - 110) / Math.max(vx, 1), (panelH - 80) / Math.max(vzTop - vzBottom, 1));
  const ox = hx + 24;
  const oy = hy + 40 + vzTop * vk;
  const vScale = Math.min(60, pathW * 0.15) / Math.max(1, s.impactSpeed, params.speed);

  return (
    <Scene step="3" title="Velocity changes by the same step every tick"
      lead={<p>Freeze the throw at equal intervals, then slide every velocity arrow to a common starting point. The tips form a perfectly straight, evenly spaced, vertical ladder.</p>}
      equation={<Eq tex="\mathbf v(t)=\mathbf v_0+\mathbf g\,t" />}
      algebra={<>
        <p>Integrate each component of the acceleration once. The constant of integration is the initial velocity.</p>
        <Eq tex="v_x=v_0\cos\theta+\int_0^t 0\,ds=v_0\cos\theta" />
        <Eq tex="v_z=v_0\sin\theta+\int_0^t(-g)\,ds=v_0\sin\theta-gt" />
        <p>Integrate once more, with <M>{'x(0)=0'}</M> and <M>{'z(0)=z_0'}</M>, to get position:</p>
        <Eq tex="x=v_0\cos\theta\;t,\qquad z=z_0+v_0\sin\theta\;t-\tfrac12gt^2" />
      </>}>
      <div ref={viewRef} className="space-y-3">
        <p className="num text-sm text-mist">Each rung: g·Δt = {fmt(params.gravity)} × {fmt(dt)} = <span className="text-paper">{fmt(params.gravity * dt)} m/s</span> downwards</p>
        <div ref={ref} className="w-full overflow-hidden">
          <svg width={width} height={height} role="img" aria-label="Velocity arrows along the path, and the same arrows from one origin with tips on a vertical line.">
            <text x="6" y="18" className="eyebrow" fill={C.mist}>on the path</text>
            <text x={hx + 6} y={hy + 18} className="eyebrow" fill={C.mist}>same arrows, one origin</text>
            <line x1="0" x2={pathW - 10} y1={py(0)} y2={py(0)} stroke={C.mist} strokeOpacity="0.4" />
            <path d={trajectoryPath(params, px, py)} fill="none" stroke={C.paper} strokeOpacity="0.3" />
            <line x1={ox + vx * vk} x2={ox + vx * vk} y1={oy - vzTop * vk - 8} y2={oy - vzBottom * vk + 8} stroke={C.mist} strokeDasharray="2 4" />
            {times.map((t, i) => {
              const { position, velocity } = stateAt(params, t);
              const last = i === times.length - 1;
              const tipY = oy - velocity.z * vk;
              return (
                <g key={i}>
                  <circle cx={px(position.x)} cy={py(position.z)} r="4" fill={C.paper} />
                  <Arrow x1={px(position.x)} y1={py(position.z)} x2={px(position.x) + velocity.x * vScale} y2={py(position.z) - velocity.z * vScale} color={C.amber} />
                  <Arrow x1={ox} y1={oy} x2={ox + velocity.x * vk} y2={tipY} color={C.amber} width={last ? 3 : 1.5} opacity={last ? 1 : 0.55} />
                  {i > 0 && <Arrow x1={ox + velocity.x * vk + 14} y1={tipY - params.gravity * dt * vk} x2={ox + velocity.x * vk + 14} y2={tipY} color={C.paper} />}
                  <text x={ox + velocity.x * vk + 24} y={tipY + 4} className="num" fontSize="11" fill={C.mist}>{fmt(velocity.z, 1)}</text>
                </g>
              );
            })}
            <circle cx={ox} cy={oy} r="3" fill={C.paper} />
          </svg>
        </div>
        <Transport loop={loop} duration={T} />
      </div>
    </Scene>
  );
}

export function FallScene({ params }: SceneProps) {
  const [viewRef, inView] = useInView<HTMLDivElement>();
  const [ref, width] = useWidth<HTMLDivElement>(640);
  const [manual, setManual] = useState<number | null>(null);
  const T = flightTime(params);
  const loop = useLoop(2.4, inView, 1);
  // Gravity is "switched on" gradually: 0 is a straight line, 1 is the real throw.
  const amount = manual ?? Math.min(1, loop.time / 2);
  const s = summarise(params);
  const straightEnd = inertialPosition(params, T);
  const height = 420;
  const { px, py } = equalFrame(width, height, Math.max(8, s.range), Math.max(5, params.height, straightEnd.z, s.maxHeight), { l: 20, r: 70, t: 30, b: 34 });
  const at = (t: number) => {
    const line = inertialPosition(params, t);
    return { x: line.x, line: line.z, z: line.z - amount * 0.5 * params.gravity * t * t };
  };
  const path = Array.from({ length: 81 }, (_, i) => at((T * i) / 80)).map((q, i) => `${i ? 'L' : 'M'}${px(q.x)},${py(q.z)}`).join('');
  const marks = [1, 2, 3, 4].map((i) => ({ i, t: (T * i) / 4 }));

  return (
    <Scene step="4" title="A parabola is a straight line that falls"
      lead={<p>Without gravity the object would fly straight for ever. Switch gravity on and every point drops below that line by an amount that grows with the square of time: 1, 4, 9, 16.</p>}
      equation={<>
        <Eq tex="z(x)=\underbrace{z_0+x\tan\theta}_{\text{straight line}}-\underbrace{\frac{g}{2v_0^2\cos^2\theta}x^2}_{\text{the fall}}" />
      </>}
      algebra={<>
        <p>Time appears linearly in <M>x</M>, so solve for it, <M>{'t=x/(v_0\\cos\\theta)'}</M> (taking <M>{'\\cos\\theta\\neq0'}</M>), and substitute into <M>z</M>. The result is a quadratic in <M>x</M> with a negative leading coefficient: a downward parabola.</p>
        <p><strong>Units check.</strong> Writing L for length and T for time, the fall has <M>{'[g t^2]=\\mathsf{L\\,T^{-2}\\,T^2=L}'}</M>: a length, as it must be.</p>
      </>}>
      <div ref={viewRef} className="space-y-3">
        <div ref={ref} className="w-full overflow-hidden">
          <svg width={width} height={height} role="img" aria-label="A straight line bending into a parabola as gravity is switched on, with drops in the ratio 1, 4, 9, 16.">
            <line x1="0" x2={width} y1={py(0)} y2={py(0)} stroke={C.mist} strokeOpacity="0.4" />
            <line x1={px(0)} y1={py(params.height)} x2={px(straightEnd.x)} y2={py(straightEnd.z)} stroke={C.mist} strokeDasharray="5 5" />
            <path d={path} fill="none" stroke={C.aqua} strokeWidth="3" />
            {marks.map(({ i, t }) => {
              const q = at(t);
              const drop = q.line - q.z;
              return (
                <g key={i}>
                  <Arrow x1={px(q.x)} y1={py(q.line)} x2={px(q.x)} y2={py(q.z)} color={C.amber} />
                  <circle cx={px(q.x)} cy={py(q.line)} r="3" fill={C.mist} />
                  <circle cx={px(q.x)} cy={py(q.z)} r="6" fill={C.paper} />
                  <text x={px(q.x) + 9} y={(py(q.line) + py(q.z)) / 2 + 4} className="num" fontSize="12" fill={C.paper}>
                    {drop > 0.05 ? `${fmt(drop, 1)} m = ${i * i}×` : ''}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
        <Slider label="Gravity switched on" symbol="g" unit="%" value={Math.round(amount * 100)} min={0} max={100} step={1} digits={0}
          onChange={(v) => setManual(v / 100)} />
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <button type="button" className="border border-white/25 px-3 py-1" onClick={() => { setManual(null); loop.seek(0); if (!loop.playing) loop.toggle(); }}>
            Replay the switch-on
          </button>
          <span className="num text-mist">dashed: gravity off · v₀ = {n(params.speed)} m/s</span>
        </div>
      </div>
    </Scene>
  );
}
