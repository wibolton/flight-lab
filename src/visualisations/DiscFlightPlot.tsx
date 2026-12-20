import { useWidth } from '../hooks/useWidth';
import { degToRad } from '../physics/constants';
import { TRUSTED_ALPHA_DEG } from '../physics/forces/aerodynamics';
import { sampleAt, type DiscFlight, type DiscThrow } from '../physics/models/discFlight';
import { fmt } from '../utils/format';
import { tickLabel, ticks } from '../utils/scale';
import { Arrow, C, equalFrame, type Px } from './kit';

export interface DiscThrowView {
  label: 'A' | 'B';
  color: string;
  dash?: string;
  params: DiscThrow;
  flight: DiscFlight;
}

interface Props {
  throws: DiscThrowView[];
  active: number; // which throw carries the force arrows
  time: number;
}

const path = (f: DiscFlight, a: Px, b: Px, side: 'y' | 'z', until = f.flightTime) =>
  f.samples
    .filter((s) => s.time < until)
    .concat(sampleAt(f, until))
    .map((s, i) => `${i ? 'L' : 'M'}${a(s.position.x).toFixed(1)},${b(s.position[side]).toFixed(1)}`)
    .join('');

/** Side view with force vectors, and a plan view showing sideways drift. */
export function DiscFlightPlot({ throws, active, time }: Props) {
  const [ref, width] = useWidth<HTMLDivElement>(900);
  const all = throws.map((t) => t.flight);
  const { params } = throws[active];
  const compare = throws.length > 1;
  const xMax = Math.max(8, ...all.flatMap((f) => [f.downrange, ...f.samples.map((s) => s.position.x)]));
  const xMin = Math.min(0, ...all.flatMap((f) => f.samples.map((s) => s.position.x)));
  const zMax = Math.max(4, ...all.map((f) => f.maxHeight));
  const pad = { l: 40, r: 60, t: 80, b: 70 };
  // Tall enough for the path at equal scales, without a band of empty sky.
  const height = Math.round(Math.min(480, Math.max(280, (zMax * (width - pad.l - pad.r)) / (xMax - xMin) + pad.t + pad.b)));
  const frame = equalFrame(width, height, xMax - xMin, zMax, pad);
  const px = (x: number) => frame.px(x - xMin);
  const { py } = frame;

  const now = throws.map((t) => sampleAt(t.flight, time));
  const s = now[active];
  const x = px(s.position.x);
  const y = py(s.position.z);
  const perN = 30;
  const perV = 4;
  const wind = params.wind;

  // Plan view: same horizontal scale; the sideways axis is stretched only if the drift would not fit.
  const planH = 150;
  const yAbs = Math.max(1, ...all.flatMap((f) => f.samples.map((q) => Math.abs(q.position.y))));
  const ky = Math.min(frame.k, (planH / 2 - 22) / yAbs);
  const planY = (v: number) => planH / 2 - v * ky;

  const describe = (t: DiscThrowView) =>
    `${compare ? `Throw ${t.label}: ` : ''}distance ${fmt(t.flight.range, 1)} metres, maximum height ${fmt(t.flight.maxHeight, 1)} metres, flight time ${fmt(t.flight.flightTime, 1)} seconds.`;

  return (
    <div ref={ref} className="w-full overflow-hidden">
      <svg width={width} height={height} role="img" aria-label={`Side view. ${throws.map(describe).join(' ')}`}>
        <g className="num" fontSize="11" fill={C.mist}>
          {ticks(0, zMax, 4).map((z) => (
            <g key={z}>
              <line x1={pad.l} x2={width} y1={py(z)} y2={py(z)} stroke={C.mist} strokeOpacity={z === 0 ? 0.5 : 0.1} />
              <text x={pad.l - 8} y={py(z) + 4} textAnchor="end">{tickLabel(z)}</text>
            </g>
          ))}
          {ticks(xMin, xMax, width < 560 ? 5 : 9).map((v) => <text key={v} x={px(v)} y={py(0) + 18} textAnchor="middle">{tickLabel(v)}</text>)}
          <text x="6" y="14">side view · z / m against x / m</text>
          {all.some((f) => f.untrustedFraction > 0) && <text x="6" y="28" fill={C.amber}>amber dots: untrusted</text>}
        </g>
        {throws.map((t) => (
          <g key={t.label}>
            <path d={path(t.flight, px, py, 'z')} fill="none" stroke={t.color} strokeOpacity="0.3" strokeDasharray="3 5" />
            <path d={path(t.flight, px, py, 'z', time)} fill="none" stroke={t.color} strokeWidth="2.5" strokeDasharray={t.dash} />
            {/* Amber dots mark where the angle of attack is outside the range the model can be trusted. */}
            {t.flight.samples.filter((q, i) => i % 6 === 0 && Math.abs(q.alphaDeg) > TRUSTED_ALPHA_DEG).map((q) => (
              <circle key={q.time} cx={px(q.position.x)} cy={py(q.position.z)} r="2.5" fill={C.amber} />
            ))}
          </g>
        ))}
        <Arrow x1={x} y1={y} x2={x + s.velocity.x * perV} y2={y - s.velocity.z * perV} color={C.mist} label="v" />
        <Arrow x1={x} y1={y} x2={x + s.lift.x * perN} y2={y - s.lift.z * perN} color={C.aqua} width={3} label="L" />
        <Arrow x1={x} y1={y} x2={x + s.drag.x * perN} y2={y - s.drag.z * perN} color={C.amber} width={3} label="D" />
        <Arrow x1={x} y1={y} x2={x} y2={y + params.mass * params.gravity * perN} color={C.paper} label="mg" />
        {throws.map((t, i) => {
          const cx = px(now[i].position.x);
          const cy = py(now[i].position.z);
          const tilt = degToRad(t.params.pitchDeg);
          return (
            <g key={t.label}>
              <line x1={cx - 20 * Math.cos(tilt)} y1={cy + 20 * Math.sin(tilt)} x2={cx + 20 * Math.cos(tilt)} y2={cy - 20 * Math.sin(tilt)}
                stroke={compare ? t.color : C.paper} strokeWidth="6" strokeLinecap="round" />
              {compare && <text x={cx - 26} y={cy - 10} textAnchor="end" fill={t.color} fontSize="14" fontWeight="600">{t.label}</text>}
            </g>
          );
        })}

        {(wind.x !== 0 || wind.y !== 0) && (
          <g>
            <Arrow x1={width - 70} y1={52} x2={width - 70 + wind.x * 5} y2={52} color={C.peri} width={3} />
            <text x={width - 8} y="36" textAnchor="end" fill={C.peri} fontSize="12">{compare ? `${throws[active].label} ` : ''}wind along {fmt(wind.x, 1)} m/s</text>
          </g>
        )}
      </svg>
      <svg width={width} height={planH} role="img" aria-label={`Plan view. ${throws.map((t) => `${compare ? `Throw ${t.label} ` : ''}sideways drift ${fmt(t.flight.drift, 1)} metres.`).join(' ')}`}>
        <text x="6" y="14" className="num" fontSize="11" fill={C.mist}>
          seen from above · drift {throws.map((t) => `${compare ? `${t.label} ` : ''}${fmt(t.flight.drift, 1)} m`).join(', ')}{ky < frame.k - 1e-6 ? ' · sideways scale compressed' : ''}
        </text>
        <line x1={pad.l} x2={width} y1={planY(0)} y2={planY(0)} stroke={C.mist} strokeOpacity="0.25" strokeDasharray="4 4" />
        {throws.map((t, i) => (
          <g key={t.label}>
            <path d={path(t.flight, px, planY, 'y', time)} fill="none" stroke={t.color} strokeWidth="2.5" strokeDasharray={t.dash} />
            <circle cx={px(now[i].position.x)} cy={planY(now[i].position.y)} r="7" fill={compare ? t.color : C.paper} />
          </g>
        ))}
        {wind.y !== 0 && <Arrow x1={width - 30} y1={planH / 2} x2={width - 30} y2={planH / 2 - wind.y * 5} color={C.peri} width={3} />}
      </svg>
    </div>
  );
}
