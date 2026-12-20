/** Aerodynamic forces on a disc held at a fixed attitude. See PHYSICS.md for sources and limits. */
import { degToRad, radToDeg } from '../constants';
import type { Vec3 } from '../types';
import { dot, magnitude, scale, sub, unit, vec } from '../vector';

/** CL = cl0 + clAlpha α,  CD = cd0 + cdAlpha (α − alpha0)², with α in radians. */
export interface AeroCoefficients {
  readonly cl0: number;
  readonly clAlpha: number; // per radian
  readonly cd0: number;
  readonly cdAlpha: number; // per radian^2
  readonly alpha0Deg: number;
}

/**
 * Published estimates for an Ultimate disc: Hummel (2003) as reported by V. R. Morrison,
 * "The Physics of Frisbees" (2005). The paper's text gives cl0 = 0.15; its code listing uses 0.10.
 */
export const HUMMEL: AeroCoefficients = { cl0: 0.15, clAlpha: 1.4, cd0: 0.08, cdAlpha: 2.72, alpha0Deg: -4 };

/** Beyond this angle of attack the simple fits are not credible (stall is not modelled). Our judgement, not a measurement. */
export const TRUSTED_ALPHA_DEG = 30;

export const AIR_VISCOSITY = 1.81e-5; // Pa s, dry air near 20 °C

export const liftCoefficient = (c: AeroCoefficients, alpha: number): number => c.cl0 + c.clAlpha * alpha;
export const dragCoefficient = (c: AeroCoefficients, alpha: number): number =>
  c.cd0 + c.cdAlpha * (alpha - degToRad(c.alpha0Deg)) ** 2;

/** Velocity of the body relative to the air. */
export const relativeVelocity = (velocity: Vec3, wind: Vec3): Vec3 => sub(velocity, wind);

/** q = ρ v² / 2, pascals. */
export const dynamicPressure = (airDensity: number, speed: number): number => 0.5 * airDensity * speed * speed;

export const reynoldsNumber = (airDensity: number, speed: number, length: number): number =>
  (airDensity * speed * length) / AIR_VISCOSITY;

/** Unit normal of a disc with no bank, nose raised by `pitchDeg`, facing +x. */
export const discNormal = (pitchDeg: number): Vec3 =>
  vec(-Math.sin(degToRad(pitchDeg)), 0, Math.cos(degToRad(pitchDeg)));

/** Angle between the oncoming air and the disc plane, radians. Positive when air strikes the underside. */
export function angleOfAttack(relative: Vec3, normal: Vec3): number {
  const s = -dot(unit(relative), normal);
  return Math.asin(Math.min(1, Math.max(-1, s)));
}

export interface AeroState {
  readonly relative: Vec3; // m/s
  readonly alphaDeg: number;
  readonly cl: number;
  readonly cd: number;
  readonly q: number; // Pa
  readonly lift: Vec3; // N
  readonly drag: Vec3; // N
}

export function aeroForces(
  velocity: Vec3,
  wind: Vec3,
  normal: Vec3,
  airDensity: number,
  area: number,
  c: AeroCoefficients,
): AeroState {
  const relative = relativeVelocity(velocity, wind);
  const speed = magnitude(relative);
  const vHat = unit(relative);
  const alpha = speed > 0 ? angleOfAttack(relative, normal) : 0;
  const cl = liftCoefficient(c, alpha);
  const cd = dragCoefficient(c, alpha);
  const q = dynamicPressure(airDensity, speed);
  // Lift acts perpendicular to the relative wind, in the plane containing it and the disc normal.
  const liftDir = unit(sub(normal, scale(vHat, dot(normal, vHat))));
  return {
    relative,
    alphaDeg: radToDeg(alpha),
    cl,
    cd,
    q,
    lift: scale(liftDir, q * area * cl),
    drag: scale(vHat, -q * area * cd),
  };
}
