/** Unit quaternions as orientations: they turn body-fixed directions into world directions. */
import type { Quaternion, Vec3 } from '../types';
import { cross, unit, vec } from '../vector';

export const IDENTITY: Quaternion = { w: 1, x: 0, y: 0, z: 0 };

/** Hamilton product a ⊗ b: rotation b followed by rotation a. */
export const multiply = (a: Quaternion, b: Quaternion): Quaternion => ({
  w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,
  x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
  y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
  z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
});

export const normalise = (q: Quaternion): Quaternion => {
  const m = Math.hypot(q.w, q.x, q.y, q.z);
  return { w: q.w / m, x: q.x / m, y: q.y / m, z: q.z / m };
};

/** Turn by `angle` radians about `axis`. */
export function fromAxisAngle(axis: Vec3, angle: number): Quaternion {
  const n = unit(axis);
  const s = Math.sin(angle / 2);
  return { w: Math.cos(angle / 2), x: n.x * s, y: n.y * s, z: n.z * s };
}

/** v' = q v q*, written without building the intermediate quaternions. */
export function rotate(q: Quaternion, v: Vec3): Vec3 {
  const u = vec(q.x, q.y, q.z);
  const t = cross(u, v);
  const tt = cross(u, t);
  return vec(v.x + 2 * (q.w * t.x + tt.x), v.y + 2 * (q.w * t.y + tt.y), v.z + 2 * (q.w * t.z + tt.z));
}

export const conjugate = (q: Quaternion): Quaternion => ({ w: q.w, x: -q.x, y: -q.y, z: -q.z });
