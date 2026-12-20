import { degToRad, radToDeg } from '../../physics/constants';
import { dynamicPressure } from '../../physics/forces/aerodynamics';
import { DISCS, type DiscId, discWith, lookup, ULTRASTAR } from '../../physics/forces/discData';
import type { SpinThrow } from '../../physics/models/spinFlight';
import { precessionRate, wobbleRate } from '../../physics/rotation/precession';
import { rpmToRadPerSec } from '../../physics/rotation/spin';

export interface TwistState {
  alphaDeg: number;
  speed: number;
  rpm: number;
  hand: SpinThrow['hand'];
  disc: DiscId;
  mass: number;
  diameter: number;
}

export const DEFAULT_TWIST: TwistState = { alphaDeg: 4, speed: 14, rpm: 480, hand: 'backhand', disc: 'ultrastar', mass: ULTRASTAR.mass, diameter: ULTRASTAR.diameter };

/** Everything the scenes need about the air's twist on a disc at one instant. */
export function twist(s: TwistState, airDensity = 1.23) {
  const a = degToRad(s.alphaDeg);
  const disc = discWith(s.mass, s.diameter, s.disc);
  const { cl, cd, cm: cmTable } = DISCS[s.disc];
  const cm = lookup(cmTable, a);
  const moment = dynamicPressure(airDensity, s.speed) * disc.area * disc.diameter * cm;
  // Where the push at right angles to the disc would have to act to produce this moment.
  const normal = lookup(cl, a) * Math.cos(a) + lookup(cd, a) * Math.sin(a);
  const omega = rpmToRadPerSec(s.rpm);
  const rate = precessionRate(moment, disc.inertiaSpin, omega);
  return {
    cm,
    moment,
    normal, // coefficient of the push at right angles to the disc; negative = pushing down
    offset: (cm * disc.diameter) / normal, // m ahead of the centre
    omega,
    momentum: disc.inertiaSpin * omega,
    disc,
    /** Bank angle gained per second, degrees; positive = right edge going down. */
    bankRate: radToDeg(rate) * (s.hand === 'backhand' ? -1 : 1),
    wobble: wobbleRate(disc.inertiaSpin, disc.inertiaTilt, omega),
  };
}

export interface TwistProps {
  params: TwistState;
  onChange: (p: TwistState) => void;
}

/** Angles the slider offers: the measured range of the chosen disc. */
export const angleRange = (id: DiscId): readonly [number, number] => DISCS[id].range;

/** The angle of attack at which the twist changes from nose down to nose up, degrees. */
export function noTwistAngle(id: DiscId): number {
  const table = DISCS[id].cm;
  const i = table.findIndex(([, v], n) => n > 0 && v >= 0 && table[n - 1][1] < 0);
  const [a0, v0] = table[i - 1];
  const [a1, v1] = table[i];
  return a0 + ((a1 - a0) * -v0) / (v1 - v0);
}
