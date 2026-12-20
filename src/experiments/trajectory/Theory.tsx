import { flightTime } from '../../physics/models/projectile';
import { Anatomy } from './Anatomy';
import { DEFAULT_A } from './presets';
import { FallScene, HodographScene } from './scenes/CalculusScenes';
import { ForceScene, ShadowScene } from './scenes/MotionScenes';
import { BestAngleScene, EnergyScene } from './scenes/ResultScenes';
import type { SceneProps } from './scenes/shared';

/** The derivation, shown rather than told. Every scene draws the same throw (throw A). */
export function Theory({ params, onChange }: SceneProps) {
  const scene = { params, onChange };
  return (
    <div className="mt-8 space-y-16">
      {(flightTime(params) < 0.3 || params.speed < 1) && (
        <p role="status" className="border-l-2 border-amber-deep pl-4">
          This throw barely leaves the ground, so there is little to see.{' '}
          <button type="button" className="underline" onClick={() => onChange(DEFAULT_A)}>Restore the default throw</button>
        </p>
      )}
      <Anatomy {...scene} />
      <ForceScene {...scene} />
      <ShadowScene {...scene} />
      <HodographScene {...scene} />
      <FallScene {...scene} />
      <BestAngleScene {...scene} />
      <EnergyScene {...scene} />
    </div>
  );
}
