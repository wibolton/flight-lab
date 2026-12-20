import { rpmToRadPerSec, type SpinDisc } from '../../physics/rotation/spin';
import { C } from '../../visualisations/kit';

export interface SpinState extends SpinDisc {
  readonly rpm: number;
}

/** Mass and radius follow Experiment 02; the rim share and spin rate are illustrative. */
export const DEFAULT_SPIN: SpinState = { mass: 0.175, radius: 0.1345, rim: 0.3, rpm: 600 };

/** Rotating pictures are shown this many times slower than real life. */
export const SLOW = 20;
export const angleAt = (rpm: number, time: number): number => (rpmToRadPerSec(rpm) * time) / SLOW;

export interface SpinSceneProps {
  params: SpinState;
  onChange: (p: SpinState) => void;
}

/** Top view of a turning disc; the rim band thickens with the share of mass held there. */
export function TopDisc({ cx, cy, r, angle, rim, color = C.paper }: { cx: number; cy: number; r: number; angle: number; rim: number; color?: string }) {
  const band = 2 + rim * r * 0.22;
  return (
    <g transform={`rotate(${(-angle * 180) / Math.PI} ${cx} ${cy})`}>
      <circle cx={cx} cy={cy} r={r} fill={color} fillOpacity="0.1" />
      <circle cx={cx} cy={cy} r={r - band / 2} fill="none" stroke={color} strokeWidth={band} strokeOpacity="0.55" />
      <line x1={cx} y1={cy} x2={cx + r} y2={cy} stroke={color} strokeWidth="2" />
      <circle cx={cx} cy={cy} r="4" fill={color} />
    </g>
  );
}
