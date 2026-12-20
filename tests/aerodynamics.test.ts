import { describe, expect, it } from 'vitest';
import { degToRad, radToDeg } from '../src/physics/constants';
import {
  aeroForces, angleOfAttack, discNormal, dragCoefficient, dynamicPressure, HUMMEL,
  liftCoefficient, relativeVelocity, reynoldsNumber,
} from '../src/physics/forces/aerodynamics';
import { DEFAULT_THROW, simulateDisc, type DiscThrow } from '../src/physics/models/discFlight';
import { summarise } from '../src/physics/models/projectile';
import { dot, magnitude, vec } from '../src/physics/vector';

const base = DEFAULT_THROW;

describe('aerodynamic functions', () => {
  it('matches the published coefficient fits', () => {
    expect(liftCoefficient(HUMMEL, 0)).toBeCloseTo(0.15, 12);
    expect(liftCoefficient(HUMMEL, 0.1)).toBeCloseTo(0.29, 12);
    expect(dragCoefficient(HUMMEL, degToRad(-4))).toBeCloseTo(0.08, 12);
    expect(dragCoefficient(HUMMEL, degToRad(6))).toBeCloseTo(0.08 + 2.72 * degToRad(10) ** 2, 12);
  });

  it('computes dynamic pressure, relative velocity and Reynolds number', () => {
    expect(dynamicPressure(1.2, 10)).toBeCloseTo(60, 12);
    expect(relativeVelocity(vec(10, 0, 0), vec(-3, 2, 0))).toEqual(vec(13, -2, 0));
    expect(reynoldsNumber(1.23, 14, 0.269)).toBeCloseTo(255_922, -1);
  });

  it('measures angle of attack as disc pitch minus flight path angle', () => {
    const v = vec(Math.cos(degToRad(5)), 0, Math.sin(degToRad(5)));
    expect(angleOfAttack(v, discNormal(12))).toBeCloseTo(degToRad(7), 12);
  });

  it('makes lift perpendicular and drag antiparallel to the relative wind, with the right sizes', () => {
    const a = aeroForces(vec(12, 1, -2), vec(-2, 3, 0), discNormal(8), 1.23, 0.0568, HUMMEL);
    expect(dot(a.lift, a.relative)).toBeCloseTo(0, 10);
    expect(dot(a.drag, a.relative) / (magnitude(a.drag) * magnitude(a.relative))).toBeCloseTo(-1, 12);
    expect(magnitude(a.lift)).toBeCloseTo(a.q * 0.0568 * Math.abs(a.cl), 10);
    expect(magnitude(a.drag)).toBeCloseTo(a.q * 0.0568 * a.cd, 10);
  });

  it('quadruples both forces when speed doubles at the same angle', () => {
    const f = (s: number) => aeroForces(vec(s, 0, 0), vec(), discNormal(10), 1.23, 0.0568, HUMMEL);
    expect(magnitude(f(20).lift) / magnitude(f(10).lift)).toBeCloseTo(4, 10);
    expect(magnitude(f(20).drag) / magnitude(f(10).drag)).toBeCloseTo(4, 10);
  });
});

describe('disc flight', () => {
  it('reduces to the exact projectile with lift and drag off', () => {
    const p = { ...base, lift: false, drag: false, launchDeg: 30, wind: vec(5, -3, 0) };
    const exact = summarise({ speed: p.speed, angleDeg: 30, height: p.height, gravity: p.gravity });
    const sim = simulateDisc(p);
    expect(sim.range).toBeCloseTo(exact.range, 3);
    expect(sim.flightTime).toBeCloseTo(exact.flightTime, 4);
  });

  it('reaches the analytic terminal speed when falling under drag', () => {
    const flat = { ...HUMMEL, cdAlpha: 0, cd0: 1.1 };
    const p: DiscThrow = { ...base, speed: 0, height: 200, lift: false, coefficients: flat };
    const end = simulateDisc(p).samples.at(-1)!;
    expect(-end.velocity.z).toBeCloseTo(Math.sqrt((2 * p.mass * p.gravity) / (p.airDensity * p.area * 1.1)), 4);
  });

  it('depends only on motion relative to the air (Galilean invariance)', () => {
    const wind = vec(-4, 0, 0); // a headwind in the launch plane
    const windy = simulateDisc({ ...base, wind }, 0.005, 1);
    // Seen from the moving air, this is a still-air throw with launch velocity v − w.
    const rel = windy.samples[0].relative;
    const still = simulateDisc(
      { ...base, speed: magnitude(rel), launchDeg: radToDeg(Math.atan2(rel.z, rel.x)) },
      0.005, 1,
    );
    const a = windy.samples.at(-1)!;
    const b = still.samples.at(-1)!;
    expect(a.time).toBeCloseTo(b.time, 10);
    expect(a.position.x).toBeCloseTo(b.position.x + wind.x * a.time, 9);
    expect(a.position.z).toBeCloseTo(b.position.z, 9);
  });

  it('flies further with lift, and a crosswind pushes it sideways', () => {
    expect(simulateDisc(base).range).toBeGreaterThan(simulateDisc({ ...base, lift: false }).range);
    expect(simulateDisc({ ...base, wind: vec(0, 4, 0) }).drift).toBeGreaterThan(0.5);
    expect(simulateDisc(base).drift).toBe(0);
  });

  it('has converged at the default timestep', () => {
    const fine = simulateDisc(base, 0.001);
    expect(simulateDisc(base).range).toBeCloseTo(fine.range, 2);
    expect(simulateDisc(base).maxHeight).toBeCloseTo(fine.maxHeight, 2);
  });

  it('rejects unphysical parameters', () => {
    expect(() => simulateDisc({ ...base, mass: 0 })).toThrow(RangeError);
  });
});
