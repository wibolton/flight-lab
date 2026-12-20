import { magnitude } from '../../physics/vector';
import type { DiscThrow } from '../../physics/models/discFlight';
import type { Vec3 } from '../../physics/types';

export interface AirSceneProps {
  params: DiscThrow;
  onChange: (p: DiscThrow) => void;
}

export const weight = (p: DiscThrow): number => p.mass * p.gravity;
export const horizontalWind = (w: Vec3): number => magnitude(w);
