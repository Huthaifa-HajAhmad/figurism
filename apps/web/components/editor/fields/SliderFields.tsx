import React from 'react';
import { RangeInput, type RangeProps } from './RangeInput';

/** A slider with its value at the right side. */
export function SliderField({ unit = 'px', ...range }: RangeProps & { unit?: string }) {
  return (
    <div>
      <div className="flex justify-between gap-2 mb-1 text-xs">
        <span className="font-medium">{range.label}</span>
        <span className="text-text-secondary">{range.value}{unit}</span>
      </div>
      <RangeInput {...range} />
    </div>
  );
}

/** A slider for narrow columns. The value stands in the label. */
export function CompactSliderField(range: RangeProps) {
  return (
    <div>
      <span className="block mb-1 text-xs font-medium">
        {range.label} <span className="font-normal text-text-secondary">({range.value}px)</span>
      </span>
      <RangeInput {...range} />
    </div>
  );
}
