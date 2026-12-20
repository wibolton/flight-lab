/**
 * The complete model: a rigid, axisymmetric spinning disc in still or steady moving air, after S. A. Hummel,
 * "Frisbee Flight Simulation and Throw Biomechanics" (MS thesis, UC Davis, 2003). Her program uses Euler angles with
 * x forward, y right, z down. Here the same physics uses a quaternion and the site's frame: x downrange, y left, z up.
 *
 * Lift and drag come from the disc's angle of attack; roll, pitch and spin-down moments turn it; Euler's equations
 * carry the full rotation, wobble included. There is no fluid dynamics: every air effect is a measured coefficient.
 */
import { degToRad, radToDeg } from '../constants';
import { DISCS, discWith, lookup, type DiscId } from '../forces/discData';
import { conjugate, multiply, normalise, rotate } from '../rotation/quaternion';
import type { Quaternion, Vec3 } from '../types';
import { add, cross, dot, magnitude, scale, sub, unit, vec } from '../vector';

/** Hummel's identified coefficients for an ultimate frisbee (Table 3-2 and the program listing). */
export const HUMMEL_FIT = {
  CL0: 0.3331, CLa: 1.9124, CD0: 0.1769, CDa: 0.685, CM0: -0.0821, CMa: 0.4338,
  CRr: 0.00171, CMq: -0.0144, CRp: -0.0125, CNr: -0.0000341,
} as const;

export const HUMMEL_DISC = { mass: 0.175, diameter: 2 * Math.sqrt(0.057 / Math.PI), area: 0.057, inertiaSpin: 0.002352, inertiaTilt: 0.001219 } as const;

/**
 * 'fit' = coefficients identified from filmed flights; a disc id = that disc's wind-tunnel tables. The tables carry no
 * rolling moment from spin: the fitted one belongs to the fit, and adding it to them spoils the thesis's own example.
 */
export type Coefficients = 'fit' | DiscId;

export interface Terms {
  readonly pitch: boolean; // pitching moment from angle of attack
  readonly roll: boolean; // rolling moment from spin
  readonly damping: boolean; // moments that oppose tumbling
  readonly spinDown: boolean;
}

export const ALL_TERMS: Terms = { pitch: true, roll: true, damping: true, spinDown: true };

export interface Throw {
  readonly coefficients: Coefficients;
  readonly speed: number; // m/s
  readonly launchDeg: number;
  readonly pitchDeg: number; // nose angle
  readonly rollDeg: number; // positive = right edge down
  readonly spin: number; // rad/s, about the disc's axis
  readonly hand: 'backhand' | 'forehand';
  /** Extra tumbling rate at release, rad/s, nose-up. This is what makes a disc wobble. */
  readonly wobble: number;
  readonly height: number; // m
  readonly headwind: number; // m/s
  readonly crosswind: number; // m/s, positive blows to the thrower's right
  readonly mass: number; // kg
  readonly diameter: number; // m
  readonly airDensity: number;
  readonly gravity: number;
  readonly terms: Terms;
}

export const DEFAULT_COMPLETE: Throw = {
  coefficients: 'fit', speed: 14, launchDeg: 6, pitchDeg: 11, rollDeg: 0, spin: 50, hand: 'backhand', wobble: 0,
  height: 1, headwind: 0, crosswind: 0, mass: HUMMEL_DISC.mass, diameter: HUMMEL_DISC.diameter, airDensity: 1.23, gravity: 9.7935,
  terms: ALL_TERMS,
};

/** The disc's size and inertia. Tables carry their own disc; the fit carries Hummel's. */
export function discOf(t: Pick<Throw, 'coefficients' | 'mass' | 'diameter'>) {
  if (t.coefficients !== 'fit') return discWith(t.mass, t.diameter, t.coefficients);
  const size = (t.diameter / HUMMEL_DISC.diameter) ** 2;
  const inertia = (t.mass / HUMMEL_DISC.mass) * size;
  return {
    mass: t.mass, diameter: t.diameter, area: HUMMEL_DISC.area * size,
    inertiaSpin: HUMMEL_DISC.inertiaSpin * inertia, inertiaTilt: HUMMEL_DISC.inertiaTilt * inertia,
  };
}

export function coefficientsAt(set: Coefficients, alpha: number) {
  if (set !== 'fit') {
    const d = DISCS[set];
    return { cl: lookup(d.cl, alpha), cd: lookup(d.cd, alpha), cm: lookup(d.cm, alpha) };
  }
  const { CL0, CLa, CD0, CDa, CM0, CMa } = HUMMEL_FIT;
  const zeroLift = -CL0 / CLa;
  return { cl: CL0 + CLa * alpha, cd: CD0 + CDa * (alpha - zeroLift) ** 2, cm: CM0 + CMa * alpha };
}

export interface State {
  readonly p: Vec3;
  readonly v: Vec3;
  readonly q: Quaternion; // body to world; body z is the disc's top normal
  readonly w: Vec3; // angular velocity in body axes, rad/s
}

const UP = vec(0, 0, 1);

/** Everything the air does to the disc in a given state, in world axes. */
export function loads(t: Throw, s: State) {
  const disc = discOf(t);
  const relative = sub(s.v, vec(-t.headwind, -t.crosswind, 0));
  const speed = magnitude(relative);
  const n = rotate(s.q, UP);
  const omega = rotate(s.q, s.w);
  const vHat = unit(relative);
  const inPlane = sub(relative, scale(n, dot(relative, n)));
  const forward = unit(inPlane);
  const right = cross(forward, n);
  const alpha = speed > 0.01 ? Math.atan2(-dot(relative, n), magnitude(inPlane)) : 0;
  const { cl, cd, cm } = coefficientsAt(t.coefficients, alpha);
  const qA = 0.5 * t.airDensity * speed * speed * disc.area;
  const lift = scale(unit(cross(right, vHat)), qA * cl);
  const drag = scale(vHat, -qA * cd);

  const qAd = qA * disc.diameter;
  const spin = -dot(omega, n); // positive for a right-handed backhand
  const { CRr, CRp, CMq, CNr } = HUMMEL_FIT;
  const on = t.terms;
  const rollMoment = qAd * ((on.roll && t.coefficients === 'fit' ? Math.sqrt(disc.diameter / t.gravity) * CRr * spin : 0) + (on.damping ? CRp * dot(omega, forward) : 0));
  const pitchMoment = qAd * ((on.pitch ? cm : 0) + (on.damping ? CMq * dot(omega, right) : 0));
  const spinMoment = on.spinDown ? CNr * dot(omega, n) : 0;
  const moment = add(add(scale(forward, rollMoment), scale(right, pitchMoment)), scale(n, spinMoment));
  return { disc, n, omega, alpha, lift, drag, weight: vec(0, 0, -t.mass * t.gravity), moment, rollMoment, pitchMoment, spinMoment, forward, right };
}

function derivative(t: Throw, s: State) {
  const a = loads(t, s);
  const m = rotate(conjugate(s.q), a.moment);
  const { inertiaSpin: ia, inertiaTilt: id } = a.disc;
  const { x, y, z } = s.w;
  const dq = multiply(s.q, { w: 0, x, y, z });
  return {
    p: s.v,
    v: scale(add(add(a.lift, a.drag), a.weight), 1 / t.mass),
    q: { w: dq.w / 2, x: dq.x / 2, y: dq.y / 2, z: dq.z / 2 },
    // Euler's equations for a body with two equal moments of inertia.
    w: vec((m.x - (ia - id) * y * z) / id, (m.y + (ia - id) * z * x) / id, m.z / ia),
  };
}

const advance = (s: State, d: State, h: number): State => ({
  p: add(s.p, scale(d.p, h)),
  v: add(s.v, scale(d.v, h)),
  q: { w: s.q.w + d.q.w * h, x: s.q.x + d.q.x * h, y: s.q.y + d.q.y * h, z: s.q.z + d.q.z * h },
  w: add(s.w, scale(d.w, h)),
});

export function rk4Step(t: Throw, s: State, h: number): State {
  const k1 = derivative(t, s);
  const k2 = derivative(t, advance(s, k1, h / 2));
  const k3 = derivative(t, advance(s, k2, h / 2));
  const k4 = derivative(t, advance(s, k3, h));
  const next = [k1, k2, k2, k3, k3, k4].reduce((acc, k) => advance(acc, k, h / 6), s);
  return { ...next, q: normalise(next.q) };
}

/** A state from position, velocity, the two body directions in the world, and the world angular velocity. */
export function stateFrom(p: Vec3, v: Vec3, e1: Vec3, n: Vec3, omega: Vec3): State {
  const e2 = cross(n, e1);
  // Quaternion of the rotation matrix whose columns are e1, e2, n (Shepperd's method).
  const [m00, m11, m22] = [e1.x, e2.y, n.z];
  const trace = m00 + m11 + m22;
  let q: Quaternion;
  if (trace > 0) {
    const s = 2 * Math.sqrt(1 + trace);
    q = { w: s / 4, x: (e2.z - n.y) / s, y: (n.x - e1.z) / s, z: (e1.y - e2.x) / s };
  } else if (m00 > m11 && m00 > m22) {
    const s = 2 * Math.sqrt(1 + m00 - m11 - m22);
    q = { w: (e2.z - n.y) / s, x: s / 4, y: (e2.x + e1.y) / s, z: (n.x + e1.z) / s };
  } else if (m11 > m22) {
    const s = 2 * Math.sqrt(1 + m11 - m00 - m22);
    q = { w: (n.x - e1.z) / s, x: (e2.x + e1.y) / s, y: s / 4, z: (n.y + e2.z) / s };
  } else {
    const s = 2 * Math.sqrt(1 + m22 - m00 - m11);
    q = { w: (e1.y - e2.x) / s, x: (n.x + e1.z) / s, y: (n.y + e2.z) / s, z: s / 4 };
  }
  return { p, v, q, w: rotate(conjugate(q), omega) };
}

export function release(t: Throw): State {
  const launch = degToRad(t.launchDeg);
  const th = degToRad(t.pitchDeg);
  const ph = degToRad(t.rollDeg);
  const e1 = vec(Math.cos(th), -Math.sin(th) * Math.sin(ph), Math.sin(th) * Math.cos(ph));
  const n = vec(-Math.sin(th), -Math.cos(th) * Math.sin(ph), Math.cos(th) * Math.cos(ph));
  const right = cross(e1, n);
  const sense = t.hand === 'backhand' ? -1 : 1;
  const omega = add(scale(n, sense * t.spin), scale(right, t.wobble));
  return stateFrom(vec(0, 0, t.height), vec(t.speed * Math.cos(launch), 0, t.speed * Math.sin(launch)), e1, n, omega);
}

export interface Sample {
  readonly time: number;
  readonly position: Vec3;
  readonly velocity: Vec3;
  readonly normal: Vec3;
  readonly orientation: Quaternion;
  readonly omega: Vec3; // angular velocity, world frame
  readonly alphaDeg: number;
  readonly bankDeg: number; // positive = right edge down
  readonly spin: number; // rad/s about the axis, without sign
  readonly wobbleDeg: number; // angle between the disc's axis and its angular momentum
  readonly lift: Vec3;
  readonly drag: Vec3;
  readonly rollMoment: number;
  readonly pitchMoment: number;
}

function sampleOf(t: Throw, s: State, time: number): Sample {
  const a = loads(t, s);
  const heading = unit(vec(s.v.x, s.v.y, 0));
  const side = vec(heading.y, -heading.x, 0);
  const { inertiaSpin: ia, inertiaTilt: id } = a.disc;
  return {
    time, position: s.p, velocity: s.v, normal: a.n, orientation: s.q, omega: a.omega,
    alphaDeg: radToDeg(a.alpha), bankDeg: radToDeg(Math.asin(Math.max(-1, Math.min(1, dot(a.n, side))))),
    spin: Math.abs(s.w.z),
    wobbleDeg: radToDeg(Math.atan2(id * Math.hypot(s.w.x, s.w.y), ia * Math.abs(s.w.z))),
    lift: a.lift, drag: a.drag, rollMoment: a.rollMoment, pitchMoment: a.pitchMoment,
  };
}

export interface Flight {
  readonly samples: Sample[];
  readonly flightTime: number;
  readonly distance: number; // m along the ground
  readonly finalSide: number; // m, positive to the thrower's right
  readonly maxRight: number;
  readonly maxLeft: number;
  readonly maxHeight: number;
  readonly landed: boolean;
}

export function simulate(t: Throw, dt = 0.002, maxTime = 20): Flight {
  if (!(t.mass > 0) || !(t.diameter > 0) || !(t.spin > 0) || !(dt > 0) || t.height < 0) throw new RangeError('Unphysical flight parameters');
  const keep = Math.max(1, Math.round(0.004 / dt));
  let state = release(t);
  let time = 0;
  const samples = [sampleOf(t, state, 0)];
  let landed = false;
  for (let i = 1; !landed && time < maxTime - 1e-9; i++) {
    let next = rk4Step(t, state, dt);
    let h = dt;
    if (next.p.z <= 0 && next.v.z <= 0) {
      const f = Math.min(1, Math.max(0, state.p.z / Math.max(1e-12, state.p.z - next.p.z)));
      next = f > 0 ? rk4Step(t, state, f * dt) : state;
      next = { ...next, p: vec(next.p.x, next.p.y, 0) };
      h = f * dt;
      landed = true;
    }
    state = next;
    time += h;
    if (landed || i % keep === 0) samples.push(sampleOf(t, state, time));
  }
  const sides = samples.map((s) => -s.position.y);
  return {
    samples,
    flightTime: time,
    distance: Math.hypot(state.p.x, state.p.y),
    finalSide: -state.p.y + 0,
    maxRight: Math.max(0, ...sides),
    maxLeft: Math.max(0, ...sides.map((y) => -y)),
    maxHeight: Math.max(...samples.map((s) => s.position.z)),
    landed,
  };
}

/** The stored sample nearest before time `time`. */
export function at(flight: Flight, time: number): Sample {
  const { samples } = flight;
  let lo = 0;
  let hi = samples.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (samples[mid].time <= time) lo = mid;
    else hi = mid - 1;
  }
  return samples[lo];
}
