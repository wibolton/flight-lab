import { describe, expect, it } from 'vitest';
import { massRings, momentOfInertia, rpmToRadPerSec, spinEnergy, tiltAfterNudgeDeg } from '../src/physics/rotation/spin';

const disc = { mass: 0.175, radius: 0.1345, rim: 0.3 };
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

describe('spin', () => {
  it('converts revolutions per minute to radians per second', () => {
    expect(rpmToRadPerSec(60)).toBeCloseTo(2 * Math.PI, 12);
  });

  it('gives the textbook moments for a plate and a hoop', () => {
    const mr2 = disc.mass * disc.radius ** 2;
    expect(momentOfInertia({ ...disc, rim: 0 })).toBeCloseTo(mr2 / 2, 12);
    expect(momentOfInertia({ ...disc, rim: 1 })).toBeCloseTo(mr2, 12);
  });

  it('keeps all the mass when cut into rings, and the sum of r² dm converges to I', () => {
    const error = (n: number) => Math.abs(sum(massRings(disc, n).map((r) => r.contribution)) - momentOfInertia(disc));
    expect(sum(massRings(disc, 7).map((r) => r.mass))).toBeCloseTo(disc.mass, 12);
    expect(error(40)).toBeLessThan(error(10) / 10);
    expect(error(200)).toBeLessThan(1e-7);
  });

  it('computes spin energy and the tilt from a nudge', () => {
    expect(spinEnergy(0.002, 50)).toBeCloseTo(2.5, 12);
    expect(tiltAfterNudgeDeg(0.1, 0.1)).toBeCloseTo(45, 12);
    expect(tiltAfterNudgeDeg(0, 0.05)).toBeCloseTo(90, 12);
    expect(tiltAfterNudgeDeg(0, 0)).toBe(0);
  });

  it('rejects unphysical discs', () => {
    expect(() => momentOfInertia({ ...disc, rim: 1.2 })).toThrow(RangeError);
  });
});
