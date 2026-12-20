import { DEFAULT_THROW, simulateDisc, type DiscThrow } from '../../physics/models/discFlight';
import { referenceDisc } from '../../physics/models/numerics';
import type { IntegrationMethod, ParticleState } from '../../physics/types';
import { fmt } from '../../utils/format';
import { C } from '../../visualisations/kit';

export const STYLE: Record<IntegrationMethod, { color: string; dash?: string }> = {
  euler: { color: C.amber },
  'semi-implicit-euler': { color: C.peri, dash: '9 5' },
  rk4: { color: C.aqua },
};

/** The throw the scenes solve, its duration and its fine-step reference. */
export const SCENE_THROW: DiscThrow = DEFAULT_THROW;
export const SCENE_T = simulateDisc(SCENE_THROW).flightTime;
export const SCENE_REF: ParticleState[] = referenceDisc(SCENE_THROW, SCENE_T);

/** An error in whichever unit reads best. */
export function errText(m: number): string {
  if (m >= 1) return `${fmt(m, 2)} m`;
  if (m >= 0.001) return `${fmt(m * 1000, m >= 0.1 ? 0 : 1)} mm`;
  if (m >= 1e-6) return `${fmt(m * 1e6, m >= 1e-4 ? 0 : 1)} µm`;
  return `${fmt(m * 1e9, 1)} nm`;
}

/** Side view with its own scale each way, so that the gaps between paths can be seen. */
export function sideFrame(width: number, height: number, paths: ParticleState[][]) {
  const all = paths.flat().map((s) => s.position);
  const xMax = Math.max(1, ...all.map((p) => p.x)) * 1.04;
  const zMax = Math.max(1, ...all.map((p) => p.z)) * 1.12;
  const zMin = Math.min(0, ...all.map((p) => p.z));
  const px = (x: number) => 12 + (x / xMax) * (width - 24);
  const py = (z: number) => height - 14 - ((z - zMin) / (zMax - zMin)) * (height - 28);
  const d = (states: ParticleState[]) => states.map((s, i) => `${i ? 'L' : 'M'}${px(s.position.x).toFixed(1)},${py(s.position.z).toFixed(1)}`).join('');
  const stretch = ((height - 28) / (zMax - zMin)) / ((width - 24) / xMax);
  return { px, py, d, stretch };
}
