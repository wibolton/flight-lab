/**
 * Shared physical quantities. All values are SI: metres, seconds, kilograms, radians.
 * World frame: x downrange, y lateral (left), z up.
 */
export interface Vec3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** Unit quaternion (orientation). Used by the complete model (Experiment 06). */
export interface Quaternion {
  readonly w: number;
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** Translational state: the only state the projectile model needs. */
export interface ParticleState {
  readonly time: number; // s
  readonly position: Vec3; // m
  readonly velocity: Vec3; // m/s
}

export type IntegrationMethod = 'euler' | 'semi-implicit-euler' | 'rk4';
