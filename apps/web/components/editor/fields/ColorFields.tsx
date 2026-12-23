import React from 'react';

interface ColorInputProps {
  value: string;
  onChange: (color: string) => void;
}

export function ColorInput({ value, onChange }: ColorInputProps) {
  return (
    <input
      type="color"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-6 h-6 rounded cursor-pointer border border-gray-200"
    />
  );
}

export function ColorField({ label, value, onChange }: ColorInputProps & { label: string }) {
  return (
    <div>
      <label className="text-[11px] text-gray-600 block mb-1">{label}</label>
      <div className="flex items-center gap-2">
        <ColorInput value={value} onChange={onChange} />
        <span className="text-xs font-mono text-gray-500">{value}</span>
      </div>
    </div>
  );
}
