import { describe, expect, it } from 'vitest';
import { gravityAcceleration } from '../src/physics/forces/gravity';
import { integrate, type AccelerationFn } from '../src/physics/integration/integrators';
import { flightTime, initialVelocity, stateAt } from '../src/physics/models/projectile';
import type { IntegrationMethod, ParticleState } from '../src/physics/types';
import { vec } from '../src/physics/vector';

const p = { speed: 18, angleDeg: 35, height: 1.2, gravity: 9.80665 };
const start: ParticleState = { time: 0, position: vec(0, 0, p.height), velocity: initialVelocity(p) };
const gravity: AccelerationFn = () => gravityAcceleration(p.gravity);
const T = flightTime(p);
const exact = stateAt(p, T);

const error = (m: IntegrationMethod, dt: number) => {
  const s = integrate(m, start, gravity, dt, T);
  return Math.hypot(s.position.x - exact.position.x, s.position.z - exact.position.z);
};

describe('integrators on uniform gravity', () => {
  it('RK4 reproduces the quadratic solution to round-off', () => {
    expect(error('rk4', 0.1)).toBeLessThan(1e-9);
  });

  it('both Euler variants are first order', () => {
    for (const m of ['euler', 'semi-implicit-euler'] as const) {
      expect(error(m, 0.01) / error(m, 0.005)).toBeCloseTo(2, 1);
    }
  });
});

describe('integrators on linear drag (dv/dt = -k v)', () => {
  const k = 0.7;
  const drag: AccelerationFn = (s) => vec(-k * s.velocity.x, 0, 0);
  const s0: ParticleState = { time: 0, position: vec(), velocity: vec(10, 0, 0) };
  const err = (dt: number) => Math.abs(integrate('rk4', s0, drag, dt, 2).velocity.x - 10 * Math.exp(-k * 2));

  it('RK4 converges at fourth order', () => {
    expect(Math.log2(err(0.2) / err(0.1))).toBeGreaterThan(3.8);
  });
});
