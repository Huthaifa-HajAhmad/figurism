import React from 'react';

export interface RangeProps {
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}

export function RangeInput({ value, min, max, onChange }: RangeProps) {
  return (
    <input
      type="range"
      min={min}
      max={max}
      value={value}
      onChange={(e) => onChange(parseInt(e.target.value))}
      className="w-full accent-[#0D7377]"
    />
  );
}
