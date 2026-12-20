/** Small shared pieces for the explanatory diagrams. */
import type { PointerEvent, ReactNode } from 'react';
import type { Loop } from '../hooks/useLoop';
import { flightTime, stateAt, type ProjectileParams } from '../physics/models/projectile';
import { fmt } from '../utils/format';

export const C = {
  aqua: '#1fa99c', amber: '#b9822f', peri: '#7385e0',
  paper: '#f4f0e6', mist: '#a9b3cc', night: '#0b1426',
} as const;

export type Px = (metres: number) => number;

export function Arrow({ x1, y1, x2, y2, color, label, dashed, width = 2, opacity = 1 }: {
  x1: number; y1: number; x2: number; y2: number; color: string;
  label?: ReactNode; dashed?: boolean; width?: number; opacity?: number;
}) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  if (len < 3) return null;
  const ux = (x2 - x1) / len;
  const uy = (y2 - y1) / len;
  const h = Math.min(9, len * 0.6);
  const bx = x2 - ux * h;
  const by = y2 - uy * h;
  return (
    <g opacity={opacity}>
      <line x1={x1} y1={y1} x2={bx} y2={by} stroke={color} strokeWidth={width} strokeDasharray={dashed ? '4 4' : undefined} />
      <path d={`M${x2},${y2}L${bx - uy * h * 0.45},${by + ux * h * 0.45}L${bx + uy * h * 0.45},${by - ux * h * 0.45}Z`} fill={color} />
      {label && <text x={x2 + ux * 12} y={y2 + uy * 12 + 5} textAnchor="middle" fill={color} fontSize="15" fontStyle="italic">{label}</text>}
    </g>
  );
}

/** SVG path of the exact trajectory from t = 0 to `until`. */
export function trajectoryPath(p: ProjectileParams, px: Px, py: Px, until = flightTime(p), n = 80): string {
  return Array.from({ length: n + 1 }, (_, i) => {
    const r = stateAt(p, (until * i) / n).position;
    return `${i ? 'L' : 'M'}${px(r.x).toFixed(1)},${py(r.z).toFixed(1)}`;
  }).join('');
}

/** World-to-pixel mapping with one scale for both axes, so shapes and angles are true. */
export function equalFrame(width: number, height: number, xMax: number, zMax: number, pad: { l: number; r: number; t: number; b: number }) {
  const k = Math.min((width - pad.l - pad.r) / Math.max(xMax, 1e-6), (height - pad.t - pad.b) / Math.max(zMax, 1e-6));
  return { k, px: (x: number) => pad.l + x * k, py: (z: number) => height - pad.b - z * k };
}

/** Pointer position in an SVG's own pixel coordinates. */
export function svgPoint(e: PointerEvent<SVGElement>) {
  const box = (e.currentTarget.ownerSVGElement ?? (e.currentTarget as unknown as SVGSVGElement)).getBoundingClientRect();
  return { x: e.clientX - box.left, y: e.clientY - box.top };
}

export function Transport({ loop, duration, label = 't', unit = 's' }: { loop: Loop; duration: number; label?: string; unit?: string }) {
  return (
    <div className="flex items-center gap-3 text-sm">
      <button type="button" onClick={loop.toggle} className="w-20 shrink-0 border border-white/25 py-1 text-paper hover:border-aqua">
        {loop.playing ? 'Pause' : 'Play'}
      </button>
      <input type="range" min={0} max={duration || 1} step="any" value={loop.time} aria-label={`Scrub ${label}`}
        onChange={(e) => loop.seek(Number(e.target.value))} />
      <span className="num w-24 shrink-0 whitespace-nowrap text-right text-mist">{label} = {fmt(loop.time)} {unit}</span>
    </div>
  );
}

/**
 * One idea, side by side on wide screens: words and equation on the left, the thing itself on the right.
 * On narrow screens it stacks as words, picture, equation.
 */
export function Scene({ step, title, lead, children, equation, algebra }: {
  step: string; title: string; lead: ReactNode; children: ReactNode; equation?: ReactNode; algebra?: ReactNode;
}) {
  return (
    <section className="grid grid-cols-[minmax(0,1fr)] content-start gap-x-10 gap-y-4 border-t border-ink/20 pt-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:grid-rows-[auto_1fr]" aria-label={title}>
      <div>
        <p className="num text-sm text-aqua-deep">{step}</p>
        <h3 className="display mt-1 text-3xl">{title}</h3>
        <div className="mt-3 text-lg leading-relaxed text-ink-soft">{lead}</div>
      </div>
      <div className="min-w-0 self-start bg-midnight p-3 text-paper sm:p-5 lg:col-start-2 lg:row-span-2 lg:row-start-1">{children}</div>
      <div className="min-w-0 lg:col-start-1">
        {equation}
        {algebra && (
          <details className="mt-3">
            <summary className="eyebrow cursor-pointer text-aqua-deep">Show the algebra</summary>
            <div className="prose-lab mt-3">{algebra}</div>
          </details>
        )}
      </div>
    </section>
  );
}

/** A point to drag, for things that hold still. Pointer only: always give a slider that does the same job. */
export function Grab({ x, y, label, onDrag, onGrab }: {
  x: number; y: number; label: string; onDrag: (p: { x: number; y: number }) => void; onGrab?: () => void;
}) {
  return (
    <g aria-hidden="true" className="cursor-grab active:cursor-grabbing" style={{ touchAction: 'none' }}
      onPointerDown={(e) => { e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId); onGrab?.(); }}
      onPointerMove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) onDrag(svgPoint(e)); }}>
      <title>{label}</title>
      <circle cx={x} cy={y} r="18" fill="transparent" />
      <circle cx={x} cy={y} r="9" fill={C.amber} fillOpacity="0.3" stroke={C.amber} strokeWidth="2" />
    </g>
  );
}

export function PlayButton({ clock }: { clock: { playing: boolean; toggle: () => void } }) {
  return (
    <button type="button" onClick={clock.toggle} className="w-20 border border-white/25 py-1 text-sm text-paper hover:border-aqua">
      {clock.playing ? 'Pause' : 'Play'}
    </button>
  );
}
