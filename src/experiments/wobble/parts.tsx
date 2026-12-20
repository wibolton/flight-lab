import { Slider } from '../../components/Slider';
import { Arrow, C } from '../../visualisations/kit';
import { angleRange, type TwistProps, type TwistState } from './shared';

export function TwistControls({ params, onChange, spin = true, sliders = true }: TwistProps & { spin?: boolean; sliders?: boolean }) {
  const [low, high] = angleRange(params.disc);
  return (
    <>
      {sliders && <Slider label="Angle of attack" symbol="α" unit="°" value={params.alphaDeg} min={low} max={high} step={0.5} color={C.amber} onChange={(alphaDeg) => onChange({ ...params, alphaDeg })} />}
      {sliders && spin && <Slider label="Spin rate" symbol="ω" unit="RPM" value={params.rpm} min={150} max={1200} step={10} digits={0} onChange={(rpm) => onChange({ ...params, rpm })} />}
      {spin && <HandChoice value={params.hand} onChange={(hand) => onChange({ ...params, hand })} />}
    </>
  );
}

export function DiscSliders({ mass, diameter, color, onChange }: {
  mass: number; diameter: number; color?: string; onChange: (p: { mass?: number; diameter?: number }) => void;
}) {
  return (
    <>
      <Slider label="Disc mass" symbol="m" unit="g" value={mass * 1000} min={100} max={250} step={1} digits={0} color={color} onChange={(g) => onChange({ mass: g / 1000 })} />
      <Slider label="Diameter" symbol="d" unit="cm" value={diameter * 100} min={20} max={32} step={0.1} color={color} onChange={(cm) => onChange({ diameter: cm / 100 })} />
    </>
  );
}

export function HandChoice({ value, onChange }: { value: TwistState['hand']; onChange: (h: TwistState['hand']) => void }) {
  return (
    <div className="flex gap-2" role="group" aria-label="Right-handed throw">
      {(['backhand', 'forehand'] as const).map((h) => (
        <button key={h} type="button" aria-pressed={value === h} onClick={() => onChange(h)}
          className={`flex-1 border px-2 py-1 text-sm ${value === h ? 'border-aqua bg-aqua/15 text-paper' : 'border-white/20 text-mist'}`}>
          {h === 'backhand' ? 'Backhand (clockwise)' : 'Forehand (anticlockwise)'}
        </button>
      ))}
    </div>
  );
}

/** Below this the push is too small to say where it acts. */
export const NO_PUSH = 0.03;

/** The disc from the side, flying right, with the air's push drawn where it effectively acts. */
export function SideDisc({ cx, cy, half, alphaDeg, offset, diameter, normal, push = 1, lever = 1, chord = 1 }: {
  cx: number; cy: number; half: number; alphaDeg: number; offset: number; diameter: number; normal: number; push?: number; lever?: number; chord?: number;
}) {
  const t = (-alphaDeg * Math.PI) / 180;
  const EXAGGERATE = 5;
  const down = normal < 0 ? -1 : 1; // nose well down, the air pushes the disc downwards
  const tiny = Math.abs(normal) < NO_PUSH;
  const d = Math.max(-half * 0.9, Math.min(half * 0.9, (offset / diameter) * 2 * half * EXAGGERATE));
  const at = { x: cx + d * Math.cos(t), y: cy + d * Math.sin(t) };
  return (
    <g>
      <g opacity={chord}>
        <line x1={cx - half} x2={cx + half} y1={cy} y2={cy} stroke={C.mist} strokeDasharray="3 5" strokeOpacity="0.6" />
        <Arrow x1={cx + half + 34} y1={cy} x2={cx + half + 6} y2={cy} color={C.peri} width={2.5} />
        <text x={cx + half + 34} y={cy + 18} textAnchor="end" fontSize="12" fill={C.peri}>air</text>
        <ellipse cx={cx} cy={cy} rx={half} ry="7" fill={C.paper} transform={`rotate(${-alphaDeg} ${cx} ${cy})`} />
        <circle cx={cx} cy={cy} r="4" fill={C.night} />
      </g>
      <g opacity={tiny ? 0 : push}>
        <Arrow x1={at.x} y1={at.y} x2={at.x + down * 62 * Math.sin(t)} y2={at.y - down * 62 * Math.cos(t)} color={C.aqua} width={3} />
      </g>
      <g opacity={tiny ? 0 : lever} stroke={C.amber}>
        <line x1={cx} y1={cy + 20} x2={at.x} y2={cy + 20} strokeWidth="3" />
        <line x1={cx} x2={cx} y1={cy + 13} y2={cy + 27} />
        <line x1={at.x} x2={at.x} y1={cy + 13} y2={cy + 27} />
      </g>
    </g>
  );
}

/** The disc from behind the thrower, with angular momentum and the twist as arrows. */
export function BackDisc({ cx, cy, half, bank, momentum, moment, hand, phase = 0, o = () => 1 }: {
  cx: number; cy: number; half: number; bank: number; momentum: number; moment: number;
  hand: TwistState['hand']; phase?: number; o?: (...k: string[]) => number;
}) {
  const down = hand === 'backhand' ? 1 : -1; // right-hand rule: backhand spin points down
  const phi = (bank * Math.PI) / 180;
  const len = 40 + Math.min(45, momentum * 300);
  const tip = { x: cx - down * len * Math.sin(phi), y: cy + down * len * Math.cos(phi) };
  const tau = Math.sign(moment) * Math.min(70, 12 + Math.abs(moment) * 1800);
  return (
    <g>
      <line x1={cx - half - 20} x2={cx + half + 20} y1={cy} y2={cy} stroke={C.mist} strokeDasharray="3 5" strokeOpacity="0.5" />
      <g opacity={o('phi', 'Omega')} transform={`rotate(${bank} ${cx} ${cy})`}>
        <ellipse cx={cx} cy={cy} rx={half} ry="9" fill={C.paper} />
        <circle cx={cx + (half - 6) * Math.cos(phase)} cy={cy + down * 6 * Math.sin(phase)} r="4" fill={C.amber} />
      </g>
      <g opacity={o('Is', 'Omega')}>
        <Arrow x1={cx} y1={cy} x2={tip.x} y2={tip.y} color={C.aqua} width={4} />
        <text x={tip.x + 12} y={tip.y + 4} fontSize="15" fontStyle="italic" fill={C.aqua}>L</text>
      </g>
      <g opacity={o('tau', 'Omega', 'CM')}>
        <Arrow x1={tip.x} y1={tip.y} x2={tip.x + tau} y2={tip.y} color={C.amber} width={3} />
        <text x={tip.x + tau + Math.sign(tau) * 10} y={tip.y + 5} textAnchor="middle" fontSize="15" fontStyle="italic" fill={C.amber}>τ</text>
      </g>
    </g>
  );
}
