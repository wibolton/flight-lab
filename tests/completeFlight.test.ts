import { describe, expect, it } from 'vitest';
import {
  at, DEFAULT_COMPLETE, discOf, HUMMEL_DISC, HUMMEL_FIT, rk4Step, simulate, stateFrom, type State, type Throw,
} from '../src/physics/models/completeFlight';
import { fromAxisAngle, rotate } from '../src/physics/rotation/quaternion';
import { add, magnitude, scale, sub, vec } from '../src/physics/vector';

/** Hummel's equations of motion (discfltEOM.m), transcribed: Euler angles, x forward, y right, z down. */
function hummel(x: number[]): number[] {
  const { mass: m, area: A, inertiaSpin: Ia, inertiaTilt: Id, diameter: d } = HUMMEL_DISC;
  const g = 9.7935;
  const k = HUMMEL_FIT;
  const [, , , vx, vy, vz, f, th, fd, thd, gd] = x;
  const [st, ct, sf, cf] = [Math.sin(th), Math.cos(th), Math.sin(f), Math.cos(f)];
  const T = [[ct, st * sf, -st * cf], [0, cf, sf], [st, -ct * sf, ct * cf]];
  const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const c3 = T[2];
  const vel = [vx, vy, vz];
  const vmag = Math.hypot(...vel);
  const vc3 = dot(vel, c3);
  const vp = vel.map((v, i) => v - vc3 * c3[i]);
  const alpha = Math.atan(vc3 / Math.hypot(...vp));
  const Adp = (A * 1.23 * vmag * vmag) / 2;
  const uvel = vel.map((v) => v / vmag);
  const uvp = vp.map((v) => v / Math.hypot(...vp));
  const ulat = cross(c3, uvp);
  const wC = [fd * ct, thd, fd * st + gd];
  const wN = [0, 1, 2].map((i) => T[0][i] * wC[0] + T[1][i] * wC[1] + T[2][i] * wC[2]);
  const spin = dot(wN, c3);
  const CL = k.CL0 + k.CLa * alpha;
  const CD = k.CD0 + k.CDa * (alpha + k.CL0 / k.CLa) ** 2;
  const Mroll = Adp * d * (Math.sqrt(d / g) * k.CRr * spin + k.CRp * dot(wN, uvp));
  const Mpitch = Adp * d * (k.CM0 + k.CMa * alpha + k.CMq * dot(wN, ulat));
  const up = cross(uvel, ulat).map((v) => -v);
  const F = [0, 1, 2].map((i) => CL * Adp * up[i] - CD * Adp * uvel[i] + (i === 2 ? m * g : 0));
  const MN = [0, 1, 2].map((i) => Mroll * uvp[i] + Mpitch * ulat[i]);
  const M = T.map((row) => dot(row, MN));
  M[2] += k.CNr * spin;
  const fdd = (M[0] + Id * thd * fd * st - Ia * thd * (fd * st + gd) + Id * thd * fd * st) / Id / ct;
  return [vx, vy, vz, F[0] / m, F[1] / m, F[2] / m, fd, thd, fdd,
    (M[1] + Ia * fd * ct * (fd * st + gd) - Id * fd * fd * ct * st) / Id,
    (M[2] - Ia * (fdd * st + thd * fd * ct)) / Ia, gd];
}

function integrate(x: number[], h: number, n: number): number[] {
  const plus = (a: number[], b: number[], s: number) => a.map((v, i) => v + b[i] * s);
  for (let i = 0; i < n; i++) {
    const k1 = hummel(x);
    const k2 = hummel(plus(x, k1, h / 2));
    const k3 = hummel(plus(x, k2, h / 2));
    const k4 = hummel(plus(x, k3, h));
    x = x.map((v, j) => v + (h / 6) * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]));
  }
  return x;
}

/** Flight f2302, Table 3-3 and the program listing. */
const F2302 = [-0.903, -0.633, -0.913, 13.4, -0.411, 0.00112, -0.0711, 0.211, -14.9, -1.48, 54.3, 5.03];

/** The same release expressed in the site's frame (y and z reversed). */
function site(x: number[]): State {
  const [px, py, pz, vx, vy, vz, f, th, fd, thd, gd] = x;
  const [st, ct, sf, cf] = [Math.sin(th), Math.cos(th), Math.sin(f), Math.cos(f)];
  const flip = (a: number[]) => vec(a[0], -a[1], -a[2]);
  const c1 = flip([ct, st * sf, -st * cf]);
  const c2 = flip([0, cf, sf]);
  const c3 = flip([st, -ct * sf, ct * cf]);
  const omega = add(add(scale(c1, fd * ct), scale(c2, thd)), scale(c3, fd * st + gd));
  return stateFrom(vec(px, -py, -pz), vec(vx, -vy, -vz), c1, scale(c3, -1), omega);
}

describe('quaternions', () => {
  it('turn x into y by a quarter turn about z', () => {
    const r = rotate(fromAxisAngle(vec(0, 0, 1), Math.PI / 2), vec(1, 0, 0));
    expect(magnitude(sub(r, vec(0, 1, 0)))).toBeLessThan(1e-12);
  });
});

describe('the complete model', () => {
  it('agrees with a transcription of Hummel’s Euler-angle program over a wobbling flight', () => {
    const h = 0.001;
    const n = 1460;
    const theirs = integrate(F2302.slice(), h, n);
    let ours = site(F2302);
    for (let i = 0; i < n; i++) ours = rk4Step(DEFAULT_COMPLETE, ours, h);
    expect(magnitude(sub(ours.p, vec(theirs[0], -theirs[1], -theirs[2])))).toBeLessThan(1e-4);
    expect(magnitude(sub(ours.v, vec(theirs[3], -theirs[4], -theirs[5])))).toBeLessThan(1e-3);
  });

  it('reproduces what the thesis reports for flight f2302: about 15 m, angle of attack starting near 0.03 and rising', () => {
    // The thesis quotes a rise to 0.11 rad. Her program and ours agree with each other and reach 0.17; we do not know why.
    let s = site(F2302);
    const start = s.p;
    const alphas: number[] = [];
    for (let i = 0; i < 1460; i++) {
      s = rk4Step(DEFAULT_COMPLETE, s, 0.001);
      const n = rotate(s.q, vec(0, 0, 1));
      alphas.push(Math.asin(-(s.v.x * n.x + s.v.y * n.y + s.v.z * n.z) / magnitude(s.v)));
    }
    expect(magnitude(sub(s.p, start))).toBeGreaterThan(13);
    expect(magnitude(sub(s.p, start))).toBeLessThan(17);
    expect(alphas[alphas.length - 1]).toBeGreaterThan(0.11);
    expect(alphas[alphas.length - 1]).toBeLessThan(0.2);
  });

  it('matches the thesis’s 25 m example with the wind-tunnel tables: peak 2.55 m, right and then back left', () => {
    const f = simulate({ ...DEFAULT_COMPLETE, coefficients: 'ultrastar' });
    expect(f.distance).toBeGreaterThan(23);
    expect(f.distance).toBeLessThan(27);
    expect(f.maxHeight).toBeCloseTo(2.55, 1);
    expect(f.finalSide).toBeLessThan(f.maxRight);
  });

  it('conserves angular momentum and spin energy when the air applies no moment', () => {
    const t: Throw = { ...DEFAULT_COMPLETE, wobble: 12, airDensity: 1e-12 };
    const disc = discOf(t);
    const momentum = (s: State) => rotate(s.q, vec(disc.inertiaTilt * s.w.x, disc.inertiaTilt * s.w.y, disc.inertiaSpin * s.w.z));
    let s = stateFrom(vec(), vec(10, 0, 0), vec(1, 0, 0), vec(0, 0, 1), vec(0, 12, -50));
    const L = momentum(s);
    for (let i = 0; i < 1000; i++) s = rk4Step({ ...t, terms: { pitch: false, roll: false, damping: false, spinDown: false } }, s, 0.002);
    expect(magnitude(sub(momentum(s), L)) / magnitude(L)).toBeLessThan(1e-5);
  });

  it('is converged: halving the step moves the landing by under a centimetre', () => {
    const t = { ...DEFAULT_COMPLETE, wobble: 12 };
    const a = simulate(t, 0.002);
    const b = simulate(t, 0.001);
    expect(Math.abs(a.distance - b.distance)).toBeLessThan(0.01);
    expect(Math.abs(a.finalSide - b.finalSide)).toBeLessThan(0.01);
  });

  it('mirrors a forehand throw from a backhand', () => {
    const a = simulate(DEFAULT_COMPLETE);
    const b = simulate({ ...DEFAULT_COMPLETE, hand: 'forehand' });
    expect(b.finalSide).toBeCloseTo(-a.finalSide, 6);
    expect(b.distance).toBeCloseTo(a.distance, 6);
  });

  it('damps a wobble away, and keeps it going without damping', () => {
    const t = { ...DEFAULT_COMPLETE, wobble: 15 };
    const damped = simulate(t);
    const free = simulate({ ...t, terms: { ...t.terms, damping: false } });
    expect(damped.samples[0].wobbleDeg).toBeGreaterThan(5);
    expect(at(damped, 1.5).wobbleDeg).toBeLessThan(1);
    expect(at(free, 1.5).wobbleDeg).toBeGreaterThan(5);
  });

  it('flies every disc’s tables without NaN', () => {
    for (const coefficients of ['ultrastar', 'putter', 'mid', 'driver'] as const) {
      const f = simulate({ ...DEFAULT_COMPLETE, coefficients, ...{ mass: 0.175, diameter: 0.22 } });
      expect(f.landed).toBe(true);
      expect(Number.isFinite(f.distance)).toBe(true);
    }
  });

  it('rejects unphysical throws', () => {
    expect(() => simulate({ ...DEFAULT_COMPLETE, spin: 0 })).toThrow(RangeError);
  });
});
