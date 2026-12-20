import type { ProjectileParams } from '../../../physics/models/projectile';
import { fmt } from '../../../utils/format';

export interface SceneProps {
  params: ProjectileParams;
  onChange: (p: ProjectileParams) => void;
}

export const n = (v: number) => fmt(v, 2);
/** Parenthesise negatives when substituting into an expression. */
export const p = (v: number) => (v < -0.005 ? `(${n(v)})` : n(v));
