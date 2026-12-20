/**
 * Shared physical quantities. All values are SI: metres, seconds, kilograms, radians.
 * World frame: x downrange, y lateral (left), z up.
 */
export interface Vec3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** Unit quaternion (orientation). Used from Experiment 04 onwards. */
export interface Quaternion {
  readonly w: number;
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** Disc properties. Not used by the point-mass model; defined for the aerodynamic phases. */
export interface Disc {
  readonly mass: number; // kg
  readonly diameter: number; // m
  readonly referenceArea: number; // m^2
  readonly momentOfInertia: number; // kg m^2 (about the spin axis)
  readonly liftCoefficient: number; // dimensionless
  readonly dragCoefficient: number; // dimensionless
}

/** Translational state: the only state the projectile model needs. */
export interface ParticleState {
  readonly time: number; // s
  readonly position: Vec3; // m
  readonly velocity: Vec3; // m/s
}

/** Full rigid-body state, for the later rotational models. */
export interface FlightState extends ParticleState {
  readonly orientation: Quaternion;
  readonly angularVelocity: Vec3; // rad/s
  readonly angularMomentum: Vec3; // kg m^2/s
}

export type IntegrationMethod = 'euler' | 'semi-implicit-euler' | 'rk4';

export interface SimulationParameters {
  readonly gravity: number; // m/s^2
  readonly airDensity: number; // kg/m^3
  readonly windVelocity: Vec3; // m/s
  readonly timestep: number; // s
  readonly integrationMethod: IntegrationMethod;
}
