import { describe, expect, it } from 'vitest';
import { GRAVITY, degToRad } from '../src/physics/constants';
import { gravityAcceleration, gravityForce } from '../src/physics/forces/gravity';
import {
  anglesToReach, flightTime, heightAtDistance, inertialPosition, initialVelocity, maximumRange, optimalAngleDeg,
  sampleTrajectory, stateAt, summarise, type ProjectileParams,
} from '../src/physics/models/projectile';

const base: ProjectileParams = { speed: 20, angleDeg: 45, height: 0, gravity: GRAVITY.earth };
const g = base.gravity;

describe('gravity', () => {
  it('has weight proportional to mass and acceleration independent of it', () => {
    expect(gravityForce(0.175, g).z).toBeCloseTo(-0.175 * g, 12);
    expect(gravityForce(0.175, g).z / 0.175).toBeCloseTo(gravityAcceleration(g).z, 12);
  });
});

describe('projectile model', () => {
  it('resolves the launch velocity into components', () => {
    const v = initialVelocity({ ...base, angleDeg: 30 });
    expect(v.x).toBeCloseTo(20 * Math.cos(Math.PI / 6), 12);
    expect(v.z).toBeCloseTo(10, 12);
  });

  it('matches textbook flat-ground results', () => {
    const s = summarise(base);
    expect(s.flightTime).toBeCloseTo((2 * 20 * Math.sin(Math.PI / 4)) / g, 10);
    expect(s.range).toBeCloseTo(400 / g, 10);
    expect(s.maxHeight).toBeCloseTo((20 * Math.sin(Math.PI / 4)) ** 2 / (2 * g), 10);
    expect(s.apexDistance).toBeCloseTo(s.range / 2, 10);
    expect(s.impactSpeed).toBeCloseTo(20, 10);
    expect(s.impactAngleDeg).toBeCloseTo(45, 10);
  });

  it('gives complementary angles the same range on flat ground', () => {
    expect(summarise({ ...base, angleDeg: 30 }).range).toBeCloseTo(summarise({ ...base, angleDeg: 60 }).range, 10);
  });

  it('quadruples range when speed doubles on flat ground', () => {
    expect(summarise({ ...base, speed: 40 }).range).toBeCloseTo(4 * summarise(base).range, 9);
  });

  it('lands at z = 0 from a raised release', () => {
    const p = { ...base, height: 3, angleDeg: -10 };
    const end = stateAt(p, flightTime(p));
    expect(end.position.z).toBeCloseTo(0, 9);
    expect(end.position.x).toBeGreaterThan(0);
  });

  it('satisfies energy conservation at every sample', () => {
    const p = { ...base, height: 2, angleDeg: 63 };
    const e0 = 0.5 * p.speed ** 2 + g * p.height;
    for (const s of sampleTrajectory(p, 50)) {
      expect(0.5 * (s.velocity.x ** 2 + s.velocity.z ** 2) + g * s.position.z).toBeCloseTo(e0, 8);
    }
  });

  it('agrees with the trajectory equation z(x)', () => {
    const p = { ...base, height: 1.5, angleDeg: 27 };
    for (const s of sampleTrajectory(p, 20)) expect(heightAtDistance(p, s.position.x)).toBeCloseTo(s.position.z, 8);
  });

  it('predicts the optimal angle that a brute-force search finds', () => {
    for (const height of [0, 1.5, 10]) {
      const p = { ...base, height };
      let best = { angle: 0, range: 0 };
      for (let a = 0; a <= 90; a += 0.01) {
        const range = summarise({ ...p, angleDeg: a }).range;
        if (range > best.range) best = { angle: a, range };
      }
      expect(optimalAngleDeg(p)).toBeCloseTo(best.angle, 1);
      expect(maximumRange(p)).toBeCloseTo(best.range, 5);
    }
    expect(optimalAngleDeg(base)).toBeCloseTo(45, 10);
    expect(Math.tan(degToRad(optimalAngleDeg({ ...base, height: 10 })))).toBeLessThan(1);
  });

  it('handles degenerate launches', () => {
    expect(summarise({ ...base, angleDeg: 0 }).range).toBe(0);
    expect(summarise({ ...base, angleDeg: -20 }).flightTime).toBe(0);
    expect(summarise({ ...base, speed: 0, height: 5 }).flightTime).toBeCloseTo(Math.sqrt(10 / g), 12);
    expect(summarise({ ...base, angleDeg: 90 }).range).toBeCloseTo(0, 10);
  });

  it('rejects unphysical parameters', () => {
    expect(() => flightTime({ ...base, gravity: 0 })).toThrow(RangeError);
    expect(() => flightTime({ ...base, height: -1 })).toThrow(RangeError);
    expect(() => flightTime({ ...base, speed: NaN })).toThrow(RangeError);
  });
});

describe('reaching a target', () => {
  const p = { ...base, height: 4 };

  it('finds two angles inside maximum range, and both land on the target', () => {
    const d = maximumRange(p) * 0.8;
    const angles = anglesToReach(p, d);
    expect(angles).toHaveLength(2);
    for (const angleDeg of angles) expect(summarise({ ...p, angleDeg }).range).toBeCloseTo(d, 8);
  });

  it('merges to the optimal angle at maximum range, and finds none beyond it', () => {
    const merged = anglesToReach(p, maximumRange(p));
    expect(merged).toHaveLength(1);
    expect(merged[0]).toBeCloseTo(optimalAngleDeg(p), 8);
    expect(anglesToReach(p, maximumRange(p) * 1.01)).toEqual([]);
  });

  it('differs from straight-line motion by exactly g t^2 / 2', () => {
    for (const t of [0.3, 0.9, 1.5]) {
      expect(inertialPosition(p, t).z - stateAt(p, t).position.z).toBeCloseTo(0.5 * g * t * t, 10);
    }
  });
});
