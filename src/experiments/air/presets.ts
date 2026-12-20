import { DEFAULT_THROW, type DiscThrow } from '../../physics/models/discFlight';
import { vec } from '../../physics/vector';

export interface AirPreset {
  title: string;
  prompt: string;
  explain: string;
  a: DiscThrow; // solid
  b: DiscThrow; // dashed
}

const d = DEFAULT_THROW;

/** What B starts as when comparison is first switched on: the same throw with a flat nose. */
export const DEFAULT_THROW_B: DiscThrow = { ...d, pitchDeg: 0 };

export const AIR_PRESETS: AirPreset[] = [
  {
    title: 'Headwind against tailwind',
    prompt: 'Which one carries further? Guess before you press.',
    explain: 'A (solid) has a 5 m/s headwind, B (dashed) a 5 m/s tailwind. The headwind gives more air speed, so more lift and a much higher, longer-lasting flight, but also more drag. The tailwind robs lift and the disc sinks early. Neither beats still air here. The amber dots, including the headwind’s backward hook, are beyond what the model can be trusted for.',
    a: { ...d, wind: vec(-5, 0, 0) },
    b: { ...d, wind: vec(5, 0, 0) },
  },
  {
    title: 'Nose up, nose flat',
    prompt: 'Same speed and direction, different tilt.',
    explain: 'A (solid) is nose-up 18°, B (dashed) is flat at 0°. More tilt means more lift early on, but drag grows with the square of the angle, so the disc climbs, slows and drops. They land at nearly the same distance by very different routes.',
    a: { ...d, pitchDeg: 18 },
    b: { ...d, pitchDeg: 0 },
  },
  {
    title: 'Take the lift away',
    prompt: 'What is lift actually worth?',
    explain: 'A (solid) is the normal disc. B (dashed) has lift switched off and drag left on: it behaves like a badly thrown plate and lands far shorter.',
    a: d,
    b: { ...d, lift: false },
  },
  {
    title: 'Take the drag away',
    prompt: 'A wing with no drag. What could go wrong?',
    explain: 'A (solid) is the normal disc, B (dashed) has no drag. Lift does no work, so with no drag no energy is ever lost. B swoops up and down in long waves and is still flying when the simulation stops at 30 s. No real disc does this.',
    a: d,
    b: { ...d, drag: false },
  },
  {
    title: 'A heavier disc',
    prompt: '175 g against 250 g, thrown at 25 m/s.',
    explain: 'A (solid) is 175 g, B (dashed) 250 g. Forces from the air do not depend on mass, so the heavier disc is deflected less. This assumes you can throw both at the same speed with the same shape and coefficients.',
    a: { ...d, speed: 25 },
    b: { ...d, speed: 25, mass: 0.25 },
  },
];
