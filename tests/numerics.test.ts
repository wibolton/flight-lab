import { describe, expect, it } from 'vitest';
import { DEFAULT_THROW, simulateDisc } from '../src/physics/models/discFlight';
import { discError, referenceDisc, rk4Probes, discStart, solveCircle, solveDisc, stepCount } from '../src/physics/models/numerics';
import { magnitude, sub } from '../src/physics/vector';
import { run } from '../src/experiments/numerics/Lab';

const T = simulateDisc(DEFAULT_THROW).flightTime;
const ref = referenceDisc(DEFAULT_THROW, T).at(-1)!;
const err = (m: Parameters<typeof discError>[0], h: number) => discError(m, DEFAULT_THROW, h, T, ref);
const radius = (m: Parameters<typeof discError>[0], w: number, h: number, T2: number) => magnitude(solveCircle(m, w, h, T2).at(-1)!.position);

describe('convergence on the disc flight', () => {
  it('takes equal steps that end on the duration', () => {
    expect(stepCount(1, 0.3)).toBe(4);
    expect(solveDisc('euler', DEFAULT_THROW, 0.3, T).at(-1)!.time).toBeCloseTo(T, 12);
  });

  it('shows order 1 for both Eulers and order 4 for RK4', () => {
    const order = (m: Parameters<typeof discError>[0], h: number) => Math.log2(err(m, h) / err(m, h / 2));
    expect(order('euler', T / 200)).toBeCloseTo(1, 1);
    expect(order('semi-implicit-euler', T / 200)).toBeCloseTo(1, 1);
    expect(order('rk4', T / 10)).toBeGreaterThan(3.6);
    expect(order('rk4', T / 10)).toBeLessThan(4.6);
  });

  it('has RK4 end a whole step on the average of its four probe velocities', () => {
    const s = discStart(DEFAULT_THROW);
    const h = 0.5;
    const [a, b, c, d] = rk4Probes(DEFAULT_THROW, s, h);
    const end = solveDisc('rk4', DEFAULT_THROW, h, h).at(-1)!.position;
    const x = s.position.x + (h / 6) * (a.velocity.x + 2 * b.velocity.x + 2 * c.velocity.x + d.velocity.x);
    expect(magnitude(sub(end, { x, y: 0, z: end.z }))).toBeLessThan(1e-9);
  });
});

describe('stability on a circle', () => {
  it('Euler grows by sqrt(1 + (h w)^2) every step', () => {
    expect(radius('euler', 2, 0.25, 2.5)).toBeCloseTo(Math.sqrt(1.25) ** 10, 9);
  });

  it('semi-implicit Euler stays bounded below h w = 2 and blows up above it', () => {
    expect(radius('semi-implicit-euler', 1, 1.5, 300)).toBeLessThan(5);
    expect(radius('semi-implicit-euler', 1, 2.2, 110)).toBeGreaterThan(1000);
  });

  it('RK4 shrinks slowly below h w = 2.83 and blows up above it', () => {
    expect(radius('rk4', 1, 1, 50)).toBeLessThan(1);
    expect(radius('rk4', 1, 3, 90)).toBeGreaterThan(100);
  });
});

describe('the lab’s gap to the reference', () => {
  it('is not inflated between the ends by the reference’s own step spacing', () => {
    const { gaps, final } = run(DEFAULT_THROW, { method: 'rk4', h: 0.1 });
    expect(Math.max(...gaps)).toBeLessThan(final * 2);
  });
});
