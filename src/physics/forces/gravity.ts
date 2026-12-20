import type { Vec3 } from '../types';
import { vec } from '../vector';

/** Weight of a body, F = m g, pointing in -z. Newtons. */
export const gravityForce = (mass: number, g: number): Vec3 => vec(0, 0, -mass * g);

/** Acceleration due to gravity alone. Independent of mass. m/s^2. */
export const gravityAcceleration = (g: number): Vec3 => vec(0, 0, -g);
