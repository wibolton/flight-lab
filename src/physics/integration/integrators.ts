/**
 * Fixed-step integrators for  dr/dt = v,  dv/dt = a(t, r, v).
 * Used to verify the closed-form solutions independently, and explored in Experiment 05.
 */
import type { IntegrationMethod, ParticleState, Vec3 } from '../types';
import { add, scale } from '../vector';

export type AccelerationFn = (state: ParticleState) => Vec3;

export function step(method: IntegrationMethod, s: ParticleState, a: AccelerationFn, dt: number): ParticleState {
  const time = s.time + dt;
  if (method === 'euler') {
    return { time, position: add(s.position, scale(s.velocity, dt)), velocity: add(s.velocity, scale(a(s), dt)) };
  }
  if (method === 'semi-implicit-euler') {
    const velocity = add(s.velocity, scale(a(s), dt));
    return { time, position: add(s.position, scale(velocity, dt)), velocity };
  }
  const offset = (dp: Vec3, dv: Vec3, h: number): ParticleState => ({
    time: s.time + h,
    position: add(s.position, scale(dp, h)),
    velocity: add(s.velocity, scale(dv, h)),
  });
  const k1p = s.velocity;
  const k1v = a(s);
  const s2 = offset(k1p, k1v, dt / 2);
  const k2p = s2.velocity;
  const k2v = a(s2);
  const s3 = offset(k2p, k2v, dt / 2);
  const k3p = s3.velocity;
  const k3v = a(s3);
  const s4 = offset(k3p, k3v, dt);
  const k4p = s4.velocity;
  const k4v = a(s4);
  const weighted = (p: Vec3, q: Vec3, r: Vec3, t: Vec3) => scale(add(add(p, t), scale(add(q, r), 2)), dt / 6);
  return {
    time,
    position: add(s.position, weighted(k1p, k2p, k3p, k4p)),
    velocity: add(s.velocity, weighted(k1v, k2v, k3v, k4v)),
  };
}

/** Advance exactly to `duration`, using equal steps no larger than `dt`. */
export function integrate(
  method: IntegrationMethod,
  initial: ParticleState,
  a: AccelerationFn,
  dt: number,
  duration: number,
): ParticleState {
  if (dt <= 0 || duration < 0) throw new RangeError('dt must be positive and duration non-negative');
  const n = Math.ceil(duration / dt);
  let s = initial;
  for (let i = 0; i < n; i++) s = step(method, s, a, duration / n);
  return s;
}
