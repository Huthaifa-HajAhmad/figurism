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
      className="w-7 h-7 rounded-sm cursor-pointer border border-border-strong bg-surface-elevated p-0.5"
    />
  );
}

export function ColorField({ label, value, onChange }: ColorInputProps) {
  return (
    <div>
      <span className="block mb-1 text-xs font-medium text-text-primary">{label}</span>
      <div className="flex items-center gap-2">
        <ColorInput label={label} value={value} onChange={onChange} />
        <span className="text-xs font-mono text-text-secondary">{value}</span>
      </div>
    </div>
  );
}
