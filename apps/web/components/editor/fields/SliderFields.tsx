import React from 'react';
import { RangeInput, type RangeProps } from './RangeInput';

interface SliderProps extends RangeProps {
  label: string;
}

/** A slider with its value at the right side. */
export function SliderField({ label, unit = 'px', ...range }: SliderProps & { unit?: string }) {
  return (
    <div>
      <div className="flex justify-between items-center mb-1">
        <label className="text-xs font-medium text-gray-600">{label}</label>
        <span className="text-xs font-mono text-gray-500">{range.value}{unit}</span>
      </div>
      <RangeInput {...range} />
    </div>
  );
}

/** The smaller version for panels with a grey background. */
export function PanelSliderField({ label, ...range }: SliderProps) {
  return (
    <div>
      <div className="flex justify-between text-[11px] text-gray-600 mb-1">
        <span>{label}</span>
        <span className="font-mono">{range.value}px</span>
      </div>
      <RangeInput {...range} />
    </div>
  );
}

/** A slider for narrow columns. The value stands in the label. */
export function CompactSliderField({ label, ...range }: SliderProps) {
  return (
    <div>
      <label className="text-[11px] text-gray-600 block mb-1">{label} ({range.value}px)</label>
      <RangeInput {...range} />
    </div>
  );
}
