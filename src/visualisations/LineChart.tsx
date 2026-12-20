import { useState } from 'react';
import { useWidth } from '../hooks/useWidth';
import { fmt } from '../utils/format';
import { tickLabel, ticks } from '../utils/scale';

export interface Series {
  name: string;
  color: string;
  dash?: string;
  /** Domain on which the series is defined: [0, end]. */
  end: number;
  f: (x: number) => number;
}

interface Props {
  title: string;
  xLabel: string;
  xUnit: string;
  yUnit: string;
  series: Series[];
  cursor?: number;
  markers?: { x: number; y: number; color: string }[];
}

const H = 270;
const pad = { l: 46, r: 14, t: 12, b: 40 };

/** Time-series / function plot with crosshair read-out and a tabular alternative. */
export function LineChart({ title, xLabel, xUnit, yUnit, series, cursor, markers = [] }: Props) {
  const [ref, width] = useWidth<HTMLDivElement>(560);
  const [hover, setHover] = useState<number | null>(null);
  const xMax = Math.max(1e-6, ...series.map((s) => s.end));
  const sample = (s: Series, n: number) => Array.from({ length: n + 1 }, (_, i) => (s.end * i) / n);
  const values = series.flatMap((s) => sample(s, 100).map(s.f));
  let lo = Math.min(0, ...values);
  let hi = Math.max(0, ...values);
  if (hi - lo < 1e-6) hi = lo + 1;
  const margin = (hi - lo) * 0.08;
  hi += margin;
  if (lo < 0) lo -= margin;

  const px = (x: number) => pad.l + (x / xMax) * (width - pad.l - pad.r);
  const py = (y: number) => pad.t + ((hi - y) / (hi - lo)) * (H - pad.t - pad.b);
  const read = hover ?? cursor;
  const defined = (s: Series, x: number) => x <= s.end + 1e-9;

  return (
    <figure className="m-0">
      <figcaption className="mb-2">
        <span className="display text-xl">{title}</span>
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {series.map((s) => (
            <li key={s.name} className="flex items-center gap-2">
              <svg width="22" height="6" aria-hidden><line x1="0" x2="22" y1="3" y2="3" stroke={s.color} strokeWidth="2" strokeDasharray={s.dash} /></svg>
              <span className="text-mist">{s.name}</span>
              <span className="num">{read !== undefined && defined(s, read) ? fmt(s.f(read)) : '—'}</span>
            </li>
          ))}
        </ul>
        <p className="num mt-1 text-xs text-mist">
          {read !== undefined ? `at ${xLabel} = ${fmt(read)} ${xUnit} · values in ${yUnit}` : `values in ${yUnit} · hover to read`}
        </p>
      </figcaption>
      <div ref={ref} className="overflow-hidden">
        <svg width={width} height={H} role="img" aria-label={`${title}. Data table follows.`}
          onPointerMove={(e) => {
            const x = e.clientX - e.currentTarget.getBoundingClientRect().left;
            setHover(Math.min(xMax, Math.max(0, ((x - pad.l) / (width - pad.l - pad.r)) * xMax)));
          }}
          onPointerLeave={() => setHover(null)}>
          <g className="num" fontSize="11" fill="#a9b3cc">
            {ticks(lo, hi, 5).map((y) => (
              <g key={y}>
                <line x1={pad.l} x2={width - pad.r} y1={py(y)} y2={py(y)} stroke="#a9b3cc" strokeOpacity={Math.abs(y) < 1e-9 ? 0.55 : 0.1} />
                <text x={pad.l - 7} y={py(y) + 4} textAnchor="end">{tickLabel(y)}</text>
              </g>
            ))}
            {ticks(0, xMax, width < 420 ? 4 : 6).map((x) => (
              <text key={x} x={px(x)} y={H - 22} textAnchor="middle">{tickLabel(x)}</text>
            ))}
            <text x={width - pad.r} y={H - 5} textAnchor="end">{xLabel} / {xUnit}</text>
          </g>
          {series.map((s) => (
            <path key={s.name} fill="none" stroke={s.color} strokeWidth="2" strokeDasharray={s.dash}
              d={sample(s, 120).map((x, i) => `${i ? 'L' : 'M'}${px(x).toFixed(2)},${py(s.f(x)).toFixed(2)}`).join('')} />
          ))}
          {markers.map((m, i) => (
            <circle key={i} cx={px(m.x)} cy={py(m.y)} r="5" fill={m.color} stroke="#0b1426" strokeWidth="2" />
          ))}
          {read !== undefined && <line x1={px(read)} x2={px(read)} y1={pad.t} y2={H - pad.b} stroke="#f4f0e6" strokeOpacity="0.45" />}
        </svg>
      </div>
      <details className="text-sm text-mist">
        <summary className="cursor-pointer">Data table</summary>
        <div className="mt-2 overflow-x-auto">
          <table className="num w-full text-right">
            <thead>
              <tr><th className="font-normal">{xLabel} ({xUnit})</th>{series.map((s) => <th key={s.name} className="pl-3 font-normal">{s.name}</th>)}</tr>
            </thead>
            <tbody>
              {Array.from({ length: 11 }, (_, i) => (xMax * i) / 10).map((x) => (
                <tr key={x}>
                  <td>{fmt(x)}</td>
                  {series.map((s) => <td key={s.name} className="pl-3">{defined(s, x) ? fmt(s.f(x)) : '—'}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
