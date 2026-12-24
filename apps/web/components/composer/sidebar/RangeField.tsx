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
      <div className="flex justify-between gap-2 mb-1 text-xs">
        <span className="font-medium">{label}</span>
        <span className="text-text-secondary">{display}</span>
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
        className="block w-full"
      />
    </div>
  );
}
