import React from 'react';

interface ColorInputProps {
  label: string;
  value: string;
  onChange: (color: string) => void;
}

export function ColorInput({ label, value, onChange }: ColorInputProps) {
  return (
    <input
      type="color"
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-6 h-6 rounded cursor-pointer border border-gray-200"
    />
  );
}

export function ColorField({ label, value, onChange }: ColorInputProps) {
  return (
    <div>
      <span className="text-[11px] text-gray-600 block mb-1">{label}</span>
      <div className="flex items-center gap-2">
        <ColorInput label={label} value={value} onChange={onChange} />
        <span className="text-xs font-mono text-gray-600">{value}</span>
      </div>
    </div>
  );
}
