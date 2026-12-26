import type { DiscThrow } from '../../physics/models/discFlight';

export interface AirSceneProps {
  params: DiscThrow;
  onChange: (p: DiscThrow) => void;
}

export const weight = (p: DiscThrow): number => p.mass * p.gravity;
