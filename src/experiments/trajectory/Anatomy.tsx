import { useEffect, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { M } from '../../components/Eq';
import { Slider } from '../../components/Slider';
import { useInView } from '../../hooks/useInView';
import { useLoop } from '../../hooks/useLoop';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useWidth } from '../../hooks/useWidth';
import { degToRad, radToDeg } from '../../physics/constants';
import { stateAt, summarise, type ProjectileParams } from '../../physics/models/projectile';
import { magnitude } from '../../physics/vector';
import { fmt } from '../../utils/format';
import { Arrow, C, equalFrame, svgPoint, trajectoryPath, Transport } from '../../visualisations/kit';

type Key = 't' | 'x' | 'z' | 'r' | 'v' | 'a' | 'v0' | 'theta' | 'z0' | 'g' | 'T' | 'R' | 'H';

const VARIABLES: { key: Key; name: string; tex: string; meaning: string; unit: string }[] = [
  { key: 'v0', name: 'launch speed', tex: 'v_0', meaning: 'launch speed: how hard you throw (drag the amber handle)', unit: 'm/s' },
  { key: 'theta', name: 'launch angle', tex: '\\theta', meaning: 'launch angle above the horizontal', unit: '°' },
  { key: 'z0', name: 'release height', tex: 'z_0', meaning: 'release height (drag the white handle)', unit: 'm' },
  { key: 't', name: 'time', tex: 't', meaning: 'time since release', unit: 's' },
  { key: 'x', name: 'distance', tex: 'x', meaning: 'horizontal distance travelled so far', unit: 'm' },
  { key: 'z', name: 'height', tex: 'z', meaning: 'height right now', unit: 'm' },
  { key: 'r', name: 'position', tex: '\\mathbf r', meaning: 'position: the arrow from the origin to the object', unit: 'm' },
  { key: 'v', name: 'velocity', tex: '\\mathbf v', meaning: 'velocity: always along the path', unit: 'm/s' },
  { key: 'a', name: 'acceleration', tex: '\\mathbf a', meaning: 'acceleration: here it never changes', unit: 'm/s²' },
  { key: 'g', name: 'gravity', tex: 'g', meaning: 'gravitational acceleration, the size of a', unit: 'm/s²' },
  { key: 'H', name: 'max height', tex: 'H', meaning: 'maximum height', unit: 'm' },
  { key: 'T', name: 'flight time', tex: 'T', meaning: 'total flight time', unit: 's' },
  { key: 'R', name: 'range', tex: 'R', meaning: 'range: where it lands', unit: 'm' },
];

interface Props {
  params: ProjectileParams;
  onChange: (p: ProjectileParams) => void;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** A labelled, draggable diagram of every symbol used in the model. */
export function Anatomy({ params, onChange }: Props) {
  const [viewRef, inView] = useInView<HTMLDivElement>();
  const [ref, width] = useWidth<HTMLDivElement>(700);
  const reduced = useReducedMotion();
  const s = summarise(params);
  const loop = useLoop(s.flightTime, inView, 0.6);
  const [selected, setSelected] = useState<Key | null>(null);
  const [touring, setTouring] = useState(!reduced);
  const [drag, setDrag] = useState<{ kind: 'launch' | 'height'; xMax: number; zMax: number } | null>(null);

  // The tour walks through the symbols one at a time until the visitor takes over.
  useEffect(() => {
    if (!touring || !inView) return;
    const id = setInterval(() => {
      setSelected((k) => VARIABLES[(VARIABLES.findIndex((v) => v.key === k) + 1) % VARIABLES.length].key);
    }, 2800);
    return () => clearInterval(id);
  }, [touring, inView]);

  const choose = (key: Key | null) => { setTouring(false); setSelected(key); };

  const height = Math.round(clamp(width * 0.72, 340, 500));
  const pad = { l: 40, r: 40, t: 70, b: 70 };
  // While dragging, hold the scale still so the handle stays under the pointer.
  const xMax = drag?.xMax ?? Math.max(8, s.range);
  const zMax = drag?.zMax ?? Math.max(5, s.maxHeight * 1.15, params.height);
  const { k, px, py } = equalFrame(width, height, xMax, zMax, pad);

  const arrowScale = Math.min(220, width * 0.36) / 40; // pixels per m/s
  const th = degToRad(params.angleDeg);
  const x0 = px(0);
  const y0 = py(params.height);
  const tip = { x: x0 + params.speed * Math.cos(th) * arrowScale, y: y0 - params.speed * Math.sin(th) * arrowScale };
  const now = stateAt(params, loop.time);
  const x = px(now.position.x);
  const y = py(now.position.z);

  const on = (...keys: Key[]) => selected === null || keys.includes(selected);
  /** Opacity for an element belonging to the given symbols; `quiet` ones only appear when selected. */
  const o = (keys: Key[], quiet = false) => (selected === null ? (quiet ? 0 : 1) : on(...keys) ? 1 : 0.14);

  const setLaunch = (speed: number, angleDeg: number) =>
    onChange({ ...params, speed: clamp(Math.round(speed * 2) / 2, 0, 40), angleDeg: clamp(Math.round(angleDeg), -20, 90) });
  const setHeight = (h: number) => onChange({ ...params, height: clamp(Math.round(h * 10) / 10, 0, 20) });

  const start = (kind: 'launch' | 'height') => (e: PointerEvent<SVGElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setTouring(false);
    setSelected(null);
    setDrag({ kind, xMax, zMax });
  };
  const move = (e: PointerEvent<SVGElement>) => {
    if (!drag) return;
    const p = svgPoint(e);
    if (drag.kind === 'launch') {
      const dx = Math.max(0, p.x - x0);
      const dy = y0 - p.y;
      setLaunch(Math.hypot(dx, dy) / arrowScale, radToDeg(Math.atan2(dy, dx)));
    } else {
      setHeight((py(0) - p.y) / k);
    }
  };
  const handle = (kind: 'launch' | 'height') => ({
    onPointerDown: start(kind), onPointerMove: move,
    onPointerUp: () => setDrag(null), onPointerCancel: () => setDrag(null),
    tabIndex: 0, role: 'slider', style: { cursor: drag ? 'grabbing' : 'grab', touchAction: 'none' as const },
  });
  const keys = (kind: 'launch' | 'height') => (e: KeyboardEvent) => {
    const dir = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowRight: [1, 0], ArrowLeft: [-1, 0] }[e.key];
    if (!dir) return;
    e.preventDefault();
    if (kind === 'launch') setLaunch(params.speed + dir[0] * 0.5, params.angleDeg + dir[1]);
    else setHeight(params.height + (dir[0] + dir[1]) * 0.1);
  };

  const value: Record<Key, string> = {
    t: fmt(now.time), x: fmt(now.position.x, 1), z: fmt(now.position.z, 1),
    r: `(${fmt(now.position.x, 1)}, ${fmt(now.position.z, 1)})`,
    v: fmt(magnitude(now.velocity), 1), a: fmt(params.gravity),
    v0: fmt(params.speed, 1), theta: fmt(params.angleDeg, 0), z0: fmt(params.height, 1), g: fmt(params.gravity),
    T: fmt(s.flightTime), R: fmt(s.range, 1), H: fmt(s.maxHeight, 1),
  };
  const current = VARIABLES.find((v) => v.key === selected);
  const arc = 34;

  return (
    <section ref={viewRef} aria-label="The variables, drawn" className="grid grid-cols-[minmax(0,1fr)] content-start gap-x-10 gap-y-4 border-t border-ink/20 pt-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
      <div>
        <p className="num text-sm text-aqua-deep">0</p>
        <h3 className="display mt-1 text-3xl">Meet the variables</h3>
        <p className="mt-3 text-lg leading-relaxed text-ink-soft">
          Every symbol is something you can point at. Pick one to light it up, or change the throw with the sliders or by dragging the two handles.
        </p>
        <ul className="mt-4 grid grid-cols-3 gap-1 sm:grid-cols-5 lg:grid-cols-3">
          {VARIABLES.map((v) => (
            <li key={v.key}>
              <button type="button" aria-pressed={selected === v.key} aria-label={`${v.name}: ${v.meaning}, ${value[v.key]} ${v.unit}`}
                onClick={() => choose(selected === v.key ? null : v.key)}
                className={`w-full border px-2 py-1 text-left ${selected === v.key ? 'border-ink bg-ink text-paper' : 'border-ink/20 hover:border-ink'}`}>
                <M>{v.tex}</M>
                <span className="block text-sm leading-tight">{v.name}</span>
                <span className="num block truncate text-xs opacity-80">{value[v.key]} {v.unit}</span>
              </button>
            </li>
          ))}
        </ul>
        <button type="button" className="mt-3 border-b border-aqua-deep text-aqua-deep"
          onClick={() => { if (touring) setTouring(false); else { setSelected(VARIABLES[0].key); setTouring(true); } }}>
          {touring ? 'Stop the tour' : 'Play the tour'}
        </button>
      </div>

      <div className="min-w-0 self-start bg-midnight p-3 text-paper sm:p-5">
        <p className="min-h-12 text-mist" aria-live={touring ? 'off' : 'polite'}>
          {current ? <><span className="text-paper"><M>{current.tex}</M></span> — {current.meaning}</> : 'Use the sliders, drag the handles, or choose a symbol.'}
        </p>
        <div ref={ref} className="w-full overflow-hidden">
          <svg width={width} height={height} role="group" aria-label="Annotated diagram of a throw">
            <g stroke={C.mist}>
              <line x1="0" x2={width} y1={py(0)} y2={py(0)} strokeOpacity="0.5" />
              <line x1={x0} x2={x0} y1={py(0)} y2="8" strokeOpacity="0.2" />
            </g>
            <path d={trajectoryPath(params, px, py)} fill="none" stroke={C.aqua} strokeWidth="2" />

            {/* z0 */}
            <g opacity={o(['z0'])} stroke={C.paper} fill={C.paper}>
              {params.height > 0 && <line x1={x0 - 14} x2={x0 - 14} y1={py(0)} y2={y0} strokeWidth="1.5" />}
              <text x={x0 - 22} y={(py(0) + y0) / 2 + 5} textAnchor="end" stroke="none" fontStyle="italic">z₀</text>
            </g>

            {/* H */}
            <g opacity={o(['H'])}>
              <line x1={px(s.apexDistance)} x2={px(s.apexDistance)} y1={py(0)} y2={py(s.maxHeight)} stroke={C.peri} strokeDasharray="3 4" />
              <circle cx={px(s.apexDistance)} cy={py(s.maxHeight)} r="4" fill={C.peri} />
              <text x={px(s.apexDistance) + 8} y={py(s.maxHeight) - 8} fill={C.peri} fontStyle="italic">H</text>
            </g>

            {/* R and T */}
            <g opacity={o(['R'])}>
              <Arrow x1={(x0 + px(s.range)) / 2} y1={py(0) + 34} x2={px(s.range)} y2={py(0) + 34} color={C.aqua} />
              <Arrow x1={(x0 + px(s.range)) / 2} y1={py(0) + 34} x2={x0} y2={py(0) + 34} color={C.aqua} />
              <text x={(x0 + px(s.range)) / 2} y={py(0) + 54} fill={C.aqua} textAnchor="middle" fontStyle="italic">R</text>
            </g>
            <g opacity={o(['T', 'R'], true)}>
              <circle cx={px(s.range)} cy={py(0)} r="7" fill="none" stroke={C.aqua} strokeWidth="2" />
              <text x={px(s.range)} y={py(0) - 14} textAnchor="end" fill={C.paper} fontSize="13">
                {selected === 'T' ? `lands at t = T = ${fmt(s.flightTime)} s` : ''}
              </text>
            </g>

            {/* x, z and r at time t */}
            <g opacity={o(['x'], true)}>
              <Arrow x1={x0} y1={py(0) + 14} x2={x} y2={py(0) + 14} color={C.paper} label="x" />
              <line x1={x} x2={x} y1={y} y2={py(0) + 14} stroke={C.mist} strokeDasharray="2 4" />
            </g>
            <g opacity={o(['z'], true)}>
              <line x1={x} x2={x} y1={py(0)} y2={y} stroke={C.paper} strokeWidth="2.5" />
              <text x={x + 8} y={(py(0) + y) / 2} fill={C.paper} fontStyle="italic">z</text>
            </g>
            <g opacity={o(['r'], true)}>
              <Arrow x1={x0} y1={py(0)} x2={x} y2={y} color={C.mist} label="r" />
            </g>

            {/* theta and v0 */}
            <g opacity={o(['theta'])}>
              <line x1={x0} x2={x0 + 70} y1={y0} y2={y0} stroke={C.mist} strokeDasharray="3 4" />
              <path d={`M${x0 + arc},${y0}A${arc},${arc} 0 0 ${params.angleDeg >= 0 ? 0 : 1} ${x0 + arc * Math.cos(th)},${y0 - arc * Math.sin(th)}`} fill="none" stroke={C.paper} />
              <text x={x0 + (arc + 14) * Math.cos(th / 2)} y={y0 - (arc + 14) * Math.sin(th / 2) + 5} fill={C.paper} fontStyle="italic">θ</text>
            </g>
            <g opacity={o(['v0', 'theta'])}>
              <Arrow x1={x0} y1={y0} x2={tip.x} y2={tip.y} color={C.amber} width={3} />
              <text x={x0 + (params.speed * arrowScale + 24) * Math.cos(th)} y={y0 - (params.speed * arrowScale + 24) * Math.sin(th) + 5} textAnchor="middle" fill={C.amber} fontSize="16" fontStyle="italic">v₀</text>
            </g>

            {/* v and a at time t */}
            <g opacity={o(['v'])}>
              <Arrow x1={x} y1={y} x2={x + now.velocity.x * arrowScale} y2={y - now.velocity.z * arrowScale} color={C.amber} label="v" />
            </g>
            <g opacity={o(['a', 'g'])}>
              <Arrow x1={x} y1={y} x2={x} y2={y + params.gravity * 5} color={C.paper} label={selected === 'g' ? 'g' : 'a'} />
            </g>
            <g opacity={o(['t', 'T'])}>
              <circle cx={x} cy={y} r="7" fill={C.aqua} stroke={C.night} strokeWidth="2" />
              <text x={x} y={y - 14} textAnchor="middle" fill={C.paper} fontSize="12" className="num">t = {fmt(now.time, 1)} s</text>
            </g>

            {/* drag handles, on top */}
            <circle {...handle('height')} onKeyDown={keys('height')} cx={x0} cy={y0} r="10" fill={C.paper} stroke={C.night} strokeWidth="3"
              aria-label="Release height" aria-valuemin={0} aria-valuemax={20} aria-valuenow={params.height} />
            <g {...handle('launch')} onKeyDown={keys('launch')} aria-label="Launch velocity: left and right change speed, up and down change angle"
              aria-valuemin={0} aria-valuemax={40} aria-valuenow={params.speed} aria-valuetext={`${params.speed} m/s at ${params.angleDeg} degrees`}>
              <circle cx={tip.x} cy={tip.y} r="18" fill="transparent" />
              <circle cx={tip.x} cy={tip.y} r="9" fill={C.amber} fillOpacity="0.25" stroke={C.amber} strokeWidth="2" />
            </g>
          </svg>
        </div>
        <Transport loop={loop} duration={s.flightTime} />
        <div className="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-3">
          <Slider label="launch speed" symbol="v_0" unit="m/s" value={params.speed} min={0} max={40} step={0.5} color={C.amber}
            onChange={(v) => { setTouring(false); setSelected('v0'); setLaunch(v, params.angleDeg); }} />
          <Slider label="launch angle" symbol="θ" unit="°" value={params.angleDeg} min={-20} max={90} step={1} digits={0}
            onChange={(v) => { setTouring(false); setSelected('theta'); setLaunch(params.speed, v); }} />
          <Slider label="release height" symbol="z_0" unit="m" value={params.height} min={0} max={20} step={0.1}
            onChange={(v) => { setTouring(false); setSelected('z0'); setHeight(v); }} />
        </div>
      </div>
    </section>
  );
}
