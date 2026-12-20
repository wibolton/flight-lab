import type { IntegrationMethod } from '../../physics/types';

export interface Solver { method: IntegrationMethod; h: number }

export interface NumericsPreset {
  title: string;
  prompt: string;
  explain: string;
  a: Solver;
  b: Solver;
}

export const DEFAULT_A: Solver = { method: 'euler', h: 0.25 };
export const DEFAULT_B: Solver = { method: 'rk4', h: 0.25 };

export const NUMERICS_PRESETS: NumericsPreset[] = [
  { title: 'Big steps', prompt: 'Half a second at a time. Who survives?', explain: 'With only a handful of steps Euler lands far from the reference. RK4, with the same steps, is within millimetres.',
    a: { method: 'euler', h: 0.5 }, b: { method: 'rk4', h: 0.5 } },
  { title: 'Halve the step', prompt: 'Does twice the work give half the error?', explain: 'B takes about twice as many Euler steps as A and its error is about half.',
    a: { method: 'euler', h: 0.2 }, b: { method: 'euler', h: 0.1 } },
  { title: 'Same work', prompt: 'Spend about the same number of force calculations each way.', explain: 'RK4 looks four times a step, so its step here is four times longer. It still wins by a long way.',
    a: { method: 'euler', h: 0.1 }, b: { method: 'rk4', h: 0.4 } },
  { title: 'Swap two lines', prompt: 'Is semi-implicit Euler better here?', explain: 'Not on this flight: it is a little worse. Its strength is keeping spinning and swinging things bounded, as in the circle above.',
    a: { method: 'euler', h: 0.25 }, b: { method: 'semi-implicit-euler', h: 0.25 } },
  { title: 'What this site uses', prompt: 'RK4 with 10 ms steps, against Euler with the same.', explain: 'Experiments 02 and 04 step with RK4 at 10 ms. Its error on this flight is far too small to see; Euler’s is not.',
    a: { method: 'euler', h: 0.01 }, b: { method: 'rk4', h: 0.01 } },
];
