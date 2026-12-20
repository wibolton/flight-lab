/** Gyroscopic motion of a fast-spinning symmetric disc. */

/** Rate at which a torque perpendicular to the spin axis turns it: Ω = τ / (I ω), rad/s. */
export const precessionRate = (torque: number, inertiaSpin: number, omega: number): number => torque / (inertiaSpin * omega);

/** Small-angle rate of torque-free wobble: the axis circles the angular momentum at (I_spin / I_tilt) ω. */
export const wobbleRate = (inertiaSpin: number, inertiaTilt: number, omega: number): number => (inertiaSpin / inertiaTilt) * omega;
