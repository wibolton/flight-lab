import { describe, expect, it } from 'vitest';
import { degToRad } from '../src/physics/constants';
import { CM_TABLE, DISCS, discWith, DRIVER, DRIVER_CD, DRIVER_CL, DRIVER_CM, lookup, ULTRASTAR } from '../src/physics/forces/discData';
import { DEFAULT_SPIN_THROW as d, simulateSpin, spinSampleAt } from '../src/physics/models/spinFlight';
import { precessionRate, wobbleRate } from '../src/physics/rotation/precession';
import { magnitude, sub } from '../src/physics/vector';

describe('disc data', () => {
  it('interpolates the published moment table, zero at 9 degrees', () => {
    expect(lookup(CM_TABLE, degToRad(9))).toBeCloseTo(0, 12);
    expect(lookup(CM_TABLE, degToRad(10.5))).toBeCloseTo(0.005, 12);
    expect(lookup(CM_TABLE, degToRad(-40))).toBe(-0.038);
  });

  it('wobbles at nearly twice the spin rate', () => {
    expect(wobbleRate(ULTRASTAR.inertiaSpin, ULTRASTAR.inertiaTilt, 1)).toBeCloseTo(1.93, 2);
    expect(precessionRate(0.01, 0.002, 50)).toBeCloseTo(0.1, 12);
  });
});

describe('spinning flight', () => {
  it('scales area and inertia with a disc the user sets', () => {
    const big = discWith(0.35, 0.538);
    expect(big.area).toBeCloseTo(ULTRASTAR.area * 4, 10);
    expect(big.inertiaSpin).toBeCloseTo(ULTRASTAR.inertiaSpin * 8, 10);
    expect(simulateSpin({ ...d, mass: 0.25 }).finalSide).not.toBeCloseTo(simulateSpin(d).finalSide, 2);
    expect(simulateSpin({ ...d, diameter: 0.21 }).distance).not.toBeCloseTo(simulateSpin(d).distance, 1);
  });

  const early = (t: typeof d) => spinSampleAt(simulateSpin(t), 0.5).bankDeg;

  it('flies straight and keeps its attitude with the twist switched off', () => {
    const f = simulateSpin({ ...d, twist: false });
    expect(f.finalSide).toBeCloseTo(0, 10);
    expect(magnitude(sub(f.samples.at(-1)!.normal, f.samples[0].normal))).toBeCloseTo(0, 12);
  });

  it('rolls a backhand right when the moment is nose-down, about half as fast with twice the spin', () => {
    const flat = { ...d, pitchDeg: 8 }; // angle of attack 2°: nose-down moment
    expect(simulateSpin(flat).samples[0].moment).toBeLessThan(0);
    expect(early(flat)).toBeGreaterThan(0.5);
    expect(early(flat) / early({ ...flat, rpm: 960 })).toBeCloseTo(2, 0);
  });

  it('mirrors a forehand', () => {
    const a = simulateSpin(d);
    const b = simulateSpin({ ...d, hand: 'forehand' });
    expect(b.finalSide).toBeCloseTo(-a.finalSide, 8);
    expect(b.flightTime).toBeCloseTo(a.flightTime, 8);
  });

  it('keeps the disc axis a unit vector and converges with timestep', () => {
    const coarse = simulateSpin(d);
    const fine = simulateSpin(d, 0.002);
    expect(magnitude(coarse.samples.at(-1)!.normal)).toBeCloseTo(1, 10);
    expect(coarse.distance).toBeCloseTo(fine.distance, 1);
    expect(coarse.finalSide).toBeCloseTo(fine.finalSide, 1);
  });

  it('resembles the 25 m example flight in Hummel (2003): right first, then back left', () => {
    const f = simulateSpin(d); // 14 m/s, 50 rad/s, nose 11°, path 6°
    expect(f.distance).toBeGreaterThan(18);
    expect(f.distance).toBeLessThan(32);
    expect(f.flightTime).toBeGreaterThan(2.5);
    expect(f.flightTime).toBeLessThan(4.5);
    expect(f.maxRight).toBeGreaterThan(0.2);
    expect(f.maxRight - f.finalSide).toBeGreaterThan(0.1);
  });
});

describe('golf driver data', () => {
  const at = (t: readonly (readonly [number, number])[], a: number) => t.find(([x]) => x === a)![1];

  it('agrees with the values stated in the text of the wind tunnel study', () => {
    expect(at(DRIVER_CL, 0) / at(DRIVER_CD, 0)).toBeCloseTo(2.6, 1);
    expect(Math.max(...DRIVER_CL.map(([a, v]) => v / at(DRIVER_CD, a)))).toBeCloseTo(4.0, 0);
    expect((at(DRIVER_CM, 15) - at(DRIVER_CM, 0)) / 15).toBeCloseTo(0.007, 3);
    expect(at(DRIVER_CM, 4)).toBeCloseTo(0, 3);
  });

  it('has one point per degree from -5 to 15', () => {
    for (const t of [DRIVER_CL, DRIVER_CD, DRIVER_CM]) expect(t.map(([a]) => a)).toEqual(Array.from({ length: 21 }, (_, i) => i - 5));
  });

  it('flies further than the frisbee from one hard release, and converges', () => {
    const hard = { ...d, speed: 24, rpm: 1300, launchDeg: 8, pitchDeg: 8 };
    const driver = { ...hard, disc: 'driver' as const, mass: DRIVER.mass, diameter: DRIVER.diameter };
    const a = simulateSpin(hard);
    const b = simulateSpin(driver);
    expect(b.landed).toBe(true);
    expect(b.distance).toBeGreaterThan(a.distance);
    expect(Math.abs(simulateSpin(driver, 0.002).distance - b.distance)).toBeLessThan(0.5);
    console.log([a, b].map((f) => [f.distance, f.finalSide, f.maxRight, f.maxLeft, f.maxHeight, f.flightTime, f.untrustedFraction].map((n) => n.toFixed(2))));
  });
});

describe('putter and mid-range', () => {
  // The source's own throw: 20 m/s, nose and path 15 degrees, advance ratio 0.5.
  const throwIt = (disc: 'putter' | 'mid') => simulateSpin({
    ...d, disc, speed: 20, launchDeg: 15, pitchDeg: 15, rpm: ((20 / 0.214) * 60) / (2 * Math.PI), mass: 0.177, diameter: 0.214,
  });

  it('keeps the lift to drag ratios stated by the study', () => {
    for (const [id, level] of [['putter', 1.8], ['mid', 0.8]] as const) {
      const value = (t: readonly (readonly [number, number])[]) => t.find(([a]) => a === 0)![1];
      expect(value(DISCS[id].cl) / value(DISCS[id].cd)).toBeCloseTo(level, 1);
    }
  });

  it('land near the distances the drag estimate was fitted to', () => {
    expect(Math.abs(throwIt('putter').distance - 49)).toBeLessThan(2);
    expect(Math.abs(throwIt('mid').distance - 54)).toBeLessThan(2);
  });
});
