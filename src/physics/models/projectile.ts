/**
 * Closed-form drag-free projectile motion of a point mass over flat ground (z = 0)
 * in a uniform gravitational field. See PHYSICS.md for assumptions.
 */
import { degToRad, radToDeg } from '../constants';
import { gravityAcceleration } from '../forces/gravity';
import type { ParticleState, Vec3 } from '../types';
import { vec } from '../vector';

export interface ProjectileParams {
  readonly speed: number; // m/s, >= 0
  readonly angleDeg: number; // launch angle above the horizontal, -90..90
  readonly height: number; // release height z0, m, >= 0
  readonly gravity: number; // m/s^2, > 0
}

export interface FlightSummary {
  readonly flightTime: number; // s
  readonly range: number; // horizontal distance at landing, m
  readonly apexTime: number; // s
  readonly apexDistance: number; // x at apex, m
  readonly maxHeight: number; // m
  readonly impactSpeed: number; // m/s
  readonly impactAngleDeg: number; // below the horizontal
}

function assertValid({ speed, angleDeg, height, gravity }: ProjectileParams): void {
  if (![speed, angleDeg, height, gravity].every(Number.isFinite)) throw new RangeError('Parameters must be finite');
  if (speed < 0) throw new RangeError('Speed must be non-negative');
  if (Math.abs(angleDeg) > 90) throw new RangeError('Launch angle must be within ±90°');
  if (height < 0) throw new RangeError('Release height must be non-negative');
  if (gravity <= 0) throw new RangeError('Gravity must be positive');
}

export function initialVelocity({ speed, angleDeg }: ProjectileParams): Vec3 {
  const theta = degToRad(angleDeg);
  return vec(speed * Math.cos(theta), 0, speed * Math.sin(theta));
}

/** Time at which z(t) returns to zero: the non-negative root of z0 + vz t - g t^2 / 2 = 0. */
export function flightTime(p: ProjectileParams): number {
  assertValid(p);
  const vz = initialVelocity(p).z;
  return Math.max(0, (vz + Math.sqrt(vz * vz + 2 * p.gravity * p.height)) / p.gravity);
}

/** Exact state at time t, clamped to the interval [0, flight time]. */
export function stateAt(p: ProjectileParams, t: number): ParticleState {
  const time = Math.min(Math.max(t, 0), flightTime(p));
  const v0 = initialVelocity(p);
  const a = gravityAcceleration(p.gravity);
  return {
    time,
    position: vec(v0.x * time, 0, Math.max(0, p.height + v0.z * time + 0.5 * a.z * time * time)),
    velocity: vec(v0.x, 0, v0.z + a.z * time),
  };
}

export function sampleTrajectory(p: ProjectileParams, samples = 160): ParticleState[] {
  const T = flightTime(p);
  return Array.from({ length: samples + 1 }, (_, i) => stateAt(p, (T * i) / samples));
}

export function summarise(p: ProjectileParams): FlightSummary {
  const T = flightTime(p);
  const v0 = initialVelocity(p);
  const apexTime = Math.max(0, v0.z / p.gravity);
  const apex = stateAt(p, apexTime);
  const end = stateAt(p, T).velocity;
  return {
    flightTime: T,
    range: v0.x * T,
    apexTime,
    apexDistance: apex.position.x,
    maxHeight: apex.position.z,
    impactSpeed: Math.hypot(end.x, end.z),
    impactAngleDeg: radToDeg(Math.atan2(-end.z, Math.abs(end.x))),
  };
}

/** Height as a function of horizontal distance (the trajectory equation). Undefined for vertical launches. */
export function heightAtDistance(p: ProjectileParams, x: number): number {
  const v0 = initialVelocity(p);
  const u = v0.z / v0.x;
  return p.height + u * x - (p.gravity * x * x) / (2 * v0.x * v0.x);
}

/** Launch angle that maximises range for a given speed, release height and gravity. */
export function optimalAngleDeg({ speed, height, gravity }: ProjectileParams): number {
  return radToDeg(Math.atan2(speed, Math.sqrt(speed * speed + 2 * gravity * height)));
}

/** The largest achievable range, (v/g) sqrt(v^2 + 2 g h). */
export function maximumRange({ speed, height, gravity }: ProjectileParams): number {
  return (speed / gravity) * Math.sqrt(speed * speed + 2 * gravity * height);
}

/** Launch angles (degrees, ascending) whose flight lands exactly `distance` metres away. Zero, one or two. */
export function anglesToReach({ speed, height, gravity }: ProjectileParams, distance: number): number[] {
  if (speed <= 0 || distance <= 0) return [];
  // With u = tan(theta):  a u^2 - d u + (a - z0) = 0,  a = g d^2 / (2 v^2).
  const a = (gravity * distance * distance) / (2 * speed * speed);
  const disc = distance * distance - 4 * a * (a - height);
  const eps = 1e-9 * distance * distance;
  if (disc < -eps) return [];
  const roots = disc <= eps ? [distance / (2 * a)] : [-1, 1].map((s) => (distance + s * Math.sqrt(disc)) / (2 * a));
  return roots.map((u) => radToDeg(Math.atan(u)));
}

/** Where the object would be at time t if gravity were switched off (uniform straight-line motion). */
export function inertialPosition(p: ProjectileParams, t: number): Vec3 {
  const v = initialVelocity(p);
  return vec(v.x * t, 0, p.height + v.z * t);
}
