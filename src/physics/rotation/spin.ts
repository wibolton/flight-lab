/** Spin of an axisymmetric disc about its own axis. See PHYSICS.md for assumptions. */
import { radToDeg } from '../constants';

export const rpmToRadPerSec = (rpm: number): number => (2 * Math.PI * rpm) / 60;

/**
 * Illustrative mass model: a fraction `rim` of the mass sits in a thin ring at the outer radius,
 * the rest is spread evenly over a flat circular plate.
 */
export interface SpinDisc {
  readonly mass: number; // kg
  readonly radius: number; // m
  readonly rim: number; // 0..1
}

/** I = ∫r² dm: plate (½MR²) plus ring (MR²), weighted by their share of the mass. */
export function momentOfInertia({ mass, radius, rim }: SpinDisc): number {
  if (!(mass > 0) || !(radius > 0) || rim < 0 || rim > 1) throw new RangeError('Unphysical disc');
  return mass * radius * radius * ((1 - rim) / 2 + rim);
}

export interface MassRing {
  readonly radius: number; // middle of the ring, m
  readonly width: number; // m
  readonly mass: number; // kg
  readonly contribution: number; // r² dm, kg m²
}

/** The disc cut into `n` concentric rings; the rim mass is counted in the outermost one, at radius R. */
export function massRings(disc: SpinDisc, n: number): MassRing[] {
  const { mass, radius, rim } = disc;
  const width = radius / n;
  return Array.from({ length: n }, (_, i) => {
    const inner = i * width;
    const outer = inner + width;
    const r = inner + width / 2;
    const plate = mass * (1 - rim) * ((outer * outer - inner * inner) / (radius * radius));
    const ring = i === n - 1 ? mass * rim : 0;
    return { radius: r, width, mass: plate + ring, contribution: plate * r * r + ring * radius * radius };
  });
}

export const angularMomentum = (inertia: number, omega: number): number => inertia * omega;
export const spinEnergy = (inertia: number, omega: number): number => 0.5 * inertia * omega * omega;

/**
 * Angle through which the angular momentum vector turns after a sharp angular impulse `impulse`
 * (N m s) about an axis in the plane of the disc: tan δ = J / L. With no spin it is 90°.
 */
export const tiltAfterNudgeDeg = (momentum: number, impulse: number): number =>
  impulse === 0 ? 0 : radToDeg(Math.atan2(impulse, momentum));
