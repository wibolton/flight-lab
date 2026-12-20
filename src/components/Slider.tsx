import { useId, type CSSProperties } from 'react';
import { fmt } from '../utils/format';

interface Props {
  label: string;
  symbol?: string;
  unit: string;
  value: number;
  min: number;
  max: number;
  step: number;
  digits?: number;
  color?: string;
  onChange: (v: number) => void;
}

export function Slider({ label, symbol, unit, value, min, max, step, digits = 1, color, onChange }: Props) {
  const id = useId();
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-mist">
          {label} {symbol && <i className="text-paper">{symbol}</i>}
        </label>
        <output className="num text-sm text-paper">
          {fmt(value, digits)} <span className="text-mist">{unit}</span>
        </output>
      </div>
      <input
        id={id} type="range" min={min} max={max} step={step} value={value}
        style={color ? ({ '--thumb': color } as CSSProperties) : undefined}
        aria-valuetext={`${fmt(value, digits)} ${unit}`}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}
