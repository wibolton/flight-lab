import { GRAVITY } from '../../physics/constants';
import { optimalAngleDeg, type ProjectileParams } from '../../physics/models/projectile';

export const DEFAULT_A: ProjectileParams = { speed: 18, angleDeg: 35, height: 1.2, gravity: GRAVITY.earth };
export const DEFAULT_B: ProjectileParams = { ...DEFAULT_A, angleDeg: 55 };

export interface Preset {
  title: string;
  prompt: string;
  explain: string;
  a: ProjectileParams;
  b: ProjectileParams;
  showsWorking?: boolean; // offer the best-angle derivation
}

const flat: ProjectileParams = { speed: 12, angleDeg: 45, height: 0, gravity: GRAVITY.earth };
const raised: ProjectileParams = { speed: 14, angleDeg: 45, height: 10, gravity: GRAVITY.earth };

export const PRESETS: Preset[] = [
  {
    title: 'Double the launch speed',
    prompt: 'Predict first: will B go twice as far as A?',
    explain: 'On flat ground R ∝ v₀², so doubling the speed quadruples both range and height, while flight time only doubles. Raise the release height and the range factor drops below four.',
    a: flat,
    b: { ...flat, speed: 24 },
  },
  {
    title: 'Find the longest throw',
    showsWorking: true,
    prompt: 'A is thrown at 45° from a height. B uses the computed optimum.',
    explain: 'Released above the landing level, the best angle is below 45°: the extra height already buys airtime, so it pays to spend more speed going forwards. Look at the range-against-angle graph.',
    a: raised,
    b: { ...raised, angleDeg: Math.round(optimalAngleDeg(raised) * 10) / 10 },
  },
  {
    title: 'Lift the release point',
    prompt: 'Same throw from the ground and from 10 m up.',
    explain: 'Height adds airtime after the object passes its launch level. Each extra metre of height adds less range than the one before, because fall time grows like a square root.',
    a: { ...flat, speed: 14 },
    b: raised,
  },
  {
    title: 'Throw on the Moon',
    prompt: 'Identical throws under Earth and lunar gravity.',
    explain: 'With z₀ = 0, range, height and flight time all scale as 1/g. Lunar gravity is about one sixth of Earth’s, so each grows about sixfold.',
    a: flat,
    b: { ...flat, gravity: GRAVITY.moon },
  },
];
