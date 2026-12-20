import type { Flight, Sample } from '../../physics/models/completeFlight';
import type { Vec3 } from '../../physics/types';
import { add, scale, vec } from '../../physics/vector';
import { Arrow, C } from '../../visualisations/kit';
import { Disc3D, offset, pathD, type Camera, type Project } from '../../visualisations/view3d';

export const ground = (p: Vec3) => vec(p.x, p.y, 0);

/** Points that must stay in frame: the paths, their shadows and a little room. */
export function bounds(flights: Flight[]): Vec3[] {
  const all = flights.flatMap((f) => f.samples.map((s) => s.position));
  return [...all, ...all.map(ground), vec(0, -3, 0), vec(0, 3, 0)];
}

/** A ground grid with a line every 5 m, under the flights. */
export function Ground({ project, points }: { project: Project; points: Vec3[] }) {
  const step = 5;
  const floor = (v: number) => Math.floor(v / step) * step;
  const ceil = (v: number) => Math.ceil(v / step) * step;
  const x0 = floor(Math.min(...points.map((p) => p.x)));
  const x1 = ceil(Math.max(...points.map((p) => p.x)));
  const y0 = floor(Math.min(...points.map((p) => p.y)));
  const y1 = ceil(Math.max(...points.map((p) => p.y)));
  const range = (a: number, b: number) => Array.from({ length: Math.round((b - a) / step) + 1 }, (_, i) => a + i * step);
  return (
    <g stroke={C.mist} strokeOpacity="0.2" fill="none">
      {range(x0, x1).map((x) => <path key={`x${x}`} d={pathD(project, [vec(x, y0, 0), vec(x, y1, 0)])} />)}
      {range(y0, y1).map((y) => <path key={`y${y}`} d={pathD(project, [vec(x0, y, 0), vec(x1, y, 0)])} />)}
      {range(x0, x1).filter((x) => x % 10 === 0).map((x) => {
        const [sx, sy] = project(vec(x, y0, 0));
        return <text key={x} x={sx} y={sy + 14} fontSize="11" textAnchor="middle" fill={C.mist} stroke="none" className="num">{x} m</text>;
      })}
    </g>
  );
}

export const FORCE_COLORS = { lift: C.aqua, drag: C.amber, weight: C.peri };

/** The disc at one instant of a flight, much enlarged, with the three forces on it. */
export function DiscWithForces({ camera, project, sample, mass, gravity, color, forces = true }: {
  camera: Camera; project: Project; sample: Sample; mass: number; gravity: number; color?: string; forces?: boolean;
}) {
  const [cx, cy] = project(sample.position);
  const perNewton = 55 / (mass * gravity);
  const arrow = (f: Vec3, stroke: string, key: string) => {
    const [dx, dy] = offset(camera, scale(f, perNewton), 1);
    return <Arrow key={key} x1={cx} y1={cy} x2={cx + dx} y2={cy + dy} color={stroke} width={2.5} />;
  };
  return (
    <g>
      <Disc3D camera={camera} cx={cx} cy={cy} r={18} normal={sample.normal} orientation={sample.orientation} color={color} />
      {forces && [
        arrow(sample.lift, FORCE_COLORS.lift, 'lift'),
        arrow(sample.drag, FORCE_COLORS.drag, 'drag'),
        arrow(add(vec(), vec(0, 0, -mass * gravity)), FORCE_COLORS.weight, 'weight'),
      ]}
    </g>
  );
}

export function ForceKey() {
  return (
    <p className="flex flex-wrap gap-x-4 text-sm">
      {(Object.keys(FORCE_COLORS) as (keyof typeof FORCE_COLORS)[]).map((k) => <span key={k} style={{ color: FORCE_COLORS[k] }}>→ {k}</span>)}
    </p>
  );
}
