import { ALL_TERMS, DEFAULT_COMPLETE as D, type Throw } from '../../physics/models/completeFlight';
import { discWith, DISCS, type DiscId } from '../../physics/forces/discData';
import { HUMMEL_DISC, type Coefficients } from '../../physics/models/completeFlight';

/** Choosing a set of coefficients also chooses its disc's mass and size. */
export function withCoefficients(t: Throw, coefficients: Coefficients): Throw {
  const disc = coefficients === 'fit' ? HUMMEL_DISC : discWith(DISCS[coefficients].base.mass, DISCS[coefficients].base.diameter, coefficients as DiscId);
  return { ...t, coefficients, mass: disc.mass, diameter: disc.diameter };
}

export interface CompletePreset {
  title: string;
  prompt: string;
  explain: string;
  a: Throw;
  b: Throw;
}

export const COMPLETE_PRESETS: CompletePreset[] = [
  { title: 'A clean release and a sloppy one', prompt: 'What does wobble cost?', explain: 'B starts tumbling. Watch from behind at slow speed: the wobble dies quickly, but it has already changed the angle the disc settles at.',
    a: D, b: { ...D, wobble: 18 } },
  { title: 'Backhand and forehand', prompt: 'Same throw, opposite spin.', explain: 'Every sideways effect comes from spin, so the two paths are mirror images. View from above.',
    a: D, b: { ...D, hand: 'forehand' } },
  { title: 'Into the wind, and with it', prompt: 'A 4 m/s breeze each way.', explain: 'A headwind raises the airspeed, so there is more lift and the disc balloons upward and drops short. A tailwind takes lift away.',
    a: { ...D, headwind: 4 }, b: { ...D, headwind: -4 } },
  { title: 'Spin it or not', prompt: 'Half the spin, same everything else.', explain: 'With less spin each twist turns the disc further, so B rolls away sooner. Spin is what holds a disc steady.',
    a: D, b: { ...D, spin: 25 } },
  { title: 'Ultimate frisbee and golf driver', prompt: 'The same fast throw with two discs.', explain: 'Both use wind-tunnel tables. The driver’s sharp edge gives far less drag. Its damping is borrowed from the frisbee and neither has a rolling moment here, so treat the sideways path with care.',
    a: withCoefficients({ ...D, speed: 22, spin: 90, pitchDeg: 8 }, 'ultrastar'), b: withCoefficients({ ...D, speed: 22, spin: 90, pitchDeg: 8 }, 'driver') },
  { title: 'Filmed flights against the wind tunnel', prompt: 'One frisbee, two sources of numbers.', explain: 'A uses coefficients fitted to filmed flights, B the wind-tunnel tables. The same physics with different measurements gives visibly different flights.',
    a: D, b: withCoefficients({ ...D, terms: ALL_TERMS }, 'ultrastar') },
];
