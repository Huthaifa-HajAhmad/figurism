import React from 'react';
import { RangeInput, type RangeProps } from './RangeInput';

/** A slider with its value at the right side. */
export function SliderField({ unit = 'px', ...range }: RangeProps & { unit?: string }) {
  return (
    <div>
      <div className="flex justify-between items-center mb-1">
        <span className="text-xs font-medium text-gray-600">{range.label}</span>
        <span className="text-xs font-mono text-gray-600">{range.value}{unit}</span>
      </div>
      <RangeInput {...range} />
    </div>
  );
}

/** The smaller version for panels with a grey background. */
export function PanelSliderField(range: RangeProps) {
  return (
    <div>
      <div className="flex justify-between text-[11px] text-gray-600 mb-1">
        <span>{range.label}</span>
        <span className="font-mono">{range.value}px</span>
      </div>
      <RangeInput {...range} />
    </div>
  );
}

/** A slider for narrow columns. The value stands in the label. */
export function CompactSliderField(range: RangeProps) {
  return (
    <div>
      <span className="text-[11px] text-gray-600 block mb-1">{range.label} ({range.value}px)</span>
      <RangeInput {...range} />
    </div>
  );
}
