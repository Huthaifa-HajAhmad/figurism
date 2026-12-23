interface RangeFieldProps {
  label: string;
  /** The value as the user reads it, with its unit. */
  display: string;
  min: number;
  max: number;
  step?: number;
  value: number;
  onChange: (value: number) => void;
}

export function RangeField({ label, display, min, max, step, value, onChange }: RangeFieldProps) {
  return (
    <div>
      <div className="flex justify-between text-[11px] text-gray-600 mb-1">
        <span>{label}</span>
        <span className="font-mono">{display}</span>
      </div>
      <input
        type="range"
        aria-label={label}
        aria-valuetext={display}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-[#0D7377]"
      />
    </div>
  );
}
