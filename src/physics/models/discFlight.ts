/**
 * Three-dimensional point-mass flight of a disc with gravity, lift, drag and wind.
 * The attitude is held fixed (as a fast spin roughly would); torques are not modelled until Experiment 04.
 */
import { degToRad } from '../constants';
import { aeroForces, discNormal, HUMMEL, TRUSTED_ALPHA_DEG, type AeroCoefficients, type AeroState } from '../forces/aerodynamics';
import { gravityAcceleration } from '../forces/gravity';
import { step } from '../integration/integrators';
import type { ParticleState, Vec3 } from '../types';
import { add, magnitude, scale, vec } from '../vector';

export interface DiscThrow {
  readonly speed: number; // m/s relative to the ground
  readonly launchDeg: number; // direction of the launch velocity above horizontal
  readonly pitchDeg: number; // nose-up tilt of the disc, held constant
  readonly height: number; // m
  readonly wind: Vec3; // m/s, velocity of the air
  readonly mass: number; // kg
  readonly area: number; // m^2
  readonly airDensity: number; // kg/m^3
  readonly gravity: number; // m/s^2
  readonly coefficients: AeroCoefficients;
  readonly lift: boolean;
  readonly drag: boolean;
}

/** Mass, area and air density as used by Morrison (2005). */
export const DEFAULT_THROW: DiscThrow = {
  speed: 14, launchDeg: 6, pitchDeg: 9, height: 1.2, wind: vec(),
  mass: 0.175, area: 0.0568, airDensity: 1.23, gravity: 9.80665,
  coefficients: HUMMEL, lift: true, drag: true,
};

export interface FlightSample extends ParticleState, Omit<AeroState, 'relative'> {
  readonly relative: Vec3;
}

export interface DiscFlight {
  readonly samples: FlightSample[];
  readonly flightTime: number;
  readonly range: number; // horizontal distance from release to landing, m
  readonly downrange: number; // x at landing
  readonly drift: number; // y at landing, positive left
  readonly maxHeight: number;
  readonly landed: boolean; // false if the time limit was reached first
  readonly untrustedFraction: number; // share of samples beyond the trusted angle of attack
}

export function forcesAt(p: DiscThrow, velocity: Vec3): AeroState {
  const a = aeroForces(velocity, p.wind, discNormal(p.pitchDeg), p.airDensity, p.area, p.coefficients);
  return { ...a, lift: p.lift ? a.lift : vec(), drag: p.drag ? a.drag : vec() };
}

export function accelerationAt(p: DiscThrow, velocity: Vec3): Vec3 {
  const a = forcesAt(p, velocity);
  return add(gravityAcceleration(p.gravity), scale(add(a.lift, a.drag), 1 / p.mass));
}

export function simulateDisc(p: DiscThrow, dt = 0.01, maxTime = 30): DiscFlight {
  if (!(p.mass > 0) || !(p.gravity > 0) || !(dt > 0) || p.height < 0) throw new RangeError('Unphysical flight parameters');
  const th = degToRad(p.launchDeg);
  const sample = (s: ParticleState): FlightSample => ({ ...s, ...forcesAt(p, s.velocity) });
  let state: ParticleState = {
    time: 0,
    position: vec(0, 0, p.height),
    velocity: vec(p.speed * Math.cos(th), 0, p.speed * Math.sin(th)),
  };
  const samples = [sample(state)];
  let landed = false;
  while (!landed && state.time < maxTime - 1e-9) {
    let next = step('rk4', state, (s) => accelerationAt(p, s.velocity), dt);
    if (next.position.z <= 0 && next.velocity.z <= 0) {
      // Interpolate to the instant the path crosses the ground.
      const f = state.position.z / Math.max(1e-12, state.position.z - next.position.z);
      const mix = (a: Vec3, b: Vec3) => add(scale(a, 1 - f), scale(b, f));
      const at = mix(state.position, next.position);
      next = { time: state.time + f * dt, position: vec(at.x, at.y, 0), velocity: mix(state.velocity, next.velocity) };
      landed = true;
    }
    state = next;
    samples.push(sample(state));
  }
  const end = state.position;
  return {
    samples,
    flightTime: state.time,
    range: Math.hypot(end.x, end.y),
    downrange: end.x,
    drift: end.y,
    maxHeight: Math.max(...samples.map((s) => s.position.z)),
    landed,
    untrustedFraction: samples.filter((s) => Math.abs(s.alphaDeg) > TRUSTED_ALPHA_DEG && magnitude(s.relative) > 1).length / samples.length,
  };
}

/** State at time t, linearly interpolated between samples and clamped to the flight. */
export function sampleAt(flight: DiscFlight, t: number): FlightSample {
  const { samples } = flight;
  if (t <= 0) return samples[0];
  if (t >= flight.flightTime) return samples[samples.length - 1];
  let lo = 0;
  let hi = samples.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (samples[mid].time <= t) lo = mid;
    else hi = mid;
  }
  const a = samples[lo];
  const b = samples[hi];
  const f = (t - a.time) / Math.max(1e-12, b.time - a.time);
  const n = (x: number, y: number) => x + (y - x) * f;
  const v = (x: Vec3, y: Vec3) => vec(n(x.x, y.x), n(x.y, y.y), n(x.z, y.z));
  return {
    time: t,
    position: v(a.position, b.position),
    velocity: v(a.velocity, b.velocity),
    relative: v(a.relative, b.relative),
    lift: v(a.lift, b.lift),
    drag: v(a.drag, b.drag),
    alphaDeg: n(a.alphaDeg, b.alphaDeg),
    cl: n(a.cl, b.cl),
    cd: n(a.cd, b.cd),
    q: n(a.q, b.q),
  };
}
