import type { ReactNode } from 'react';
import { sampleTrajectory, stateAt, summarise, type ProjectileParams } from '../physics/models/projectile';
import { gravityAcceleration } from '../physics/forces/gravity';
import { useWidth } from '../hooks/useWidth';
import { fmt } from '../utils/format';
import { tickLabel, ticks } from '../utils/scale';

export interface Throw {
  label: string;
  color: string;
  dash?: string;
  params: ProjectileParams;
}

export interface VectorToggles {
  position: boolean;
  velocity: boolean;
  components: boolean;
  acceleration: boolean;
}

interface Props {
  throws: Throw[];
  time: number;
  vectors: VectorToggles;
}

const VELOCITY = '#d9a55b';
const ACCEL = '#f4f0e6';

function Arrow({ x1, y1, x2, y2, color, label, dashed }: {
  x1: number; y1: number; x2: number; y2: number; color: string; label?: ReactNode; dashed?: boolean;
}) {
  if (Math.hypot(x2 - x1, y2 - y1) <= 6) return null;
  return (
    <g>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={dashed ? 1 : 2}
        strokeDasharray={dashed ? '4 4' : undefined} markerEnd="url(#tp-arrow)" />
      {label && <text x={x2 + 6} y={y2 + (y2 > y1 ? 10 : -4)} fill={color} fontSize="14" fontStyle="italic">{label}</text>}
    </g>
  );
}

export function TrajectoryPlot({ throws, time, vectors }: Props) {
  const [ref, width] = useWidth<HTMLDivElement>(900);
  const height = Math.round(Math.min(560, Math.max(340, width * 0.58)));
  const summaries = throws.map((t) => summarise(t.params));
  const xMax = Math.max(5, ...summaries.map((s) => s.range));
  const zMax = Math.max(3, ...summaries.map((s) => s.maxHeight));
  const vMax = Math.max(1, ...summaries.map((s) => s.impactSpeed), ...throws.map((t) => t.params.speed));

  // Margins leave room for vector arrows. One scale for both axes keeps angles and shapes true.
  const pad = { l: 46, r: 70, t: 56, b: 104 };
  const k = Math.min((width - pad.l - pad.r) / xMax, (height - pad.t - pad.b) / zMax);
  const px = (x: number) => pad.l + x * k;
  const py = (z: number) => height - pad.b - z * k;
  const xTicks = ticks(0, (width - pad.l - 16) / k, width < 560 ? 5 : 9);
  const zTicks = ticks(0, (height - pad.b - 24) / k, 5);
  const vk = Math.min(90, width * 0.14) / vMax; // pixels per m/s
  const ak = 4; // pixels per m/s^2
  // Keep the two apex labels at least one line apart.
  const apexLabelY = summaries.map((s) => py(s.maxHeight) - 10);
  if (apexLabelY.length > 1 && Math.abs(apexLabelY[1] - apexLabelY[0]) < 14) apexLabelY[1] = apexLabelY[0] - 14;

  return (
    <div ref={ref} className="w-full overflow-hidden">
      <svg width={width} height={height} role="img"
        aria-label={throws.map((t, i) => `Throw ${t.label}: range ${fmt(summaries[i].range)} metres, maximum height ${fmt(summaries[i].maxHeight)} metres`).join('. ')}>
        <defs>
          <marker id="tp-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto">
            <path d="M0,1 L10,5 L0,9 z" fill="context-stroke" />
          </marker>
        </defs>

        <g className="num" fontSize="11" fill="#a9b3cc">
          {zTicks.map((z) => (
            <g key={z}>
              <line x1={pad.l} x2={width - 10} y1={py(z)} y2={py(z)} stroke="#a9b3cc" strokeOpacity={z === 0 ? 0.55 : 0.1} />
              <text x={pad.l - 8} y={py(z) + 4} textAnchor="end">{tickLabel(z)}</text>
            </g>
          ))}
          {xTicks.map((x) => (
            <g key={x}>
              <line x1={px(x)} x2={px(x)} y1={py(0)} y2={py(0) + 5} stroke="#a9b3cc" strokeOpacity="0.55" />
              <text x={px(x)} y={py(0) + 20} textAnchor="middle">{tickLabel(x)}</text>
            </g>
          ))}
          <text x={8} y={py(0) + 36}>x / m</text>
          <text x={8} y={16}>z / m</text>
        </g>

        {throws.map((t, i) => {
          const s = summaries[i];
          const samples = sampleTrajectory(t.params);
          const toPath = (until: number) =>
            samples
              .filter((p) => p.time < until)
              .concat(stateAt(t.params, until))
              .map((p, j) => `${j ? 'L' : 'M'}${px(p.position.x).toFixed(2)},${py(p.position.z).toFixed(2)}`)
              .join('');
          return (
            <g key={t.label}>
              <path d={toPath(s.flightTime)} fill="none" stroke={t.color} strokeOpacity="0.3" strokeWidth="1.5" strokeDasharray="3 5" />
              <path d={toPath(Math.min(time, s.flightTime))} fill="none" stroke={t.color} strokeWidth="2.5" strokeDasharray={t.dash} />
              <circle cx={px(s.apexDistance)} cy={py(s.maxHeight)} r="4" fill="#0b1426" stroke={t.color} strokeWidth="1.5" />
              <path d={`M${px(s.range)},${py(0) - 8}v16`} stroke={t.color} strokeWidth="2" />
              <text className="num" fontSize="11" fill="#f4f0e6" x={Math.max(px(s.apexDistance), 70)} y={apexLabelY[i]} textAnchor="middle">
                {t.label} · max height {fmt(s.maxHeight, 1)} m
              </text>
              <text className="num" fontSize="11" fill={t.color} x={Math.max(px(s.range), 110)} y={py(0) + 68 + i * 16} textAnchor="end">
                {t.label} · range {fmt(s.range, 1)} m
              </text>
            </g>
          );
        })}

        {throws.map((t, i) => {
          const state = stateAt(t.params, time);
          const x = px(state.position.x);
          const y = py(state.position.z);
          const { x: vx, z: vz } = state.velocity;
          const a = gravityAcceleration(t.params.gravity);
          return (
            <g key={t.label}>
              {vectors.position && <Arrow x1={px(0)} y1={py(0)} x2={x} y2={y} color="#a9b3cc" label={throws.length > 1 ? `r ${t.label}` : 'r'} dashed />}
              {vectors.components && <Arrow x1={x} y1={y} x2={x + vx * vk} y2={y} color={VELOCITY} label={<>v<tspan dy="3" fontSize="10">x</tspan></>} dashed />}
              {vectors.components && <Arrow x1={x} y1={y} x2={x} y2={y - vz * vk} color={VELOCITY} label={<>v<tspan dy="3" fontSize="10">z</tspan></>} dashed />}
              {vectors.velocity && <Arrow x1={x} y1={y} x2={x + vx * vk} y2={y - vz * vk} color={VELOCITY} label={i ? undefined : 'v'} />}
              {vectors.acceleration && <Arrow x1={x} y1={y} x2={x} y2={y - a.z * ak} color={ACCEL} label={i ? undefined : 'a = g'} />}
              <circle cx={x} cy={y} r="7" fill={t.color} stroke="#0b1426" strokeWidth="2" />
            </g>
          );
        })}
      </svg>
    </div>
  );
}
