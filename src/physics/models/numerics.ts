/**
 * Experiment 05: the same equations solved by stepping in three ways, with the errors measured.
 * Test problems: the disc flight of Experiment 02 (no formula for its answer) and a point going round a circle (which has one).
 */
import { degToRad } from '../constants';
import { step } from '../integration/integrators';
import type { IntegrationMethod, ParticleState, Vec3 } from '../types';
import { magnitude, scale, sub, vec } from '../vector';
import { accelerationAt, type DiscThrow } from './discFlight';

export const METHOD_INFO: Record<IntegrationMethod, { name: string; evals: number; order: number }> = {
  euler: { name: 'Euler', evals: 1, order: 1 },
  'semi-implicit-euler': { name: 'Semi-implicit Euler', evals: 1, order: 1 },
  rk4: { name: 'RK4', evals: 4, order: 4 },
};
export const METHODS = Object.keys(METHOD_INFO) as IntegrationMethod[];

export const REFERENCE_STEP = 0.001;

/** Number of equal steps, none longer than h, that end exactly at `duration`. */
export const stepCount = (duration: number, h: number) => Math.max(1, Math.ceil(duration / h - 1e-9));

function march(method: IntegrationMethod, start: ParticleState, a: (s: ParticleState) => Vec3, h: number, duration: number): ParticleState[] {
  if (!(h > 0) || !(duration > 0)) throw new RangeError('Step and duration must be positive');
  const n = stepCount(duration, h);
  const states = [start];
  for (let i = 0; i < n; i++) states.push(step(method, states[i], a, duration / n));
  return states;
}

export const discStart = (p: DiscThrow): ParticleState => ({
  time: 0,
  position: vec(0, 0, p.height),
  velocity: vec(p.speed * Math.cos(degToRad(p.launchDeg)), 0, p.speed * Math.sin(degToRad(p.launchDeg))),
});

/** The disc flight stepped with one method. No ground: it runs for exactly `duration`. */
export const solveDisc = (method: IntegrationMethod, p: DiscThrow, h: number, duration: number) =>
  march(method, discStart(p), (s) => accelerationAt(p, s.velocity), h, duration);

/** RK4 with 1 ms steps: not exact, but far closer than anything it is compared with. */
export const referenceDisc = (p: DiscThrow, duration: number) => solveDisc('rk4', p, REFERENCE_STEP, duration);

/** Distance between where the method puts the disc at `duration` and where the reference does, metres. */
export function discError(method: IntegrationMethod, p: DiscThrow, h: number, duration: number, reference: ParticleState): number {
  const states = solveDisc(method, p, h, duration);
  return magnitude(sub(states[states.length - 1].position, reference.position));
}

/** Position at time t along stepped states, joined by straight lines. */
export function positionAt(states: ParticleState[], t: number): Vec3 {
  const last = states[states.length - 1];
  if (t >= last.time) return last.position;
  const h = states[1].time - states[0].time;
  const i = Math.max(0, Math.min(states.length - 2, Math.floor(t / h)));
  const a = states[i].position;
  const d = sub(states[i + 1].position, a);
  const s = scale(d, Math.max(0, (t - states[i].time) / h));
  return vec(a.x + s.x, a.y + s.y, a.z + s.z);
}

/** The four places RK4 looks during one step: each probe's position and the velocity found there. */
export function rk4Probes(p: DiscThrow, s: ParticleState, h: number) {
  const probes = [{ position: s.position, velocity: s.velocity }];
  for (const fraction of [0.5, 0.5, 1]) {
    const last = probes[probes.length - 1];
    const a = accelerationAt(p, last.velocity);
    probes.push({
      position: vec(s.position.x + last.velocity.x * h * fraction, 0, s.position.z + last.velocity.z * h * fraction),
      velocity: vec(s.velocity.x + a.x * h * fraction, 0, s.velocity.z + a.z * h * fraction),
    });
  }
  return probes;
}

/** A point a metre from the centre of a disc spinning at `omega` rad/s: its path is exactly a circle. */
export const solveCircle = (method: IntegrationMethod, omega: number, h: number, duration: number) =>
  march(method, { time: 0, position: vec(1, 0, 0), velocity: vec(0, omega, 0) }, (s) => scale(s.position, -omega * omega), h, duration);
