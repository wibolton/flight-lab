import { useEffect, useMemo, useState } from 'react';
import { DEFAULT_SPIN_THROW, simulateSpin, spinSampleAt, type SpinThrow } from '../physics/models/spinFlight';
import { cross, unit, vec } from '../physics/vector';
import type { Vec3 } from '../physics/types';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useWidth } from '../hooks/useWidth';
import { fmt } from '../utils/format';

const THROW: SpinThrow = { ...DEFAULT_SPIN_THROW, speed: 19, launchDeg: 8, pitchDeg: 11, rollDeg: 8, rpm: 450 };
/** How far up the screen one metre to the left is drawn, relative to one metre of height. */
const DEPTH = 0.55;

/** A frisbee flown by the curving-flight model, seen from the side and slightly to one side, with its shadow. */
export function HeroFlight() {
  const [ref, width] = useWidth<HTMLDivElement>(1200);
  const viewport = typeof window === 'undefined' ? 900 : window.innerHeight || 900;
  const height = width < 640 ? 300 : Math.round(Math.min(440, Math.max(300, viewport * 0.4)));
  const reduced = useReducedMotion();
  const flight = useMemo(() => simulateSpin(THROW), []);
  const T = flight.flightTime;
  const [t, setT] = useState(T * 0.62);

  useEffect(() => {
    if (reduced) return;
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      setT((T * 0.62 + (now - start) / 1000) % T);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [reduced, T]);

  const pad = { l: width * 0.05, r: width * 0.07, t: 60, b: 62 };
  const far = flight.samples[flight.samples.length - 1].position.x;
  const up = Math.max(...flight.samples.map((s) => s.position.z + DEPTH * s.position.y), DEPTH * flight.maxLeft, 1);
  const down = DEPTH * flight.maxRight;
  const k = Math.min((width - pad.l - pad.r) / far, (height - pad.t - pad.b) / (up + down));
  const ox = (width - far * k) / 2;
  const base = height - pad.b - down * k;
  const px = (p: Vec3) => ox + p.x * k;
  const py = (p: Vec3) => base - (p.z + DEPTH * p.y) * k;
  const line = (ground: boolean) =>
    flight.samples.map((s, i) => `${i ? 'L' : 'M'}${px(s.position).toFixed(1)},${py(ground ? { ...s.position, z: 0 } : s.position).toFixed(1)}`).join('');

  const now = spinSampleAt(flight, t);
  const x = px(now.position);
  const y = py(now.position);
  const R = width < 640 ? 17 : 28;
  // The rim, in the disc's own plane (drawn far larger than life), projected the same way as the path.
  const n = unit(now.normal);
  const u = unit(cross(n, vec(0, 1, 0)));
  const v = cross(n, u);
  const rim = (scale: number, angle: number) => {
    const c = Math.cos(angle) * R * scale;
    const s = Math.sin(angle) * R * scale;
    return [x + c * u.x + s * v.x, y - (c * (u.z + DEPTH * u.y) + s * (v.z + DEPTH * v.y))] as const;
  };
  const ring = (scale: number) =>
    Array.from({ length: 48 }, (_, i) => rim(scale, (i / 48) * 2 * Math.PI)).map(([a, b], i) => `${i ? 'L' : 'M'}${a.toFixed(1)},${b.toFixed(1)}`).join('') + 'Z';
  const mark = rim(0.82, -t * 14); // clockwise from above, like a backhand; slowed so it can be seen
  const vk = width < 640 ? 2.4 : 4.5;
  const tip = { x: x + now.velocity.x * vk, y: y - (now.velocity.z + DEPTH * now.velocity.y) * vk };

  return (
    <div ref={ref} className="w-full overflow-hidden">
      <svg width={width} height={height} role="img"
        aria-label={`An ultimate frisbee in flight, curving to the thrower’s right: ${fmt(flight.distance, 0)} metres, ${fmt(flight.maxHeight, 1)} metres high.`}>
        <defs>
          <marker id="hero-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0,1 L10,5 L0,9 z" fill="context-stroke" />
          </marker>
        </defs>
        <line x1={ox} x2={width} y1={base} y2={base} stroke="#a9b3cc" strokeOpacity="0.3" strokeDasharray="4 6" />
        {Array.from({ length: Math.floor(far / 5) + 1 }, (_, i) => (
          <g key={i} stroke="#a9b3cc" strokeOpacity="0.4">
            <line x1={ox + i * 5 * k} x2={ox + i * 5 * k} y1={base - 5} y2={base + 5} />
          </g>
        ))}
        <path d={line(true)} fill="none" stroke="#8b9cf0" strokeWidth="1.5" strokeDasharray="2 5" />
        <path d={line(false)} fill="none" stroke="#4fd1c5" strokeWidth="1.5" pathLength={1} className="hero-path" />

        <ellipse cx={x} cy={py({ ...now.position, z: 0 })} rx={R * 0.8} ry={R * 0.22} fill="#8b9cf0" fillOpacity="0.25" />
        <line x1={x} y1={y} x2={tip.x} y2={tip.y} stroke="#d9a55b" strokeWidth="1.5" markerEnd="url(#hero-arrow)" />
        <text x={tip.x + 8} y={tip.y} fill="#d9a55b" fontStyle="italic" fontSize="17">v</text>

        <path d={ring(1)} fill="#f4f0e6" stroke="#f4f0e6" strokeWidth="3" strokeLinejoin="round" />
        <path d={ring(0.68)} fill="none" stroke="#121e36" strokeWidth="1.5" />
        <path d={ring(0.3)} fill="none" stroke="#4fd1c5" strokeWidth="1.5" />
        <circle cx={mark[0]} cy={mark[1]} r={R * 0.11} fill="#d9a55b" />

        <g className="hero-fade" fill="#a9b3cc" fontFamily="'IBM Plex Mono'" fontSize="11">
          <text x={ox} y={height - 26}>an ultimate frisbee · v₀ = {THROW.speed} m/s · {fmt(THROW.rpm, 0)} RPM</text>
          <text x={ox} y={height - 9}>{fmt(flight.distance, 0)} m, curving {fmt(flight.maxRight, 0)} m right · dotted: path over the ground</text>
        </g>
      </svg>
    </div>
  );
}
