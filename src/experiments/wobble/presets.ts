import { DRIVER } from '../../physics/forces/discData';
import { DEFAULT_SPIN_THROW, type SpinThrow } from '../../physics/models/spinFlight';

export interface WobblePreset {
  title: string;
  prompt: string;
  explain: string;
  a: SpinThrow; // solid
  b: SpinThrow; // dashed
}

const d = DEFAULT_SPIN_THROW;
const hard: SpinThrow = { ...d, speed: 24, rpm: 1300, launchDeg: 8, pitchDeg: 8 };
export const DEFAULT_SPIN_THROW_B: SpinThrow = { ...d, rpm: 250 };

export const WOBBLE_PRESETS: WobblePreset[] = [
  {
    title: 'Switch the twist off',
    prompt: 'Is the curve really caused by the air’s twist?',
    explain: 'A feels the pitching moment, B does not. B keeps the attitude it was thrown with and flies dead straight.',
    a: d,
    b: { ...d, twist: false },
  },
  {
    title: 'Less spin, more curve',
    prompt: 'Same throw, about four times the spin. Which strays further?',
    explain: 'A spins at 250 RPM, B at 960. The twist is much the same, but B has far more angular momentum to turn, so it rolls and drifts much less.',
    a: { ...d, rpm: 250 },
    b: { ...d, rpm: 960 },
  },
  {
    title: 'Backhand or forehand',
    prompt: 'What changes when you reverse the spin?',
    explain: 'Reversing the spin reverses the creep, so the two flights are mirror images.',
    a: d,
    b: { ...d, hand: 'forehand' },
  },
  {
    title: 'Release with a bank',
    prompt: 'Left edge down against right edge down.',
    explain: 'For a backhand, A is released as a hyzer (left edge down) and curves left; B as an anhyzer (right edge down) and curves right. The bank tilts the lift sideways.',
    a: { ...d, rollDeg: -15 },
    b: { ...d, rollDeg: 15 },
  },
  {
    title: 'Nose flat or nose up',
    prompt: 'Which one rolls back the other way?',
    explain: 'A starts near the no-twist angle and drifts right. B starts nose up, gets a strong nose-up twist later in the flight, and ends banked well over to the left.',
    a: { ...d, pitchDeg: 6 },
    b: { ...d, pitchDeg: 15 },
  },
  {
    title: 'Ultimate frisbee or disc golf driver',
    prompt: 'One hard release, two shapes. Which goes further?',
    explain: 'A is the ultimate frisbee, B a disc golf distance driver thrown exactly the same way. The driver’s sharp, thin edge gives much less drag, and its twist changes faster with angle of attack.',
    a: hard,
    b: { ...hard, disc: 'driver', mass: DRIVER.mass, diameter: DRIVER.diameter },
  },
];
