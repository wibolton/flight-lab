/**
 * Flight of a spinning disc whose attitude is turned by the aerodynamic pitching moment.
 * Fast-spin (gyroscopic) approximation: angular momentum stays along the disc axis, so wobble is not simulated.
 * Roll moment, wobble damping and spin decay are neglected. World frame: x downrange, y left, z up.
 */
import { degToRad, radToDeg } from '../constants';
import { angleOfAttack, dynamicPressure, relativeVelocity } from '../forces/aerodynamics';
import { DISCS, discWith, lookup, ULTRASTAR, type DiscId } from '../forces/discData';
import { precessionRate } from '../rotation/precession';
import { rpmToRadPerSec } from '../rotation/spin';
import type { Vec3 } from '../types';
import { add, cross, dot, magnitude, scale, sub, unit, vec } from '../vector';

export interface SpinThrow {
  readonly speed: number; // m/s
  readonly launchDeg: number; // velocity above horizontal
  readonly pitchDeg: number; // nose angle of the disc at release
  readonly rollDeg: number; // bank at release, positive = right edge down
  readonly rpm: number;
  /** Right-handed: backhand spins clockwise seen from above, forehand anticlockwise. */
  readonly hand: 'backhand' | 'forehand';
  readonly height: number;
  readonly wind: Vec3;
  /** Which tested shape supplies the coefficients. */
  readonly disc: DiscId;
  readonly mass: number;
  readonly diameter: number; // m
  readonly airDensity: number;
  readonly gravity: number;
  /** Switch the pitching moment off to recover a fixed attitude. */
  readonly twist: boolean;
}

export const DEFAULT_SPIN_THROW: SpinThrow = {
  speed: 14, launchDeg: 6, pitchDeg: 11, rollDeg: 0, rpm: 480, hand: 'backhand', height: 1, wind: vec(),
  disc: 'ultrastar', mass: ULTRASTAR.mass, diameter: ULTRASTAR.diameter, airDensity: 1.23, gravity: 9.80665, twist: true,
};

interface State {
  readonly p: Vec3;
  readonly v: Vec3;
  readonly n: Vec3; // unit normal of the disc, pointing out of its top
}

export interface SpinSample {
  readonly time: number;
  readonly position: Vec3;
  readonly velocity: Vec3;
  readonly normal: Vec3;
  readonly alphaDeg: number;
  readonly bankDeg: number; // positive = right edge down, seen by someone behind the disc
  readonly moment: number; // N m, positive nose-up
  readonly lift: number; // N
  readonly drag: number; // N
  /** Rate at which the axis is turning, rad/s. */
  readonly precession: number;
}

function evaluate(t: SpinThrow, s: State) {
  const disc = discWith(t.mass, t.diameter, t.disc);
  const { cl, cd, cm } = DISCS[t.disc];
  const relative = relativeVelocity(s.v, t.wind);
  const speed = magnitude(relative);
  const vHat = unit(relative);
  const alpha = speed > 0.1 ? angleOfAttack(relative, s.n) : 0;
  const qA = dynamicPressure(t.airDensity, speed) * disc.area;
  const lift = qA * lookup(cl, alpha);
  const drag = qA * lookup(cd, alpha);
  const liftDir = unit(sub(s.n, scale(vHat, dot(s.n, vHat))));
  const force = add(scale(liftDir, lift), scale(vHat, -drag));
  const moment = t.twist && speed > 0.1 ? qA * disc.diameter * lookup(cm, alpha) : 0;
  // "Forward" in the plane of the disc; a nose-up torque acts about forward × normal.
  const forward = unit(sub(vHat, scale(s.n, dot(vHat, s.n))));
  const spinSign = t.hand === 'backhand' ? -1 : 1;
  const precession = precessionRate(moment, disc.inertiaSpin, rpmToRadPerSec(t.rpm));
  return {
    alpha, lift, drag, moment, precession: Math.abs(precession),
    derivative: {
      p: s.v,
      v: add(vec(0, 0, -t.gravity), scale(force, 1 / t.mass)),
      n: scale(cross(forward, s.n), spinSign * precession),
    },
  };
}

const advance = (s: State, d: State, h: number): State => ({ p: add(s.p, scale(d.p, h)), v: add(s.v, scale(d.v, h)), n: add(s.n, scale(d.n, h)) });

function rk4(t: SpinThrow, s: State, h: number): State {
  const f = (x: State) => evaluate(t, x).derivative;
  const k1 = f(s);
  const k2 = f(advance(s, k1, h / 2));
  const k3 = f(advance(s, k2, h / 2));
  const k4 = f(advance(s, k3, h));
  const next = [k1, k2, k2, k3, k3, k4].reduce((acc, k) => advance(acc, k, h / 6), s);
  return { ...next, n: unit(next.n) };
}

export function releaseNormal(pitchDeg: number, rollDeg: number): Vec3 {
  const th = degToRad(pitchDeg);
  const ph = degToRad(rollDeg);
  return vec(-Math.sin(th), -Math.cos(th) * Math.sin(ph), Math.cos(th) * Math.cos(ph));
}

export interface SpinFlight {
  readonly samples: SpinSample[];
  readonly flightTime: number;
  readonly distance: number;
  readonly finalSide: number; // m, positive to the thrower's right
  readonly maxRight: number;
  readonly maxLeft: number;
  readonly maxHeight: number;
  readonly landed: boolean;
  readonly untrustedFraction: number;
}

export function simulateSpin(t: SpinThrow, dt = 0.01, maxTime = 20): SpinFlight {
  if (!(t.mass > 0) || !(t.diameter > 0) || !(t.rpm > 0) || !(dt > 0) || t.height < 0) throw new RangeError('Unphysical flight parameters');
  const th = degToRad(t.launchDeg);
  let state: State = {
    p: vec(0, 0, t.height),
    v: vec(t.speed * Math.cos(th), 0, t.speed * Math.sin(th)),
    n: releaseNormal(t.pitchDeg, t.rollDeg),
  };
  let time = 0;
  const sample = (): SpinSample => {
    const e = evaluate(t, state);
    const heading = unit(vec(state.v.x, state.v.y, 0));
    const right = vec(heading.y, -heading.x, 0);
    return {
      time, position: state.p, velocity: state.v, normal: state.n,
      alphaDeg: radToDeg(e.alpha), bankDeg: radToDeg(Math.asin(Math.max(-1, Math.min(1, dot(state.n, right))))),
      moment: e.moment, lift: e.lift, drag: e.drag, precession: e.precession,
    };
  };
  const samples = [sample()];
  let landed = false;
  while (!landed && time < maxTime - 1e-9) {
    let next = rk4(t, state, dt);
    let h = dt;
    if (next.p.z <= 0 && next.v.z <= 0) {
      const f = state.p.z / Math.max(1e-12, state.p.z - next.p.z);
      const mix = (a: Vec3, b: Vec3) => add(scale(a, 1 - f), scale(b, f));
      const p = mix(state.p, next.p);
      next = { p: vec(p.x, p.y, 0), v: mix(state.v, next.v), n: unit(mix(state.n, next.n)) };
      h = f * dt;
      landed = true;
    }
    state = next;
    time += h;
    samples.push(sample());
  }
  const [low, high] = DISCS[t.disc].range;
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
    untrustedFraction: samples.filter((s) => s.alphaDeg > high || s.alphaDeg < low).length / samples.length,
  };
}

export function spinSampleAt(flight: SpinFlight, t: number): SpinSample {
  const { samples } = flight;
  if (t <= 0) return samples[0];
  if (t >= flight.flightTime) return samples[samples.length - 1];
  let i = 1;
  while (samples[i].time < t) i++;
  const a = samples[i - 1];
  const b = samples[i];
  const f = (t - a.time) / Math.max(1e-12, b.time - a.time);
  const n = (x: number, y: number) => x + (y - x) * f;
  const v = (x: Vec3, y: Vec3) => vec(n(x.x, y.x), n(x.y, y.y), n(x.z, y.z));
  return {
    time: t, position: v(a.position, b.position), velocity: v(a.velocity, b.velocity), normal: v(a.normal, b.normal),
    alphaDeg: n(a.alphaDeg, b.alphaDeg), bankDeg: n(a.bankDeg, b.bankDeg), moment: n(a.moment, b.moment),
    lift: n(a.lift, b.lift), drag: n(a.drag, b.drag), precession: n(a.precession, b.precession),
  };
}
