import { DEFAULT_SPIN, type SpinState } from './shared';

export interface SpinPreset {
  title: string;
  prompt: string;
  explain: string;
  a: SpinState; // solid
  b: SpinState; // dashed
}

const d = DEFAULT_SPIN;
export const DEFAULT_SPIN_B: SpinState = { ...d, rpm: 300 };

export const SPIN_PRESETS: SpinPreset[] = [
  {
    title: 'Double the spin',
    prompt: 'What doubles, and what goes up more than that?',
    explain: 'A spins at 300 RPM, B at 600. Angular momentum and rim speed double, but spin energy quadruples. The knock turns B through a smaller angle, though not exactly half.',
    a: { ...d, rpm: 300 },
    b: { ...d, rpm: 600 },
  },
  {
    title: 'Move mass to the rim',
    prompt: 'Same weight, same spin. Which is harder to knock over?',
    explain: 'A has all its mass spread evenly, B has 80% of it in the rim. Nothing got heavier, yet B stores 1.8 times the angular momentum at the same spin rate.',
    a: { ...d, rim: 0 },
    b: { ...d, rim: 0.8 },
  },
  {
    title: 'Two routes to the same stability',
    prompt: 'A spins fast with mass in the middle. B spins slowly with mass at the rim.',
    explain: 'B has twice the moment of inertia of A and half the spin rate, so their angular momentum is equal and a knock turns both by the same angle. B needs only half the spin energy.',
    a: { ...d, rim: 0, rpm: 800 },
    b: { ...d, rim: 1, rpm: 400 },
  },
  {
    title: 'No spin at all',
    prompt: 'Why can you not throw a frisbee without spinning it?',
    explain: 'B has no angular momentum, so there is nothing to resist the knock: any push sets it tumbling. A turns by only about 21°.',
    a: d,
    b: { ...d, rpm: 0 },
  },
];
