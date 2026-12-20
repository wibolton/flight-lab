/** A small orthographic 3D view drawn in SVG: drag to orbit. World frame: x downrange, y left, z up. */
import { useState, type ReactNode } from 'react';
import { degToRad } from '../physics/constants';
import { rotate } from '../physics/rotation/quaternion';
import type { Quaternion, Vec3 } from '../physics/types';
import { add, cross, dot, scale, unit, vec } from '../physics/vector';
import { useWidth } from '../hooks/useWidth';
import { C } from './kit';

export interface Camera {
  /** 0 looks downrange from behind the thrower; 90 looks from the thrower's right. */
  readonly azimuth: number;
  /** 0 is level, 90 is from straight above. */
  readonly elevation: number;
}

export const VIEWS: Record<string, Camera> = {
  Angled: { azimuth: 55, elevation: 25 },
  Behind: { azimuth: 0, elevation: 8 },
  Side: { azimuth: 90, elevation: 0 },
  Above: { azimuth: 0, elevation: 90 },
};

export function basis({ azimuth, elevation }: Camera) {
  const a = degToRad(azimuth);
  const e = degToRad(elevation);
  const forward = vec(Math.cos(e) * Math.cos(a), Math.cos(e) * Math.sin(a), -Math.sin(e));
  const right = vec(Math.sin(a), -Math.cos(a), 0);
  return { forward, right, up: cross(right, forward) };
}

export type Project = (p: Vec3) => [number, number];

/** Fit the given points into the box, keeping one scale in every direction. */
export function projector(camera: Camera, points: Vec3[], width: number, height: number, pad: number) {
  const { right, up } = basis(camera);
  const xs = points.map((p) => dot(p, right));
  const ys = points.map((p) => dot(p, up));
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const k = Math.min((width - 2 * pad) / Math.max(x1 - x0, 1e-6), (height - 2 * pad) / Math.max(y1 - y0, 1e-6));
  const project: Project = (p) => [width / 2 + (dot(p, right) - (x0 + x1) / 2) * k, height / 2 - (dot(p, up) - (y0 + y1) / 2) * k];
  return { project, k };
}

export const pathD = (project: Project, points: Vec3[]) =>
  points.map((p, i) => {
    const [x, y] = project(p);
    return `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`;
  }).join('');

/** Screen offset of a world direction, `length` pixels long per unit. */
export function offset(camera: Camera, v: Vec3, length: number): [number, number] {
  const { right, up } = basis(camera);
  return [dot(v, right) * length, -dot(v, up) * length];
}

/**
 * A disc drawn at screen point (cx, cy) with radius r pixels, at its true attitude. The dot on the rim turns with the disc.
 * Darker when we are looking at its underside.
 */
export function Disc3D({ camera, cx, cy, r, normal, orientation, color = C.aqua }: {
  camera: Camera; cx: number; cy: number; r: number; normal: Vec3; orientation?: Quaternion; color?: string;
}) {
  const n = unit(normal);
  const e1 = unit(cross(n, Math.abs(n.y) < 0.9 ? vec(0, 1, 0) : vec(1, 0, 0)));
  const e2 = cross(n, e1);
  const at = (v: Vec3, k: number): [number, number] => {
    const [dx, dy] = offset(camera, v, k);
    return [cx + dx, cy + dy];
  };
  const rim = Array.from({ length: 36 }, (_, i) => at(add(scale(e1, Math.cos((i * Math.PI) / 18)), scale(e2, Math.sin((i * Math.PI) / 18))), r).join(','));
  const fromAbove = dot(n, basis(camera).forward) < 0;
  const mark = orientation ? at(rotate(orientation, vec(0.75, 0, 0)), r) : null;
  return (
    <g>
      <polygon points={rim.join(' ')} fill={color} fillOpacity={fromAbove ? 0.55 : 0.25} stroke={C.paper} strokeWidth="1.5" />
      {mark && <circle cx={mark[0]} cy={mark[1]} r={Math.max(2, r * 0.09)} fill={C.paper} />}
    </g>
  );
}

/** The frame around a 3D drawing: view buttons and drag-to-orbit. */
export function View3D({ height, label, initial = VIEWS.Angled, children }: {
  height: number; label: string; initial?: Camera; children: (camera: Camera, width: number) => ReactNode;
}) {
  const [camera, setCamera] = useState<Camera>(initial);
  const [ref, width] = useWidth<HTMLDivElement>(700);
  const [grab, setGrab] = useState<{ x: number; y: number; camera: Camera } | null>(null);
  return (
    <div>
      <div ref={ref} className="w-full overflow-hidden">
        <svg width={width} height={height} role="img" aria-label={label} className="cursor-grab select-none" style={{ touchAction: 'pan-y' }}
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setGrab({ x: e.clientX, y: e.clientY, camera }); }}
          onPointerMove={(e) => grab && setCamera({
            azimuth: grab.camera.azimuth - (e.clientX - grab.x) * 0.4,
            elevation: Math.max(0, Math.min(90, grab.camera.elevation + (e.clientY - grab.y) * 0.4)),
          })}
          onPointerUp={() => setGrab(null)}
          onPointerCancel={() => setGrab(null)}>
          {children(camera, width)}
        </svg>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
        {Object.entries(VIEWS).map(([name, view]) => (
          <button key={name} type="button" aria-pressed={camera.azimuth === view.azimuth && camera.elevation === view.elevation} onClick={() => setCamera(view)}
            className="border border-white/25 px-2 py-0.5 text-paper aria-pressed:border-aqua aria-pressed:bg-aqua/15">{name}</button>
        ))}
        <span className="text-mist">or drag the picture</span>
      </div>
    </div>
  );
}
