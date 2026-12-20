import { useId, type CSSProperties } from 'react';
import { fmt } from '../utils/format';

interface Props {
  label: string;
  symbol: string;
  unit: string;
  value: number;
  min: number;
  max: number;
  step: number;
  digits?: number;
  /** Shown instead of the number, for sliders that step through a list. */
  shown?: string;
  color?: string;
  onChange: (v: number) => void;
}

export function Slider({ label, symbol, unit, value, min, max, step, digits = 1, shown, color, onChange }: Props) {
  const id = useId();
  const text = shown ?? fmt(value, digits);
  const [base, sub] = symbol.split('_'); // "w_x" shows x as a subscript
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-mist">
          {label} <i className="whitespace-nowrap text-paper">{base}{sub && <sub>{sub}</sub>}</i>
        </label>
        <output className="num text-sm text-paper">
          {text} <span className="text-mist">{unit}</span>
        </output>
      </div>
      <input
        id={id} type="range" min={min} max={max} step={step} value={value}
        style={color ? ({ '--thumb': color } as CSSProperties) : undefined}
        aria-valuetext={`${text} ${unit}`}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}
